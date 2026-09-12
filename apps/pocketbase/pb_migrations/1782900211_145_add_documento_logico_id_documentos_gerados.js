/// <reference path="../pb_data/types.d.ts" />
// Sprint Técnico 2 · B-10 — Cadeia de versões (Document Center, SDP-4)
//
// Adiciona `documento_logico_id` (relation → documentos_logicos, opcional)
// em `documentos_gerados` — o elo que agrupa múltiplas linhas dessa
// collection como versões de um mesmo Documento Lógico. Opcional porque
// documentos já existentes só recebem o vínculo no backfill seguinte (146);
// nenhum documento futuro deve ficar sem esse campo preenchido (fora do
// escopo estrutural desta migration — depende do write-path que ainda gera
// documentos, tratado em incremento de aplicação, não aqui).
//
// CORREÇÃO (bug de sequenciamento, detectado em execução real — ver
// migration 148): esta migration NÃO cria mais o índice ÚNICO
// `(documento_logico_id, versao)` — só o campo e o índice simples
// `idx_docger_logico`. O índice único foi movido para a migration 148,
// para ser criado SOMENTE APÓS o backfill (146) ter dado a cada registro
// existente um `documento_logico_id` genuinamente distinto.
//
// Causa raiz do bug original: campos `relation` do PocketBase, quando não
// preenchidos, são persistidos como STRING VAZIA (`''`), não como SQL
// `NULL` — ao contrário da suposição original desta migration (`NULL`
// nunca colide consigo mesmo num índice único; `''` colide normalmente,
// como qualquer valor comum). Como todo registro pré-existente tem
// `documento_logico_id = ''` e `versao = 1` (hardcoded em ambos os
// produtores, `geracao-consumidor/index.js` e `documentEngine/index.js`),
// criar o índice único aqui — antes do backfill — provoca uma violação de
// unicidade determinística (`('', 1)` duplicado entre quaisquer 2+
// documentos existentes), confirmada em execução real do PocketBase.
//
// Não cria uma collection de "versões" separada: cada linha de
// `documentos_gerados` já é, por si, um snapshot imutável (ADR-014 D-06,
// geração idempotente) — a cadeia é simplesmente o conjunto de linhas que
// compartilham `documento_logico_id`, ordenado por `versao` (campo já
// existente desde a migration 020). Decisão já registrada na especificação
// de engenharia aprovada (Sprint Técnico 2, Etapa 1) e não alterada por
// esta correção — só a ORDEM de criação do índice único mudou.
migrate((app) => {
  const collection = app.findCollectionByNameOrId("pbc_doc_gerados");
  const documentosLogicos = app.findCollectionByNameOrId("pbc_documentos_logicos");

  const jaExiste = collection.fields.getByName("documento_logico_id");
  if (jaExiste) {
    console.log("[145] Campo 'documento_logico_id' já existe em documentos_gerados, ignorando.");
    return;
  }

  collection.fields.add(new Field({
    "hidden": false,
    "id": "rel_dg_documento_logico",
    "name": "documento_logico_id",
    "type": "relation",
    "required": false,
    "presentable": false,
    "system": false,
    "cascadeDelete": false,
    "collectionId": documentosLogicos.id,
    "maxSelect": 1, "minSelect": 0,
    "displayFields": []
  }));

  // Somente o índice SIMPLES aqui — o índice único (documento_logico_id,
  // versao) nasce na migration 148, depois do backfill (146). Ver nota de
  // correção no cabeçalho.
  const indexesAtuais = collection.indexes || [];
  if (!indexesAtuais.some((sql) => sql.includes("idx_docger_logico"))) {
    collection.indexes = [
      ...indexesAtuais,
      "CREATE INDEX `idx_docger_logico` ON `documentos_gerados` (`documento_logico_id`)",
    ];
  }

  try {
    return app.save(collection);
  } catch (e) {
    console.error("[145] Erro ao adicionar campo/índice 'documento_logico_id':", e);
    throw e;
  }
}, (app) => {
  const collection = app.findCollectionByNameOrId("pbc_doc_gerados");
  collection.fields.removeByName("documento_logico_id");
  collection.indexes = (collection.indexes || []).filter(
    (sql) => !sql.includes("idx_docger_logico")
  );
  return app.save(collection);
});
