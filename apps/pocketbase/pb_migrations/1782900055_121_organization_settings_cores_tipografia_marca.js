/// <reference path="../pb_data/types.d.ts" />
// Migration 121 — Cores/tipografia de marca para a Brand Layer da SDP (B10).
//
// CONTEXTO (DDS-1 · B10 · Ata de Reunião v1.0): a migration 120 completou os
// campos OBRIGATÓRIOS do CompanyTheme (07_BRAND_LAYER.md §2 — trade_name,
// document, logo). Os campos `colors`/`typography` do CompanyTheme são
// OPCIONAIS na Brand Layer (dds/brand-layer/index.js: `registro.brand_colors
// ?? null`, `registro.brand_typography ?? null` — nenhuma mudança de código
// nesta migration), mas o Render Engine (engine/render/index.js §
// ACESSOR_SLOT_MARCA) NÃO possui fallback para os slots `color.brand.*`
// (SC-ARQ-05 — "brand color nunca tem fallback", by design). Isso é
// documentado desde o B6 em dds/brand-layer/fixtures-neutras.js: "organization_
// settings (produção) ... os campos continuam opcionais e ausentes em
// qualquer registro real hoje (gate de implantação pendente para o B10)".
//
// Ou seja: sem esta migration, QUALQUER documento gerado com a marca REAL da
// Doce Cuidado (não a fixture neutra de teste) falha com ERR_BRAND_SLOT_
// AUSENTE ao tentar renderizar qualquer componente que use cor de marca
// (cabeçalho de tabela, etc.) — impedindo a própria homologação do B10
// (gerar a Ata com a identidade real, conforme autorizado pelo PO).
//
// ORIGEM DOS VALORES: não são cores inventadas nesta migration — são a
// paleta institucional JÁ EM PRODUÇÃO desde a migration 085
// (document_design_system_v2_oficial: --doc-navy #1B3C6F / --doc-navy-dark
// #0F2645 / --doc-navy-soft #E8EEF6 / --doc-gold #A98547 / --doc-gold-dark
// #7C6234 / --doc-gold-soft #F6EFE1 / --doc-teal #48B0AB / --doc-teal-soft
// #EAF6F5) e a tipografia institucional (--doc-font-serif "Nimbus Roman" /
// --doc-font-sans "Nimbus Sans"), também já em produção desde a 085.
// Mapeamento para o shape do CompanyTheme (ACESSOR_SLOT_MARCA):
//   primary/primaryDark/primarySoft   ← navy/navy-dark/navy-soft
//   secondary/secondaryDark/secondarySoft ← gold/gold-dark/gold-soft
//   accent/accentSoft                 ← teal/teal-soft
//
// ESCOPO ESTRITO (mesma autorização do PO da migration 120 — dado de
// implantação, não arquitetura): esta migration (a) adiciona 2 campos JSON
// OPCIONAIS ao schema de organization_settings (`brand_colors`,
// `brand_typography` — os MESMOS nomes já lidos, sem uso, por
// dds/brand-layer/index.js desde o B3) e (b) preenche esses campos apenas
// se vazios (idempotente). ZERO alteração de código da SDP, ZERO alteração
// de contrato/Stability Contract, ZERO exceção ou fallback novo — a Brand
// Layer permanece fail-closed exatamente como está; esta migration apenas
// fornece o dado que faltava para que o dado exista.
migrate((app) => {
  const orgCol = app.findCollectionByNameOrId('organization_settings');

  const addFieldIfMissing = (id, def) => {
    const existente = orgCol.fields.getById(id);
    if (existente) {
      console.log(`[121-brand-cores] Campo '${def.name}' já existe no schema — mantido.`);
      return;
    }
    orgCol.fields.add(new Field(def));
    console.log(`[121-brand-cores] Campo '${def.name}' adicionado ao schema (opcional).`);
  };

  addFieldIfMissing('json_org_brand_colors', {
    id: 'json_org_brand_colors', name: 'brand_colors', type: 'json',
    required: false, presentable: false, system: false, hidden: false,
    maxSize: 4096,
  });
  addFieldIfMissing('json_org_brand_typography', {
    id: 'json_org_brand_typography', name: 'brand_typography', type: 'json',
    required: false, presentable: false, system: false, hidden: false,
    maxSize: 2048,
  });
  app.save(orgCol);

  let rec;
  try {
    rec = app.findFirstRecordByFilter('organization_settings', 'slug = "main"');
  } catch (e) {
    rec = null;
  }
  if (!rec) {
    console.log('[121-brand-cores] Registro "main" não encontrado — schema atualizado, sem dado a preencher.');
    return;
  }

  const vazio = (v) => v === '' || v === null || v === undefined || (typeof v === 'object' && v !== null && Object.keys(v).length === 0);

  if (vazio(rec.get('brand_colors'))) {
    rec.set('brand_colors', {
      primary: '#1B3C6F', primaryDark: '#0F2645', primarySoft: '#E8EEF6',
      secondary: '#A98547', secondaryDark: '#7C6234', secondarySoft: '#F6EFE1',
      accent: '#48B0AB', accentSoft: '#EAF6F5',
    });
    console.log('[121-brand-cores] Campo \'brand_colors\' preenchido (paleta institucional já em produção desde a 085).');
  } else {
    console.log('[121-brand-cores] Campo \'brand_colors\' já preenchido — mantido.');
  }

  if (vazio(rec.get('brand_typography'))) {
    rec.set('brand_typography', {
      heading: '"Nimbus Roman","Georgia","DejaVu Serif",serif',
      body: '"Nimbus Sans","Helvetica Neue","DejaVu Sans",Arial,sans-serif',
    });
    console.log('[121-brand-cores] Campo \'brand_typography\' preenchido (tipografia institucional já em produção desde a 085).');
  } else {
    console.log('[121-brand-cores] Campo \'brand_typography\' já preenchido — mantido.');
  }

  app.save(rec);
  console.log('[121-brand-cores] organization_settings "main" — cores/tipografia de marca completos para a Brand Layer.');
}, (app) => {
  // Rollback: remove os campos do schema (reversível) — dados do registro
  // "main" ficam órfãos automaticamente (PocketBase descarta valor de campo
  // removido do schema; nada a fazer manualmente no registro).
  try {
    const orgCol = app.findCollectionByNameOrId('organization_settings');
    ['json_org_brand_colors', 'json_org_brand_typography'].forEach((id) => {
      try {
        const f = orgCol.fields.getById(id);
        if (f) orgCol.fields.remove(f);
      } catch (_) {}
    });
    app.save(orgCol);
  } catch (e) {
    console.log('[121-brand-cores rollback]', e.message);
  }
});
