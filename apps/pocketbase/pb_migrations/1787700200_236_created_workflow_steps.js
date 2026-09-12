/// <reference path="../pb_data/types.d.ts" />
//
// Missao 030 (Operational State Foundation, RT-001). Persiste UM registro
// por step de workflow (`workflow_id` + `step_id`, UNIQUE) — espelho do
// que `isaWorkflowAudit.js::registrarAuditoriaStep` ja grava em memoria
// (Missao 021), escrito via o mesmo sink opt-in fire-and-forget de
// `agent_audit` (`isaWorkflowAudit.js::definirSinkPersistente`) — nunca
// substitui o Map em memoria, que continua a fonte de verdade sincrona
// para `obterAuditoriaWorkflow`/`listarAuditoriasWorkflow`.
//
// Por que uma collection SEPARADA de `agent_audit` (e nao so mais uma
// linha la): recovery (`isaWorkflowRecovery.js`) precisa fazer UPSERT por
// `(workflow_id, step_id)` — reescrever o MESMO registro conforme o step e
// re-tentado — enquanto `agent_audit` e deliberadamente append-only
// (nunca reescreve uma linha). O indice UNICO abaixo e o que torna esse
// upsert seguro sob concorrencia (duas tentativas do mesmo step por
// instancias diferentes convergem para a MESMA linha, nunca duplicam).
//
// LGPD: mesma disciplina de `agent_audit` — `result_metadata`/`error`
// nunca carregam `dados`/`args` brutos de nenhuma tool, so os mesmos
// metadados resumidos ja calculados por `isaWorkflowEngine.js::resultadoMetadataDe`.
//
// Least privilege: reusa `agente:isa` (migration 231/232). Update
// permitido (upsert por step); delete nunca (historico preservado).
migrate((app) => {
  const collection = new Collection({
    "id": "pbc_workflow_steps",
    "name": "workflow_steps",
    "type": "base",
    "system": false,
    "listRule": "@request.auth.is_agente_isa = true",
    "viewRule": "@request.auth.is_agente_isa = true",
    "createRule": "@request.auth.is_agente_isa = true",
    "updateRule": "@request.auth.is_agente_isa = true",
    "deleteRule": null,
    "indexes": [
      "CREATE UNIQUE INDEX `idx_ws_wf_step` ON `workflow_steps` (`workflow_id`, `step_id`)"
    ],
    "fields": [
      { "autogeneratePattern": "[a-z0-9]{15}", "hidden": false, "id": "text_ws_id", "max": 15, "min": 15, "name": "id", "pattern": "^[a-z0-9]+$", "presentable": false, "primaryKey": true, "required": true, "system": true, "type": "text" },

      { "hidden": false, "id": "text_ws_workflowid", "name": "workflow_id", "type": "text", "required": true, "presentable": true, "system": false, "autogeneratePattern": "", "max": 120, "min": 1, "pattern": "" },
      { "hidden": false, "id": "text_ws_stepid", "name": "step_id", "type": "text", "required": true, "presentable": true, "system": false, "autogeneratePattern": "", "max": 120, "min": 1, "pattern": "" },
      { "hidden": false, "id": "text_ws_agentid", "name": "agent_id", "type": "text", "required": true, "presentable": true, "system": false, "autogeneratePattern": "", "max": 60, "min": 1, "pattern": "" },
      { "hidden": false, "id": "text_ws_tool", "name": "tool", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 80, "min": 0, "pattern": "" },
      { "hidden": false, "id": "select_ws_status", "name": "status", "type": "select", "required": true, "presentable": true, "system": false, "maxSelect": 1, "values": ["PENDING", "RUNNING", "WAITING", "COMPLETED", "FAILED", "PARTIAL", "CANCELLED"] },
      { "hidden": false, "id": "text_ws_businessoutcome", "name": "business_outcome", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 40, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_ws_correlationid", "name": "correlation_id", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 120, "min": 0, "pattern": "" },
      { "hidden": false, "id": "json_ws_resultmetadata", "name": "result_metadata", "type": "json", "required": false, "presentable": false, "system": false, "maxSize": 2000 },
      { "hidden": false, "id": "json_ws_error", "name": "error", "type": "json", "required": false, "presentable": false, "system": false, "maxSize": 2000 },
      { "hidden": false, "id": "num_ws_attemptcount", "name": "attempt_count", "type": "number", "required": false, "presentable": false, "system": false, "max": null, "min": 0, "onlyInt": true },
      { "hidden": false, "id": "date_ws_startedat", "name": "started_at", "type": "date", "required": false, "presentable": false, "system": false, "max": "", "min": "" },
      { "hidden": false, "id": "date_ws_finishedat", "name": "finished_at", "type": "date", "required": false, "presentable": false, "system": false, "max": "", "min": "" },

      { "hidden": false, "id": "autodate_ws_c", "name": "created", "type": "autodate", "onCreate": true, "onUpdate": false, "presentable": false, "system": false },
      { "hidden": false, "id": "autodate_ws_u", "name": "updated", "type": "autodate", "onCreate": true, "onUpdate": true, "presentable": false, "system": false }
    ]
  });

  app.save(collection);
  console.log("[236] Collection 'workflow_steps' criada (upsert por workflow_id+step_id, so 'agente:isa').");
}, (app) => {
  try { return app.delete(app.findCollectionByNameOrId("pbc_workflow_steps")); }
  catch (e) { if (e.message && e.message.includes("no rows")) return; throw e; }
});
