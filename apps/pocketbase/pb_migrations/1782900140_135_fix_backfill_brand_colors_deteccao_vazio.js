/// <reference path="../pb_data/types.d.ts" />
// Migration 135 — Corrige a detecção de "campo vazio" que impediu as
// migrations 121 e 134 de popularem organization_settings.brand_colors/
// brand_typography (confirmado por depuração isolada nesta sessão).
//
// CAUSA RAIZ: o helper `vazio(v)` usado nas migrations 121 e 134 testava
// `typeof v === 'object' && Object.keys(v).length === 0` para detectar um
// campo JSON vazio. Isso funciona para um objeto/array JS comum, mas o
// valor retornado por `record.get()` para um campo JSON do PocketBase, na
// JSVM (goja), é um wrapper Go bridged — `Object.keys()` nesse wrapper
// retorna os MÉTODOS Go expostos (`marshalJSON`, `scan`, `string`,
// `unmarshalJSON`, `value` — 5 chaves), não as chaves do JSON em si.
// Resultado: `Object.keys(v).length === 0` é SEMPRE falso para esse tipo de
// valor, mesmo quando o campo está genuinamente vazio — por isso a 121 e a
// 134 logaram "já preenchido — mantido" e nunca escreveram nada, mesmo
// tendo sido registradas como aplicadas com sucesso em `_migrations`
// (nenhuma exceção foi lançada — o bug é silencioso).
//
// Confirmado por depuração isolada (`pocketbase migrate up` contra uma
// cópia de teste, fora deste arquivo): `Array.isArray(v)` é `true` e
// `v.length` é `0` para o valor vazio, mas `Object.keys(v)` retorna os 5
// métodos Go acima. `JSON.stringify(v)` retorna corretamente `"[]"` para o
// valor vazio — por isso a nova checagem usa serialização JSON como texto,
// não introspecção de chaves.
//
// Nenhuma mudança de schema (campos já existem desde a 121). Mesmos
// valores da 121/134 (paleta institucional da migration 085). Idempotente:
// só escreve se o campo estiver genuinamente vazio.
migrate((app) => {
  let rec;
  try {
    rec = app.findFirstRecordByFilter('organization_settings', 'slug = "main"');
  } catch (e) {
    rec = null;
  }
  if (!rec) {
    console.log('[135-fix-brand] Registro "main" não encontrado — nada a fazer.');
    return;
  }

  // Checagem corrigida: serializa para string e compara com as formas
  // vazias conhecidas, em vez de confiar em Object.keys() sobre o valor
  // bridged do Go (não confiável — ver causa raiz acima).
  const vazio = (v) => {
    const s = JSON.stringify(v);
    return s === undefined || s === 'null' || s === '[]' || s === '{}' || s === '""';
  };

  let alterou = false;

  if (vazio(rec.get('brand_colors'))) {
    rec.set('brand_colors', {
      primary: '#1B3C6F', primaryDark: '#0F2645', primarySoft: '#E8EEF6',
      secondary: '#A98547', secondaryDark: '#7C6234', secondarySoft: '#F6EFE1',
      accent: '#48B0AB', accentSoft: '#EAF6F5',
    });
    console.log('[135-fix-brand] Campo \'brand_colors\' preenchido (paleta institucional DS v3, migration 085).');
    alterou = true;
  } else {
    console.log('[135-fix-brand] Campo \'brand_colors\' já preenchido — mantido.');
  }

  if (vazio(rec.get('brand_typography'))) {
    rec.set('brand_typography', {
      heading: '"Nimbus Roman","Georgia","DejaVu Serif",serif',
      body: '"Nimbus Sans","Helvetica Neue","DejaVu Sans",Arial,sans-serif',
    });
    console.log('[135-fix-brand] Campo \'brand_typography\' preenchido (tipografia institucional, migration 085).');
    alterou = true;
  } else {
    console.log('[135-fix-brand] Campo \'brand_typography\' já preenchido — mantido.');
  }

  if (alterou) {
    app.save(rec);
    console.log('[135-fix-brand] organization_settings "main" salvo — Brand Layer da SDP completo.');
  } else {
    console.log('[135-fix-brand] Nada a salvar — campos já estavam preenchidos.');
  }
}, (app) => {
  // Rollback: reverte para null (mesmo estado anterior a este backfill).
  try {
    const rec = app.findFirstRecordByFilter('organization_settings', 'slug = "main"');
    if (rec) {
      rec.set('brand_colors', null);
      rec.set('brand_typography', null);
      app.save(rec);
      console.log('[135-fix-brand rollback] brand_colors/brand_typography revertidos para null.');
    }
  } catch (e) {
    console.log('[135-fix-brand rollback]', e.message);
  }
});
