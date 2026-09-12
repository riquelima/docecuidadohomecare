/// <reference path="../pb_data/types.d.ts" />
// Sprint 8 — Módulo de Documentos (Fase 1)
// Collection: documentos_gerados — armazena documentos gerados a partir de templates
// Snapshot completo: conteudo_gerado + dados_snapshot garantem imutabilidade histórica
migrate((app) => {
  const templates  = app.findCollectionByNameOrId("pbc_doc_templates");
  const pacientes  = app.findCollectionByNameOrId("pacientes");
  const cuidadoras = app.findCollectionByNameOrId("cuidadoras");
  const contratos  = app.findCollectionByNameOrId("pbc_contratos");

  const collection = new Collection({
    "createRule": "@request.auth.id != ''",
    "deleteRule": "@request.auth.id != ''",
    "listRule":   "@request.auth.id != ''",
    "viewRule":   "@request.auth.id != ''",
    "updateRule": "@request.auth.id != ''",
    "name": "documentos_gerados",
    "type": "base",
    "system": false,
    "id": "pbc_doc_gerados",
    "indexes": [
      "CREATE INDEX `idx_docger_template` ON `documentos_gerados` (`template_id`)",
      "CREATE INDEX `idx_docger_paciente` ON `documentos_gerados` (`paciente_id`)",
      "CREATE INDEX `idx_docger_status`   ON `documentos_gerados` (`status`)",
      "CREATE INDEX `idx_docger_created`  ON `documentos_gerados` (`created`)"
    ],
    "fields": [
      {
        "autogeneratePattern": "[a-z0-9]{15}",
        "hidden": false,
        "id": "text_dg_id",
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
        // Referência ao template originador (não-cascade: manter documento mesmo se template deletado)
        "hidden": false,
        "id": "rel_dg_template",
        "name": "template_id",
        "type": "relation",
        "required": false,
        "presentable": false,
        "system": false,
        "cascadeDelete": false,
        "collectionId": templates.id,
        "maxSelect": 1, "minSelect": 0,
        "displayFields": []
      },
      {
        "hidden": false,
        "id": "text_dg_titulo",
        "name": "titulo",
        "type": "text",
        "required": true,
        "presentable": true,
        "system": false,
        "autogeneratePattern": "",
        "max": 0, "min": 0,
        "pattern": ""
      },
      {
        // HTML renderizado — conteúdo final com todos os placeholders substituídos
        "hidden": false,
        "id": "text_dg_conteudo",
        "name": "conteudo_gerado",
        "type": "text",
        "required": true,
        "presentable": false,
        "system": false,
        "autogeneratePattern": "",
        "max": 0, "min": 0,
        "pattern": ""
      },
      {
        // Snapshot JSON dos dados usados na geração (preserva histórico mesmo com alterações cadastrais)
        "hidden": false,
        "id": "json_dg_snapshot",
        "name": "dados_snapshot",
        "type": "json",
        "required": false,
        "presentable": false,
        "system": false,
        "maxSize": 50000
      },
      {
        "hidden": false,
        "id": "select_dg_status",
        "name": "status",
        "type": "select",
        "required": false,
        "presentable": false,
        "system": false,
        "maxSelect": 1,
        "values": ["rascunho", "gerado", "aprovado", "cancelado"]
      },
      {
        "hidden": false,
        "id": "rel_dg_paciente",
        "name": "paciente_id",
        "type": "relation",
        "required": false,
        "presentable": false,
        "system": false,
        "cascadeDelete": false,
        "collectionId": pacientes.id,
        "maxSelect": 1, "minSelect": 0,
        "displayFields": []
      },
      {
        "hidden": false,
        "id": "rel_dg_profissional",
        "name": "profissional_id",
        "type": "relation",
        "required": false,
        "presentable": false,
        "system": false,
        "cascadeDelete": false,
        "collectionId": cuidadoras.id,
        "maxSelect": 1, "minSelect": 0,
        "displayFields": []
      },
      {
        "hidden": false,
        "id": "rel_dg_contrato",
        "name": "contrato_id",
        "type": "relation",
        "required": false,
        "presentable": false,
        "system": false,
        "cascadeDelete": false,
        "collectionId": contratos.id,
        "maxSelect": 1, "minSelect": 0,
        "displayFields": []
      },
      {
        "hidden": false,
        "id": "number_dg_versao",
        "name": "versao",
        "type": "number",
        "required": false,
        "presentable": false,
        "system": false,
        "max": null, "min": 1, "onlyInt": true
      },
      {
        "hidden": false,
        "id": "autodate_dg_created",
        "name": "created",
        "type": "autodate",
        "onCreate": true, "onUpdate": false,
        "presentable": false, "system": false
      },
      {
        "hidden": false,
        "id": "autodate_dg_updated",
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
      console.log("Collection documentos_gerados já existe, ignorando.");
      return;
    }
    throw e;
  }
}, (app) => {
  try {
    return app.delete(app.findCollectionByNameOrId("pbc_doc_gerados"));
  } catch (e) {
    if (e.message.includes("no rows in result set")) return;
    throw e;
  }
});
