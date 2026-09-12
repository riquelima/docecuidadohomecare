/// <reference path="../pb_data/types.d.ts" />
//
// Missao 030 (Operational State Foundation, RT-001). Fecha o achado mais
// critico da Red Team (Missao 028A, `ARCHITECTURAL-RISKS.md` RT-001):
// "toda a camada de estado operacional (auditoria, dedup, rate-limit,
// estado de workflow, handoff) e in-memory, sem persistencia".
//
// Esta collection e um ESPELHO PERSISTENTE de auditoria — nunca a fonte
// de verdade primaria em runtime (isso continua sendo os Maps em memoria
// de `isaAudit.js`/`channelAudit.js`/`isaWorkflowAudit.js`, que permanecem
// INALTERADOS nesta missao — leitura sincrona de dentro do processo
// continua identica a antes, zero regressao). O que muda: quando um
// "sink" persistente e configurado (opt-in, `definirSinkPersistente()`
// em cada um dos 3 modulos), CADA entrada tambem e escrita aqui,
// de forma fire-and-forget (nunca bloqueia o chamador sincrono original,
// nunca lanca de volta) — ver docs/ai/AGENT-AUDIT-PERSISTENCE.md.
//
// UNIFICACAO DELIBERADA (enunciado secao 3: "nao criar collections
// desnecessarias"): as 3 fontes (ISA/CHANNEL/WORKFLOW_STEP/
// WORKFLOW_SUMMARY) convergem para UMA collection com um campo `source`
// discriminador e um schema superset — os campos exigidos pelo enunciado
// secao 4 (agentId/actorId/correlationId/workflowId/stepId/tool/status/
// businessOutcome/timestamps) cobrem os 3 esquemas originais; campos que
// nao se aplicam a uma fonte ficam null (ex.: `workflow_id`/`step_id` sao
// sempre null para uma entrada `source=ISA`).
//
// LGPD (mesma disciplina ja aplicada em memoria): NUNCA grava o texto da
// mensagem do usuario nem `dados`/`args` brutos de nenhuma tool — so
// metadados ja resumidos (ids tecnicos, contadores, nomes de estado). O
// campo `metadata` (json) e uma allowlist fechada de extras NAO-sensiveis
// (`agentsEnvolvidos`, `toolsUsadas`, `nluEstado`, etc. — nunca conteudo
// de negocio) — ver `agentAuditStore.js::projetarParaAgentAudit`.
//
// Least privilege: reusa a conta tecnica `agente:isa` (migration 231/232,
// Missao 025) — nenhuma conta tecnica nova criada. Apenas essa conta pode
// ler/escrever; nenhum papel humano tem acesso direto (mesma politica de
// `agent_isa_sessoes`). Collection APPEND-ONLY por desenho: sem
// `deleteRule` (nunca null->permitido; PocketBase trata deleteRule ausente
// == ninguem pode deletar) e sem `updateRule` — auditoria nunca e
// corrigida/apagada via API, mesma garantia de imutabilidade ja aplicada
// aos registros congelados em memoria.
migrate((app) => {
  const collection = new Collection({
    "id": "pbc_agent_audit",
    "name": "agent_audit",
    "type": "base",
    "system": false,
    "listRule": "@request.auth.is_agente_isa = true",
    "viewRule": "@request.auth.is_agente_isa = true",
    "createRule": "@request.auth.is_agente_isa = true",
    "updateRule": null,
    "deleteRule": null,
    "indexes": [
      "CREATE INDEX `idx_aa_correlation` ON `agent_audit` (`correlation_id`)",
      "CREATE INDEX `idx_aa_workflow` ON `agent_audit` (`workflow_id`)",
      "CREATE INDEX `idx_aa_agent_time` ON `agent_audit` (`agent_id`, `occurred_at`)"
    ],
    "fields": [
      { "autogeneratePattern": "[a-z0-9]{15}", "hidden": false, "id": "text_aa_id", "max": 15, "min": 15, "name": "id", "pattern": "^[a-z0-9]+$", "presentable": false, "primaryKey": true, "required": true, "system": true, "type": "text" },

      { "hidden": false, "id": "select_aa_source", "name": "source", "type": "select", "required": true, "presentable": true, "system": false, "maxSelect": 1, "values": ["ISA", "CHANNEL", "WORKFLOW_STEP", "WORKFLOW_SUMMARY"] },
      { "hidden": false, "id": "text_aa_agentid", "name": "agent_id", "type": "text", "required": false, "presentable": true, "system": false, "autogeneratePattern": "", "max": 60, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_aa_actorid", "name": "actor_id", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 100, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_aa_correlationid", "name": "correlation_id", "type": "text", "required": true, "presentable": true, "system": false, "autogeneratePattern": "", "max": 120, "min": 1, "pattern": "" },
      { "hidden": false, "id": "text_aa_workflowid", "name": "workflow_id", "type": "text", "required": false, "presentable": true, "system": false, "autogeneratePattern": "", "max": 120, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_aa_stepid", "name": "step_id", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 120, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_aa_tool", "name": "tool", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 80, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_aa_channel", "name": "channel", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 40, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_aa_evento", "name": "evento", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 60, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_aa_status", "name": "status", "type": "text", "required": false, "presentable": true, "system": false, "autogeneratePattern": "", "max": 40, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_aa_businessoutcome", "name": "business_outcome", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 40, "min": 0, "pattern": "" },
      { "hidden": false, "id": "json_aa_metadata", "name": "metadata", "type": "json", "required": false, "presentable": false, "system": false, "maxSize": 4000 },
      { "hidden": false, "id": "date_aa_occurredat", "name": "occurred_at", "type": "date", "required": true, "presentable": false, "system": false, "max": "", "min": "" },

      { "hidden": false, "id": "autodate_aa_c", "name": "created", "type": "autodate", "onCreate": true, "onUpdate": false, "presentable": false, "system": false }
    ]
  });

  app.save(collection);
  console.log("[234] Collection 'agent_audit' criada (espelho persistente, append-only, so 'agente:isa').");
}, (app) => {
  try { return app.delete(app.findCollectionByNameOrId("pbc_agent_audit")); }
  catch (e) { if (e.message && e.message.includes("no rows")) return; throw e; }
});
