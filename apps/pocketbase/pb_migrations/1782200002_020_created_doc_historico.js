/// <reference path="../pb_data/types.d.ts" />
// Sprint 8 — Módulo de Documentos (Fase 1)
// Collection: doc_historico — trilha de auditoria de ações sobre documentos gerados
// cascadeDelete: true → ao deletar o documento, o histórico é deletado junto
migrate((app) => {
  const docGerados = app.findCollectionByNameOrId("pbc_doc_gerados");

  const collection = new Collection({
    "createRule": "@request.auth.id != ''",
    "deleteRule": "@request.auth.id != ''",
    "listRule":   "@request.auth.id != ''",
    "viewRule":   "@request.auth.id != ''",
    "updateRule": "@request.auth.id != ''",
    "name": "doc_historico",
    "type": "base",
    "system": false,
    "id": "pbc_doc_historico",
    "indexes": [
      "CREATE INDEX `idx_dochist_documento` ON `doc_historico` (`documento_id`)",
      "CREATE INDEX `idx_dochist_created`   ON `doc_historico` (`created`)"
    ],
    "fields": [
      {
        "autogeneratePattern": "[a-z0-9]{15}",
        "hidden": false,
        "id": "text_dh_id",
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
        // cascadeDelete: true — histórico deletado junto com o documento pai
        "hidden": false,
        "id": "rel_dh_documento",
        "name": "documento_id",
        "type": "relation",
        "required": true,
        "presentable": false,
        "system": false,
        "cascadeDelete": true,
        "collectionId": docGerados.id,
        "maxSelect": 1, "minSelect": 0,
        "displayFields": []
      },
      {
        "hidden": false,
        "id": "select_dh_acao",
        "name": "acao",
        "type": "select",
        "required": true,
        "presentable": true,
        "system": false,
        "maxSelect": 1,
        "values": [
          "gerado",
          "visualizado",
          "editado",
          "aprovado",
          "cancelado",
          "nova_versao",
          "excluido"
        ]
      },
      {
        "hidden": false,
        "id": "text_dh_descricao",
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
        // Snapshot do conteúdo anterior — permite rastrear alterações de versão
        "hidden": false,
        "id": "text_dh_conteudo_anterior",
        "name": "conteudo_anterior",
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
        "id": "autodate_dh_created",
        "name": "created",
        "type": "autodate",
        "onCreate": true, "onUpdate": false,
        "presentable": false, "system": false
      },
      {
        "hidden": false,
        "id": "autodate_dh_updated",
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
      console.log("Collection doc_historico já existe, ignorando.");
      return;
    }
    throw e;
  }
}, (app) => {
  try {
    return app.delete(app.findCollectionByNameOrId("pbc_doc_historico"));
  } catch (e) {
    if (e.message.includes("no rows in result set")) return;
    throw e;
  }
});
