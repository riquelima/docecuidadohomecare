// isaWorkflowRecovery.js — Missao 030 (Operational State Foundation,
// RT-001/enunciado secao 8, RUNTIME-RECOVERY.md). Rotina de STARTUP que
// encontra execucoes presas em RUNNING (processo morreu no meio de um
// workflow) e as reinvoca com o MESMO workflowId/correlationId/missionId/
// inputInicial persistidos — reusando o suporte a `opts.workflowId`/
// `opts.correlationId` que `isaWorkflowEngine.js::executarWorkflow` ja tem
// desde a Missao 021 (ZERO mudanca no motor). A garantia de "nao
// reexecutar cegamente step ja concluido" vem gracas ao
// IdempotencyStore persistido (Missao 030) — um step COMPLETED antes do
// crash retorna cache-hit na retomada, nunca chamando a tool de novo.
//
// Falha ao recuperar UM workflow nunca impede a recuperacao dos demais
// (isolamento por linha — mesma disciplina de best-effort usada em todo
// o restante da Missao 030: audit, idempotencia, etc.).
import { listarExecucoesEmAndamento } from './workflowExecutionStore.js';

/**
 * @param {{ pb: object, executarWorkflowFn: (missionId: string, input: object, opts: { workflowId: string, correlationId: string }) => Promise<any> }} args
 * @returns {Promise<Array<{ workflowId: string, recuperado: boolean, statusFinal?: string, erro?: string }>>}
 */
export async function recuperarExecucoesPendentes({ pb, executarWorkflowFn }) {
  const pendentes = await listarExecucoesEmAndamento(pb);
  const resultados = [];
  for (const execucao of pendentes) {
    try {
      const resultado = await executarWorkflowFn(execucao.mission_id, execucao.input_inicial || {}, {
        workflowId: execucao.workflow_id,
        correlationId: execucao.correlation_id,
      });
      resultados.push({ workflowId: execucao.workflow_id, recuperado: true, statusFinal: resultado.status });
    } catch (erro) {
      resultados.push({ workflowId: execucao.workflow_id, recuperado: false, erro: erro.message });
    }
  }
  return resultados;
}
