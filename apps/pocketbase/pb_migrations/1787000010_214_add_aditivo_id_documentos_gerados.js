/// <reference path="../pb_data/types.d.ts" />
// PASTA DE DOCUMENTOS (Lead / Cliente / Paciente) — 24/08/2026.
//
// Adiciona `documentos_gerados.aditivo_id` (relation → contrato_aditivos,
// opcional, não-único). Fecha o elo INEXISTENTE identificado na auditoria
// (docs/document-platform/PASTA_DOCUMENTOS_AUDITORIA_LINHAGEM_2026-08-24.md
// §6/§11/§13): hoje o PDF de um Aditivo Contratual não tem NENHUM campo que
// diga qual Aditivo específico ele representa — só compartilha `contrato_id`
// com o Contrato original e com qualquer outro Aditivo do mesmo contrato,
// o que causava colisão real no mecanismo de versionamento
// (`localizarUltimaVersaoGerada`, corrigido junto com este schema — ver
// `apps/web/src/lib/documentoLogicoWritePath.js`).
//
// NÃO há backfill para este campo — a auditoria concluiu (§14) que o
// vínculo histórico é IMPOSSÍVEL de recuperar com segurança para documentos
// já gerados (nenhuma heurística é usada). Documentos de Aditivo gerados
// antes desta migration permanecem intactos e acessíveis, só sem este
// vínculo estrutural — o campo nasce vazio para eles, por desenho.
//
// Aditiva, idempotente, reversível — mesmo padrão da migration 213 (par).
migrate((app) => {
  const collection = app.findCollectionByNameOrId("pbc_doc_gerados");
  const contratoAditivos = app.findCollectionByNameOrId("pbc_contrato_aditivos");

  const jaExiste = collection.fields.getByName("aditivo_id");
  if (jaExiste) {
    console.log("[214] Campo 'aditivo_id' já existe em documentos_gerados, ignorando.");
    return;
  }

  collection.fields.add(new Field({
    "hidden": false,
    "id": "rel_dg_aditivo_id",
    "name": "aditivo_id",
    "type": "relation",
    "required": false,
    "presentable": false,
    "system": false,
    "cascadeDelete": false,
    "collectionId": contratoAditivos.id,
    "maxSelect": 1, "minSelect": 0,
    "displayFields": []
  }));

  const indexesAtuais = collection.indexes || [];
  if (!indexesAtuais.some((sql) => sql.includes("idx_docger_aditivo"))) {
    collection.indexes = [
      ...indexesAtuais,
      "CREATE INDEX `idx_docger_aditivo` ON `documentos_gerados` (`aditivo_id`)",
    ];
  }

  try {
    return app.save(collection);
  } catch (e) {
    console.error("[214] Erro ao adicionar campo/índice 'aditivo_id':", e);
    throw e;
  }
}, (app) => {
  const collection = app.findCollectionByNameOrId("pbc_doc_gerados");
  collection.fields.removeByName("aditivo_id");
  collection.indexes = (collection.indexes || []).filter(
    (sql) => !sql.includes("idx_docger_aditivo")
  );
  return app.save(collection);
});
