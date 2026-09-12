/// <reference path="../pb_data/types.d.ts" />
// Sprint 8 — Módulo de Documentos (Fase 1)
// Collection: templates — armazena modelos de documentos com placeholders
// Placeholders padrão: {{paciente.nome}}, {{profissional.nome}}, {{empresa.nome}}, etc.
migrate((app) => {
  const collection = new Collection({
    "createRule": "@request.auth.id != ''",
    "deleteRule": "@request.auth.id != ''",
    "listRule":   "@request.auth.id != ''",
    "viewRule":   "@request.auth.id != ''",
    "updateRule": "@request.auth.id != ''",
    "name": "templates",
    "type": "base",
    "system": false,
    "id": "pbc_doc_templates",
    "indexes": [
      "CREATE INDEX `idx_templates_categoria` ON `templates` (`categoria`)",
      "CREATE INDEX `idx_templates_ativo` ON `templates` (`ativo`)"
    ],
    "fields": [
      {
        "autogeneratePattern": "[a-z0-9]{15}",
        "hidden": false,
        "id": "text_tpl_id",
        "max": 15, "min": 15,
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
        "id": "text_tpl_nome",
        "name": "nome",
        "type": "text",
        "required": true,
        "presentable": true,
        "system": false,
        "autogeneratePattern": "",
        "max": 0, "min": 0,
        "pattern": ""
      },
      {
        "hidden": false,
        "id": "text_tpl_descricao",
        "name": "descricao",
        "type": "text",
        "required": false,
        "presentable": false,
        "system": false,
        "autogeneratePattern": "",
        "max": 0, "min": 0,
        "pattern": ""
      },
      {
        "hidden": false,
        "id": "select_tpl_categoria",
        "name": "categoria",
        "type": "select",
        "required": false,
        "presentable": false,
        "system": false,
        "maxSelect": 1,
        "values": [
          "contrato",
          "proposta",
          "recibo",
          "declaracao",
          "notificacao",
          "plano_assistencial",
          "autorizacao",
          "outro"
        ]
      },
      {
        // Conteúdo HTML com placeholders. Armazenado como texto (max: 0 = sem limite).
        "hidden": false,
        "id": "text_tpl_conteudo",
        "name": "conteudo",
        "type": "text",
        "required": true,
        "presentable": false,
        "system": false,
        "autogeneratePattern": "",
        "max": 0, "min": 0,
        "pattern": ""
      },
      {
        // JSON array com os placeholders detectados no conteúdo (cache para UI).
        "hidden": false,
        "id": "json_tpl_placeholders",
        "name": "placeholders_usados",
        "type": "json",
        "required": false,
        "presentable": false,
        "system": false,
        "maxSize": 10000
      },
      {
        "hidden": false,
        "id": "bool_tpl_ativo",
        "name": "ativo",
        "type": "bool",
        "required": false,
        "presentable": false,
        "system": false
      },
      {
        "hidden": false,
        "id": "number_tpl_versao",
        "name": "versao",
        "type": "number",
        "required": false,
        "presentable": false,
        "system": false,
        "max": null, "min": 1, "onlyInt": true
      },
      {
        "hidden": false,
        "id": "autodate_tpl_created",
        "name": "created",
        "type": "autodate",
        "onCreate": true, "onUpdate": false,
        "presentable": false, "system": false
      },
      {
        "hidden": false,
        "id": "autodate_tpl_updated",
        "name": "updated",
        "type": "autodate",
        "onCreate": true, "onUpdate": true,
        "presentable": false, "system": false
      }
    ]
  });

  try {
    return app.save(collection);
  } catch (e) {
    if (e.message.includes("Collection name must be unique")) {
      console.log("Collection templates já existe, ignorando.");
      return;
    }
    throw e;
  }
}, (app) => {
  try {
    return app.delete(app.findCollectionByNameOrId("pbc_doc_templates"));
  } catch (e) {
    if (e.message.includes("no rows in result set")) return;
    throw e;
  }
});
