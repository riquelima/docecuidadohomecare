/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const cuidadorasCollection = app.findCollectionByNameOrId("cuidadoras");

  const collection = new Collection({
    "createRule": "@request.auth.id != ''",
    "deleteRule": "@request.auth.id != ''",
    "fields": [
      {
        "autogeneratePattern": "[a-z0-9]{15}",
        "hidden": false,
        "id": "text_docs_id",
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
      { "hidden": false, "id": "relation_docs_cuidadora", "name": "cuidadora_id", "presentable": false, "primaryKey": false, "required": true, "system": false, "type": "relation", "cascadeDelete": true, "collectionId": cuidadorasCollection.id, "displayFields": [], "maxSelect": 1, "minSelect": 0 },
      { "hidden": false, "id": "select_docs_tipo", "name": "tipo_documento", "presentable": false, "primaryKey": false, "required": true, "system": false, "type": "select", "maxSelect": 1, "values": ["aso", "contrato_trabalho", "vale_transporte", "identidade_ctps", "exame_periodico", "outro"] },
      { "hidden": false, "id": "date_docs_emissao", "name": "data_emissao", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "date", "max": "", "min": "" },
      { "hidden": false, "id": "date_docs_vencimento", "name": "data_vencimento", "presentable": false, "primaryKey": false, "required": true, "system": false, "type": "date", "max": "", "min": "" },
      { "hidden": false, "id": "text_docs_observacoes", "name": "observacoes", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "autodate_docs_created", "name": "created", "onCreate": true, "onUpdate": false, "presentable": false, "system": false, "type": "autodate" },
      { "hidden": false, "id": "autodate_docs_updated", "name": "updated", "onCreate": true, "onUpdate": true, "presentable": false, "system": false, "type": "autodate" }
    ],
    "id": "pbc_documentos_cuidadoras",
    "indexes": [],
    "listRule": "@request.auth.id != ''",
    "name": "documentos_cuidadoras",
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
    const collection = app.findCollectionByNameOrId("pbc_documentos_cuidadoras");
    return app.delete(collection);
  } catch (e) {
    if (e.message.includes("no rows in result set")) {
      console.log("Collection not found, skipping revert");
      return;
    }
    throw e;
  }
})
