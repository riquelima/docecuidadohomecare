// agentAuditStore.js — Missao 030 (Operational State Foundation, RT-001).
// Borda de I/O PURA sobre `pb.collection('agent_audit')` (migration 234) —
// mesmo padrao de `isaSessionStore.js` (Missao 025): `pb` sempre
// injetado, nunca importado direto; nenhuma logica de negocio aqui, so
// traducao de uma entrada GENERICA (ja projetada por `isaAudit.js`/
// `channelAudit.js`/`isaWorkflowAudit.js`) em uma chamada `pb.collection(...).create(...)`.
//
// Este modulo NUNCA e chamado diretamente pelos 3 modulos de auditoria em
// memoria — eles chamam `sink.enviar(entradaGenerica)` (via
// `definirSinkPersistente`), e o SINK (`criarSinkAgentAudit`, abaixo) e
// quem usa este store. Separacao deliberada: este arquivo so sabe
// "escrever uma linha"; o sink e quem decide fire-and-forget/nunca lancar
// (ver cabecalho de `isaAudit.js`).
export const COLLECTION_AGENT_AUDIT = 'agent_audit';

/**
 * Escreve UMA linha em `agent_audit`. `entrada` (forma comum, ja projetada
 * pelo chamador): { source, agentId, actorId, correlationId, workflowId,
 * stepId, tool, channel, evento, status, businessOutcome, metadata,
 * occurredAt }. Nunca inclui `dados`/conteudo de mensagem — allowlist
 * fechada dos campos abaixo.
 */
export async function gravarAgentAudit(pb, entrada) {
  return pb.collection(COLLECTION_AGENT_AUDIT).create({
    source: entrada.source,
    agent_id: entrada.agentId ?? null,
    actor_id: entrada.actorId ?? null,
    correlation_id: entrada.correlationId,
    workflow_id: entrada.workflowId ?? null,
    step_id: entrada.stepId ?? null,
    tool: entrada.tool ?? null,
    channel: entrada.channel ?? null,
    evento: entrada.evento ?? null,
    status: entrada.status ?? null,
    business_outcome: entrada.businessOutcome ?? null,
    metadata: entrada.metadata ?? null,
    occurred_at: entrada.occurredAt,
  });
}

/**
 * Cria o sink que `isaAudit.js`/`channelAudit.js::definirSinkPersistente`
 * esperam: `{ enviar(entradaGenerica): Promise }`. NUNCA lanca de volta —
 * qualquer falha (rede, validacao) e engolida aqui (fire-and-forget e
 * responsabilidade do CHAMADOR do sink, ver `isaAudit.js`; este metodo em
 * si tambem nunca deixa a falha subir, para o caso de alguem chamar
 * `enviar` diretamente e esquecer `.catch()`).
 */
export function criarSinkAgentAudit(pb) {
  return {
    async enviar(entrada) {
      try {
        await gravarAgentAudit(pb, entrada);
      } catch (_erro) {
        // Best-effort — auditoria persistente nunca pode quebrar o fluxo
        // sincrono principal (mesma garantia do alerta de handoff, Missao 029).
      }
    },
  };
}
