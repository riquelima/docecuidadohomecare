/// <reference path="../pb_data/types.d.ts" />
// Sprint 8.1 — Consolidação do Motor Documental
// Collection: template_versoes — histórico imutável de versões de templates
//
// Toda vez que um template é editado e salvo com conteúdo diferente,
// a versão anterior é registrada aqui antes de sobrescrever o template original.
// Isso garante rastreabilidade completa: documentos_gerados.versao_template
// pode ser cruzado com template_versoes para reconstruir o estado exato usado.
//
// cascadeDelete: false em template_id — histórico preservado mesmo se template deletado.
migrate((app) => {
  const templates = app.findCollectionByNameOrId("pbc_doc_templates");

  const collection = new Collection({
    "createRule": "@request.auth.id != ''",
    "deleteRule": "@request.auth.id != ''",
    "listRule":   "@request.auth.id != ''",
    "viewRule":   "@request.auth.id != ''",
    "updateRule": "@request.auth.id != ''",
    "name": "template_versoes",
    "type": "base",
    "system": false,
    "id": "pbc_tpl_versoes",
    "indexes": [
      "CREATE INDEX `idx_tplver_template` ON `template_versoes` (`template_id`)",
      "CREATE UNIQUE INDEX `idx_tplver_template_versao` ON `template_versoes` (`template_id`, `versao`)",
      "CREATE INDEX `idx_tplver_created`  ON `template_versoes` (`created`)"
    ],
    "fields": [
      {
        "autogeneratePattern": "[a-z0-9]{15}",
        "hidden": false,
        "id": "text_tv_id",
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
        // Referência ao template pai — não-cascade para preservar história
        "hidden": false,
        "id": "rel_tv_template",
        "name": "template_id",
        "type": "relation",
        "required": true,
        "presentable": false,
        "system": false,
        "cascadeDelete": false,
        "collectionId": templates.id,
        "maxSelect": 1, "minSelect": 0,
        "displayFields": []
      },
      {
        // Número sequencial da versão (1, 2, 3…)
        "hidden": false,
        "id": "number_tv_versao",
        "name": "versao",
        "type": "number",
        "required": true,
        "presentable": true,
        "system": false,
        "max": null, "min": 1, "onlyInt": true
      },
      {
        // Nome do template nesta versão (pode ter mudado)
        "hidden": false,
        "id": "text_tv_nome",
        "name": "nome_snapshot",
        "type": "text",
        "required": false,
        "presentable": false,
        "system": false,
        "autogeneratePattern": "",
        "max": 0, "min": 0,
        "pattern": ""
      },
      {
        // Conteúdo HTML exato desta versão do template
        "hidden": false,
        "id": "text_tv_conteudo",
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
        // Lista de placeholders detectados nesta versão
        "hidden": false,
        "id": "json_tv_placeholders",
        "name": "placeholders_usados",
        "type": "json",
        "required": false,
        "presentable": false,
        "system": false,
        "maxSize": 10000
      },
      {
        // Motivo opcional para criação desta versão
        "hidden": false,
        "id": "text_tv_motivo",
        "name": "motivo",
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
        "id": "autodate_tv_created",
        "name": "created",
        "type": "autodate",
        "onCreate": true, "onUpdate": false,
        "presentable": false, "system": false
      },
      {
        "hidden": false,
        "id": "autodate_tv_updated",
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
      console.log("Collection template_versoes já existe, ignorando.");
      return;
    }
    throw e;
  }
}, (app) => {
  try {
    return app.delete(app.findCollectionByNameOrId("pbc_tpl_versoes"));
  } catch (e) {
    if (e.message.includes("no rows in result set")) return;
    throw e;
  }
});
