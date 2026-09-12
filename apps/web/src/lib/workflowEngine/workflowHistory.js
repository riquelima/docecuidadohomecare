/**
 * workflowEngine/workflowHistory.js
 * Importa de: errorCodes.js, workflowLogger.js
 *
 * Registro de histórico de execução de workflows.
 * Armazena em memória (Map) e prepara estrutura para auditoria futura via PocketBase.
 *
 * Cada entrada de histórico:
 * {
 *   id, workflowRunId, workflowId, workflowNome,
 *   etapaId, etapaNome, motor,
 *   status, duracao, resultado, erro,
 *   usuario, timestamp,
 *   simulacao,
 * }
 */

import { resultadoSucesso, resultadoErro, WF_ERROR_CODES, WF_STATUS } from './errorCodes.js';
import { logDebug, logAviso } from './workflowLogger.js';

// ─── Store em memória ─────────────────────────────────────────────────────────

/** Map<workflowRunId, EntradaHistorico[]> */
const _historico = new Map();

/** Map<workflowRunId, WorkflowRun> — rastreamento do run completo */
const _runs = new Map();

// ─── Geradores de ID ──────────────────────────────────────────────────────────

function _gerarEntradaId() {
  return `wfh_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
}

// ─── Run de workflow ──────────────────────────────────────────────────────────

/**
 * Inicia rastreamento de um novo run.
 */
export function iniciarRun(ctx) {
  const run = {
    workflowRunId:  ctx.workflowRunId,
    workflowId:     ctx.workflowId,
    workflowNome:   ctx.workflowNome,
    status:         WF_STATUS.EM_EXECUCAO,
    simulacao:      ctx.simulacao,
    usuario:        ctx.usuario,
    timestampInicio: ctx.timestamp,
    timestampFim:   null,
    duracao:        null,
    etapas:         [],
    erros:          [],
  };
  _runs.set(ctx.workflowRunId, run);
  _historico.set(ctx.workflowRunId, []);
  logDebug(ctx.workflowRunId, `Run iniciado: ${ctx.workflowNome}`);
  return run;
}

/**
 * Finaliza um run com status e duração.
 */
export function finalizarRun(workflowRunId, status, duracao, erro = null) {
  const run = _runs.get(workflowRunId);
  if (!run) return;
  run.status         = status;
  run.timestampFim   = new Date().toISOString();
  run.duracao        = duracao;
  if (erro) run.erros.push(erro);
}

/**
 * Retorna o run completo por ID.
 */
export function getRun(workflowRunId) {
  return _runs.get(workflowRunId) || null;
}

// ─── Entradas de etapa ────────────────────────────────────────────────────────

/**
 * Registra início de uma etapa no histórico.
 * @returns {string} entradaId — para atualizar depois
 */
export function registrarInicioEtapa(ctx, etapa) {
  const entrada = {
    id:             _gerarEntradaId(),
    workflowRunId:  ctx.workflowRunId,
    workflowId:     ctx.workflowId,
    workflowNome:   ctx.workflowNome,
    etapaId:        etapa.id,
    etapaNome:      etapa.nome,
    motor:          etapa.motor || 'nenhum',
    status:         WF_STATUS.EM_EXECUCAO,
    duracao:        null,
    resultado:      null,
    erro:           null,
    usuario:        ctx.usuario,
    timestamp:      new Date().toISOString(),
    simulacao:      ctx.simulacao,
  };

  const lista = _historico.get(ctx.workflowRunId) || [];
  lista.push(entrada);
  _historico.set(ctx.workflowRunId, lista);

  // Atualiza run
  const run = _runs.get(ctx.workflowRunId);
  if (run) run.etapas.push(etapa.id);

  return entrada.id;
}

/**
 * Atualiza uma entrada de etapa com o resultado.
 */
export function registrarFimEtapa(ctx, entradaId, status, duracao, resultado, erro = null) {
  const lista = _historico.get(ctx.workflowRunId);
  if (!lista) return;

  const entrada = lista.find(e => e.id === entradaId);
  if (!entrada) return;

  entrada.status   = status;
  entrada.duracao  = duracao;
  entrada.resultado = resultado ? JSON.stringify(resultado).slice(0, 500) : null;
  entrada.erro     = erro ? String(erro).slice(0, 500) : null;
}

// ─── Leitura ──────────────────────────────────────────────────────────────────

/**
 * Retorna todas as entradas de um run.
 */
export function getHistoricoRun(workflowRunId) {
  return _historico.get(workflowRunId) || [];
}

/**
 * Retorna resumo de um run (para explainability).
 */
export function getResumoRun(workflowRunId) {
  const run  = _runs.get(workflowRunId);
  const hist = _historico.get(workflowRunId) || [];

  if (!run) return resultadoErro(WF_ERROR_CODES.WFE060, `Run "${workflowRunId}" não encontrado`);

  return resultadoSucesso({
    workflowRunId:   run.workflowRunId,
    workflowId:      run.workflowId,
    workflowNome:    run.workflowNome,
    status:          run.status,
    simulacao:       run.simulacao,
    usuario:         run.usuario,
    inicio:          run.timestampInicio,
    fim:             run.timestampFim,
    duracao:         run.duracao,
    totalEtapas:     hist.length,
    etapasOk:        hist.filter(e => e.status === WF_STATUS.CONCLUIDO).length,
    etapasIgnoradas: hist.filter(e => e.status === 'ignorada').length,
    etapasErro:      hist.filter(e => e.status === WF_STATUS.ERRO).length,
    erros:           run.erros,
    entradas:        hist,
  });
}

/**
 * Lista todos os runs em memória (para debug/auditoria).
 */
export function listarRuns() {
  return Array.from(_runs.values());
}

/**
 * Limpa o histórico em memória (útil em testes).
 */
export function limparHistorico() {
  _historico.clear();
  _runs.clear();
}

// ─── Estrutura para persistência futura ──────────────────────────────────────
/**
 * Exporta uma entrada no formato preparado para gravar no PocketBase.
 * Campo: collection 'workflow_historico' (migration futura).
 *
 * Schema previsto:
 *   workflow_run_id, workflow_id, workflow_nome,
 *   etapa_id, etapa_nome, motor,
 *   status, duracao_ms, resultado_resumo, erro,
 *   usuario, simulacao, created
 */
export function toPayloadPocketBase(entrada) {
  return {
    workflow_run_id:   entrada.workflowRunId,
    workflow_id:       entrada.workflowId,
    workflow_nome:     entrada.workflowNome,
    etapa_id:          entrada.etapaId,
    etapa_nome:        entrada.etapaNome,
    motor:             entrada.motor,
    status:            entrada.status,
    duracao_ms:        entrada.duracao,
    resultado_resumo:  entrada.resultado,
    erro:              entrada.erro,
    usuario:           entrada.usuario,
    simulacao:         entrada.simulacao,
  };
}
