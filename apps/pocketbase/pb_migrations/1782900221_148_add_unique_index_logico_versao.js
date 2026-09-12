/// <reference path="../pb_data/types.d.ts" />
// Sprint Técnico 2 · B-10 — Correção de sequenciamento (Document Center, SDP-4)
//
// Cria o índice ÚNICO `idx_docger_logico_versao` (documento_logico_id,
// versao) em `documentos_gerados` — movido da migration 145 para AQUI,
// depois do backfill (146), para corrigir um bug de sequenciamento
// detectado em execução real:
//
// CAUSA RAIZ: campos `relation` do PocketBase, quando não preenchidos, são
// persistidos como STRING VAZIA (`''`), não como SQL `NULL`. A migration
// 145 original presumia `NULL` (que nunca colide consigo mesmo num índice
// único) — mas o valor real é `''`, que colide normalmente como qualquer
// outro valor. Como todo `documentos_gerados` existente tinha
// `documento_logico_id = ''` e `versao = 1` (hardcoded em ambos os
// produtores), criar o índice único antes do backfill provocava uma
// violação de unicidade determinística: `UNIQUE constraint failed:
// documentos_gerados.documento_logico_id, documentos_gerados.versao`.
//
// CORREÇÃO: a migration 145 agora cria só o campo + o índice simples
// `idx_docger_logico`; a 146 faz o backfill 1:1 (todo registro passa a ter
// um `documento_logico_id` distinto); esta migration (148), executada
// depois, cria o índice único sobre dados já consistentes — nenhuma
// colisão possível, porque cada linha já tem um `documento_logico_id`
// próprio antes de chegar aqui.
//
// Nenhuma decisão arquitetural muda — o índice único continua exatamente
// o especificado na Etapa 1 aprovada (`(documento_logico_id, versao)`,
// mesmo padrão de `idx_ctrdocv_versao_unica`, migration 100); só a ORDEM
// de criação foi corrigida.
migrate((app) => {
  const collection = app.findCollectionByNameOrId("pbc_doc_gerados");

  const indexesAtuais = collection.indexes || [];
  if (indexesAtuais.some((sql) => sql.includes("idx_docger_logico_versao"))) {
    console.log("[148] Índice único 'idx_docger_logico_versao' já existe, ignorando.");
    return;
  }

  collection.indexes = [
    ...indexesAtuais,
    "CREATE UNIQUE INDEX `idx_docger_logico_versao` ON `documentos_gerados` (`documento_logico_id`, `versao`)",
  ];

  try {
    return app.save(collection);
  } catch (e) {
    console.error("[148] Erro ao criar índice único 'idx_docger_logico_versao':", e);
    throw e;
  }
}, (app) => {
  const collection = app.findCollectionByNameOrId("pbc_doc_gerados");
  collection.indexes = (collection.indexes || []).filter(
    (sql) => !sql.includes("idx_docger_logico_versao")
  );
  return app.save(collection);
});
