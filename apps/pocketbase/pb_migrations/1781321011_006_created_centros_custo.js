/// <reference path="../pb_data/types.d.ts" />
// FASE 1 — Centro de custo transversal (cliente, profissional, despesa).
migrate((app) => {
  const collection = new Collection({
    "createRule": "@request.auth.id != ''",
    "deleteRule": "@request.auth.id != ''",
    "listRule": "@request.auth.id != ''",
    "viewRule": "@request.auth.id != ''",
    "updateRule": "@request.auth.id != ''",
    "name": "centros_custo",
    "type": "base",
    "system": false,
    "id": "pbc_centros_custo",
    "indexes": [],
    "fields": [
      { "autogeneratePattern": "[a-z0-9]{15}", "hidden": false, "id": "text_cc_id", "max": 15, "min": 15, "name": "id", "pattern": "^[a-z0-9]+$", "presentable": false, "primaryKey": true, "required": true, "system": true, "type": "text" },
      { "hidden": false, "id": "text_cc_nome", "name": "nome", "type": "text", "required": true, "presentable": true, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_cc_codigo", "name": "codigo", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_cc_desc", "name": "descricao", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "bool_cc_ativo", "name": "ativo", "type": "bool", "required": false, "presentable": false, "system": false },
      { "hidden": false, "id": "text_cc_origem", "name": "origem", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_cc_criadopor", "name": "criado_por", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "autodate_cc_c", "name": "created", "type": "autodate", "onCreate": true, "onUpdate": false, "presentable": false, "system": false },
      { "hidden": false, "id": "autodate_cc_u", "name": "updated", "type": "autodate", "onCreate": true, "onUpdate": true, "presentable": false, "system": false }
    ]
  });
  try { return app.save(collection); }
  catch (e) { if (e.message.includes("must be unique")) { console.log("centros_custo já existe"); return; } throw e; }
}, (app) => {
  try { return app.delete(app.findCollectionByNameOrId("pbc_centros_custo")); }
  catch (e) { if (e.message.includes("no rows")) return; throw e; }
})
