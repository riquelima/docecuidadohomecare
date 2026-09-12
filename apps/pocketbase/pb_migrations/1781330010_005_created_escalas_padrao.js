/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const pacientesCollection = app.findCollectionByNameOrId("pacientes");
  const cuidadorasCollection = app.findCollectionByNameOrId("cuidadoras");

  const collection = new Collection({
    "createRule": "@request.auth.id != ''",
    "deleteRule": "@request.auth.id != ''",
    "fields": [
      {
        "autogeneratePattern": "[a-z0-9]{15}",
        "hidden": false,
        "id": "text_escpad_id",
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
      {
        "hidden": false,
        "id": "relation_escpad_paciente",
        "name": "paciente_id",
        "presentable": false,
        "primaryKey": false,
        "required": true,
        "system": false,
        "type": "relation",
        "cascadeDelete": true,
        "collectionId": pacientesCollection.id,
        "displayFields": [],
        "maxSelect": 1,
        "minSelect": 0
      },
      {
        "hidden": false,
        "id": "select_escpad_diurno_modo",
        "name": "diurno_modo",
        "presentable": false,
        "primaryKey": false,
        "required": false,
        "system": false,
        "type": "select",
        "maxSelect": 1,
        "values": ["nenhum", "rotativo", "fixo"]
      },
      {
        "hidden": false,
        "id": "relation_escpad_diurno_cuidadoras",
        "name": "diurno_cuidadoras",
        "presentable": false,
        "primaryKey": false,
        "required": false,
        "system": false,
        "type": "relation",
        "cascadeDelete": false,
        "collectionId": cuidadorasCollection.id,
        "displayFields": [],
        "maxSelect": 10,
        "minSelect": 0
      },
      {
        "hidden": false,
        "id": "json_escpad_diurno_mapa",
        "name": "diurno_mapa",
        "presentable": false,
        "primaryKey": false,
        "required": false,
        "system": false,
        "type": "json",
        "maxSize": 5000
      },
      {
        "hidden": false,
        "id": "select_escpad_noturno_modo",
        "name": "noturno_modo",
        "presentable": false,
        "primaryKey": false,
        "required": false,
        "system": false,
        "type": "select",
        "maxSelect": 1,
        "values": ["nenhum", "rotativo", "fixo"]
      },
      {
        "hidden": false,
        "id": "relation_escpad_noturno_cuidadoras",
        "name": "noturno_cuidadoras",
        "presentable": false,
        "primaryKey": false,
        "required": false,
        "system": false,
        "type": "relation",
        "cascadeDelete": false,
        "collectionId": cuidadorasCollection.id,
        "displayFields": [],
        "maxSelect": 10,
        "minSelect": 0
      },
      {
        "hidden": false,
        "id": "json_escpad_noturno_mapa",
        "name": "noturno_mapa",
        "presentable": false,
        "primaryKey": false,
        "required": false,
        "system": false,
        "type": "json",
        "maxSize": 5000
      },
      {
        "hidden": false,
        "id": "text_escpad_observacoes",
        "name": "observacoes",
        "presentable": false,
        "primaryKey": false,
        "required": false,
        "system": false,
        "type": "text",
        "autogeneratePattern": "",
        "max": 0,
        "min": 0,
        "pattern": ""
      },
      {
        "hidden": false,
        "id": "autodate_escpad_created",
        "name": "created",
        "onCreate": true,
        "onUpdate": false,
        "presentable": false,
        "system": false,
        "type": "autodate"
      },
      {
        "hidden": false,
        "id": "autodate_escpad_updated",
        "name": "updated",
        "onCreate": true,
        "onUpdate": true,
        "presentable": false,
        "system": false,
        "type": "autodate"
      }
    ],
    "id": "pbc_escalas_padrao",
    "indexes": [
      "CREATE UNIQUE INDEX `idx_escpad_paciente` ON `escalas_padrao` (`paciente_id`)"
    ],
    "listRule": "@request.auth.id != ''",
    "name": "escalas_padrao",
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
    const collection = app.findCollectionByNameOrId("escalas_padrao");
    return app.delete(collection);
  } catch (e) {
    if (e.message.includes("no rows in result set")) {
      console.log("Collection not found, skipping revert");
      return;
    }
    throw e;
  }
})
