/// <reference path="../pb_data/types.d.ts" />
// FASE 1 — Competência financeira (janela de apuração). Independente para
// faturamento e pagamento. Ainda não gera lotes/faturas/pagamentos.
migrate((app) => {
  const centros = app.findCollectionByNameOrId("centros_custo");
  const collection = new Collection({
    "createRule": "@request.auth.id != ''",
    "deleteRule": "@request.auth.id != ''",
    "listRule": "@request.auth.id != ''",
    "viewRule": "@request.auth.id != ''",
    "updateRule": "@request.auth.id != ''",
    "name": "competencias",
    "type": "base",
    "system": false,
    "id": "pbc_competencias",
    "indexes": [
      "CREATE INDEX `idx_comp_tipo` ON `competencias` (`tipo`)",
      "CREATE INDEX `idx_comp_periodo` ON `competencias` (`data_inicio`,`data_fim`)"
    ],
    "fields": [
      { "autogeneratePattern": "[a-z0-9]{15}", "hidden": false, "id": "text_cp_id", "max": 15, "min": 15, "name": "id", "pattern": "^[a-z0-9]+$", "presentable": false, "primaryKey": true, "required": true, "system": true, "type": "text" },
      { "hidden": false, "id": "select_cp_tipo", "name": "tipo", "type": "select", "required": true, "presentable": false, "system": false, "maxSelect": 1, "values": ["faturamento", "pagamento"] },
      { "hidden": false, "id": "text_cp_label", "name": "label", "type": "text", "required": false, "presentable": true, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "date_cp_ini", "name": "data_inicio", "type": "date", "required": true, "presentable": false, "system": false, "max": "", "min": "" },
      { "hidden": false, "id": "date_cp_fim", "name": "data_fim", "type": "date", "required": true, "presentable": false, "system": false, "max": "", "min": "" },
      { "hidden": false, "id": "select_cp_status", "name": "status", "type": "select", "required": false, "presentable": false, "system": false, "maxSelect": 1, "values": ["aberta", "em_apuracao", "fechada"] },
      { "hidden": false, "id": "rel_cp_centro", "name": "centro_custo_id", "type": "relation", "required": false, "presentable": false, "system": false, "cascadeDelete": false, "collectionId": centros.id, "maxSelect": 1, "minSelect": 0, "displayFields": [] },
      { "hidden": false, "id": "text_cp_origem", "name": "origem", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_cp_criadopor", "name": "criado_por", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_cp_obs", "name": "observacoes", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "autodate_cp_c", "name": "created", "type": "autodate", "onCreate": true, "onUpdate": false, "presentable": false, "system": false },
      { "hidden": false, "id": "autodate_cp_u", "name": "updated", "type": "autodate", "onCreate": true, "onUpdate": true, "presentable": false, "system": false }
    ]
  });
  try { return app.save(collection); }
  catch (e) { if (e.message.includes("must be unique")) { console.log("competencias já existe"); return; } throw e; }
}, (app) => {
  try { return app.delete(app.findCollectionByNameOrId("pbc_competencias")); }
  catch (e) { if (e.message.includes("no rows")) return; throw e; }
})
