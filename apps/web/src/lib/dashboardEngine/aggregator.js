/**
 * dashboardEngine/aggregator.js
 * EPIC-DASH-001 — orquestrador de agregação do Dashboard Executivo.
 *
 * Módulo PURO — zero IO. Recebe os dados brutos JÁ BUSCADOS EM LOTE pelo
 * `dashboardService` (uma única leitura por coleção, nunca N+1) e devolve o
 * payload completo consumido pela UI: KPIs, séries de gráfico, alertas e
 * resumo executivo. Toda a agregação (filtrar/somar/contar/agrupar) vive
 * aqui — a UI nunca calcula nada, apenas renderiza o retorno.
 */

import { toNum } from './errorCodes.js';
import {
  normalizarFiltros, filtrarPropostas, filtrarContratos, filtrarContratosNovos, filtrarContratosSaidasNoPeriodo,
  filtrarCompetencias, filtrarCompetenciasParaAlertas, filtrarRecebimentos, filtrarPagamentos, filtrarDespesas,
  filtrarAdiantamentos, filtrarLeads, filtrarLeadsNovos,
} from './filters.js';
import {
  indicadoresComercial, indicadoresContratos, indicadoresCompetencias,
  indicadoresReceita, indicadoresPagamento, indicadoresMargem,
  gerarBucketsMensais, serieReceitaPorMes, serieReceitaRealizadaPorMes, seriePagamentoPorMes,
  serieFluxoCaixaPorMes, serieMargemPorMes, serieNovosContratosPorMes,
  serieCompetenciasPorStatus, serieConversaoPropostas,
  indicadoresLeads, indicadoresHigieneLeads, serieLeadsPorOrigem, serieLeadsPorResponsavel, serieLeadsPipeline,
  LIMITE_DIAS_COMPETENCIA_ABERTA, LIMITE_DIAS_CONTRATO_VENCENDO,
} from './indicators.js';
import { ESTADOS_COMPETENCIA } from '@/lib/competenciaEngine';
// Vocabulário de severidade compartilhado — mesma taxonomia (critico/alto/
// medio/baixo) já usada por `competenciaConferencia`/`CompetenciasPage`.
// Nunca redeclarar uma segunda escala de severidade no projeto.
import { SEVERIDADE } from '@/lib/competenciaConferencia';

// Janela padrão quando o caller não informa período — mesma convenção já
// usada por `useFluxoCaixa` (6 meses) para manter os gráficos coerentes com
// o restante do sistema.
const MESES_PADRAO = 6;

/**
 * Resolve o período padrão (últimos 6 meses) quando o caller não informa um.
 * Exportada (via index.js) para que `dashboardService` possa usar EXATAMENTE
 * o mesmo período ao montar os filtros de busca em lote no PocketBase —
 * fonte única, nunca duas convenções de "período padrão" divergentes.
 */
export function periodoPadrao() {
  const fim = new Date();
  const ini = new Date(fim.getFullYear(), fim.getMonth() - (MESES_PADRAO - 1), 1);
  const fmt = (d) => d.toISOString().slice(0, 10);
  return { dataInicio: fmt(ini), dataFim: fmt(fim) };
}

const diasEntre = (a, b) => Math.floor((b.getTime() - a.getTime()) / 86400000);
const hoje12h = () => { const d = new Date(); d.setHours(12, 0, 0, 0); return d; };
const paraData12h = (v) => { if (!v) return null; const d = new Date(`${String(v).slice(0, 10)}T12:00:00`); return isNaN(d.getTime()) ? null : d; };

/**
 * Constrói os alertas executivos. Cada alerta é derivado exclusivamente de
 * dados já persistidos — os limiares (`LIMITE_DIAS_*`) são convenções de UX
 * documentadas em `indicators.js`, nunca uma regra financeira nova.
 */
function construirAlertas({ competenciasEscopo, recebimentosEscopo, pagamentosEscopo, contratosEscopo, margem, fluxoCaixaMensal }) {
  const alertas = [];
  const hoje = hoje12h();
  const competenciasEmAlerta = [];

  competenciasEscopo.forEach(c => {
    const abertaOuApuracao = c.status === ESTADOS_COMPETENCIA.ABERTA || c.status === ESTADOS_COMPETENCIA.EM_APURACAO;
    if (abertaOuApuracao) {
      const inicio = paraData12h(c.data_inicio);
      const dias = inicio ? diasEntre(inicio, hoje) : 0;
      if (dias >= LIMITE_DIAS_COMPETENCIA_ABERTA) {
        alertas.push({
          tipo: 'competencia_aberta_ha_muitos_dias',
          severidade: SEVERIDADE.ALTO,
          mensagem: `Competência ${c.label || c.id} está ${c.status === ESTADOS_COMPETENCIA.ABERTA ? 'aberta' : 'em apuração'} há ${dias} dias.`,
          referenciaId: c.id,
        });
        competenciasEmAlerta.push({ id: c.id, label: c.label || c.id, status: c.status, dias });
      }
    }
    if (c.status === ESTADOS_COMPETENCIA.REABERTA) {
      alertas.push({
        tipo: 'competencia_reaberta',
        severidade: SEVERIDADE.MEDIO,
        mensagem: `Competência ${c.label || c.id} foi reaberta.`,
        referenciaId: c.id,
      });
      competenciasEmAlerta.push({ id: c.id, label: c.label || c.id, status: c.status, dias: null });
    }
  });

  const recebimentosVencidos = recebimentosEscopo.filter(r => {
    if (r.status === 'recebido') return false;
    const venc = paraData12h(r.data_vencimento);
    return venc && venc < hoje;
  });
  if (recebimentosVencidos.length > 0) {
    alertas.push({
      tipo: 'recebimentos_pendentes',
      severidade: SEVERIDADE.ALTO,
      mensagem: `${recebimentosVencidos.length} recebimento(s) vencido(s) e ainda não quitado(s).`,
    });
  }

  const pagamentosPendentes = pagamentosEscopo.filter(p => p.status !== 'pago' && toNum(p.saldo_pagar) > 0);
  if (pagamentosPendentes.length > 0) {
    alertas.push({
      tipo: 'pagamentos_pendentes',
      severidade: SEVERIDADE.MEDIO,
      mensagem: `${pagamentosPendentes.length} pagamento(s) com saldo pendente.`,
    });
  }

  if (margem.bruta < 0) {
    alertas.push({ tipo: 'margem_negativa', severidade: SEVERIDADE.CRITICO, mensagem: 'Margem bruta negativa no período selecionado.' });
  } else if (margem.operacional < 0) {
    alertas.push({ tipo: 'margem_negativa', severidade: SEVERIDADE.ALTO, mensagem: 'Margem operacional negativa no período selecionado.' });
  }

  const ultimoMes = fluxoCaixaMensal[fluxoCaixaMensal.length - 1];
  if (ultimoMes && toNum(ultimoMes.saldo) < 0) {
    alertas.push({ tipo: 'fluxo_caixa_negativo', severidade: SEVERIDADE.CRITICO, mensagem: `Fluxo de caixa negativo em ${ultimoMes.month} (saldo: ${ultimoMes.saldo.toFixed(2)}).` });
  }

  const contratosVencendo = contratosEscopo.filter(c => {
    if (c.status !== 'vigente') return false;
    const fim = paraData12h(c.vigencia_fim);
    if (!fim) return false;
    const dias = diasEntre(hoje, fim);
    return dias >= 0 && dias <= LIMITE_DIAS_CONTRATO_VENCENDO;
  }).map(c => ({ id: c.id, numero: c.numero || c.id, vigenciaFim: c.vigencia_fim, diasRestantes: diasEntre(hoje, paraData12h(c.vigencia_fim)) }));
  if (contratosVencendo.length > 0) {
    alertas.push({
      tipo: 'contratos_vencendo',
      severidade: SEVERIDADE.MEDIO,
      mensagem: `${contratosVencendo.length} contrato(s) vencendo nos próximos ${LIMITE_DIAS_CONTRATO_VENCENDO} dias.`,
    });
  }

  return {
    alertas,
    // Listas de detalhe — usadas pela UI para montar tabelas sem recalcular
    // nada (mesmos registros já filtrados acima, apenas projetados).
    detalhes: {
      competenciasEmAlerta,
      recebimentosVencidos: recebimentosVencidos.map(r => ({ id: r.id, paciente: r.paciente || r.paciente_id, saldoReceber: toNum(r.saldo_receber), dataVencimento: r.data_vencimento })),
      pagamentosPendentes: pagamentosPendentes.map(p => ({ id: p.id, saldoPagar: toNum(p.saldo_pagar), status: p.status })),
      contratosVencendo,
    },
  };
}

function construirResumoExecutivo({ comercial, contratos, receita, margem, alertas }) {
  const destaques = [
    `${comercial.numeroPropostas} proposta(s) no período — taxa de conversão de ${(comercial.taxaConversao * 100).toFixed(1)}%.`,
    `${contratos.contratosAtivos} contrato(s) ativo(s), ${contratos.novosContratos} novo(s) no período.`,
    `Receita recebida: R$ ${toNum(receita.recebida).toFixed(2)} (prevista: R$ ${toNum(receita.prevista).toFixed(2)}).`,
    `Margem operacional: R$ ${toNum(margem.operacional).toFixed(2)}.`,
  ];
  if (alertas.length > 0) destaques.push(`${alertas.length} alerta(s) exigindo atenção.`);
  return {
    texto: destaques.join(' '),
    destaques,
  };
}

/**
 * Agrega todos os dados brutos + filtros no payload final do Dashboard
 * Executivo. Único ponto de composição — chamado por `dashboardEngine/index.js`.
 *
 * @param {object} dadosBrutos — { propostas, contratos, competencias, recebimentos, pagamentos, despesas, adiantamentos, leads }
 * @param {object} filtrosEntrada
 */
export function agregarDashboard(dadosBrutos = {}, filtrosEntrada = {}) {
  const {
    propostas = [], contratos = [], competencias = [],
    recebimentos = [], pagamentos = [], despesas = [], adiantamentos = [],
    leads = [],
  } = dadosBrutos;

  const padrao = periodoPadrao();
  const filtros = normalizarFiltros({
    dataInicio: filtrosEntrada.dataInicio || padrao.dataInicio,
    dataFim: filtrosEntrada.dataFim || padrao.dataFim,
    ...filtrosEntrada,
  });

  // ── Filtragem (seleção sobre dados já oficiais — nunca recálculo) ────────
  const propostasEscopo = filtrarPropostas(propostas, filtros);
  const contratosEscopo = filtrarContratos(contratos, filtros);
  const contratosNovosEscopo = filtrarContratosNovos(contratos, filtros);
  const contratosSaidasEscopo = filtrarContratosSaidasNoPeriodo(contratos, filtros);
  const competenciasEscopo = filtrarCompetencias(competencias, filtros);
  // Sem recorte de período — ver JSDoc de `filtrarCompetenciasParaAlertas`.
  const competenciasParaAlertas = filtrarCompetenciasParaAlertas(competencias, filtros);
  const recebimentosEscopo = filtrarRecebimentos(recebimentos, filtros);
  const pagamentosEscopo = filtrarPagamentos(pagamentos, filtros);
  const despesasEscopo = filtrarDespesas(despesas, filtros);
  const adiantamentosEscopo = filtrarAdiantamentos(adiantamentos, filtros);
  // Leads (EPIC-CRM-001) — ver JSDoc de `filtrarLeads`/`filtrarLeadsNovos` em filters.js.
  const leadsEscopo = filtrarLeads(leads, filtros);
  const leadsNovosEscopo = filtrarLeadsNovos(leads, filtros);

  const idsCompetenciasFechadas = new Set(
    competencias.filter(c => c.status === ESTADOS_COMPETENCIA.FECHADA).map(c => c.id)
  );

  // ── KPIs ──────────────────────────────────────────────────────────────────
  const comercial = indicadoresComercial(propostasEscopo);
  const contratosKpi = indicadoresContratos(contratosEscopo, contratosNovosEscopo, contratosSaidasEscopo);
  const competenciasKpi = indicadoresCompetencias(competenciasEscopo);
  const receita = indicadoresReceita(recebimentosEscopo, idsCompetenciasFechadas);
  const pagamento = indicadoresPagamento(pagamentosEscopo, despesasEscopo, adiantamentosEscopo);
  const margem = indicadoresMargem({
    receitaRecebida: receita.recebida,
    valorPago: pagamento.valorPago,
    despesas: pagamento.despesas,
    adiantamentos: pagamento.adiantamentos,
  });
  const leadsKpi = indicadoresLeads(leadsEscopo, leadsNovosEscopo);
  // GL-003 — higiene de cadastro consome o funil ATUAL (leadsEscopo, mesma
  // base de serieLeadsPorOrigem/PorResponsavel), não os "novos do período".
  const higieneLeads = indicadoresHigieneLeads(leadsEscopo);

  // ── Gráficos (séries mensais) ─────────────────────────────────────────────
  const buckets = gerarBucketsMensais(filtros.dataInicio, filtros.dataFim);
  const fluxoCaixa = serieFluxoCaixaPorMes(recebimentosEscopo, pagamentosEscopo, adiantamentosEscopo, despesasEscopo, buckets);
  const graficos = {
    receitaPorMes: serieReceitaPorMes(recebimentosEscopo, buckets),
    receitaRealizadaPorMes: serieReceitaRealizadaPorMes(recebimentosEscopo, buckets, idsCompetenciasFechadas),
    pagamentoPorMes: seriePagamentoPorMes(pagamentosEscopo, buckets),
    fluxoCaixa: fluxoCaixa.mensal,
    fluxoCaixaAcumulado: fluxoCaixa.acumulado,
    margemPorMes: serieMargemPorMes(recebimentosEscopo, pagamentosEscopo, despesasEscopo, adiantamentosEscopo, buckets),
    novosContratosPorMes: serieNovosContratosPorMes(contratosEscopo, buckets),
    conversaoPropostas: serieConversaoPropostas(propostasEscopo),
    competenciasPorStatus: serieCompetenciasPorStatus(competenciasEscopo),
    leadsPorOrigem: serieLeadsPorOrigem(leadsEscopo),
    leadsPorResponsavel: serieLeadsPorResponsavel(leadsEscopo),
    leadsPipeline: serieLeadsPipeline(leadsEscopo),
  };

  // ── Alertas ───────────────────────────────────────────────────────────────
  // "Contratos vencendo" não é recortado pelo período selecionado (data de
  // vencimento futura é sempre relevante independente do filtro de período
  // aplicado aos demais KPIs) — apenas por centro de custo/status, já
  // aplicados em `contratosEscopo`.
  const { alertas, detalhes } = construirAlertas({
    competenciasEscopo: competenciasParaAlertas, recebimentosEscopo, pagamentosEscopo, contratosEscopo,
    margem, fluxoCaixaMensal: fluxoCaixa.mensal,
  });

  // ── Resumo executivo ──────────────────────────────────────────────────────
  const resumoExecutivo = construirResumoExecutivo({ comercial, contratos: contratosKpi, receita, margem, alertas });

  return {
    periodo: { dataInicio: filtros.dataInicio, dataFim: filtros.dataFim },
    filtrosAplicados: filtros,
    comercial,
    contratos: contratosKpi,
    competencias: competenciasKpi,
    receita,
    pagamento,
    margem,
    leads: leadsKpi,
    higieneLeads,
    fluxoCaixa: { mensal: fluxoCaixa.mensal, acumulado: fluxoCaixa.acumulado },
    graficos,
    alertas,
    detalhes,
    resumoExecutivo,
  };
}
