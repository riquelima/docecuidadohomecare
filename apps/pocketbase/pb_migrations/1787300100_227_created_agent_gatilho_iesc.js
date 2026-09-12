/// <reference path="../pb_data/types.d.ts" />
//
// Missao 007 - Etapa 6 (Trigger automatico e seguro para o IESC). Fila de
// trabalho do IESC, MESMO padrao ja usado por `agent_fila_analise`
// (migration 219, Missao 004) - "Opcao C Hibrido" (D-006, Missao 003):
// um pb_hook nativo (cron) so ENFILEIRA, nunca decide se ha necessidade
// real; quem decide e o Agent Runtime (Node), reusando escalaEngine/
// coverageEngine reais via Tool Registry (docs/ai/TOOL-GOVERNANCE.md).
//
// Diferenca para `agent_fila_analise`: cada item aqui e um par
// (paciente_id, data_alvo), nao um `payload` json generico - o job do
// IESC e sempre a mesma forma (analisar 1 paciente em 1 data), entao os
// campos ficam explicitos em vez de um json opaco.
//
// Dedup/idempotencia: indice UNICO em `event_id` (paciente_id+":"+
// data_alvo) - reenfileirar o mesmo par e um no-op (mesmo padrao do
// produtor do IOPS, `agent-watcher-cobertura.pb.js`).
//
// Least privilege: leitura/atualizacao apenas para `is_agente_iesc`
// (espelha migration 220/221 do IOPS). O pb_hook cron grava via `$app.
// save()` direto (API interna do PocketBase, nunca a REST API) - as rules
// abaixo governam apenas acesso via REST, nunca o proprio hook.
migrate((app) => {
  const collection = new Collection({
    "id": "pbc_agent_gatilho_iesc",
    "name": "agent_gatilho_iesc",
    "type": "base",
    "system": false,
    "listRule": "@request.auth.is_agente_iesc = true",
    "viewRule": "@request.auth.is_agente_iesc = true",
    "createRule": "@request.auth.is_agente_iesc = true",
    "updateRule": "@request.auth.is_agente_iesc = true",
    "deleteRule": null,
    "indexes": [
      "CREATE UNIQUE INDEX `idx_agtgatiesc_event_id` ON `agent_gatilho_iesc` (`event_id`)",
      "CREATE INDEX `idx_agtgatiesc_status` ON `agent_gatilho_iesc` (`status`)"
    ],
    "fields": [
      { "autogeneratePattern": "[a-z0-9]{15}", "hidden": false, "id": "text_agtgatiesc_id", "max": 15, "min": 15, "name": "id", "pattern": "^[a-z0-9]+$", "presentable": false, "primaryKey": true, "required": true, "system": true, "type": "text" },

      { "hidden": false, "id": "text_agtgatiesc_eventid", "name": "event_id", "type": "text", "required": true, "presentable": true, "system": false, "autogeneratePattern": "", "max": 200, "min": 1, "pattern": "" },
      { "hidden": false, "id": "text_agtgatiesc_pacid", "name": "paciente_id", "type": "text", "required": true, "presentable": true, "system": false, "autogeneratePattern": "", "max": 20, "min": 1, "pattern": "" },
      { "hidden": false, "id": "text_agtgatiesc_dataalvo", "name": "data_alvo", "type": "text", "required": true, "presentable": true, "system": false, "autogeneratePattern": "", "max": 10, "min": 10, "pattern": "^[0-9]{4}-[0-9]{2}-[0-9]{2}$" },
      { "hidden": false, "id": "text_agtgatiesc_corrid", "name": "correlation_id", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 100, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_agtgatiesc_actorid", "name": "actor_id", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 100, "min": 0, "pattern": "" },
      { "hidden": false, "id": "select_agtgatiesc_status", "name": "status", "type": "select", "required": true, "presentable": true, "system": false, "maxSelect": 1, "values": ["pending", "processing", "done", "error"] },
      { "hidden": false, "id": "date_agtgatiesc_processedat", "name": "processed_at", "type": "date", "required": false, "presentable": false, "system": false, "max": "", "min": "" },
      { "hidden": false, "id": "num_agtgatiesc_attempts", "name": "attempt_count", "type": "number", "required": false, "presentable": false, "system": false, "max": null, "min": 0, "onlyInt": true },
      { "hidden": false, "id": "text_agtgatiesc_error", "name": "error", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 2000, "min": 0, "pattern": "" },

      { "hidden": false, "id": "autodate_agtgatiesc_c", "name": "created", "type": "autodate", "onCreate": true, "onUpdate": false, "presentable": false, "system": false },
      { "hidden": false, "id": "autodate_agtgatiesc_u", "name": "updated", "type": "autodate", "onCreate": true, "onUpdate": true, "presentable": false, "system": false }
    ]
  });

  app.save(collection);
  console.log("[227] Collection 'agent_gatilho_iesc' criada.");
}, (app) => {
  try { return app.delete(app.findCollectionByNameOrId("pbc_agent_gatilho_iesc")); }
  catch (e) { if (e.message && e.message.includes("no rows")) return; throw e; }
});
