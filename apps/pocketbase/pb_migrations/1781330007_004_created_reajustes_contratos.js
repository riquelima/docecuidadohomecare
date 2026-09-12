/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const pacientesCollection = app.findCollectionByNameOrId("pacientes");

  const collection = new Collection({
    "createRule": "@request.auth.id != ''",
    "deleteRule": "@request.auth.id != ''",
    "fields": [
      {
        "autogeneratePattern": "[a-z0-9]{15}",
        "hidden": false,
        "id": "text_reaj_id",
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
      { "hidden": false, "id": "relation_reaj_paciente", "name": "paciente_id", "presentable": false, "primaryKey": false, "required": true, "system": false, "type": "relation", "cascadeDelete": true, "collectionId": pacientesCollection.id, "displayFields": [], "maxSelect": 1, "minSelect": 0 },
      { "hidden": false, "id": "date_reaj_data", "name": "data_reajuste", "presentable": false, "primaryKey": false, "required": true, "system": false, "type": "date", "max": "", "min": "" },
      { "hidden": false, "id": "number_reaj_anterior", "name": "valor_anterior", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "number", "max": null, "min": 0, "onlyInt": false },
      { "hidden": false, "id": "number_reaj_novo", "name": "valor_novo", "presentable": false, "primaryKey": false, "required": true, "system": false, "type": "number", "max": null, "min": 0, "onlyInt": false },
      { "hidden": false, "id": "text_reaj_observacoes", "name": "observacoes", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "autodate_reaj_created", "name": "created", "onCreate": true, "onUpdate": false, "presentable": false, "system": false, "type": "autodate" },
      { "hidden": false, "id": "autodate_reaj_updated", "name": "updated", "onCreate": true, "onUpdate": true, "presentable": false, "system": false, "type": "autodate" }
    ],
    "id": "pbc_reajustes_contratos",
    "indexes": [],
    "listRule": "@request.auth.id != ''",
    "name": "reajustes_contratos",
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
    const collection = app.findCollectionByNameOrId("pbc_reajustes_contratos");
    return app.delete(collection);
  } catch (e) {
    if (e.message.includes("no rows in result set")) {
      console.log("Collection not found, skipping revert");
      return;
    }
    throw e;
  }
})
