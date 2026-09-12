/// <reference path="../pb_data/types.d.ts" />
// Sprint Técnico 2 · B-10 — Backfill 1:1 de Documento Lógico
// (Document Center, SDP-4)
//
// Migração de DADOS — schema já existe desde as migrations 144/145 (campo
// `documento_logico_id` + índice simples; o índice ÚNICO só é criado
// DEPOIS desta migration, na 148 — ver correção de sequenciamento no
// cabeçalho da 145). Para cada `documentos_gerados` ainda sem
// `documento_logico_id`, cria um `documentos_logicos` próprio (título
// herdado do documento), vincula o documento a ele, e aponta
// `versao_atual_id` de volta para essa mesma linha — hoje, 1:1, porque
// nenhum documento existente tem uma cadeia real de mais de uma versão (a
// lógica de negócio de supersessão que criaria versões N+1 de um mesmo
// Documento Lógico é explicitamente fora do escopo estrutural de B-10,
// ADR-014 D-03 — nenhuma é simulada aqui).
//
// Ao final desta migration, todo `documento_logico_id` é distinto por
// registro (1:1) — pré-condição que a migration 148 exige para poder criar
// o índice único `(documento_logico_id, versao)` sem violar unicidade.
//
// Critério de backfill: só cria/vincula quando `documento_logico_id`
// estiver vazio — nunca sobrescreve um vínculo já existente (mesmo
// critério de não-substituição silenciosa das migrations 122/142). O
// filtro abaixo cobre tanto `''` (string vazia — valor real que o
// PocketBase persiste para relation não preenchida) quanto `null`, para
// nunca depender de uma suposição sobre qual dos dois valores está no
// banco.
migrate((app) => {
  const stats = {
    avaliados: 0,
    criados: 0,
    puladosJaVinculados: 0,
    errosCriacaoLogico: 0,
    errosVinculoDocumento: 0,
  };

  const documentos = app.findRecordsByFilter(
    'documentos_gerados',
    'documento_logico_id = "" || documento_logico_id = null',
    'created',
    99999,
    0
  );
  stats.avaliados = documentos.length;

  const documentosLogicosCollection = app.findCollectionByNameOrId('pbc_documentos_logicos');

  for (const doc of documentos) {
    if (doc.get('documento_logico_id')) {
      stats.puladosJaVinculados++;
      continue;
    }

    let logico;
    try {
      logico = new Record(documentosLogicosCollection);
      logico.set('titulo', doc.get('titulo') || '');
      // versao_atual_id só pode ser setado depois que o Documento Lógico
      // tiver um id — primeiro save cria o registro, segundo save (mais
      // abaixo) preenche o ponteiro.
      app.save(logico);
    } catch (e) {
      stats.errosCriacaoLogico++;
      console.warn(`[146][ERRO] Falha ao criar documento_logico para ${doc.id}: ${e.message}`);
      continue;
    }

    try {
      doc.set('documento_logico_id', logico.id);
      app.save(doc);

      logico.set('versao_atual_id', doc.id);
      app.save(logico);

      stats.criados++;
    } catch (e) {
      stats.errosVinculoDocumento++;
      console.warn(`[146][ERRO] Falha ao vincular documento ${doc.id} ao seu documento_logico ${logico.id}: ${e.message}`);
    }
  }

  console.log('[146] ─── Backfill Documento Lógico 1:1 — Sprint Técnico 2 / B-10 — Relatório ───');
  console.log(`[146] Documentos avaliados (sem documento_logico_id)   : ${stats.avaliados}`);
  console.log(`[146] Documentos Lógicos criados e vinculados           : ${stats.criados}`);
  console.log(`[146] Pulados — já tinham vínculo (checagem redundante) : ${stats.puladosJaVinculados}`);
  console.log(`[146] Erros — falha ao criar documento_logico           : ${stats.errosCriacaoLogico}`);
  console.log(`[146] Erros — falha ao vincular documento               : ${stats.errosVinculoDocumento}`);
  console.log('[146] ────────────────────────────────────────────────────────────────────────');

}, (app) => {
  // DOWN — não reversível com precisão: reverter apagaria Documentos
  // Lógicos que podem já ter recebido tags/favoritos em uso real depois
  // desta migration (mesma limitação já documentada nas migrations 122/142
  // desta sessão). Nenhuma ação automática.
  console.log('[146 rollback] Não reversível com precisão — nenhuma ação automática. Ver comentário no cabeçalho.');
});
