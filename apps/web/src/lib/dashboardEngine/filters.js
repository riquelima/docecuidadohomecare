/**
 * dashboardEngine/filters.js
 * EPIC-DASH-001 — normalização e aplicação de filtros do Dashboard Executivo.
 *
 * Módulo PURO — zero IO. Recebe arrays JÁ BUSCADOS (pelo dashboardService,
 * em lote, uma única vez por coleção) e filtra em memória por
 * Período/Centro de Custo/Paciente/Contrato/Competência/Status/Origem.
 * Filtrar (selecionar um subconjunto de registros já lidos) não é "recalcular
 * valor" nem "regra de negócio" — é apenas seleção, sempre sobre dados já
 * oficiais e persistidos.
 */

import { toNum } from './errorCodes.js';

/** Filtros aceitos pelo Dashboard Executivo — vocabulário oficial. */
export const FILTROS_PADRAO = Object.freeze({
  dataInicio: null,
  dataFim: null,
  centroCustoId: null,
  pacienteId: null,
  contratoId: null,
  competenciaId: null,
  status: null,
  origem: null,
});

/** Normaliza a entrada de filtros do caller, preenchendo defaults ausentes. */
export function normalizarFiltros(filtros = {}) {
  return { ...FILTROS_PADRAO, ...filtros };
}

/** Converte uma data (string 'YYYY-MM-DD' ou Date) para meio-dia local — evita
 *  off-by-one por fuso horário, mesma convenção já usada em
 *  `pricingEngine/calculator.js`/`escalaShared.faturamentoDiarioPaciente`. */
function paraData(valor) {
  if (!valor) return null;
  const d = valor instanceof Date ? valor : new Date(`${String(valor).slice(0, 10)}T12:00:00`);
  return isNaN(d.getTime()) ? null : d;
}

/** Verifica se uma data (string ISO/campo autodate) cai dentro de [dataInicio, dataFim]. */
export function dentroDoPeriodo(dataCampo, dataInicio, dataFim) {
  if (!dataCampo) return false;
  const d = paraData(dataCampo);
  if (!d) return false;
  const ini = paraData(dataInicio);
  const fim = paraData(dataFim);
  if (ini && d < ini) return false;
  if (fim && d > fim) return false;
  return true;
}

/** Predicado genérico: compara um campo do registro com o filtro (ignora se filtro vazio). */
const igual = (valorRegistro, valorFiltro) => (valorFiltro == null || valorFiltro === '') || valorRegistro === valorFiltro;

/**
 * Filtro de Paciente: a coleção `pacientes` não está na lista de fontes
 * permitidas ao Dashboard Executivo (ver EPIC-DASH-001 "CONSULTAR APENAS") —
 * por isso o filtro compara diretamente contra o que já existe nos registros
 * oficiais já buscados: `paciente_id` (relation, quando presente) OU o nome
 * livre `paciente` (texto, já gravado na proposta) por correspondência
 * parcial case-insensitive. Nunca resolve nome↔id consultando outra coleção.
 */
function correspondePaciente(registro, filtroPaciente) {
  if (filtroPaciente == null || filtroPaciente === '') return true;
  if (registro.paciente_id && registro.paciente_id === filtroPaciente) return true;
  if (registro.paciente && String(registro.paciente).toLowerCase().includes(String(filtroPaciente).toLowerCase())) return true;
  return false;
}

// ─── Filtros por domínio — cada função conhece os nomes de campo da própria
// coleção (evita um "mapa de campos" genérico frágil). ──────────────────────

export function filtrarPropostas(propostas = [], f) {
  return propostas.filter(p =>
    dentroDoPeriodo(p.data_emissao, f.dataInicio, f.dataFim) &&
    correspondePaciente(p, f.pacienteId) &&
    igual(p.contrato_id, f.contratoId) &&
    igual(p.status, f.status) &&
    igual(p.origem, f.origem)
  );
}

export function filtrarContratos(contratos = [], f) {
  return contratos.filter(c =>
    igual(c.centro_custo_id, f.centroCustoId) &&
    igual(c.id, f.contratoId) &&
    igual(c.status, f.status)
  );
}

/** Contratos "novos" no período — vigencia_inicio dentro da janela filtrada. */
export function filtrarContratosNovos(contratos = [], f) {
  return contratos.filter(c => dentroDoPeriodo(c.vigencia_inicio, f.dataInicio, f.dataFim));
}

/**
 * Contratos "saídas" no período — GL-003 (Carteira: Ativos/Entradas/Saídas,
 * handoff `SALUTIS_DASHBOARDS_HANDOFF.md` §1). Mesmo padrão de
 * `filtrarContratosNovos` (que usa `vigencia_inicio`), espelhado para
 * `vigencia_fim` + `status === 'encerrado'` — não existe campo separado de
 * "data de encerramento efetivo" (confirmado por auditoria; `vigencia_fim` é
 * o único campo de data de fim disponível, já usado no alerta de contratos
 * vencendo em `aggregator.js`). Não é uma regra financeira nova, apenas mais
 * uma seleção sobre campos já persistidos.
 */
export function filtrarContratosSaidasNoPeriodo(contratos = [], f) {
  return contratos.filter(c => c.status === 'encerrado' && dentroDoPeriodo(c.vigencia_fim, f.dataInicio, f.dataFim));
}

export function filtrarCompetencias(competencias = [], f) {
  return competencias.filter(c =>
    dentroDoPeriodo(c.data_inicio, f.dataInicio, f.dataFim) &&
    igual(c.centro_custo_id, f.centroCustoId) &&
    igual(c.id, f.competenciaId) &&
    igual(c.status, f.status)
  );
}

/**
 * Competências para fins de ALERTA ("aberta há muitos dias", "reaberta") —
 * propositalmente SEM o recorte de período: uma competência aberta há muito
 * tempo é justamente aquela cujo `data_inicio` é ANTIGO (fora do período
 * recente selecionado) — recortar por período esconderia exatamente o caso
 * que o alerta deve sinalizar. Aplica apenas Centro de Custo/Competência/
 * Status (dimensões que fazem sentido restringir mesmo para alertas).
 */
export function filtrarCompetenciasParaAlertas(competencias = [], f) {
  return competencias.filter(c =>
    igual(c.centro_custo_id, f.centroCustoId) &&
    igual(c.id, f.competenciaId) &&
    igual(c.status, f.status)
  );
}

export function filtrarRecebimentos(recebimentos = [], f) {
  return recebimentos.filter(r =>
    dentroDoPeriodo(r.data_criacao, f.dataInicio, f.dataFim) &&
    correspondePaciente(r, f.pacienteId) &&
    igual(r.contrato_id, f.contratoId) &&
    igual(r.competencia_id, f.competenciaId) &&
    igual(r.status, f.status) &&
    igual(r.origem_geracao, f.origem)
  );
}

export function filtrarPagamentos(pagamentos = [], f) {
  return pagamentos.filter(p =>
    dentroDoPeriodo(p.data_criacao, f.dataInicio, f.dataFim) &&
    igual(p.competencia_id, f.competenciaId) &&
    igual(p.status, f.status) &&
    igual(p.origem_geracao, f.origem)
  );
}

export function filtrarDespesas(despesas = [], f) {
  return despesas.filter(d => dentroDoPeriodo(d.data, f.dataInicio, f.dataFim));
}

export function filtrarAdiantamentos(adiantamentos = [], f) {
  return adiantamentos.filter(a => dentroDoPeriodo(a.data, f.dataInicio, f.dataFim));
}

/**
 * Leads (EPIC-CRM-001) — mesma dualidade já usada em Contratos:
 * `filtrarLeads` = "estado atual" do funil (SEM recorte de período — filtra
 * apenas Origem/Status já aplicados via `f`), usado para Pipeline/por
 * Origem/por Responsável (uma visão de "como está o funil agora", análogo a
 * `filtrarContratos`/`contratosAtivos`). `filtrarLeadsNovos` = leads que
 * ENTRARAM no funil dentro do período selecionado (`data_primeiro_contato`,
 * com fallback em `created` quando ausente) — usado para Ganhos/Perdidos/
 * Taxa de Conversão/Tempo Médio (análogo a `filtrarContratosNovos`).
 */
export function filtrarLeads(leads = [], f) {
  return leads.filter(l => igual(l.origem, f.origem) && igual(l.status, f.status));
}

export function filtrarLeadsNovos(leads = [], f) {
  return leads.filter(l => dentroDoPeriodo(l.data_primeiro_contato || l.created, f.dataInicio, f.dataFim));
}

/** Soma um campo numérico de uma lista de registros — helper comum aos indicadores. */
export const somaCampo = (registros = [], campo) => registros.reduce((s, r) => s + toNum(r?.[campo]), 0);
