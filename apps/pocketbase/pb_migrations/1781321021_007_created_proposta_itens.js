/// <reference path="../pb_data/types.d.ts" />
// Itens de uma proposta (1 proposta → N itens). subtotal = quantidade × valor_unitario.
migrate((app) => {
  const propostas = app.findCollectionByNameOrId("propostas");
  const collection = new Collection({
    "createRule": "@request.auth.id != ''",
    "deleteRule": "@request.auth.id != ''",
    "listRule": "@request.auth.id != ''",
    "viewRule": "@request.auth.id != ''",
    "updateRule": "@request.auth.id != ''",
    "name": "proposta_itens",
    "type": "base",
    "system": false,
    "id": "pbc_proposta_itens",
    "indexes": [ "CREATE INDEX `idx_propitens_prop` ON `proposta_itens` (`proposta_id`)" ],
    "fields": [
      { "autogeneratePattern": "[a-z0-9]{15}", "hidden": false, "id": "text_pi_id", "max": 15, "min": 15, "name": "id", "pattern": "^[a-z0-9]+$", "presentable": false, "primaryKey": true, "required": true, "system": true, "type": "text" },
      { "hidden": false, "id": "rel_pi_prop", "name": "proposta_id", "type": "relation", "required": true, "presentable": false, "system": false, "cascadeDelete": true, "collectionId": propostas.id, "maxSelect": 1, "minSelect": 0, "displayFields": [] },
      { "hidden": false, "id": "select_pi_tipo", "name": "tipo_item", "type": "select", "required": false, "presentable": false, "system": false, "maxSelect": 1, "values": ["cuidador", "enfermagem", "fisioterapia", "nutricao", "fonoaudiologia", "equipamento", "insumo", "supervisao_enfermagem", "outros"] },
      { "hidden": false, "id": "text_pi_desc", "name": "descricao", "type": "text", "required": false, "presentable": true, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "num_pi_qtd", "name": "quantidade", "type": "number", "required": false, "presentable": false, "system": false, "max": null, "min": null, "onlyInt": false },
      { "hidden": false, "id": "num_pi_vunit", "name": "valor_unitario", "type": "number", "required": false, "presentable": false, "system": false, "max": null, "min": null, "onlyInt": false },
      { "hidden": false, "id": "num_pi_vtotal", "name": "valor_total", "type": "number", "required": false, "presentable": false, "system": false, "max": null, "min": null, "onlyInt": false },
      { "hidden": false, "id": "text_pi_obs", "name": "observacoes", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "autodate_pi_c", "name": "created", "type": "autodate", "onCreate": true, "onUpdate": false, "presentable": false, "system": false },
      { "hidden": false, "id": "autodate_pi_u", "name": "updated", "type": "autodate", "onCreate": true, "onUpdate": true, "presentable": false, "system": false }
    ]
  });
  try { return app.save(collection); }
  catch (e) { if (e.message.includes("must be unique")) { console.log("proposta_itens já existe"); return; } throw e; }
}, (app) => {
  try { return app.delete(app.findCollectionByNameOrId("pbc_proposta_itens")); }
  catch (e) { if (e.message.includes("no rows")) return; throw e; }
})
