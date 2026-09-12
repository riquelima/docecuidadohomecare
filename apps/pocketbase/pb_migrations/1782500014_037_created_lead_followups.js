/// <reference path="../pb_data/types.d.ts" />
// EPIC-CRM-001 — Follow-ups do Lead. Permite múltiplos registros de
// acompanhamento por Lead (ligações, mensagens, visitas, e-mails), cada um
// com resultado e próxima ação — nunca sobrescreve o anterior.
migrate((app) => {
  const leads = app.findCollectionByNameOrId("leads");

  const collection = new Collection({
    "createRule": "@request.auth.id != ''",
    "deleteRule": "@request.auth.id != ''",
    "listRule": "@request.auth.id != ''",
    "viewRule": "@request.auth.id != ''",
    "updateRule": "@request.auth.id != ''",
    "name": "lead_followups",
    "type": "base",
    "system": false,
    "id": "pbc_lead_fups",
    "indexes": [
      "CREATE INDEX `idx_fup_lead` ON `lead_followups` (`lead_id`)",
      "CREATE INDEX `idx_fup_data` ON `lead_followups` (`data`)",
      "CREATE INDEX `idx_fup_status` ON `lead_followups` (`status`)"
    ],
    "fields": [
      { "autogeneratePattern": "[a-z0-9]{15}", "hidden": false, "id": "text_fu_id", "max": 15, "min": 15, "name": "id", "pattern": "^[a-z0-9]+$", "presentable": false, "primaryKey": true, "required": true, "system": true, "type": "text" },
      { "hidden": false, "id": "rel_fu_lead", "name": "lead_id", "type": "relation", "required": true, "presentable": false, "system": false, "cascadeDelete": true, "collectionId": leads.id, "maxSelect": 1, "minSelect": 0, "displayFields": [] },
      { "hidden": false, "id": "date_fu_data", "name": "data", "type": "date", "required": false, "presentable": false, "system": false, "max": "", "min": "" },
      { "hidden": false, "id": "text_fu_responsavel", "name": "responsavel", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_fu_tipo", "name": "tipo", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_fu_resultado", "name": "resultado", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_fu_proxima_acao", "name": "proxima_acao", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "select_fu_status", "name": "status", "type": "select", "required": false, "presentable": false, "system": false, "maxSelect": 1, "values": ["aberto", "concluido", "cancelado"] },
      { "hidden": false, "id": "autodate_fu_c", "name": "created", "type": "autodate", "onCreate": true, "onUpdate": false, "presentable": false, "system": false },
      { "hidden": false, "id": "autodate_fu_u", "name": "updated", "type": "autodate", "onCreate": true, "onUpdate": true, "presentable": false, "system": false }
    ]
  });
  try { return app.save(collection); }
  catch (e) { if (e.message.includes("must be unique")) { console.log("lead_followups já existe"); return; } throw e; }
}, (app) => {
  try { return app.delete(app.findCollectionByNameOrId("pbc_lead_fups")); }
  catch (e) { if (e.message.includes("no rows")) return; throw e; }
})
