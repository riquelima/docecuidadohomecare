/**
 * workflowEngine/index.js
 * Ponto de entrada público do WorkflowEngine.
 *
 * Exporta:
 *   wfe        — instância singleton do motor (API principal)
 *   WORKFLOW_IDS — constantes de ID dos workflows
 *   WF_ERROR_CODES / WF_WARNING_CODES / WF_STATUS — enums de diagnóstico
 *   resultadoSucesso / resultadoErro — helpers de resposta estruturada
 *
 * Uso:
 *   import { wfe, WORKFLOW_IDS } from '@/lib/workflowEngine';
 *   const res = await wfe.executar(WORKFLOW_IDS.IMPLANTACAO_PACIENTE, dados);
 *   if (res.ok) { ... } else { console.error(res.erro); }
 */

import { WORKFLOW_IDS, WORKFLOW_REGISTRY, getWorkflowInfo, workflowExiste } from './workflowRegistry.js';
import { getEtapas, getEtapa, WORKFLOW_DEFINITIONS } from './workflowDefinitions.js';
import { criarContexto, validarContexto, snapshotContexto } from './workflowContext.js';
import { validarPreExecucao } from './workflowValidator.js';
import { listarRuns, limparHistorico, getHistoricoRun } from './workflowHistory.js';
import { registrarConsumidoresWE, WF_EVENTOS } from './workflowEvents.js';
import {
  executarWorkflow,
  executarPasso,
  statusRun,
  explicar,
  explicarDefinicaoWorkflow,
  simular,
} from './workflowExecutor.js';
import {
  resultadoSucesso,
  resultadoErro,
  resultadoAviso,
  WF_ERROR_CODES,
  WF_WARNING_CODES,
  WF_STATUS,
} from './errorCodes.js';
import { logDebug, logAviso } from './workflowLogger.js';

// ─── WorkflowEngine singleton ─────────────────────────────────────────────────

/**
 * Singleton do WorkflowEngine.
 * Todos os métodos são fail-open (nunca lançam exceção).
 */
const wfe = Object.freeze({

  // ── Execução ────────────────────────────────────────────────────────────────

  /**
   * Executa um workflow.
   * @param {string} workflowId - Use WORKFLOW_IDS.*
   * @param {object} dados - Dados de entrada do workflow
   * @param {object} [opcoes] - { usuario, simulacao }
   * @returns {Promise<{ok, dados, erro}>}
   */
  async executar(workflowId, dados = {}, opcoes = {}) {
    return executarWorkflow(workflowId, dados, opcoes);
  },

  /** Alias de executar() */
  async executarWorkflow(workflowId, dados = {}, opcoes = {}) {
    return executarWorkflow(workflowId, dados, opcoes);
  },

  /**
   * Executa uma única etapa (reprocessamento ou debug).
   */
  async executarPasso(workflowId, etapaId, ctx) {
    return executarPasso(workflowId, etapaId, ctx);
  },

  /**
   * Simula um workflow sem gravar no banco nem publicar eventos.
   * ctx.simulacao será forçado para true.
   */
  async simular(workflowId, dados = {}, opcoes = {}) {
    return simular(workflowId, dados, opcoes);
  },

  // ── Consulta ─────────────────────────────────────────────────────────────────

  /**
   * Retorna status e resumo de um run executado.
   */
  status(workflowRunId) {
    return statusRun(workflowRunId);
  },

  /**
   * Explica um run executado (cadeia passo a passo).
   */
  explicar(workflowRunId) {
    return explicar(workflowRunId);
  },

  /**
   * Explica o que um workflow fará antes de executá-lo.
   */
  explicarDefinicao(workflowId, ctx = {}) {
    return explicarDefinicaoWorkflow(workflowId, ctx);
  },

  /**
   * Retorna o histórico de etapas de um run.
   */
  historico(workflowRunId) {
    return resultadoSucesso(getHistoricoRun(workflowRunId));
  },

  /**
   * Lista todos os runs em memória.
   */
  listarRuns() {
    return resultadoSucesso(listarRuns());
  },

  /**
   * Limpa histórico em memória (testes / reinicialização).
   */
  limparHistorico() {
    limparHistorico();
    logDebug('WFE', 'Histórico em memória limpo');
  },

  // ── Registry / Definições ────────────────────────────────────────────────────

  /**
   * Retorna informações sobre um workflow.
   */
  infoWorkflow(workflowId) {
    const info = getWorkflowInfo(workflowId);
    if (!info) return resultadoErro(WF_ERROR_CODES.WFE001, `Workflow "${workflowId}" não encontrado`);
    return resultadoSucesso(info);
  },

  /**
   * Lista todos os workflows registrados.
   */
  listarWorkflows() {
    return resultadoSucesso(Object.values(WORKFLOW_REGISTRY));
  },

  /**
   * Retorna as etapas declaradas de um workflow.
   */
  etapas(workflowId) {
    const etapas = getEtapas(workflowId);
    if (!etapas) return resultadoErro(WF_ERROR_CODES.WFE001, `Workflow "${workflowId}" não encontrado`);
    return resultadoSucesso(etapas);
  },

  /**
   * Verifica se um workflowId existe.
   */
  existe(workflowId) {
    return workflowExiste(workflowId);
  },

  // ── Validação ────────────────────────────────────────────────────────────────

  /**
   * Valida pré-condições de execução sem executar.
   */
  validar(workflowId, ctx) {
    return validarPreExecucao(workflowId, ctx);
  },

  /**
   * Cria um contexto de execução.
   */
  criarContexto(workflowId, dados, opcoes) {
    const info = getWorkflowInfo(workflowId);
    return criarContexto(workflowId, info?.nome || workflowId, dados, opcoes || {});
  },

  /**
   * Snapshot do contexto (sem campos internos).
   */
  snapshot(ctx) {
    return snapshotContexto(ctx);
  },

  // ── Inicialização ─────────────────────────────────────────────────────────────

  /**
   * Registra consumidores de Domain Events.
   * Chamar uma vez na inicialização da aplicação (App.jsx).
   */
  async registrarConsumidores() {
    try {
      await registrarConsumidoresWE();
      logDebug('WFE-init', 'Consumidores de Domain Events registrados');
    } catch (e) {
      logAviso('WFE-init', 'WorkflowEngine', `Falha ao registrar consumidores: ${e.message}`);
    }
  },
});

// ─── Re-exports públicos ──────────────────────────────────────────────────────

export {
  wfe,
  WORKFLOW_IDS,
  WF_ERROR_CODES,
  WF_WARNING_CODES,
  WF_STATUS,
  WF_EVENTOS,
  resultadoSucesso,
  resultadoErro,
  resultadoAviso,
  WORKFLOW_REGISTRY,
  WORKFLOW_DEFINITIONS,
};

export default wfe;
