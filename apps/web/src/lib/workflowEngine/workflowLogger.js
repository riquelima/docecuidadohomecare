/**
 * workflowEngine/workflowLogger.js
 * LEAF NODE — importa apenas de errorCodes.js
 *
 * Logger centralizado do WorkflowEngine.
 * Padrão: [WorkflowEngine] | Workflow | Etapa | Motor | Tempo | Resultado | Timestamp
 */

import { WF_STATUS } from './errorCodes.js';

// ─── Configuração ─────────────────────────────────────────────────────────────

const PREFIX = '[WorkflowEngine]';
const IS_DEV = typeof process !== 'undefined'
  ? process.env?.NODE_ENV === 'development'
  : import.meta?.env?.DEV === true;

// ─── Formatadores ─────────────────────────────────────────────────────────────

function ts() {
  return new Date().toISOString();
}

function fmt(workflowId, workflowNome, etapa, motor, durMs, resultado, extra = {}) {
  const durStr = durMs !== null && durMs !== undefined ? `${durMs}ms` : '—';
  return {
    prefix:     PREFIX,
    timestamp:  ts(),
    workflowId: workflowId || '—',
    workflow:   workflowNome || '—',
    etapa:      etapa || '—',
    motor:      motor || '—',
    duracao:    durStr,
    resultado:  resultado || '—',
    ...extra,
  };
}

// ─── API pública ──────────────────────────────────────────────────────────────

/**
 * Log de início de workflow.
 */
export function logInicio(workflowId, workflowNome, contexto = {}) {
  if (!IS_DEV) return;
  const entry = fmt(workflowId, workflowNome, 'inicio', '—', null, WF_STATUS.EM_EXECUCAO, { contexto });
  console.log(`${PREFIX} ▶ ${workflowNome} [${workflowId}] iniciado`, entry);
}

/**
 * Log de conclusão de workflow.
 */
export function logConclusao(workflowId, workflowNome, durMs, dados = {}) {
  if (!IS_DEV) return;
  const entry = fmt(workflowId, workflowNome, 'conclusao', '—', durMs, WF_STATUS.CONCLUIDO, dados);
  console.log(`${PREFIX} ✅ ${workflowNome} [${workflowId}] concluído em ${durMs}ms`, entry);
}

/**
 * Log de cancelamento.
 */
export function logCancelamento(workflowId, workflowNome, motivo) {
  if (!IS_DEV) return;
  const entry = fmt(workflowId, workflowNome, 'cancelamento', '—', null, WF_STATUS.CANCELADO, { motivo });
  console.warn(`${PREFIX} ⚠ ${workflowNome} [${workflowId}] cancelado: ${motivo}`, entry);
}

/**
 * Log de etapa iniciada.
 */
export function logEtapaInicio(workflowId, workflowNome, etapa, motor) {
  if (!IS_DEV) return;
  console.log(`${PREFIX}   → ${etapa} [motor: ${motor || 'nenhum'}]`);
}

/**
 * Log de etapa concluída com sucesso.
 */
export function logEtapaConcluida(workflowId, workflowNome, etapa, motor, durMs, dados = {}) {
  if (!IS_DEV) return;
  const entry = fmt(workflowId, workflowNome, etapa, motor, durMs, 'ok', dados);
  console.log(`${PREFIX}   ✓ ${etapa} (${durMs}ms)`, entry);
}

/**
 * Log de etapa ignorada (opcional não atendida).
 */
export function logEtapaIgnorada(workflowId, workflowNome, etapa, motivo) {
  if (!IS_DEV) return;
  console.log(`${PREFIX}   ⊘ ${etapa} ignorada: ${motivo}`);
}

/**
 * Log de erro em etapa.
 */
export function logEtapaErro(workflowId, workflowNome, etapa, motor, erro, contexto = {}) {
  // Erros sempre logados (não só em dev)
  const entry = fmt(workflowId, workflowNome, etapa, motor, null, 'erro', {
    erro: typeof erro === 'string' ? erro : erro?.message || String(erro),
    ...contexto,
  });
  console.error(`${PREFIX} ✗ ${workflowNome} [${workflowId}] falhou em "${etapa}":`, entry);
}

/**
 * Log de rollback.
 */
export function logRollback(workflowId, workflowNome, etapa, sucesso, detalhe) {
  const nivel = sucesso ? 'warn' : 'error';
  const icone = sucesso ? '↩' : '✗↩';
  console[nivel](`${PREFIX} ${icone} Rollback de "${etapa}" [${workflowNome}] ${sucesso ? 'ok' : 'FALHOU'}: ${detalhe || ''}`);
}

/**
 * Log de simulação.
 */
export function logSimulacao(workflowId, workflowNome, resultado) {
  if (!IS_DEV) return;
  console.log(`${PREFIX} 🔬 Simulação: ${workflowNome} [${workflowId}]`, resultado);
}

/**
 * Log de aviso genérico.
 */
export function logAviso(workflowId, workflowNome, mensagem, extra = {}) {
  if (!IS_DEV) return;
  console.warn(`${PREFIX} ⚠ ${workflowNome} [${workflowId}]: ${mensagem}`, extra);
}

/**
 * Log de debug (só DEV).
 */
export function logDebug(workflowId, mensagem, dados = {}) {
  if (!IS_DEV) return;
  console.log(`${PREFIX} 🔍 [${workflowId}] ${mensagem}`, dados);
}

// ─── Timer helper ─────────────────────────────────────────────────────────────

/**
 * Inicia timer e retorna função para parar + obter duração em ms.
 */
export function iniciarTimer() {
  const inicio = performance.now();
  return () => Math.round(performance.now() - inicio);
}
