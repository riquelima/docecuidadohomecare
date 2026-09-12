// workflowExecutionStore.js — Missao 030 (Operational State Foundation,
// RT-001/enunciado secao 7/8). Borda de I/O PURA sobre
// `pb.collection('workflow_execution')` (migration 235) — UM registro por
// `workflow_id` (indice UNICO), criado no INICIO da execucao e atualizado
// no FIM. Nunca decide nada de negocio — so traduz operacoes de ciclo de
// vida em chamadas `pb.collection(...)`, mesmo padrao de
// `isaSessionStore.js`/`workflowStepsStore.js`.
export const COLLECTION_WORKFLOW_EXECUTION = 'workflow_execution';

function escaparAspas(valor) {
  return String(valor).replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

/**
 * Registra o INICIO de uma execucao (`status: 'RUNNING'`). Idempotente por
 * `workflow_id` — se ja existir (ex.: retomada apos recovery reusando o
 * MESMO workflowId), atualiza em vez de tentar criar de novo (nunca
 * lanca por violacao de unicidade num cenario de retomada legitima).
 */
export async function iniciarExecucao(pb, { workflowId, missionId, correlationId, inputInicial, actorId }) {
  const agora = new Date().toISOString();
  const existente = await obterExecucao(pb, workflowId);
  if (existente) {
    return pb.collection(COLLECTION_WORKFLOW_EXECUTION).update(existente.id, {
      status: 'RUNNING', updated_at: agora, cancelamento_solicitado: false,
    });
  }
  return pb.collection(COLLECTION_WORKFLOW_EXECUTION).create({
    workflow_id: workflowId,
    mission_id: missionId,
    correlation_id: correlationId,
    status: 'RUNNING',
    input_inicial: inputInicial ?? null,
    actor_id: actorId ?? null,
    cancelamento_solicitado: false,
    started_at: agora,
    updated_at: agora,
  });
}

/** Registra o FIM de uma execucao (status terminal: COMPLETED/FAILED/PARTIAL/CANCELLED). */
export async function finalizarExecucao(pb, workflowId, { status, businessOutcome, error } = {}) {
  const existente = await obterExecucao(pb, workflowId);
  const agora = new Date().toISOString();
  if (!existente) {
    // Nunca deveria acontecer em uso normal (iniciarExecucao sempre roda
    // antes) — fail-closed silencioso aqui seria pior que um create
    // defensivo, entao registra o que sabe.
    return pb.collection(COLLECTION_WORKFLOW_EXECUTION).create({
      workflow_id: workflowId, mission_id: 'DESCONHECIDO', correlation_id: 'DESCONHECIDO',
      status, business_outcome: businessOutcome ?? null, started_at: agora, updated_at: agora,
      finished_at: agora, error: error ?? null,
    });
  }
  return pb.collection(COLLECTION_WORKFLOW_EXECUTION).update(existente.id, {
    status, business_outcome: businessOutcome ?? null, updated_at: agora, finished_at: agora, error: error ?? null,
  });
}

export async function obterExecucao(pb, workflowId) {
  try {
    return await pb.collection(COLLECTION_WORKFLOW_EXECUTION).getFirstListItem(`workflow_id = "${escaparAspas(workflowId)}"`);
  } catch (erro) {
    if (erro && erro.status === 404) return null;
    throw erro;
  }
}

/** Todas as execucoes presas em RUNNING — sinal de que o processo morreu no meio (RUNTIME-RECOVERY.md). */
export async function listarExecucoesEmAndamento(pb) {
  return pb.collection(COLLECTION_WORKFLOW_EXECUTION).getFullList({ filter: `status = "RUNNING"` });
}
