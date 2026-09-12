/// <reference path="../pb_data/types.d.ts" />
// Sprint Técnico 1 · B-09 — Backfill de "Gerado por" (Document Center, SDP-4)
//
// Migração de DADOS — nenhuma alteração de schema (o campo `gerado_por` já
// existe desde a migration 141). Preenche `gerado_por` para documentos já
// existentes a partir do único dado de autoria hoje disponível:
// `dados_snapshot._meta.autor`, gravado por AMBOS os produtores atuais de
// `documentos_gerados` (`documentEngine/index.js` linha ~224 e
// `geracao-consumidor/index.js` linha ~145) desde a Sprint 11 — nenhum dado
// novo é inventado aqui, apenas promovido de dentro do snapshot serializado
// para um campo próprio de primeira classe (decisão de engenharia já
// revisada em AUD-018, Parte 1).
//
// Critério de backfill: só preenche `gerado_por` quando estiver vazio E
// `dados_snapshot` tiver um `_meta.autor` extraível — nunca sobrescreve um
// `gerado_por` já preenchido por outro caminho, mesmo critério de
// não-substituição silenciosa já usado na migration 122. Documentos sem
// `_meta.autor` (gerados antes da Sprint 11, ou por qualquer via que não
// grava esse metadado) permanecem com `gerado_por` vazio — a UI exibe "—"
// nesse caso (decisão já registrada em AUD-018), nunca um autor simulado.
migrate((app) => {
  const stats = {
    avaliados: 0,
    atualizados: 0,
    puladosJaTinhaGeradoPor: 0,
    puladosSemMetaAutor: 0,
    puladosSnapshotInvalido: 0,
    errosSave: 0,
  };

  const documentos = app.findRecordsByFilter(
    'documentos_gerados',
    'dados_snapshot != "" && dados_snapshot != null',
    '',
    99999,
    0
  );
  stats.avaliados = documentos.length;

  for (const doc of documentos) {
    const jaTem = doc.get('gerado_por');
    if (jaTem && String(jaTem).trim() !== '') {
      stats.puladosJaTinhaGeradoPor++;
      continue;
    }

    const bruto = doc.get('dados_snapshot');
    let autor = null;
    try {
      const snapshot = typeof bruto === 'string' ? JSON.parse(bruto) : bruto;
      autor = snapshot?._meta?.autor || null;
    } catch (e) {
      stats.puladosSnapshotInvalido++;
      continue;
    }

    if (!autor || String(autor).trim() === '') {
      stats.puladosSemMetaAutor++;
      continue;
    }

    try {
      doc.set('gerado_por', autor);
      app.save(doc);
      stats.atualizados++;
    } catch (e) {
      stats.errosSave++;
      console.warn(`[142][ERRO] Falha ao preencher gerado_por do documento ${doc.id}: ${e.message}`);
    }
  }

  console.log('[142] ─── Backfill gerado_por — Sprint Técnico 1 / B-09 — Relatório ───');
  console.log(`[142] Documentos com dados_snapshot preenchido        : ${stats.avaliados}`);
  console.log(`[142] Atualizados (gerado_por preenchido)             : ${stats.atualizados}`);
  console.log(`[142] Pulados — já possuía gerado_por                 : ${stats.puladosJaTinhaGeradoPor}`);
  console.log(`[142] Pulados — snapshot sem _meta.autor               : ${stats.puladosSemMetaAutor}`);
  console.log(`[142] Pulados — snapshot não era JSON válido           : ${stats.puladosSnapshotInvalido}`);
  console.log(`[142] Erros de gravação                                : ${stats.errosSave}`);
  console.log('[142] ─────────────────────────────────────────────────────────────────');

}, (app) => {
  // DOWN — não reversível com precisão: não registramos quais linhas foram
  // tocadas por este backfill nem se `gerado_por` já tinha um valor anterior
  // (mesma limitação documentada na migration 122). Reverter aqui apagaria
  // também qualquer `gerado_por` legitimamente preenchido depois desta
  // migration pelos produtores (write-path, ajuste feito nesta mesma
  // entrega) — risco maior que not rollback. Nenhuma ação automática.
  console.log('[142 rollback] Não reversível com precisão — nenhuma ação automática. Ver comentário no cabeçalho.');
});
