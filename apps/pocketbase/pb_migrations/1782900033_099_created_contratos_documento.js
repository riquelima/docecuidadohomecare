/// <reference path="../pb_data/types.d.ts" />
// EPIC-CTR-001 — Sistema de Gestão Contratual, Bloco C (fundação de dados).
//
// Cria `contratos_documento`: o "documento vivo" do Contrato em Rascunho —
// uma CÓPIA INDEPENDENTE, materializada a partir de um Modelo Jurídico
// (`templates`, categoria "contrato") no momento em que o usuário clica
// "Gerar Contrato". A partir daí o contrato nunca mais referencia o Modelo
// Master; toda edição feita no Editor Contratual (TipTap, Bloco D) acontece
// aqui, nunca em `templates`.
//
// DECISÃO DE ARQUITETURA (aprovada pelo usuário, 2026-07-12): NÃO é extensão
// de `documentos_gerados` — aquela collection representa artefatos finais
// (PDF/DOCX/HTML gerados a partir de um documento fechado); esta representa
// o estado editável em progresso. Responsabilidades diferentes, collections
// diferentes.
//
// `clausulas_ids`/`categoria_modelo`/`subcategoria_modelo`/`tags_modelo`:
// campos preparados desde já para o Nível 2 (Biblioteca de Cláusulas, ainda
// não implementado — Bloco A/B desta mesma sprint) e para os "componentes
// reutilizáveis" (tabelas/blocos/seções) mencionados como visão futura —
// evita nova migration estrutural quando esses níveis forem construídos.
//
// Auditoria: mesmos 4 campos oficiais do projeto (workflow_id/origem_execucao/
// executado_por/executado_em — ver visitas_tecnicas mig. 090, contratos mig.
// 094), já nascendo com o enum final ["manual","workflow","isa","api","importacao"].
migrate((app) => {
  const contratosCollection = app.findCollectionByNameOrId("contratos");
  const templatesCollection = app.findCollectionByNameOrId("templates");

  const collection = new Collection({
    "createRule": "@request.auth.id != ''",
    "deleteRule": "@request.auth.id != ''",
    "fields": [
      {
        "autogeneratePattern": "[a-z0-9]{15}",
        "hidden": false,
        "id": "text_ctrdoc_id",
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
      { "hidden": false, "id": "relation_ctrdoc_contrato", "name": "contrato_id", "presentable": true, "primaryKey": false, "required": true, "system": false, "type": "relation", "cascadeDelete": true, "collectionId": contratosCollection.id, "displayFields": [], "maxSelect": 1, "minSelect": 0 },
      { "hidden": false, "id": "relation_ctrdoc_template", "name": "template_id", "presentable": false, "primaryKey": false, "required": true, "system": false, "type": "relation", "cascadeDelete": false, "collectionId": templatesCollection.id, "displayFields": [], "maxSelect": 1, "minSelect": 0 },
      { "hidden": false, "id": "text_ctrdoc_categoria_modelo", "name": "categoria_modelo", "presentable": true, "primaryKey": false, "required": false, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_ctrdoc_subcategoria_modelo", "name": "subcategoria_modelo", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "json_ctrdoc_tags_modelo", "name": "tags_modelo", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "json", "maxSize": 2000000 },
      { "hidden": false, "id": "text_ctrdoc_conteudo", "name": "conteudo_html", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "number_ctrdoc_versao_atual", "name": "versao_atual", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "number", "max": null, "min": 1, "onlyInt": true },
      { "hidden": false, "id": "json_ctrdoc_clausulas_ids", "name": "clausulas_ids", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "json", "maxSize": 2000000 },
      { "hidden": false, "id": "select_ctrdoc_status", "name": "status", "presentable": true, "primaryKey": false, "required": true, "system": false, "type": "select", "maxSelect": 1, "values": ["rascunho", "congelado"] },
      { "hidden": false, "id": "date_ctrdoc_congelamento", "name": "data_congelamento", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "date", "max": "", "min": "" },
      { "hidden": false, "id": "text_ctrdoc_congelado_por", "name": "congelado_por", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_ctrdoc_wf_id", "name": "workflow_id", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "select_ctrdoc_origem_exec", "name": "origem_execucao", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "select", "maxSelect": 1, "values": ["manual", "workflow", "isa", "api", "importacao"] },
      { "hidden": false, "id": "text_ctrdoc_exec_por", "name": "executado_por", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "date_ctrdoc_exec_em", "name": "executado_em", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "date", "max": "", "min": "" },
      { "hidden": false, "id": "autodate_ctrdoc_created", "name": "created", "onCreate": true, "onUpdate": false, "presentable": false, "system": false, "type": "autodate" },
      { "hidden": false, "id": "autodate_ctrdoc_updated", "name": "updated", "onCreate": true, "onUpdate": true, "presentable": false, "system": false, "type": "autodate" }
    ],
    "id": "pbc_contratos_documento",
    "indexes": [
      "CREATE UNIQUE INDEX `idx_ctrdoc_contrato_unico` ON `contratos_documento` (`contrato_id`)"
    ],
    "listRule": "@request.auth.id != ''",
    "name": "contratos_documento",
    "system": false,
    "type": "base",
    "updateRule": "@request.auth.id != ''",
    "viewRule": "@request.auth.id != ''"
  });

  try {
    return app.save(collection);
  } catch (e) {
    if (e.message.includes("Collection name must be unique")) {
      console.log("[099-contratos-documento] Collection already exists, skipping");
      return;
    }
    throw e;
  }
}, (app) => {
  try {
    const collection = app.findCollectionByNameOrId("pbc_contratos_documento");
    return app.delete(collection);
  } catch (e) {
    if (e.message.includes("no rows in result set")) {
      console.log("[099-contratos-documento] Collection not found, skipping revert");
      return;
    }
    throw e;
  }
})
