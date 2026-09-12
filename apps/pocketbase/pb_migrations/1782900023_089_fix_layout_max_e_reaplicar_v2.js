/// <reference path="../pb_data/types.d.ts" />
// Migration 089 — Fix definitivo (mesmo padrão comprovado das migrations 021 /
// 1782215000_021_fix_conteudo_max_definitive.js): a migration 077 tentou
// expandir cabecalho/rodape/css_custom de `pbc_doc_layouts` para max=1.000.000
// usando `col.fields.add({...})` com um OBJETO LITERAL em vez de
// `col.fields.add(new Field({...}))`. Esse padrão já havia falhado uma vez
// nesta base (ver 1782211000_021_fix_template_conteudo_nolimit.js) — a
// atribuição não muta o struct Go via goja da forma esperada, e o campo
// continuou no limite IMPLÍCITO de 5000 caracteres (`TextField.max = 0` →
// PocketBase aplica default 5000, não "sem limite").
//
// CONSEQUÊNCIA: todo `app.save(layout)` com cabecalho/rodape/css_custom acima
// de ~5000 chars falhou EM SILÊNCIO desde a migration 077 (077, 078, 079, e
// a 085 desta mesma sprint) — o `catch` de cada uma só fazia
// `console.error(...)`, nunca relançava o erro, então a migration terminava
// "aplicada com sucesso" sem o conteúdo ter sido gravado de fato. O registro
// único de `pbc_doc_layouts` (criado em 068, nunca duplicado) ficou preso no
// cabeçalho/CSS original da migration 068 (~1000-1400 chars, dentro do limite
// de 5000) por 4 migrations seguidas — inclusive a 085 desta sprint, que por
// isso não teve efeito visual nenhum apesar de "aplicada".
//
// Esta migration: (1) corrige o limite dos 3 campos com o padrão comprovado
// (removeByName + add(new Field({...}))), (2) regrava o cabecalho/rodape/
// css_custom v2 (mesmo conteúdo que a 085 tentou gravar).
migrate((app) => {
  const collection = app.findCollectionByNameOrId('pbc_doc_layouts');

  ['cabecalho', 'rodape', 'css_custom'].forEach((nome) => {
    const atual = collection.fields.getByName(nome);
    const idOriginal = atual ? atual.id : ('text_layout_' + nome);
    console.log('[089] Campo "' + nome + '" — max atual: ' + (atual ? atual.max : 'n/a') + ' (se 0, PocketBase aplica default implícito de 5000)');
    collection.fields.removeByName(nome);
    collection.fields.add(new Field({
      hidden: false,
      id: idOriginal,
      name: nome,
      type: 'text',
      required: false,
      presentable: false,
      system: false,
      autogeneratePattern: '',
      min: 0,
      max: 1000000, // FIX: valor explícito — 0 não significa "sem limite" (mesma causa raiz da 021/1782215000)
      pattern: '',
    }));
  });

  try {
    app.save(collection);
  } catch (e) {
    console.error('[089] Erro ao salvar schema de pbc_doc_layouts:', e.message);
    throw e;
  }

  const colVerif = app.findCollectionByNameOrId('pbc_doc_layouts');
  ['cabecalho', 'rodape', 'css_custom'].forEach((nome) => {
    const f = colVerif.fields.getByName(nome);
    console.log('[089] Verificação pós-save — "' + nome + '" max=' + (f ? f.max : 'n/a'));
  });

  // ── Regravar o conteúdo v2 (mesmo texto que a 085 tentou gravar) ──────────
  // Import inline do mesmo CSS/cabecalho/rodape — duplicado aqui de propósito
  // (migrations são registros históricos imutáveis; nunca importar uma
  // migration de dentro da outra).
  const CSS_V2 = `
:root{
  --doc-navy:#1B3C6F; --doc-navy-dark:#0F2645; --doc-navy-soft:#E8EEF6;
  --doc-teal:#48B0AB; --doc-teal-soft:#EAF6F5;
  --doc-gold:#A98547; --doc-gold-soft:#F6EFE1; --doc-gold-dark:#7C6234;
  --doc-ink:#232A35; --doc-ink-soft:#5B6472; --doc-line:#D7DCE3; --doc-line-soft:#EAEDF1;
  --doc-bg:#FFFFFF; --doc-bg-alt:#F7F8FA;
  --doc-success:#16A34A; --doc-success-soft:#EAF8EF;
  --doc-warning:#B7791F; --doc-warning-soft:#FBF2E3;
  --doc-danger:#C0392B; --doc-danger-soft:#FBEAE8;
  --doc-info:#0B6FA8; --doc-info-soft:#E9F3FA;
  --doc-font-serif: "Nimbus Roman","Georgia","DejaVu Serif",serif;
  --doc-font-sans: "Nimbus Sans","Helvetica Neue","DejaVu Sans",Arial,sans-serif;
  --doc-fs-h1:22pt; --doc-fs-h2:10.4pt; --doc-fs-h3:10.6pt; --doc-fs-body:9.8pt;
  --doc-fs-table:8.8pt; --doc-fs-caption:7.8pt; --doc-fs-footer:6.9pt;
  --doc-rhythm:5mm; --doc-radius:2.6mm;
  --doc-border-soft:0.5pt solid var(--doc-line);
  --doc-border-navy:0.9pt solid var(--doc-navy);
  --doc-border-gold:0.7pt solid var(--doc-gold);
}
*{ box-sizing:border-box; }
body{ color:var(--doc-ink); font-family:var(--doc-font-sans); font-size:var(--doc-fs-body); line-height:1.5; }

.doc-header{ width:100%; padding-bottom:3mm; border-bottom:var(--doc-border-navy); position:relative; margin-bottom:6mm; }
.doc-header::before{ content:""; display:block; height:1.1mm; margin-bottom:2.6mm;
  background:linear-gradient(90deg,var(--doc-navy) 0%,var(--doc-navy) 70%,var(--doc-gold) 70%,var(--doc-gold) 100%); }
.doc-header__row{ display:table; table-layout:fixed; width:100%; }
.doc-header__logo-cell{ display:table-cell; width:26mm; vertical-align:middle; }
.doc-header__logo{ width:21mm; height:auto; }
.doc-header__mid{ display:table-cell; vertical-align:middle; padding-left:4mm; border-left:0.6pt solid var(--doc-line); }
.doc-header__kicker{ font-size:6.6pt; font-weight:700; letter-spacing:1.2pt; text-transform:uppercase; color:var(--doc-gold-dark); margin-bottom:0.6mm; }
.doc-header__company{ font-family:var(--doc-font-serif); font-size:12.5pt; font-weight:700; color:var(--doc-navy); line-height:1.15; }
.doc-header__doc-name{ font-size:8.6pt; color:var(--doc-ink-soft); text-transform:uppercase; letter-spacing:0.7pt; margin-top:0.8mm; }
.doc-header__meta{ display:table-cell; vertical-align:middle; width:52mm; text-align:right; font-size:7.4pt; color:var(--doc-ink-soft); }
.doc-header__meta div{ margin-bottom:0.6mm; }

.doc-footer{ width:100%; position:relative; margin-top:8mm; padding:2.6mm 3.4mm 2.2mm 3.4mm;
  background:var(--doc-navy-soft); border-radius:1.6mm; }
.doc-footer::before{ content:""; display:block; position:absolute; top:-1.4mm; left:0; right:0; height:0.7mm; background:var(--doc-gold); }
.doc-footer__inner{ display:table; table-layout:fixed; width:100%; }
.doc-footer__col{ display:table-cell; vertical-align:middle; font-size:var(--doc-fs-footer); color:var(--doc-navy); }
.doc-footer__col--logo{ width:9mm; }
.doc-footer__logo{ width:7mm; height:auto; opacity:0.9; }
.doc-footer__col--left{ width:58%; padding-left:2.6mm; }
.doc-footer__col--right{ width:33%; text-align:right; }
.doc-footer__brand{ color:var(--doc-navy); font-weight:700; }
.doc-footer__sep{ color:var(--doc-gold-dark); margin:0 0.8mm; }

.doc-cover{ margin:0 0 6mm 0; }
.doc-cover__eyebrow{ font-size:7.4pt; font-weight:700; letter-spacing:1.6pt; text-transform:uppercase; color:var(--doc-teal); margin-bottom:1.6mm; }
h1.doc-title{ font-family:var(--doc-font-serif); font-size:var(--doc-fs-h1); font-weight:700; color:var(--doc-navy); margin:0 0 1.4mm 0; line-height:1.2; }
.doc-cover__rule{ width:26mm; height:0.9mm; background:var(--doc-gold); margin:2.4mm 0 3mm 0; }
.doc-subtitle{ font-size:10.4pt; color:var(--doc-ink-soft); font-style:italic; margin:0 0 6mm 0; }
.doc-cover-strip{ display:table; width:100%; table-layout:fixed; border-spacing:3mm 0; margin-bottom:6mm; }
.doc-cover-card{ display:table-cell; background:var(--doc-navy-soft); border-radius:var(--doc-radius); padding:3mm 3.4mm; vertical-align:top; border-top:1.6mm solid var(--doc-navy); }
.doc-cover-card--gold{ background:var(--doc-gold-soft); border-top-color:var(--doc-gold); }
.doc-cover-card--teal{ background:var(--doc-teal-soft); border-top-color:var(--doc-teal); }
.doc-cover-card__label{ display:block; font-size:6.6pt; font-weight:700; letter-spacing:0.6pt; text-transform:uppercase; color:var(--doc-ink-soft); }
.doc-cover-card__value{ display:block; font-size:9.6pt; font-weight:700; color:var(--doc-navy); margin-top:0.8mm; }

.doc-section{ margin-top:7mm; }
.doc-section__band{ display:table; table-layout:fixed; width:100%; background:linear-gradient(90deg,var(--doc-navy) 0%,var(--doc-navy-dark) 100%); color:#fff; border-radius:1.6mm; margin-bottom:3.2mm; }
.doc-section__band-inner{ display:table-cell; vertical-align:middle; padding:2.4mm 4mm 2.4mm 2.4mm; }
.doc-section__number{ display:inline-block; width:5.6mm; height:5.6mm; line-height:5.6mm; text-align:center; border-radius:50%; background:var(--doc-gold); color:var(--doc-navy-dark); font-family:var(--doc-font-serif); font-weight:700; font-size:8.4pt; margin-right:2.6mm; vertical-align:middle; }
.doc-section__band-title{ font-family:var(--doc-font-serif); font-size:var(--doc-fs-h2); font-weight:700; letter-spacing:0.6pt; text-transform:uppercase; vertical-align:middle; }
h3.doc-h3{ font-family:var(--doc-font-serif); font-size:var(--doc-fs-h3); font-weight:700; color:var(--doc-navy); margin:3.4mm 0 1.8mm 0; padding-left:2.4mm; border-left:1.6mm solid var(--doc-teal); }
p.doc-text{ margin:0 0 2.2mm 0; text-align:justify; font-size:var(--doc-fs-body); }
.doc-caption{ font-size:var(--doc-fs-caption); color:var(--doc-ink-soft); }

table.doc-table{ width:100%; border-collapse:collapse; margin:1.6mm 0 3.6mm 0; font-size:var(--doc-fs-table); border:var(--doc-border-soft); border-radius:1.4mm; overflow:hidden; }
table.doc-table thead th{ background:var(--doc-navy); color:#fff; font-weight:700; text-align:left; padding:2.2mm 3mm; font-size:8pt; letter-spacing:0.3pt; text-transform:uppercase; }
table.doc-table tbody td{ padding:2mm 3mm; border-bottom:0.5pt solid var(--doc-line-soft); vertical-align:top; }
table.doc-table tbody tr:nth-child(even) td{ background:var(--doc-bg-alt); }
table.doc-table tbody tr:last-child td{ border-bottom:none; }
table.doc-table--cadastro thead{ display:none; }
table.doc-table--cadastro td:first-child{ width:30mm; background:var(--doc-teal-soft) !important; color:var(--doc-navy); font-weight:700; text-transform:uppercase; font-size:7.4pt; letter-spacing:0.3pt; }
table.doc-table--assinaturas tbody td{ padding-top:6mm; padding-bottom:2mm; }
table.doc-table--assinaturas .doc-table__sig-line{ border-bottom:0.6pt solid var(--doc-ink); display:inline-block; width:100%; }

.doc-callout{ display:table; width:100%; table-layout:fixed; border-radius:var(--doc-radius); padding:2.6mm 3.6mm; margin:2.2mm 0 3.6mm 0; font-size:8.6pt; border-left:1.4mm solid; }
.doc-callout__label{ display:block; font-weight:700; text-transform:uppercase; font-size:7.2pt; letter-spacing:0.5pt; margin-bottom:0.6mm; }
.doc-callout--info{ background:var(--doc-info-soft); border-color:var(--doc-info); color:var(--doc-navy-dark); }
.doc-callout--alerta{ background:var(--doc-danger-soft); border-color:var(--doc-danger); color:var(--doc-navy-dark); }
.doc-callout--sucesso{ background:var(--doc-success-soft); border-color:var(--doc-success); color:var(--doc-navy-dark); }
.doc-callout--obs{ background:var(--doc-gold-soft); border-color:var(--doc-gold); color:var(--doc-navy-dark); }

table.doc-5w2h{ width:100%; border-collapse:collapse; margin-bottom:3.6mm; font-size:8.6pt; }
table.doc-5w2h th{ width:24mm; text-align:right; padding:1.8mm 3mm; background:var(--doc-teal-soft); color:var(--doc-navy); font-weight:700; border-bottom:0.5pt solid #fff; text-transform:uppercase; font-size:7.4pt; }
table.doc-5w2h td{ padding:1.8mm 3mm; border-bottom:0.5pt solid var(--doc-line-soft); }

.doc-signatures{ margin-top:5mm; display:table; width:100%; table-layout:fixed; border-spacing:6mm 0; }
.doc-signature{ display:table-cell; text-align:center; vertical-align:top; padding-top:10mm; border-top:0.6pt solid var(--doc-ink); font-size:8.2pt; }
.doc-signature__name{ font-weight:700; color:var(--doc-navy); }
.doc-signature__role{ color:var(--doc-ink-soft); font-size:7.6pt; }

.doc-badge{ display:inline-block; font-size:7.2pt; font-weight:700; letter-spacing:0.3pt; text-transform:uppercase; padding:0.7mm 2.4mm; border-radius:8mm; }
.doc-badge--navy{ background:var(--doc-navy-soft); color:var(--doc-navy); border:0.5pt solid var(--doc-navy); }
.doc-badge--teal{ background:var(--doc-teal-soft); color:#1B7873; border:0.5pt solid var(--doc-teal); }
.doc-badge--gold{ background:var(--doc-gold-soft); color:var(--doc-gold-dark); border:var(--doc-border-gold); }
.doc-badge--success{ background:var(--doc-success-soft); color:var(--doc-success); border:0.5pt solid var(--doc-success); }
.doc-badge--warning{ background:var(--doc-warning-soft); color:var(--doc-warning); border:0.5pt solid var(--doc-warning); }
.doc-badge--danger{ background:var(--doc-danger-soft); color:var(--doc-danger); border:0.5pt solid var(--doc-danger); }
.doc-badge--muted{ background:var(--doc-bg-alt); color:var(--doc-ink-soft); border:0.5pt solid var(--doc-line); }

@media print{ .doc-avoid-break{ page-break-inside:avoid; } .doc-page-break{ page-break-before:always; } }
`;

  const LOGO_DATA_URI = "data:image/png;base64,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";

  const NOVO_CABECALHO = `<div class="doc-header">
  <div class="doc-header__row">
    <div class="doc-header__logo-cell"><img class="doc-header__logo" src="${LOGO_DATA_URI}" alt="Doce Cuidado Home Care"></div>
    <div class="doc-header__mid">
      <div class="doc-header__kicker">Documento Institucional</div>
      <div class="doc-header__company">{{EMPRESA.NOME_FANTASIA}}</div>
      <div class="doc-header__doc-name">Cuidado domiciliar com dedicação e acolhimento</div>
    </div>
    <div class="doc-header__meta">
      <div>{{EMPRESA.TELEFONE}}</div>
      <div>{{EMPRESA.EMAIL}}</div>
      <div>Emitido em {{DATA.HOJE}}</div>
    </div>
  </div>
</div>`;

  const NOVO_RODAPE = `<div class="doc-footer">
  <div class="doc-footer__inner">
    <div class="doc-footer__col doc-footer__col--logo"><img class="doc-footer__logo" src="${LOGO_DATA_URI}" alt=""></div>
    <div class="doc-footer__col doc-footer__col--left">
      <span class="doc-footer__brand">{{EMPRESA.NOME_FANTASIA}}</span><span class="doc-footer__sep">·</span>
      {{EMPRESA.TELEFONE}}<span class="doc-footer__sep">·</span>{{EMPRESA.EMAIL}}<br>
      {{EMPRESA.ENDERECO}}<span class="doc-footer__sep">·</span>CNPJ {{EMPRESA.CNPJ}}
    </div>
    <div class="doc-footer__col doc-footer__col--right">Sistema Salutis Care OS<br>Documento controlado</div>
  </div>
</div>`;

  try {
    const layouts = app.findRecordsByFilter('pbc_doc_layouts', 'padrao = true', '', 1, 0);
    if (!layouts || layouts.length === 0) {
      console.error('[089] Layout padrão não encontrado.');
      return;
    }
    const layout = layouts[0];
    layout.set('css_custom', CSS_V2);
    layout.set('cabecalho', NOVO_CABECALHO);
    layout.set('rodape', NOVO_RODAPE);
    app.save(layout);

    // ── Verificação pós-save: confirma que o conteúdo persistiu de verdade ──
    const layoutVerif = app.findRecordById('pbc_doc_layouts', layout.id);
    const cssPersistido = layoutVerif.getString('css_custom') || '';
    const cabecalhoPersistido = layoutVerif.getString('cabecalho') || '';
    console.log('[089] css_custom persistido: ' + cssPersistido.length + ' chars (esperado ~' + CSS_V2.length + ')');
    console.log('[089] cabecalho persistido: ' + cabecalhoPersistido.length + ' chars (esperado ~' + NOVO_CABECALHO.length + ')');
    if (cssPersistido.length < CSS_V2.length * 0.9) {
      console.error('[089] ⚠ ALERTA: css_custom persistido está TRUNCADO — algo ainda está limitando o tamanho do campo.');
    } else {
      console.log('[089] ✓ Layout padrão atualizado e CONFIRMADO — Design System v2 oficial persistido de verdade desta vez.');
    }
  } catch (e) {
    console.error('[089] Erro ao atualizar layout:', e.message);
    throw e; // desta vez relança — melhor a migration falhar visivelmente do que persistir com falha silenciosa
  }
}, (app) => {
  console.log('[089] Rollback não restaura CSS anterior — ver histórico de migrations se necessário reverter manualmente.');
});
