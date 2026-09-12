/// <reference path="../pb_data/types.d.ts" />
// PASTA DE DOCUMENTOS (Lead / Cliente / Paciente) — 24/08/2026.
//
// Migração de DADOS (não de schema — `proposta_id` já existe desde a
// migration 213). Backfill SOMENTE determinístico, conforme
// docs/document-platform/PASTA_DOCUMENTOS_AUDITORIA_LINHAGEM_2026-08-24.md
// §14:
//
//   Nível 1 (aplicado aqui): `dados_snapshot._meta.proposta_id` já tem um ID
//   válido e o registro de `propostas` referenciado realmente existe →
//   promove esse valor para a coluna estrutural `proposta_id`.
//
//   Nível 2 (NÃO aplicado aqui, por decisão explícita da missão de
//   implementação): usar `contratos.proposta_id` como fonte auxiliar para
//   documentos de categoria "contrato"/"aditivo" sem `_meta.proposta_id`
//   próprio. A auditoria já registrou que esse caminho não é 100% confiável
//   (só ~5% dos contratos têm `proposta_id` preenchido) — decisão desta
//   entrega: não popular por uma fonte indireta/parcial. Documentos que só
//   teriam Nível 2 permanecem com `proposta_id` vazio, nunca inventado.
//
//   Nível 3: sem evidência inequívoca → NÃO preenche. Não usa título, nome,
//   data aproximada, texto livre nem qualquer heurística.
//
// Critério de não-substituição: nunca sobrescreve um `proposta_id` já
// preenchido (mesma disciplina das migrations 122/142/156 anteriores).
migrate((app) => {
  const stats = {
    avaliados: 0,
    atualizados: 0,
    puladosJaTinhaColuna: 0,
    puladosSemMetaPropostaId: 0,
    puladosSnapshotInvalido: 0,
    puladosPropostaInexistente: 0,
    historicoSemVinculoDeterministico: 0,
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
    const jaTem = doc.get('proposta_id');
    if (jaTem && String(jaTem).trim() !== '') {
      stats.puladosJaTinhaColuna++;
      continue;
    }

    const bruto = doc.get('dados_snapshot');
    let propostaIdCandidato = null;
    try {
      const snapshot = typeof bruto === 'string' ? JSON.parse(bruto) : bruto;
      propostaIdCandidato = snapshot?._meta?.proposta_id || null;
    } catch (e) {
      stats.puladosSnapshotInvalido++;
      stats.historicoSemVinculoDeterministico++;
      continue;
    }

    if (!propostaIdCandidato || String(propostaIdCandidato).trim() === '') {
      stats.puladosSemMetaPropostaId++;
      stats.historicoSemVinculoDeterministico++;
      continue;
    }

    // Nível 1 exige que o registro referenciado REALMENTE exista — nunca
    // gravamos uma relation "quebrada" (id sem registro correspondente).
    try {
      app.findRecordById('propostas', propostaIdCandidato);
    } catch (e) {
      stats.puladosPropostaInexistente++;
      stats.historicoSemVinculoDeterministico++;
      console.warn(`[215] Documento ${doc.id}: _meta.proposta_id "${propostaIdCandidato}" não corresponde a nenhuma proposta existente — não preenchido.`);
      continue;
    }

    try {
      doc.set('proposta_id', propostaIdCandidato);
      app.save(doc);
      stats.atualizados++;
    } catch (e) {
      stats.errosSave++;
      console.warn(`[215][ERRO] Falha ao preencher proposta_id do documento ${doc.id}: ${e.message}`);
    }
  }

  console.log('[215] ─── Backfill proposta_id (Pasta de Documentos) — Relatório ───');
  console.log(`[215] Documentos com dados_snapshot preenchido         : ${stats.avaliados}`);
  console.log(`[215] Atualizados (proposta_id preenchido, Nível 1)    : ${stats.atualizados}`);
  console.log(`[215] Pulados — já possuía proposta_id                 : ${stats.puladosJaTinhaColuna}`);
  console.log(`[215] Pulados — snapshot sem _meta.proposta_id         : ${stats.puladosSemMetaPropostaId}`);
  console.log(`[215] Pulados — snapshot não era JSON válido           : ${stats.puladosSnapshotInvalido}`);
  console.log(`[215] Pulados — proposta_id referenciava registro inexistente : ${stats.puladosPropostaInexistente}`);
  console.log(`[215] Erros de gravação                                : ${stats.errosSave}`);
  console.log(`[215] TOTAL "historico_sem_vinculo_deterministico"     : ${stats.historicoSemVinculoDeterministico}`);
  console.log('[215] ─────────────────────────────────────────────────────────────────');
}, (app) => {
  // DOWN — não reversível com precisão (mesma limitação já documentada nas
  // migrations 122/142): não registramos quais linhas foram tocadas por
  // este backfill. Nenhuma ação automática.
  console.log('[215 rollback] Não reversível com precisão — nenhuma ação automática. Ver comentário no cabeçalho.');
});
