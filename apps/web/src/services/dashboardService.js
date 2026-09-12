/**
 * dashboardService.js — EPIC-DASH-001
 * Camada de IO do Dashboard Executivo. Responsabilidade: buscar, EM LOTE e
 * UMA ÚNICA VEZ por coleção, os dados JÁ OFICIAIS de Propostas, Contratos,
 * Competências, Recebimentos, Pagamentos, Despesas e Adiantamentos — e
 * repassar ao `dashboardEngine` (única fonte de agregação). Este arquivo
 * NUNCA calcula, soma ou conta nada; é DAL + orquestração de leitura.
 *
 * Consultado apenas: propostas (proposalsService), contratos
 * (contratosService), competencias/recebimentos/pagamentos/despesas/
 * adiantamentos (financeiroService), leads (leadService — EPIC-CRM-001).
 * NUNCA consulta atendimentos, escala, resolver, apuração, snapshot (engine),
 * pricingEngine, workflow ou calculator diretamente — apenas os services
 * finos já existentes.
 *
 * Cache (TASK-DASH-002 — desacoplado via dashboardCache/provider.js): este
 * arquivo NUNCA implementa o mecanismo de cache diretamente e NUNCA importa
 * `memoryProvider.js`. Depende exclusivamente de `@/lib/dashboardCache`
 * (que hoje aponta para `memoryProvider`, e no futuro poderá apontar para
 * `redisProvider` sem que uma única linha aqui precise mudar). Chave de
 * cache: período efetivo (dataInicio/dataFim). Suficiente para evitar
 * refetch ao trocar apenas filtros aplicados em memória pelo dashboardEngine
 * sobre o MESMO lote já buscado (centro de custo/paciente/contrato/status/
 * origem).
 */

import { propostas as propostasSvc } from '@/services/proposalsService';
import { contratos as contratosSvc } from '@/services/contratosService';
import {
  competencias as competenciasSvc,
  recebimentos as recebimentosSvc,
  pagamentos as pagamentosSvc,
  despesas as despesasSvc,
  adiantamentos as adiantamentosSvc,
  centrosCusto as centrosCustoSvc,
} from '@/services/financeiroService';
import { listar as listarLeadsSvc } from '@/services/leadService';
import { gerarDashboardExecutivo, periodoPadrao } from '@/lib/dashboardEngine';
import { provider as dashboardCache } from '@/lib/dashboardCache';
import { eventBus, TIPOS_EVENTO } from '@/lib/domainEvents';

// ─── Cache (via dashboardCache/provider.js — ver nota acima) ─────────────────
const _CACHE_TTL_MS = 60_000;

/** Limpa o cache do Dashboard (ex.: após ação que altera dados oficiais). */
export function invalidarCacheDashboard() {
  dashboardCache.clear();
}

/**
 * FASE 3 — CACHE FOUNDATION (Night Shift, 26/08/2026).
 * Auditoria de caches desta fase encontrou este cache (TTL 60s) invalidado
 * só manualmente a partir de `LeadsPage.jsx` — nenhum evento de domínio o
 * conectava, apesar de `PagamentoEfetuado`/`RecebimentoEfetuado`/
 * `EscalaGerada` já dispararem de verdade em produção (mesmos 3 eventos
 * verificados para `financialEngine/events.js` e `FinanceiroProvider.js`
 * nesta mesma fase — ver aqueles arquivos para a evidência de que disparam
 * de verdade). Como o Dashboard Executivo agrega justamente
 * recebimentos/pagamentos/competências, esses 3 eventos são exatamente os
 * que tornam o lote cacheado desatualizado. Guard de idempotência: mesmo
 * padrão "oficial" de `financialEngine/events.js`
 * (`_consumidoresRegistrados`). Chamado uma vez na inicialização (App.jsx),
 * igual a ce/wfe/fe.
 */
let _consumidorDashboardRegistrado = false;

export function registrarConsumidorDashboard() {
  if (_consumidorDashboardRegistrado) return;
  const invalidar = () => invalidarCacheDashboard();
  eventBus.subscribe(TIPOS_EVENTO.PAGAMENTO_EFETUADO, invalidar);
  eventBus.subscribe(TIPOS_EVENTO.RECEBIMENTO_EFETUADO, invalidar);
  eventBus.subscribe(TIPOS_EVENTO.ESCALA_GERADA, invalidar);
  _consumidorDashboardRegistrado = true;
}

/** Retorna se o consumidor já foi registrado (útil para testes e diagnóstico). */
export function consumidorDashboardRegistrado() {
  return _consumidorDashboardRegistrado;
}

/** Uso exclusivo de testes — reseta o guard de idempotência entre casos. */
export function _resetConsumidorDashboardRegistrado() {
  _consumidorDashboardRegistrado = false;
}

/**
 * Busca em lote (uma requisição por coleção) os dados brutos necessários ao
 * Dashboard Executivo, para o período efetivo informado.
 */
async function _buscarDadosBrutos(dataInicio, dataFim) {
  const chaveCache = `${dataInicio}|${dataFim}`;
  const doCache = dashboardCache.get(chaveCache);
  if (doCache) return doCache;

  const filtroPeriodoCriacao = `data_criacao >= "${dataInicio} 00:00:00" && data_criacao <= "${dataFim} 23:59:59"`;
  const filtroPeriodoData = `data >= "${dataInicio} 00:00:00" && data <= "${dataFim} 23:59:59"`;
  const filtroPeriodoEmissao = `data_emissao >= "${dataInicio} 00:00:00" && data_emissao <= "${dataFim} 23:59:59"`;

  // PERF: 1 requisição HTTP por coleção, todas em paralelo — nunca N+1.
  // Contratos e Competências são buscados SEM filtro de período: o
  // dashboardEngine precisa do universo completo (estado atual de contratos
  // ativos/vencendo, e a existência de competências fechadas fora da janela
  // selecionada, usada por `indicadoresReceita`/"realizada") — o recorte por
  // período é aplicado depois, em memória, por `dashboardEngine/filters.js`.
  // Leads (EPIC-CRM-001): buscado SEM filtro de período — o dashboardEngine
  // precisa do universo completo do funil (estado atual do Pipeline/por
  // Origem/por Responsável, ver `filtrarLeads`) e recorta em memória, por
  // `filtrarLeadsNovos`, os leads entrados no período selecionado. Mesma
  // convenção já usada para Contratos/Competências acima.
  const [propostas, contratos, competencias, recebimentos, pagamentos, despesas, adiantamentos, leads] = await Promise.all([
    propostasSvc.listar({ filter: filtroPeriodoEmissao }),
    contratosSvc.listar(),
    competenciasSvc.listar(),
    recebimentosSvc.listar(1000, { filter: filtroPeriodoCriacao }),
    pagamentosSvc.listar(1000, { filter: filtroPeriodoCriacao }),
    despesasSvc.listarPorPeriodo(dataInicio, dataFim),
    adiantamentosSvc.listar(500, { filter: filtroPeriodoData }),
    listarLeadsSvc(),
  ]);

  const dadosBrutos = { propostas, contratos, competencias, recebimentos, pagamentos, despesas, adiantamentos, leads };
  dashboardCache.set(chaveCache, dadosBrutos, _CACHE_TTL_MS);
  return dadosBrutos;
}

/**
 * Ponto de entrada público do Dashboard Executivo. Busca os dados oficiais
 * em lote (com cache curto por período) e delega toda a agregação ao
 * `dashboardEngine` — nenhum cálculo ocorre neste arquivo.
 *
 * @param {{dataInicio?:string, dataFim?:string, centroCustoId?:string,
 *   pacienteId?:string, contratoId?:string, competenciaId?:string,
 *   status?:string, origem?:string}} filtros
 * @returns {Promise<{ok:true,dados:object}|{ok:false,erro:{codigo,mensagem}}>}
 */
export async function buscarDashboardExecutivo(filtros = {}) {
  const padrao = periodoPadrao();
  const dataInicio = filtros.dataInicio || padrao.dataInicio;
  const dataFim = filtros.dataFim || padrao.dataFim;

  const dadosBrutos = await _buscarDadosBrutos(dataInicio, dataFim);
  return gerarDashboardExecutivo(dadosBrutos, { ...filtros, dataInicio, dataFim });
}

/**
 * Busca as opções (id + rótulo) para popular os seletores de filtro da tela
 * (Centro de Custo/Contrato/Competência). Consulta leve e independente da
 * agregação de KPIs — nunca faz parte do payload calculado pelo
 * `dashboardEngine` (são apenas listas de apoio para a UI montar os
 * `<select>`), sempre a partir das mesmas coleções já permitidas
 * (contratos/competencias/centros_custo).
 */
export async function buscarOpcoesFiltroDashboard() {
  const [contratos, competencias, centrosCusto] = await Promise.all([
    contratosSvc.listar(),
    competenciasSvc.listar(),
    centrosCustoSvc.listar(),
  ]);
  return {
    contratos: contratos.map(c => ({ id: c.id, label: c.numero || c.id })),
    competencias: competencias.map(c => ({ id: c.id, label: c.label || `${c.tipo || ''} ${String(c.data_inicio || '').slice(0, 7)}`.trim() || c.id })),
    centrosCusto: centrosCusto.map(c => ({ id: c.id, label: c.nome || c.id })),
  };
}
