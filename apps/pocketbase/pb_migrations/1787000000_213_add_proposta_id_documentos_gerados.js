/// <reference path="../pb_data/types.d.ts" />
// PASTA DE DOCUMENTOS (Lead / Cliente / Paciente) — 24/08/2026.
//
// Adiciona `documentos_gerados.proposta_id` (relation → propostas, opcional,
// não-único). Fecha o elo estruturalmente frágil identificado na auditoria
// (docs/document-platform/PASTA_DOCUMENTOS_AUDITORIA_LINHAGEM_2026-08-24.md
// §5/§11/§13): hoje o vínculo com Proposta só existe dentro de
// `dados_snapshot._meta.proposta_id` (JSON serializado em texto), localizado
// por busca de substring (`~`), sem integridade referencial garantida pelo
// banco. Esta migration NÃO remove nem substitui a chave dentro do JSON —
// o campo estruturado passa a ser a fonte oficial a partir de agora; o JSON
// permanece por compatibilidade histórica com documentos gerados antes desta
// migration (ver migration 215 para o backfill determinístico).
//
// Aditiva, idempotente, reversível — mesmo padrão de
// `1782900211_145_add_documento_logico_id_documentos_gerados.js`.
migrate((app) => {
  const collection = app.findCollectionByNameOrId("pbc_doc_gerados");
  const propostas = app.findCollectionByNameOrId("propostas");

  const jaExiste = collection.fields.getByName("proposta_id");
  if (jaExiste) {
    console.log("[213] Campo 'proposta_id' já existe em documentos_gerados, ignorando.");
    return;
  }

  collection.fields.add(new Field({
    "hidden": false,
    "id": "rel_dg_proposta_id",
    "name": "proposta_id",
    "type": "relation",
    "required": false,
    "presentable": false,
    "system": false,
    "cascadeDelete": false,
    "collectionId": propostas.id,
    "maxSelect": 1, "minSelect": 0,
    "displayFields": []
  }));

  const indexesAtuais = collection.indexes || [];
  if (!indexesAtuais.some((sql) => sql.includes("idx_docger_proposta"))) {
    collection.indexes = [
      ...indexesAtuais,
      "CREATE INDEX `idx_docger_proposta` ON `documentos_gerados` (`proposta_id`)",
    ];
  }

  try {
    return app.save(collection);
  } catch (e) {
    console.error("[213] Erro ao adicionar campo/índice 'proposta_id':", e);
    throw e;
  }
}, (app) => {
  const collection = app.findCollectionByNameOrId("pbc_doc_gerados");
  collection.fields.removeByName("proposta_id");
  collection.indexes = (collection.indexes || []).filter(
    (sql) => !sql.includes("idx_docger_proposta")
  );
  return app.save(collection);
});
