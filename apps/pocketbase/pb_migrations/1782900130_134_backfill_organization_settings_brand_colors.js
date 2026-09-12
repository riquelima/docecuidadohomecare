/// <reference path="../pb_data/types.d.ts" />
// Migration 134 — Backfill de cores/tipografia de marca em organization_settings.
//
// CAUSA RAIZ (confirmada em pb_data/data.db de produção, 2026-07-16): a
// migration 121 (organization_settings_cores_tipografia_marca) já está
// registrada como aplicada em `_migrations`, mas o registro "main" de
// `organization_settings` continua com `brand_colors`/`brand_typography`
// nulos hoje. A migration 121 só popula os campos se encontrar o registro
// "main" no momento em que roda (linha 74-77 daquele arquivo: se não
// encontrar, loga e retorna sem erro — logo fica marcada como "aplicada"
// mesmo sem ter escrito nada). O mais provável é que o registro "main" não
// existisse ainda (ou tenha sido recriado depois) quando 121 rodou.
//
// PocketBase nunca reexecuta uma migration já registrada em `_migrations`,
// mesmo que o arquivo seja editado — por isso esta migration NOVA existe,
// em vez de tentar corrigir a 121 diretamente.
//
// IMPACTO CONFIRMADO SEM ESTE BACKFILL: testei SDP.preview() com a árvore
// real do template `contrato-particular-servicos` e o CompanyTheme
// resolvido a partir do registro real de `organization_settings` (sem
// colors) — lança `ERR_BRAND_SLOT_AUSENTE` (slots `color.brand.*` nunca têm
// fallback estrutural, SC-ARQ-05). Isso bloqueia HOJE os 4 consumidores já
// migrados para a fachada da SDP (ContratoViewModal/PropostaViewModal
// "Gerar PDF/Word" e as 2 gerações automáticas do workflowExecutor) — a
// chamada nunca chega a criar o registro em `documentos_gerados` porque a
// exceção ocorre antes, na etapa de preview/render.
//
// ORIGEM DOS VALORES: idênticos aos já definidos na migration 121 — paleta
// institucional em produção desde a migration 085 (document_design_system_
// v2_oficial): --doc-navy #1B3C6F / --doc-navy-dark #0F2645 / --doc-navy-
// soft #E8EEF6 / --doc-gold #A98547 / --doc-gold-dark #7C6234 / --doc-gold-
// soft #F6EFE1 / --doc-teal #48B0AB / --doc-teal-soft #EAF6F5; tipografia
// institucional Nimbus Roman/Nimbus Sans. Nenhuma cor nova inventada.
//
// ESCOPO ESTRITO: apenas dado de implantação (preenche 2 campos JSON já
// existentes no schema desde a 121, se ainda vazios) — zero alteração de
// código da SDP, zero mudança de contrato/Stability Contract.
migrate((app) => {
  let rec;
  try {
    rec = app.findFirstRecordByFilter('organization_settings', 'slug = "main"');
  } catch (e) {
    rec = null;
  }
  if (!rec) {
    console.log('[134-backfill-brand] Registro "main" não encontrado — nada a fazer.');
    return;
  }

  const vazio = (v) => v === '' || v === null || v === undefined || (typeof v === 'object' && v !== null && Object.keys(v).length === 0);

  if (vazio(rec.get('brand_colors'))) {
    rec.set('brand_colors', {
      primary: '#1B3C6F', primaryDark: '#0F2645', primarySoft: '#E8EEF6',
      secondary: '#A98547', secondaryDark: '#7C6234', secondarySoft: '#F6EFE1',
      accent: '#48B0AB', accentSoft: '#EAF6F5',
    });
    console.log('[134-backfill-brand] Campo \'brand_colors\' preenchido (paleta institucional DS v3, migration 085).');
  } else {
    console.log('[134-backfill-brand] Campo \'brand_colors\' já preenchido — mantido.');
  }

  if (vazio(rec.get('brand_typography'))) {
    rec.set('brand_typography', {
      heading: '"Nimbus Roman","Georgia","DejaVu Serif",serif',
      body: '"Nimbus Sans","Helvetica Neue","DejaVu Sans",Arial,sans-serif',
    });
    console.log('[134-backfill-brand] Campo \'brand_typography\' preenchido (tipografia institucional, migration 085).');
  } else {
    console.log('[134-backfill-brand] Campo \'brand_typography\' já preenchido — mantido.');
  }

  app.save(rec);
  console.log('[134-backfill-brand] organization_settings "main" — cores/tipografia de marca completos para a Brand Layer da SDP.');
}, (app) => {
  // Rollback: reverte para null (mesmo estado anterior a este backfill).
  // Não remove os campos do schema (isso é responsabilidade da migration 121).
  try {
    const rec = app.findFirstRecordByFilter('organization_settings', 'slug = "main"');
    if (rec) {
      rec.set('brand_colors', null);
      rec.set('brand_typography', null);
      app.save(rec);
      console.log('[134-backfill-brand rollback] brand_colors/brand_typography revertidos para null.');
    }
  } catch (e) {
    console.log('[134-backfill-brand rollback]', e.message);
  }
});
