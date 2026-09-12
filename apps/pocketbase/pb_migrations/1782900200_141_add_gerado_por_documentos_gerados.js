/// <reference path="../pb_data/types.d.ts" />
// Sprint Técnico 1 · B-09 — "Gerado por" (Document Center, SDP-4)
//
// Adiciona o campo `gerado_por` (text, opcional) em `documentos_gerados` —
// decisão de engenharia já revisada (AUD-018, Parte 1): campo texto livre
// (não relation — o autor pode não corresponder a um usuário do sistema
// ativo/existente hoje, mesmo padrão informal já usado para `autor` dentro
// de `dados_snapshot._meta.autor` em ambos os produtores existentes,
// `documentEngine/index.js` e `geracao-consumidor/index.js`), NÃO
// obrigatório (documentos antigos e eventuais falhas de captura não podem
// quebrar o schema), com índice — BPS §9 promete filtro/consulta por autor.
//
// Aditiva e idempotente — não altera nenhum campo existente, não afeta
// nenhum registro (o preenchimento retroativo é feito na migration
// seguinte, 142_backfill_gerado_por_documentos_gerados.js).
migrate((app) => {
  const collection = app.findCollectionByNameOrId("pbc_doc_gerados");

  const jaExiste = collection.fields.getByName("gerado_por");
  if (jaExiste) {
    console.log("[141] Campo 'gerado_por' já existe em documentos_gerados, ignorando.");
    return;
  }

  collection.fields.add(new Field({
    "hidden": false,
    "id": "text_dg_gerado_por",
    "name": "gerado_por",
    "type": "text",
    "required": false,
    "presentable": true,
    "system": false,
    "autogeneratePattern": "",
    "max": 0, "min": 0,
    "pattern": ""
  }));

  // Índice não-único — múltiplos documentos podem ter o mesmo autor.
  const indexesAtuais = collection.indexes || [];
  const nomeIndice = "idx_docger_gerado_por";
  const jaTemIndice = indexesAtuais.some((sql) => sql.includes(nomeIndice));
  if (!jaTemIndice) {
    collection.indexes = [
      ...indexesAtuais,
      `CREATE INDEX \`${nomeIndice}\` ON \`documentos_gerados\` (\`gerado_por\`)`,
    ];
  }

  try {
    return app.save(collection);
  } catch (e) {
    console.error("[141] Erro ao adicionar campo 'gerado_por':", e);
    throw e;
  }
}, (app) => {
  // Rollback: remover campo e índice.
  const collection = app.findCollectionByNameOrId("pbc_doc_gerados");
  collection.fields.removeByName("gerado_por");
  collection.indexes = (collection.indexes || []).filter(
    (sql) => !sql.includes("idx_docger_gerado_por")
  );
  return app.save(collection);
});
