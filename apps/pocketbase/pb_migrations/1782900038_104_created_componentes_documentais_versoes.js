/// <reference path="../pb_data/types.d.ts" />
// PLATAFORMA DOCUMENTAL CORPORATIVA — Biblioteca Corporativa de Componentes
// Documentais, Bloco A (fundação de dados).
//
// Cria `componentes_documentais_versoes`: snapshot IMUTÁVEL a cada edição de
// um componente da Biblioteca — append-only, nunca sobrescreve, mesmo
// princípio de `contratos_documento_versoes` (EPIC-CTR-001, Bloco C.1).
// Collection própria e independente (não reaproveita `template_versoes` nem
// `contratos_documento_versoes`) — mesma decisão já tomada para o módulo
// contratual: cada família de documento tem seu próprio ciclo de vida de
// versionamento.
//
// `cascadeDelete: false` no vínculo com `componentes_documentais` — o
// histórico de versões sobrevive mesmo que o componente seja removido
// (mesma política de `contratos_documento_versoes`/`template_versoes`).
migrate((app) => {
  const componentesCollection = app.findCollectionByNameOrId("componentes_documentais");

  const collection = new Collection({
    "createRule": "@request.auth.id != ''",
    "deleteRule": "@request.auth.id != ''",
    "fields": [
      {
        "autogeneratePattern": "[a-z0-9]{15}",
        "hidden": false,
        "id": "text_compdocv_id",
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
      { "hidden": false, "id": "relation_compdocv_comp", "name": "componente_id", "presentable": true, "primaryKey": false, "required": true, "system": false, "type": "relation", "cascadeDelete": false, "collectionId": componentesCollection.id, "displayFields": [], "maxSelect": 1, "minSelect": 0 },
      { "hidden": false, "id": "number_compdocv_versao", "name": "versao", "presentable": true, "primaryKey": false, "required": true, "system": false, "type": "number", "max": null, "min": 1, "onlyInt": true },
      { "hidden": false, "id": "text_compdocv_conteudo", "name": "conteudo_html", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_compdocv_resumo", "name": "resumo_alteracao", "presentable": true, "primaryKey": false, "required": false, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_compdocv_autor", "name": "autor", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_compdocv_wf_id", "name": "workflow_id", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "select_compdocv_origem_exec", "name": "origem_execucao", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "select", "maxSelect": 1, "values": ["manual", "workflow", "isa", "api", "importacao"] },
      { "hidden": false, "id": "text_compdocv_exec_por", "name": "executado_por", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "date_compdocv_exec_em", "name": "executado_em", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "date", "max": "", "min": "" },
      { "hidden": false, "id": "autodate_compdocv_created", "name": "created", "onCreate": true, "onUpdate": false, "presentable": false, "system": false, "type": "autodate" }
    ],
    "id": "pbc_componentes_documentais_versoes",
    "indexes": [
      "CREATE UNIQUE INDEX `idx_compdocv_versao_unica` ON `componentes_documentais_versoes` (`componente_id`, `versao`)"
    ],
    "listRule": "@request.auth.id != ''",
    "name": "componentes_documentais_versoes",
    "system": false,
    "type": "base",
    "updateRule": "@request.auth.id != ''",
    "viewRule": "@request.auth.id != ''"
  });

  try {
    return app.save(collection);
  } catch (e) {
    if (e.message.includes("Collection name must be unique")) {
      console.log("[104-componentes-documentais-versoes] Collection already exists, skipping");
      return;
    }
    throw e;
  }
}, (app) => {
  try {
    const collection = app.findCollectionByNameOrId("pbc_componentes_documentais_versoes");
    return app.delete(collection);
  } catch (e) {
    if (e.message.includes("no rows in result set")) {
      console.log("[104-componentes-documentais-versoes] Collection not found, skipping revert");
      return;
    }
    throw e;
  }
})
