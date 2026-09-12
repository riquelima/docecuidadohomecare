/**
 * dashboardEngine/index.js
 * EPIC-DASH-001 — Dashboard Executivo Oficial.
 *
 * ÚNICA fonte de verdade para os indicadores executivos do sistema. Consome
 * exclusivamente dados JÁ PERSISTIDOS (propostas, contratos, competências,
 * recebimentos_clientes, pagamentos_cuidadoras, despesas, adiantamentos) —
 * NUNCA recalcula, gera, apura, fecha, gera snapshot ou executa qualquer
 * operação financeira. Camada 100% de leitura/agregação.
 *
 * Módulo PURO — zero IO, zero PocketBase, zero React. Recebe os dados brutos
 * já buscados em lote (pelo `dashboardService`) e devolve o payload completo
 * (KPIs, gráficos, alertas, resumo executivo). Mesmo contrato de pureza de
 * `pricingEngine`, `comercialEngine`, `competenciaEngine`, `financialEngine`.
 *
 * Composição interna (mesma separação de responsabilidades dos demais engines):
 *   validator.js   → decide se os filtros são aceitáveis
 *   filters.js     → seleciona o subconjunto de registros já oficiais
 *   indicators.js  → fórmulas de contagem/soma/agrupamento dos indicadores
 *   aggregator.js  → orquestra filtros + indicadores + alertas + resumo
 *
 * Convenção de retorno: { ok:true, dados } | { ok:false, erro:{codigo,mensagem} }
 * — mesmo padrão de todo o projeto.
 */

import { resultadoSucesso, resultadoErro } from './errorCodes.js';
import { validarFiltros } from './validator.js';
import { agregarDashboard, periodoPadrao } from './aggregator.js';
import { FILTROS_PADRAO } from './filters.js';
import { LIMITE_DIAS_COMPETENCIA_ABERTA, LIMITE_DIAS_CONTRATO_VENCENDO } from './indicators.js';

/**
 * Gera o Dashboard Executivo completo a partir dos dados brutos já
 * buscados (uma única vez, em lote) e dos filtros selecionados pelo usuário.
 *
 * @param {{
 *   propostas: object[], contratos: object[], competencias: object[],
 *   recebimentos: object[], pagamentos: object[], despesas: object[],
 *   adiantamentos: object[],
 * }} dadosBrutos
 * @param {{
 *   dataInicio?: string, dataFim?: string, centroCustoId?: string,
 *   pacienteId?: string, contratoId?: string, competenciaId?: string,
 *   status?: string, origem?: string,
 * }} filtros
 * @returns {{ok:true, dados:object} | {ok:false, erro:{codigo:string, mensagem:string}}}
 */
export function gerarDashboardExecutivo(dadosBrutos = {}, filtros = {}) {
  if (!dadosBrutos || typeof dadosBrutos !== 'object') {
    return resultadoErro('DE003');
  }

  const validacao = validarFiltros(filtros);
  if (!validacao.valido) {
    const primeiro = validacao.problemas[0];
    return resultadoErro(primeiro.codigo, validacao.problemas.map(p => p.mensagem).join(' '));
  }

  const payload = agregarDashboard(dadosBrutos, filtros);
  return resultadoSucesso(payload);
}

export { FILTROS_PADRAO, LIMITE_DIAS_COMPETENCIA_ABERTA, LIMITE_DIAS_CONTRATO_VENCENDO, periodoPadrao };
