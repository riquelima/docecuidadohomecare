/// <reference path="../pb_data/types.d.ts" />
// PLATAFORMA DOCUMENTAL CORPORATIVA — Biblioteca Corporativa de Componentes
// Documentais, Bloco A (fundação de dados).
//
// Encerrada a evolução estrutural do Módulo Contratual (Bloco D.7, EPIC-CTR-001)
// — decisão explícita do usuário (2026-07-12): a antiga "Biblioteca de
// Cláusulas" deixa de ser uma extensão de Contratos e passa a ser um serviço
// da PLATAFORMA inteira (Propostas, Contratos, Aditivos, Distratos, Atas,
// PAD, Evoluções, Relatórios, Declarações, Termos, Recibos, Comunicados,
// Notificações e documentos futuros), com tipos além de cláusula (bloco,
// seção, tabela, checklist, quadro, assinatura, rodapé, cabeçalho, aviso,
// callout, cronograma, quadro financeiro, quadro assistencial, componente
// jurídico).
//
// REAPROVEITAMENTO (mapeamento feito antes desta migration):
//   - `categoria_id` referencia `categorias_documento` (migration 066) — as
//     6 categorias (Comercial/Contratual/Assistencial/Financeiro/RH/
//     Administrativo) já são o eixo de categorização da plataforma; não nasce
//     um segundo sistema de categorias aqui.
//   - `tags` (json) segue o mesmo padrão de `placeholder_catalog.
//     categorias_aplicaveis` (migration 067) — subcategoria/granularidade
//     fica em tags livres, sem nova collection (decisão do usuário).
//   - Auditoria: os mesmos 4 campos oficiais do projeto (workflow_id/
//     origem_execucao/executado_por/executado_em).
//   - Versionamento: collection irmã `componentes_documentais_versoes`
//     (próxima migration), append-only, mesmo espírito de
//     `contratos_documento_versoes` (Bloco C.1, EPIC-CTR-001) — histórico
//     nunca sobrescrito.
//
// `contratos_documento.clausulas_ids`/`categoria_modelo`/`subcategoria_modelo`/
// `tags_modelo` (migration 099) já tinham sido deixados preparados para este
// momento — `clausulas_ids` no Documento Vivo do Contrato passa a referenciar
// IDs desta collection quando a inserção de componentes chegar ao Editor
// Contratual (Bloco D/E desta mesma frente).
migrate((app) => {
  const categoriasCollection = app.findCollectionByNameOrId("categorias_documento");

  const collection = new Collection({
    "createRule": "@request.auth.id != ''",
    "deleteRule": "@request.auth.id != '' && @request.auth.role = 'admin'",
    "fields": [
      {
        "autogeneratePattern": "[a-z0-9]{15}",
        "hidden": false,
        "id": "text_compdoc_id",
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
      { "hidden": false, "id": "text_compdoc_nome", "name": "nome", "presentable": true, "primaryKey": false, "required": true, "system": false, "type": "text", "autogeneratePattern": "", "max": 150, "min": 0, "pattern": "" },
      // Tipo do componente — bem além de "cláusula".
      { "hidden": false, "id": "select_compdoc_tipo", "name": "tipo", "presentable": true, "primaryKey": false, "required": true, "system": false, "type": "select", "maxSelect": 1, "values": [
        "clausula", "bloco", "secao", "tabela", "checklist", "quadro",
        "assinatura", "rodape", "cabecalho", "aviso", "callout", "cronograma",
        "quadro_financeiro", "quadro_assistencial", "componente_juridico"
      ] },
      // Reaproveita `categorias_documento` — mesma categorização de Templates.
      { "hidden": false, "id": "relation_compdoc_categoria", "name": "categoria_id", "presentable": true, "primaryKey": false, "required": false, "system": false, "type": "relation", "cascadeDelete": false, "collectionId": categoriasCollection.id, "displayFields": [], "maxSelect": 1, "minSelect": 0 },
      // Subcategoria/granularidade livre — mesmo padrão de placeholder_catalog.categorias_aplicaveis.
      { "hidden": false, "id": "json_compdoc_tags", "name": "tags", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "json", "maxSize": 20000 },
      { "hidden": false, "id": "text_compdoc_descricao", "name": "descricao", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      // Conteúdo HTML — pode conter {{PLACEHOLDERS}}, resolvidos normalmente
      // pelo mesmo passe único de `placeholderResolver.js` depois de inserido.
      { "hidden": false, "id": "text_compdoc_conteudo", "name": "conteudo_html", "presentable": false, "primaryKey": false, "required": true, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "bool_compdoc_ativo", "name": "ativo", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "bool" },
      { "hidden": false, "id": "number_compdoc_versao_atual", "name": "versao_atual", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "number", "max": null, "min": 1, "onlyInt": true },
      // Auditoria oficial (workflow_id/origem_execucao/executado_por/executado_em).
      { "hidden": false, "id": "text_compdoc_wf_id", "name": "workflow_id", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "select_compdoc_origem_exec", "name": "origem_execucao", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "select", "maxSelect": 1, "values": ["manual", "workflow", "isa", "api", "importacao"] },
      { "hidden": false, "id": "text_compdoc_exec_por", "name": "executado_por", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "date_compdoc_exec_em", "name": "executado_em", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "date", "max": "", "min": "" },
      { "hidden": false, "id": "autodate_compdoc_created", "name": "created", "onCreate": true, "onUpdate": false, "presentable": false, "system": false, "type": "autodate" },
      { "hidden": false, "id": "autodate_compdoc_updated", "name": "updated", "onCreate": true, "onUpdate": true, "presentable": false, "system": false, "type": "autodate" }
    ],
    "id": "pbc_componentes_documentais",
    "indexes": [
      "CREATE INDEX `idx_compdoc_tipo` ON `componentes_documentais` (`tipo`)",
      "CREATE INDEX `idx_compdoc_categoria` ON `componentes_documentais` (`categoria_id`)",
      "CREATE INDEX `idx_compdoc_ativo` ON `componentes_documentais` (`ativo`)"
    ],
    "listRule": "@request.auth.id != ''",
    "name": "componentes_documentais",
    "system": false,
    "type": "base",
    "updateRule": "@request.auth.id != ''",
    "viewRule": "@request.auth.id != ''"
  });

  try {
    return app.save(collection);
  } catch (e) {
    if (e.message.includes("Collection name must be unique")) {
      console.log("[103-componentes-documentais] Collection already exists, skipping");
      return;
    }
    throw e;
  }
}, (app) => {
  try {
    const collection = app.findCollectionByNameOrId("pbc_componentes_documentais");
    return app.delete(collection);
  } catch (e) {
    if (e.message.includes("no rows in result set")) {
      console.log("[103-componentes-documentais] Collection not found, skipping revert");
      return;
    }
    throw e;
  }
})
