// workflowAuditPersistenceSink.js — Missao 030 (Operational State
// Foundation, RT-001). Sink COMPOSTO injetado em
// `isaWorkflowAudit.js::definirSinkPersistente`: cada entrada (step OU
// resumo de workflow) e espelhada em `agent_audit` (trilha unificada,
// `agentAuditStore.js`) E, quando for uma entrada de STEP (nunca a de
// resumo `tipo:'WORKFLOW'`), tambem faz upsert em `workflow_steps`
// (`workflowStepsStore.js`) — necessario para RECOVERY (RUNTIME-RECOVERY.md):
// a rotina de recuperacao precisa do ULTIMO estado conhecido de CADA
// step, nao de um log append-only de tentativas.
//
// Fire-and-forget/nunca lanca — mesma garantia de `agentAuditStore.js`.
//
// Missao 031 (Observability + Distributed Trace Foundation, RT-003,
// enunciado secao 7 — LATENCY): `workflow_steps.started_at` nunca era
// preenchido (sempre `null`) — descoberto na fase DISCOVER desta
// missao. Isto impedia `traceQuery.js` de saber QUANDO um step comecou
// (so quando terminou), o que por sua vez impede detectar steps
// executados em paralelo (mesma 'onda' do Kahn's algorithm em
// `isaWorkflowEngine.js`) a partir do trace PERSISTIDO. `resultado.duracaoMs`
// (Missao 021, `isaOrchestration.js`) ja e medido e ja chega ate aqui em
// `resultadoMetadata.duracaoMs` — `startedAt` e entao DERIVADO
// (`finishedAt - duracaoMs`), nunca medido diretamente. Isto e
// explicitamente um valor INFERIDO (nao CONFIRMADO por instrumentacao
// direta) — precisao real depende da precisao de `duracaoMs`, que por
// sua vez depende do runtime ("nao assumir precisao superior a
// fornecida pelo runtime", enunciado secao 7). Quando `duracaoMs` nao
// esta disponivel (ex.: step que nunca chegou a executar), `startedAt`
// permanece `null` — nunca um palpite sem base.
import { criarSinkAgentAudit } from './agentAuditStore.js';
import { upsertWorkflowStep } from './workflowStepsStore.js';

function inferirStartedAt(occurredAt, duracaoMs) {
  if (!occurredAt || typeof duracaoMs !== 'number' || Number.isNaN(duracaoMs) || duracaoMs < 0) return null;
  const fimMs = new Date(occurredAt).getTime();
  if (Number.isNaN(fimMs)) return null;
  return new Date(fimMs - duracaoMs).toISOString();
}

export function criarSinkAuditoriaWorkflow(pb) {
  const sinkAgentAudit = criarSinkAgentAudit(pb);
  return {
    async enviar(entrada) {
      await sinkAgentAudit.enviar(entrada);
      if (entrada.tipo === 'WORKFLOW') return; // resumo do workflow inteiro — nao e um step.
      try {
        const duracaoMs = entrada.metadata?.resultadoMetadata?.duracaoMs;
        await upsertWorkflowStep(pb, {
          workflowId: entrada.workflowId,
          stepId: entrada.stepId,
          agentId: entrada.agentId,
          tool: entrada.tool,
          status: entrada.status,
          businessOutcome: entrada.businessOutcome,
          correlationId: entrada.correlationId,
          resultMetadata: entrada.metadata?.resultadoMetadata ?? null,
          error: entrada.metadata?.erro ?? null,
          // Missao 031 (RT-003) — ver comentario acima. Aditivo: nenhum
          // campo pre-existente muda de forma/semantica.
          startedAt: inferirStartedAt(entrada.occurredAt, duracaoMs),
          finishedAt: entrada.occurredAt,
        });
      } catch (_erro) {
        // Best-effort — mesma disciplina de `agentAuditStore.js`.
      }
    },
  };
}
