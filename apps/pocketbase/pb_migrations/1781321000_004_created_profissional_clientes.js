/// <reference path="../pb_data/types.d.ts" />
// Entidade de relacionamento N:N entre profissional (cuidadoras) e paciente.
// O VALOR do plantão passa a pertencer a este vínculo — não mais ao cadastro
// da pessoa — permitindo que a mesma profissional atenda vários pacientes com
// valores/regras diferentes SEM duplicar o cadastro do profissional.
migrate((app) => {
  const cuidadorasCollection = app.findCollectionByNameOrId("cuidadoras");
  const pacientesCollection = app.findCollectionByNameOrId("pacientes");

  const collection = new Collection({
    "createRule": "@request.auth.id != ''",
    "deleteRule": "@request.auth.id != ''",
    "listRule": "@request.auth.id != ''",
    "viewRule": "@request.auth.id != ''",
    "updateRule": "@request.auth.id != ''",
    "name": "profissional_clientes",
    "type": "base",
    "system": false,
    "id": "pbc_1827364554",
    "indexes": [
      "CREATE INDEX `idx_profcli_prof` ON `profissional_clientes` (`profissional_id`)",
      "CREATE INDEX `idx_profcli_pac` ON `profissional_clientes` (`paciente_id`)",
      "CREATE INDEX `idx_profcli_par` ON `profissional_clientes` (`profissional_id`,`paciente_id`)"
    ],
    "fields": [
      {
        "autogeneratePattern": "[a-z0-9]{15}",
        "hidden": false,
        "id": "text2627871737",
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
        "id": "relation_prof_001",
        "name": "profissional_id",
        "presentable": false,
        "primaryKey": false,
        "required": true,
        "system": false,
        "type": "relation",
        "cascadeDelete": false,
        "collectionId": cuidadorasCollection.id,
        "displayFields": [],
        "maxSelect": 1,
        "minSelect": 0
      },
      {
        "hidden": false,
        "id": "relation_pac_001",
        "name": "paciente_id",
        "presentable": false,
        "primaryKey": false,
        "required": true,
        "system": false,
        "type": "relation",
        "cascadeDelete": false,
        "collectionId": pacientesCollection.id,
        "displayFields": [],
        "maxSelect": 1,
        "minSelect": 0
      },
      {
        "hidden": false,
        "id": "number_vd_001",
        "name": "valor_diurno",
        "presentable": false,
        "primaryKey": false,
        "required": false,
        "system": false,
        "type": "number",
        "max": null,
        "min": null,
        "onlyInt": false
      },
      {
        "hidden": false,
        "id": "number_vn_001",
        "name": "valor_noturno",
        "presentable": false,
        "primaryKey": false,
        "required": false,
        "system": false,
        "type": "number",
        "max": null,
        "min": null,
        "onlyInt": false
      },
      {
        "hidden": false,
        "id": "number_vp_001",
        "name": "valor_plantao",
        "presentable": false,
        "primaryKey": false,
        "required": false,
        "system": false,
        "type": "number",
        "max": null,
        "min": null,
        "onlyInt": false
      },
      {
        "hidden": false,
        "id": "number_pe_001",
        "name": "percentual_encargos",
        "presentable": false,
        "primaryKey": false,
        "required": false,
        "system": false,
        "type": "number",
        "max": null,
        "min": null,
        "onlyInt": false
      },
      {
        "hidden": false,
        "id": "text_tp_001",
        "name": "tipo_pagamento",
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
        "id": "date_di_001",
        "name": "data_inicio",
        "presentable": false,
        "primaryKey": false,
        "required": false,
        "system": false,
        "type": "date",
        "max": "",
        "min": ""
      },
      {
        "hidden": false,
        "id": "date_df_001",
        "name": "data_fim",
        "presentable": false,
        "primaryKey": false,
        "required": false,
        "system": false,
        "type": "date",
        "max": "",
        "min": ""
      },
      {
        "hidden": false,
        "id": "bool_at_001",
        "name": "ativo",
        "presentable": false,
        "primaryKey": false,
        "required": false,
        "system": false,
        "type": "bool"
      },
      {
        "hidden": false,
        "id": "text_obs_001",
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
        "id": "autodate_dc_001",
        "name": "data_criacao",
        "presentable": false,
        "primaryKey": false,
        "required": false,
        "system": false,
        "type": "autodate",
        "onCreate": true,
        "onUpdate": false
      },
      {
        "hidden": false,
        "id": "autodate_cr_001",
        "name": "created",
        "onCreate": true,
        "onUpdate": false,
        "presentable": false,
        "system": false,
        "type": "autodate"
      },
      {
        "hidden": false,
        "id": "autodate_up_001",
        "name": "updated",
        "onCreate": true,
        "onUpdate": true,
        "presentable": false,
        "system": false,
        "type": "autodate"
      }
    ]
  });

  try {
    return app.save(collection);
  } catch (e) {
    if (e.message.includes("Collection name must be unique")) {
      console.log("Collection profissional_clientes already exists, skipping");
      return;
    }
    throw e;
  }
}, (app) => {
  try {
    const collection = app.findCollectionByNameOrId("pbc_1827364554");
    return app.delete(collection);
  } catch (e) {
    if (e.message.includes("no rows in result set")) {
      console.log("Collection not found, skipping revert");
      return;
    }
    throw e;
  }
})
