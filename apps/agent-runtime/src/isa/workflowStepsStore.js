// workflowStepsStore.js — Missao 030 (Operational State Foundation,
// RT-001/enunciado secao 7/8). Borda de I/O PURA sobre
// `pb.collection('workflow_steps')` (migration 236) — UPSERT por
// (`workflow_id`, `step_id`), nunca append-only (ao contrario de
// `agent_audit`): um step re-tentado reescreve o MESMO registro,
// garantido pelo indice UNICO da migration 236.
export const COLLECTION_WORKFLOW_STEPS = 'workflow_steps';

function escaparAspas(valor) {
  return String(valor).replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

async function buscarStep(pb, workflowId, stepId) {
  try {
    return await pb.collection(COLLECTION_WORKFLOW_STEPS).getFirstListItem(
      `workflow_id = "${escaparAspas(workflowId)}" && step_id = "${escaparAspas(stepId)}"`
    );
  } catch (erro) {
    if (erro && erro.status === 404) return null;
    throw erro;
  }
}

/**
 * Upsert de UM step. `dados`: { workflowId, stepId, agentId, tool, status,
 * businessOutcome, correlationId, resultMetadata, error, attemptCount,
 * startedAt, finishedAt }. Nunca lanca por corrida de create duplicado —
 * se dois chamadores tentarem criar o MESMO (workflowId, stepId) ao mesmo
 * tempo, o perdedor cai no catch e faz update em cima do vencedor (mesmo
 * resultado final, nenhum dado perdido, nenhuma linha duplicada).
 */
export async function upsertWorkflowStep(pb, dados) {
  const payload = {
    workflow_id: dados.workflowId,
    step_id: dados.stepId,
    agent_id: dados.agentId,
    tool: dados.tool ?? null,
    status: dados.status,
    business_outcome: dados.businessOutcome ?? null,
    correlation_id: dados.correlationId ?? null,
    result_metadata: dados.resultMetadata ?? null,
    error: dados.error ?? null,
    attempt_count: dados.attemptCount ?? null,
    started_at: dados.startedAt ?? null,
    finished_at: dados.finishedAt ?? null,
  };

  const existente = await buscarStep(pb, dados.workflowId, dados.stepId);
  if (existente) {
    return pb.collection(COLLECTION_WORKFLOW_STEPS).update(existente.id, payload);
  }
  try {
    return await pb.collection(COLLECTION_WORKFLOW_STEPS).create(payload);
  } catch (erro) {
    const violacaoUnicidade = erro && erro.status === 400;
    if (!violacaoUnicidade) throw erro;
    const ganhador = await buscarStep(pb, dados.workflowId, dados.stepId);
    if (!ganhador) throw erro;
    return pb.collection(COLLECTION_WORKFLOW_STEPS).update(ganhador.id, payload);
  }
}

/** Todos os steps persistidos de UM workflow (para recovery/inspecao). */
export async function listarWorkflowStepsPersistidos(pb, workflowId) {
  return pb.collection(COLLECTION_WORKFLOW_STEPS).getFullList({
    filter: `workflow_id = "${escaparAspas(workflowId)}"`,
  });
}
