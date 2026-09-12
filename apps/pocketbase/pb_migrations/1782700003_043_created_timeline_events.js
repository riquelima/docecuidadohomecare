/// <reference path="../pb_data/types.d.ts" />
// EPIC-CRM-002 — Consolidação do Fluxo Comercial Oficial.
// Cria a collection `timeline_events` — histórico universal auditável.
// Genérica, reutilizável por qualquer entidade do sistema via
// entity_type + entity_id. Append-only (nunca editar/deletar).
// Ver docs/crm/anexos/DOMAIN_MODEL_CRM.md §"Timeline Events".
migrate((app) => {
  const collection = new Collection({
    "createRule": "@request.auth.id != ''",
    "deleteRule": null,
    "listRule": "@request.auth.id != ''",
    "viewRule": "@request.auth.id != ''",
    "updateRule": null,
    "name": "timeline_events",
    "type": "base",
    "system": false,
    "id": "pbc_timeline",
    "indexes": [
      "CREATE INDEX `idx_tl_entity` ON `timeline_events` (`entity_type`,`entity_id`,`created`)",
      "CREATE INDEX `idx_tl_event_type` ON `timeline_events` (`event_type`)",
      "CREATE INDEX `idx_tl_created` ON `timeline_events` (`created`)"
    ],
    "fields": [
      { "autogeneratePattern": "[a-z0-9]{15}", "hidden": false, "id": "text_tl_id", "max": 15, "min": 15, "name": "id", "pattern": "^[a-z0-9]+$", "presentable": false, "primaryKey": true, "required": true, "system": true, "type": "text" },
      { "hidden": false, "id": "text_tl_entity_type", "name": "entity_type", "type": "text", "required": true, "presentable": false, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_tl_entity_id", "name": "entity_id", "type": "text", "required": true, "presentable": false, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_tl_event_type", "name": "event_type", "type": "text", "required": true, "presentable": true, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_tl_actor", "name": "actor", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "json_tl_payload", "name": "payload", "type": "json", "required": false, "presentable": false, "system": false, "maxSize": 2000000 },
      { "hidden": false, "id": "autodate_tl_c", "name": "created", "type": "autodate", "onCreate": true, "onUpdate": false, "presentable": false, "system": false }
    ]
  });
  try { return app.save(collection); }
  catch (e) { if (e.message.includes("must be unique")) { console.log("[043] timeline_events já existe"); return; } throw e; }
}, (app) => {
  try { return app.delete(app.findCollectionByNameOrId("pbc_timeline")); }
  catch (e) { if (e.message.includes("no rows")) return; throw e; }
});
