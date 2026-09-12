/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = new Collection({
    "createRule": "@request.auth.id != ''",
    "deleteRule": "@request.auth.id != ''",
    "fields": [
      {
        "autogeneratePattern": "[a-z0-9]{15}",
        "hidden": false,
        "id": "text_despesas_id",
        "max": 15,
        "min": 15,
        "name": "id",
        "pattern": "^[a-z0-9]+$",
        "presentable": false,
        "primaryKey": true,
        "required": true,
        "system": true,
        "type": "text"
      },
      { "hidden": false, "id": "date_despesas_data", "name": "data", "presentable": false, "primaryKey": false, "required": true, "system": false, "type": "date", "max": "", "min": "" },
      { "hidden": false, "id": "select_despesas_categoria", "name": "categoria", "presentable": false, "primaryKey": false, "required": true, "system": false, "type": "select", "maxSelect": 1, "values": ["uniformes", "transporte", "materiais_insumos", "administrativo", "manutencao", "impostos_taxas", "outros"] },
      { "hidden": false, "id": "text_despesas_descricao", "name": "descricao", "presentable": false, "primaryKey": false, "required": true, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "number_despesas_valor", "name": "valor", "presentable": false, "primaryKey": false, "required": true, "system": false, "type": "number", "max": null, "min": 0, "onlyInt": false },
      { "hidden": false, "id": "text_despesas_forma_pagamento", "name": "forma_pagamento", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_despesas_observacoes", "name": "observacoes", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "autodate_despesas_created", "name": "created", "onCreate": true, "onUpdate": false, "presentable": false, "system": false, "type": "autodate" },
      { "hidden": false, "id": "autodate_despesas_updated", "name": "updated", "onCreate": true, "onUpdate": true, "presentable": false, "system": false, "type": "autodate" }
    ],
    "id": "pbc_despesas",
    "indexes": [],
    "listRule": "@request.auth.id != ''",
    "name": "despesas",
    "system": false,
    "type": "base",
    "updateRule": "@request.auth.id != ''",
    "viewRule": "@request.auth.id != ''"
  });

  try {
    return app.save(collection);
  } catch (e) {
    if (e.message.includes("Collection name must be unique")) {
      console.log("Collection already exists, skipping");
      return;
    }
    throw e;
  }
}, (app) => {
  try {
    const collection = app.findCollectionByNameOrId("pbc_despesas");
    return app.delete(collection);
  } catch (e) {
    if (e.message.includes("no rows in result set")) {
      console.log("Collection not found, skipping revert");
      return;
    }
    throw e;
  }
})
