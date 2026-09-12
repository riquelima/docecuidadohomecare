/// <reference path="../pb_data/types.d.ts" />
// EPIC-CRM-002 — Consolidação do Fluxo Comercial Oficial.
// Cria a collection `atividades_comerciais` — qualquer interação comercial
// (ligação, WhatsApp, visita, reunião, tarefa, lembrete). Genérica,
// vinculável a Lead, Cliente ou Estudo Comercial via entity_type/entity_id.
// Substitui `lead_followups` (que fica deprecada).
// Ver docs/crm/anexos/DOMAIN_MODEL_CRM.md §"Atividades Comerciais".
migrate((app) => {
  const collection = new Collection({
    "createRule": "@request.auth.id != ''",
    "deleteRule": "@request.auth.id != '' && @request.auth.role = 'admin'",
    "listRule": "@request.auth.id != ''",
    "viewRule": "@request.auth.id != ''",
    "updateRule": "@request.auth.id != ''",
    "name": "atividades_comerciais",
    "type": "base",
    "system": false,
    "id": "pbc_ativ_com",
    "indexes": [
      "CREATE INDEX `idx_ativ_entity` ON `atividades_comerciais` (`entity_type`,`entity_id`)",
      "CREATE INDEX `idx_ativ_data` ON `atividades_comerciais` (`data`)",
      "CREATE INDEX `idx_ativ_status` ON `atividades_comerciais` (`status`)",
      "CREATE INDEX `idx_ativ_tipo` ON `atividades_comerciais` (`tipo`)"
    ],
    "fields": [
      { "autogeneratePattern": "[a-z0-9]{15}", "hidden": false, "id": "text_ativ_id", "max": 15, "min": 15, "name": "id", "pattern": "^[a-z0-9]+$", "presentable": false, "primaryKey": true, "required": true, "system": true, "type": "text" },
      { "hidden": false, "id": "select_ativ_entity_type", "name": "entity_type", "type": "select", "required": true, "presentable": false, "system": false, "maxSelect": 1, "values": ["lead", "cliente", "estudo_comercial"] },
      { "hidden": false, "id": "text_ativ_entity_id", "name": "entity_id", "type": "text", "required": true, "presentable": false, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "select_ativ_tipo", "name": "tipo", "type": "select", "required": true, "presentable": true, "system": false, "maxSelect": 1, "values": ["ligacao", "whatsapp", "email", "visita", "reuniao", "followup", "tarefa", "lembrete"] },
      { "hidden": false, "id": "date_ativ_data", "name": "data", "type": "date", "required": false, "presentable": false, "system": false, "max": "", "min": "" },
      { "hidden": false, "id": "text_ativ_responsavel", "name": "responsavel", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_ativ_descricao", "name": "descricao", "type": "text", "required": true, "presentable": false, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_ativ_resultado", "name": "resultado", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_ativ_proxima_acao", "name": "proxima_acao", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "select_ativ_status", "name": "status", "type": "select", "required": false, "presentable": false, "system": false, "maxSelect": 1, "values": ["aberto", "concluido", "cancelado"] },
      { "hidden": false, "id": "autodate_ativ_c", "name": "created", "type": "autodate", "onCreate": true, "onUpdate": false, "presentable": false, "system": false },
      { "hidden": false, "id": "autodate_ativ_u", "name": "updated", "type": "autodate", "onCreate": true, "onUpdate": true, "presentable": false, "system": false }
    ]
  });
  try { return app.save(collection); }
  catch (e) { if (e.message.includes("must be unique")) { console.log("[042] atividades_comerciais já existe"); return; } throw e; }
}, (app) => {
  try { return app.delete(app.findCollectionByNameOrId("pbc_ativ_com")); }
  catch (e) { if (e.message.includes("no rows")) return; throw e; }
});
