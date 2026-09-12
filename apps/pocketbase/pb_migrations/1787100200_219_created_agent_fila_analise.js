/// <reference path="../pb_data/types.d.ts" />
//
// Missao 004 - GATE 1 (Fila persistida). Fila de trabalho do Agent Runtime.
// Campos minimos exigidos pela missao: eventId, correlationId, actorId,
// tipo, payload, status, createdAt (= `created`, autodate ja padrao do
// projeto), processedAt, attemptCount, error.
//
// Dedup/idempotencia: indice UNICO em `event_id`. O hook produtor
// (`agent-watcher-cobertura.pb.js`) usa `event_id = atendimentoId + ":" +
// updated` (timestamp de atualizacao do atendimento) - uma segunda
// tentativa de insercao do MESMO evento colide no indice unico e e
// descartada silenciosamente pelo proprio hook (idempotencia na origem).
//
// Retry: `attempt_count` incrementado pelo Agent Runtime a cada falha;
// `status` volta para 'pending' ate MAX_ATTEMPTS (constante do worker,
// nao do schema), depois vai para 'error' (terminal, sem novo retry
// automatico - exige revisao humana, nunca fica retentando para sempre).
//
// Least privilege (migration 220): apenas `agentes_tecnicos` (via
// `is_agente_iops`) pode inserir/ler/atualizar; nenhum papel humano de
// aplicacao precisa desta collection.
migrate((app) => {
  const collection = new Collection({
    "id": "pbc_agent_fila_analise",
    "name": "agent_fila_analise",
    "type": "base",
    "system": false,
    "listRule": "@request.auth.is_agente_iops = true",
    "viewRule": "@request.auth.is_agente_iops = true",
    "createRule": "@request.auth.is_agente_iops = true",
    "updateRule": "@request.auth.is_agente_iops = true",
    "deleteRule": null,
    "indexes": [
      "CREATE UNIQUE INDEX `idx_agtfila_event_id` ON `agent_fila_analise` (`event_id`)",
      "CREATE INDEX `idx_agtfila_status` ON `agent_fila_analise` (`status`)"
    ],
    "fields": [
      { "autogeneratePattern": "[a-z0-9]{15}", "hidden": false, "id": "text_agtfila_id", "max": 15, "min": 15, "name": "id", "pattern": "^[a-z0-9]+$", "presentable": false, "primaryKey": true, "required": true, "system": true, "type": "text" },

      { "hidden": false, "id": "text_agtfila_eventid", "name": "event_id", "type": "text", "required": true, "presentable": true, "system": false, "autogeneratePattern": "", "max": 200, "min": 1, "pattern": "" },
      { "hidden": false, "id": "text_agtfila_corrid", "name": "correlation_id", "type": "text", "required": true, "presentable": false, "system": false, "autogeneratePattern": "", "max": 100, "min": 1, "pattern": "" },
      { "hidden": false, "id": "text_agtfila_actorid", "name": "actor_id", "type": "text", "required": true, "presentable": false, "system": false, "autogeneratePattern": "", "max": 100, "min": 1, "pattern": "" },
      { "hidden": false, "id": "select_agtfila_tipo", "name": "tipo", "type": "select", "required": true, "presentable": true, "system": false, "maxSelect": 1, "values": ["cobertura_atendimento"] },
      { "hidden": false, "id": "json_agtfila_payload", "name": "payload", "type": "json", "required": true, "presentable": false, "system": false, "maxSize": 20000 },
      { "hidden": false, "id": "select_agtfila_status", "name": "status", "type": "select", "required": true, "presentable": true, "system": false, "maxSelect": 1, "values": ["pending", "processing", "done", "error", "skipped"] },
      { "hidden": false, "id": "date_agtfila_processedat", "name": "processed_at", "type": "date", "required": false, "presentable": false, "system": false, "max": "", "min": "" },
      { "hidden": false, "id": "num_agtfila_attempts", "name": "attempt_count", "type": "number", "required": false, "presentable": false, "system": false, "max": null, "min": 0, "onlyInt": true },
      { "hidden": false, "id": "text_agtfila_error", "name": "error", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 2000, "min": 0, "pattern": "" },

      { "hidden": false, "id": "autodate_agtfila_c", "name": "created", "type": "autodate", "onCreate": true, "onUpdate": false, "presentable": false, "system": false },
      { "hidden": false, "id": "autodate_agtfila_u", "name": "updated", "type": "autodate", "onCreate": true, "onUpdate": true, "presentable": false, "system": false }
    ]
  });

  app.save(collection);
  console.log("[219] Collection 'agent_fila_analise' criada.");
}, (app) => {
  try { return app.delete(app.findCollectionByNameOrId("pbc_agent_fila_analise")); }
  catch (e) { if (e.message && e.message.includes("no rows")) return; throw e; }
});
