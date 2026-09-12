/// <reference path="../pb_data/types.d.ts" />
// Migration 111 — Design System v3 (PRINT PREMIUM) — decisão do product owner
// (2026-07-13): REABERTURA da fronteira congelada na migration 085. O caminho
// paginado passa a ser a impressão NATIVA do navegador (DocumentoViewer.
// handleImprimir reescrito nesta mesma entrega): @page A4 + margin boxes
// ("Página X de Y" + classificação), cabeçalho/rodapé REPETIDOS por página
// (position:fixed, só em @media print) e marca d'água institucional.
// O exportador html2canvas+jsPDF permanece como "PDF rápido" (screenshot).
//
// APENAS APPEND no css_custom do layout padrão — nenhuma regra do Theme v2
// (migration 085) é alterada/removida. Idempotente pelo marcador DS-V3.
// Também adiciona os componentes novos do padrão corporativo v3:
// barra de identificação (.doc-idbar), histórico de revisões
// (.doc-table--revisoes), encerramento institucional (.doc-closing) e
// grade de assinaturas (.doc-sign-grid) — usados pela Ata v3 (mig 112) e
// pela moldura de governança de todos os templates (mig 113).
migrate((app) => {
  const MARCADOR = "/* === DS-V3 PRINT PREMIUM (mig 111) === */";
  const CSS_V3 = `
${MARCADOR}
/* -- Barra de identificação do documento (logo abaixo do cabeçalho) -- */
.doc-idbar{ display:table; table-layout:fixed; width:100%; margin:0 0 5mm 0;
  border:var(--doc-border-soft); border-left:1.2mm solid var(--doc-gold); border-radius:var(--doc-radius);
  background:var(--doc-bg-alt); }
.doc-idbar__cell{ display:table-cell; padding:2mm 3mm; vertical-align:middle; border-right:0.5pt solid var(--doc-line-soft); }
.doc-idbar__cell:last-child{ border-right:none; }
.doc-idbar__label{ display:block; font-size:6.4pt; font-weight:700; letter-spacing:0.8pt; text-transform:uppercase; color:var(--doc-gold-dark); margin-bottom:0.6mm; }
.doc-idbar__value{ display:block; font-size:8.6pt; font-weight:600; color:var(--doc-navy); }

/* -- Histórico de revisões (governança/ISO) -- */
.doc-table--revisoes th{ background:var(--doc-navy-soft); color:var(--doc-navy); }
.doc-table--revisoes td:first-child{ font-weight:700; color:var(--doc-gold-dark); white-space:nowrap; }

/* -- Encerramento institucional -- */
.doc-closing{ margin:6mm 0; padding:4mm 5mm; border:var(--doc-border-soft); border-left:1.2mm solid var(--doc-navy);
  border-radius:var(--doc-radius); background:var(--doc-bg-alt);
  font-family:var(--doc-font-serif); font-size:9.6pt; font-style:italic; color:var(--doc-ink); line-height:1.7; }

/* -- Grade premium de assinaturas -- */
.doc-sign-grid{ display:table; table-layout:fixed; width:100%; margin-top:8mm; border-collapse:separate; border-spacing:6mm 0; }
.doc-sign-grid__cell{ display:table-cell; width:50%; text-align:center; vertical-align:bottom; padding-top:14mm; }
.doc-sign-grid__line{ border-top:0.8pt solid var(--doc-ink); margin:0 4mm; padding-top:1.6mm; }
.doc-sign-grid__name{ font-weight:700; font-size:9.2pt; color:var(--doc-navy); }
.doc-sign-grid__role{ font-size:7.6pt; text-transform:uppercase; letter-spacing:0.6pt; color:var(--doc-ink-soft); }
.doc-sign-grid__meta{ font-size:7.4pt; color:var(--doc-ink-soft); margin-top:1mm; }
.doc-qr-slot{ display:inline-block; width:16mm; height:16mm; border:0.6pt dashed var(--doc-gold); border-radius:1.2mm;
  font-size:5.8pt; color:var(--doc-gold-dark); text-align:center; padding-top:5.6mm; text-transform:uppercase; letter-spacing:0.5pt; }

/* -- IMPRESSÃO NATIVA PAGINADA (só afeta a janela de impressão) -- */
@page{
  size:A4; margin:26mm 14mm 24mm 14mm;
  @bottom-right{ content:"Página " counter(page) " de " counter(pages); font-size:7pt; color:#5B6472; }
  @bottom-left{ content:"Doce Cuidado Home Care · Uso Interno"; font-size:7pt; color:#5B6472; }
}
@media print{
  .doc-header{ position:fixed; top:-22mm; left:0; right:0; margin-bottom:0; background:#fff; }
  .doc-footer{ position:fixed; bottom:-20mm; left:0; right:0; margin-top:0; }
  .doc-watermark-print{ position:fixed; top:50%; left:50%; transform:translate(-50%,-50%);
    width:110mm; opacity:0.035; z-index:-1; display:block; }
  .doc-section, .doc-table tr, .doc-sign-grid, .doc-closing{ break-inside:avoid; page-break-inside:avoid; }
  .doc-section__band{ break-after:avoid; }
}
/* Fora da impressão, a marca d'água de print fica oculta (html2canvas instável com fixed) */
.doc-watermark-print{ display:none; }
`;

  try {
    const layouts = app.findRecordsByFilter("pbc_doc_layouts", "padrao = true", "", 1, 0);
    if (!layouts || layouts.length === 0) {
      console.log("[111] Nenhum layout padrão encontrado — nada a fazer.");
      return;
    }
    const layout = layouts[0];
    const cssAtual = layout.get("css_custom") || "";
    if (cssAtual.includes(MARCADOR)) {
      console.log("[111] DS v3 já aplicado — idempotente.");
      return;
    }
    layout.set("css_custom", cssAtual + "\n" + CSS_V3);
    app.save(layout);
    console.log("[111] Design System v3 (print premium) anexado ao layout padrão.");
  } catch (e) {
    console.log("[111] Falha ao aplicar DS v3: " + e);
    throw e;
  }
}, (app) => {
  const MARCADOR = "/* === DS-V3 PRINT PREMIUM (mig 111) === */";
  try {
    const layouts = app.findRecordsByFilter("pbc_doc_layouts", "padrao = true", "", 1, 0);
    if (layouts && layouts.length > 0) {
      const layout = layouts[0];
      const css = layout.get("css_custom") || "";
      const idx = css.indexOf(MARCADOR);
      if (idx >= 0) { layout.set("css_custom", css.slice(0, idx).trimEnd()); app.save(layout); }
    }
  } catch (e) { /* down best-effort */ }
});
