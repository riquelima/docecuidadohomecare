/// <reference path="../pb_data/types.d.ts" />
// EPIC-CTR-001 — Sistema de Gestão Contratual, Bloco C (fundação de dados).
//
// Cria `contratos_documento_versoes`: snapshot IMUTÁVEL a cada edição do
// documento vivo (`contratos_documento`), enquanto o Contrato estiver em
// Rascunho. Cada linha é uma versão fechada (nunca editada depois de criada)
// — mesmo princípio de `template_versoes` (migration 021), mas
// deliberadamente uma collection própria e independente (decisão do
// usuário, 2026-07-12: "Template e Contrato possuem ciclos de vida
// independentes" — não reaproveitar `template_versoes` aqui).
//
// `cascadeDelete: false` no vínculo com `contratos_documento` — o histórico
// de versões deve sobreviver mesmo que o documento vivo seja removido
// (mesma política já usada em `template_versoes`/`documentos_gerados` para
// `template_id`).
migrate((app) => {
  const contratosDocumentoCollection = app.findCollectionByNameOrId("contratos_documento");

  const collection = new Collection({
    "createRule": "@request.auth.id != ''",
    "deleteRule": "@request.auth.id != ''",
    "fields": [
      {
        "autogeneratePattern": "[a-z0-9]{15}",
        "hidden": false,
        "id": "text_ctrdocv_id",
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
      { "hidden": false, "id": "relation_ctrdocv_ctrdoc", "name": "contrato_documento_id", "presentable": true, "primaryKey": false, "required": true, "system": false, "type": "relation", "cascadeDelete": false, "collectionId": contratosDocumentoCollection.id, "displayFields": [], "maxSelect": 1, "minSelect": 0 },
      { "hidden": false, "id": "number_ctrdocv_versao", "name": "versao", "presentable": true, "primaryKey": false, "required": true, "system": false, "type": "number", "max": null, "min": 1, "onlyInt": true },
      { "hidden": false, "id": "text_ctrdocv_conteudo", "name": "conteudo_html", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_ctrdocv_resumo", "name": "resumo_alteracao", "presentable": true, "primaryKey": false, "required": false, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "json_ctrdocv_clausulas_ids", "name": "clausulas_ids", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "json", "maxSize": 2000000 },
      { "hidden": false, "id": "text_ctrdocv_autor", "name": "autor", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_ctrdocv_wf_id", "name": "workflow_id", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "select_ctrdocv_origem_exec", "name": "origem_execucao", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "select", "maxSelect": 1, "values": ["manual", "workflow", "isa", "api", "importacao"] },
      { "hidden": false, "id": "text_ctrdocv_exec_por", "name": "executado_por", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "date_ctrdocv_exec_em", "name": "executado_em", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "date", "max": "", "min": "" },
      { "hidden": false, "id": "autodate_ctrdocv_created", "name": "created", "onCreate": true, "onUpdate": false, "presentable": false, "system": false, "type": "autodate" }
    ],
    "id": "pbc_contratos_documento_versoes",
    "indexes": [
      "CREATE UNIQUE INDEX `idx_ctrdocv_versao_unica` ON `contratos_documento_versoes` (`contrato_documento_id`, `versao`)"
    ],
    "listRule": "@request.auth.id != ''",
    "name": "contratos_documento_versoes",
    "system": false,
    "type": "base",
    "updateRule": "@request.auth.id != ''",
    "viewRule": "@request.auth.id != ''"
  });

  try {
    return app.save(collection);
  } catch (e) {
    if (e.message.includes("Collection name must be unique")) {
      console.log("[100-contratos-documento-versoes] Collection already exists, skipping");
      return;
    }
    throw e;
  }
}, (app) => {
  try {
    const collection = app.findCollectionByNameOrId("pbc_contratos_documento_versoes");
    return app.delete(collection);
  } catch (e) {
    if (e.message.includes("no rows in result set")) {
      console.log("[100-contratos-documento-versoes] Collection not found, skipping revert");
      return;
    }
    throw e;
  }
})
