/// <reference path="../pb_data/types.d.ts" />
// DDS-1 · B13 — Migração do Legado + Cutover
// Collection: sdp_template_versoes — histórico imutável de versões dos
// templates da SDP (09_TEMPLATE_REGISTRY.md §2 "Histórico"; CT-09
// snapshot-antes-de-update). Espelha o padrão já usado por
// `template_versoes` (legado, mig 021): uma linha por entrada do array
// `historico` que o núcleo síncrono do Registry já mantém em memória —
// esta collection é o backing durável dessa mesma trilha, nunca uma segunda
// fonte de verdade (a fonte lógica continua sendo o núcleo do Registry).
//
// cascadeDelete: false em `template` — histórico preservado mesmo se o
// template pai for removido (mesma decisão da migration 021 legada).
migrate((app) => {
  const sdpTemplates = app.findCollectionByNameOrId("pbc_sdp_templates");

  const collection = new Collection({
    "createRule": "@request.auth.id != ''",
    "deleteRule": "@request.auth.id != ''",
    "listRule":   "@request.auth.id != ''",
    "viewRule":   "@request.auth.id != ''",
    "updateRule": "@request.auth.id != ''",
    "name": "sdp_template_versoes",
    "type": "base",
    "system": false,
    "id": "pbc_sdp_tpl_versoes",
    "indexes": [
      "CREATE INDEX `idx_sdptplver_template` ON `sdp_template_versoes` (`template`)",
      "CREATE UNIQUE INDEX `idx_sdptplver_template_versao` ON `sdp_template_versoes` (`template`, `versao`)",
      "CREATE INDEX `idx_sdptplver_data` ON `sdp_template_versoes` (`data`)"
    ],
    "fields": [
      {
        "autogeneratePattern": "[a-z0-9]{15}",
        "hidden": false,
        "id": "text_sdptv_id",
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
        "id": "rel_sdptv_template",
        "name": "template",
        "type": "relation",
        "required": true,
        "presentable": false,
        "system": false,
        "cascadeDelete": false,
        "collectionId": sdpTemplates.id,
        "maxSelect": 1, "minSelect": 0,
        "displayFields": []
      },
      {
        "hidden": false,
        "id": "number_sdptv_versao",
        "name": "versao",
        "type": "number",
        "required": true,
        "presentable": true,
        "system": false,
        "max": null, "min": 1, "onlyInt": true
      },
      {
        // Snapshot completo da árvore semântica NESTA versão (CT-09).
        "hidden": false,
        "id": "json_sdptv_arvore",
        "name": "arvore",
        "type": "json",
        "required": true,
        "presentable": false,
        "system": false,
        "maxSize": 5000000
      },
      {
        "hidden": false,
        "id": "text_sdptv_motivo",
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
        "id": "text_sdptv_autor",
        "name": "autor",
        "type": "text",
        "required": false,
        "presentable": false,
        "system": false,
        "autogeneratePattern": "",
        "max": 0, "min": 0,
        "pattern": ""
      },
      {
        // Timestamp ISO gerado pelo núcleo síncrono do Registry (fidelidade
        // à entrada de histórico em memória — distinto do `created` autodate).
        "hidden": false,
        "id": "text_sdptv_data",
        "name": "data",
        "type": "text",
        "required": true,
        "presentable": false,
        "system": false,
        "autogeneratePattern": "",
        "max": 0, "min": 0,
        "pattern": ""
      },
      {
        "hidden": false,
        "id": "autodate_sdptv_created",
        "name": "created",
        "type": "autodate",
        "onCreate": true, "onUpdate": false,
        "presentable": false, "system": false
      },
      {
        "hidden": false,
        "id": "autodate_sdptv_updated",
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
      console.log("Collection sdp_template_versoes já existe, ignorando.");
      return;
    }
    throw e;
  }
}, (app) => {
  try {
    return app.delete(app.findCollectionByNameOrId("pbc_sdp_tpl_versoes"));
  } catch (e) {
    if (e.message.includes("no rows in result set")) return;
    throw e;
  }
});
