// isaWorkflowAudit.js — Missao 021 (Multi-Agent Workflow Foundation),
// enunciado seção 10 (AUDIT).
//
// Mesmo padrão já em produção em `isa/isaAudit.js` (Missão 011) e
// `agent-os-core/approvalLayer.js`: registro EM MEMÓRIA de processo, Map,
// `_resetParaTeste`. Deliberadamente um módulo NOVO, não uma extensão de
// `isaAudit.js` — `isaAudit.js` é uma allowlist fechada de campos, chaveada
// 1:1 por `correlationId` de UMA solicitação ISA (confirmado por leitura
// direta: seu Map usa `correlationId` como chave única). Um workflow tem
// N steps, cada um com seu PRÓPRIO `correlationId` (gerado por
// `executarAcaoDeAgente` a cada chamada) — não caberia no mesmo esquema
// sem uma mudança de forma. Este módulo é chaveado por `workflowId` e
// guarda um ARRAY de entradas (uma por step, mais uma de resumo do
// workflow inteiro) — nunca modifica `isaAudit.js`, que continua
// exatamente como estava (enunciado Missão 021, seção 16: preservar
// comportamento existente).
//
// "Não registrar dados sensíveis desnecessários" (enunciado seção 10):
// nunca armazena o `dados`/`args` reais de um step — apenas metadados
// derivados (`resultadoMetadata`: presença/ausência de dado e o "ok" de
// negócio, nunca o conteúdo). Mesma filosofia já aplicada em
// `isaAudit.js` (que também nunca guarda `dados` brutos, só contagens).
import { randomUUID } from 'node:crypto';

const registro = new Map(); // workflowId -> { workflowId, entradas: [...] }

// Missao 030 (Operational State Foundation, RT-001). Mesmo padrao de
// `isaAudit.js::definirSinkPersistente` - sink opt-in, fire-and-forget.
// O sink real usado em producao (`workflowAuditPersistenceSink.js`)
// espelha CADA entrada em `agent_audit` (fonte WORKFLOW_STEP/
// WORKFLOW_SUMMARY) E faz upsert em `workflow_steps` por
// (workflow_id, step_id) - este modulo nao sabe disso, so entrega a
// entrada generica para o sink decidir.
let sinkPersistente = null;

/** Injeta (ou remove, passando null) um sink persistente - ver docs/ai/WORKFLOW-PERSISTENCE.md. */
export function definirSinkPersistente(sink) {
  sinkPersistente = sink;
}

function agoraISO() {
  return new Date().toISOString();
}

const CAMPOS_OBRIGATORIOS_SEMPRE = Object.freeze(['workflowId', 'agentId', 'status']);

/**
 * Registra UMA entrada de auditoria — de um STEP (`tipo:'STEP'`) ou do
 * RESUMO final de um workflow inteiro (`tipo:'WORKFLOW'`, sem `stepId`).
 * Fail-closed: lança se os campos mínimos não vierem — mesma filosofia de
 * `isaAudit.js::registrarAuditoria`.
 *
 * @param {object} entrada
 * @param {string} entrada.workflowId
 * @param {string} [entrada.stepId] - ausente para uma entrada de resumo
 *   de workflow (`tipo:'WORKFLOW'`).
 * @param {string} entrada.agentId - `'ISA'` para a entrada de resumo.
 * @param {string} [entrada.actorId]
 * @param {string} [entrada.correlationId] - o correlationId PRÓPRIO
 *   daquela chamada (`executarAcaoDeAgente`) para uma entrada de step; o
 *   correlationId do WORKFLOW (gerado uma vez, no início da execução)
 *   para a entrada de resumo.
 * @param {string} [entrada.tool]
 * @param {string} entrada.status
 * @param {object} [entrada.resultadoMetadata] - NUNCA o `dados` bruto.
 * @param {object} [entrada.erro]
 */
export function registrarAuditoriaStep(entrada) {
  for (const campo of CAMPOS_OBRIGATORIOS_SEMPRE) {
    if (entrada[campo] === undefined || entrada[campo] === null) {
      throw new Error(`isaWorkflowAudit.registrarAuditoriaStep: campo obrigatorio ausente: '${campo}'`);
    }
  }
  // `stepId` e obrigatorio para uma entrada de STEP — so a entrada de
  // RESUMO (`tipo:'WORKFLOW'`) pode omiti-lo (ver JSDoc acima).
  if ((entrada.tipo || 'STEP') === 'STEP' && (entrada.stepId === undefined || entrada.stepId === null)) {
    throw new Error("isaWorkflowAudit.registrarAuditoriaStep: campo obrigatorio ausente: 'stepId'");
  }
  const entradaCongelada = Object.freeze({
    auditId: `workflow:audit:${randomUUID()}`,
    tipo: entrada.tipo || 'STEP',
    workflowId: entrada.workflowId,
    stepId: entrada.stepId ?? null,
    agentId: entrada.agentId,
    actorId: entrada.actorId ?? null,
    correlationId: entrada.correlationId ?? null,
    tool: entrada.tool ?? null,
    status: entrada.status,
    resultadoMetadata: entrada.resultadoMetadata ?? null,
    erro: entrada.erro ?? null,
    timestamp: agoraISO(),
  });

  if (!registro.has(entrada.workflowId)) {
    registro.set(entrada.workflowId, { workflowId: entrada.workflowId, entradas: [] });
  }
  registro.get(entrada.workflowId).entradas.push(entradaCongelada);

  if (sinkPersistente) {
    sinkPersistente.enviar({
      tipo: entradaCongelada.tipo,
      source: entradaCongelada.tipo === 'WORKFLOW' ? 'WORKFLOW_SUMMARY' : 'WORKFLOW_STEP',
      agentId: entradaCongelada.agentId,
      actorId: entradaCongelada.actorId,
      correlationId: entradaCongelada.correlationId,
      workflowId: entradaCongelada.workflowId,
      stepId: entradaCongelada.stepId,
      tool: entradaCongelada.tool,
      channel: null,
      evento: null,
      status: entradaCongelada.status,
      businessOutcome: entradaCongelada.resultadoMetadata?.businessOutcome ?? null,
      metadata: { resultadoMetadata: entradaCongelada.resultadoMetadata, erro: entradaCongelada.erro },
      occurredAt: entradaCongelada.timestamp,
    }).catch(() => {});
  }

  return entradaCongelada;
}

/** Todas as entradas (steps + resumo) de UM workflow, na ordem de registro. */
export function obterAuditoriaWorkflow(workflowId) {
  const bucket = registro.get(workflowId);
  return bucket ? Object.freeze([...bucket.entradas]) : Object.freeze([]);
}

/** Todas as entradas de auditoria de TODOS os workflows já executados nesta sessao de processo. */
export function listarAuditoriasWorkflow() {
  return Object.freeze(Array.from(registro.values()).flatMap((b) => b.entradas));
}

/** Uso exclusivo de teste — limpa todo o registro em memoria. */
export function _resetParaTeste() {
  registro.clear();
  sinkPersistente = null;
}
