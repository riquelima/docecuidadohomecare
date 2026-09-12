/// <reference path="../pb_data/types.d.ts" />
// Migration 115 — Ajustes de homologação do DS v3 (feedback do product owner,
// 2026-07-13, sobre a Ata v3 impressa).
// GENÉRICOS (Theme — valem para TODOS os templates):
//   G1. Selo numerado da seção: número CENTRALIZADO no círculo dourado e
//       alinhado verticalmente com o título da faixa (flex).
//   G2. Quebra de página: thead repete em cada página (table-header-group);
//       linhas/seções não partem no meio (reforço break-inside).
//   G3. Rodapé de impressão: reposicionado para não colidir com o conteúdo/
//       margin boxes (fica dentro da margem inferior, compacto).
//   G4. REGRA NOVA DE PADRÃO: template nasce VAZIO — nenhum badge/valor de
//       exemplo pré-preenchido (era a causa de "Presente/Concluído/Alta"
//       já virem marcados).
// ESPECÍFICOS DA ATA (v3.1):
//   A1. STATUS sem badge (o placeholder vazio renderizava um círculo solto).
//   A2. Participantes SEM a coluna Presença; E-mail maior; larguras
//       redistribuídas (#5 · Nome 22 · Cargo 14 · Empresa 14 · Tel 13 ·
//       E-mail 20 · Assinatura 12).
//   A3. Exemplos de badges removidos de Pauta/Plano de Ação/Riscos.
// Nitidez ("letras pontilhadas"): é o PDF raster (html2canvas) — o scale sobe
// 2→3 no documentExportService nesta mesma entrega; o caminho de TEXTO real
// continua sendo Imprimir → Salvar como PDF.
migrate((app) => {
  const CSS_MARCA = "/* === DS-V3.2 AJUSTES HOMOLOGACAO (mig 115) === */";
  const CSS_V32 = `
${CSS_MARCA}
/* G1 — selo numerado centralizado + alinhado ao título */
.doc-section__band-inner{ display:flex !important; align-items:center; gap:2.8mm; }
.doc-section__number{ display:inline-flex !important; align-items:center; justify-content:center;
  width:6.6mm; height:6.6mm; min-width:6.6mm; border-radius:50%; line-height:1 !important;
  padding:0 !important; text-align:center; flex:0 0 auto; }
.doc-section__band-title{ line-height:1.2; }
/* Badge vazio nunca renderiza pílula solta */
.doc-badge:empty{ display:none; }
/* G2/G3 — impressão: thead repetido, quebras limpas, rodapé na margem */
@media print{
  thead{ display:table-header-group; }
  tr, .doc-callout, .doc-idbar, table.doc-table--idbar{ break-inside:avoid; page-break-inside:avoid; }
  .doc-footer{ bottom:-22mm; padding:1.6mm 3mm 1.2mm 3mm; }
  .doc-footer .doc-footer__col{ font-size:6.2pt; }
}
`;
  try {
    const layouts = app.findRecordsByFilter("pbc_doc_layouts", "padrao = true", "", 1, 0);
    if (layouts && layouts.length > 0) {
      const css = layouts[0].get("css_custom") || "";
      if (!css.includes(CSS_MARCA)) {
        layouts[0].set("css_custom", css + "\n" + CSS_V32);
        app.save(layouts[0]);
        console.log("[115] Ajustes genéricos do Theme aplicados.");
      }
    }
  } catch (e) { console.log("[115] CSS: " + e); throw e; }

  // ATA v3.1 — regenera as seções afetadas por substituição cirúrgica
  try {
    const regs = app.findRecordsByFilter("templates", `nome = "Ata de Reunião"`, "", 1, 0);
    if (!regs || regs.length === 0) { console.log("[115] Ata não encontrada."); return; }
    const r = regs[0];
    let c = r.get("conteudo") || "";

    // A1 — STATUS: placeholder puro, sem badge
    c = c.replace(
      `<th>Status</th><td><span class="doc-badge doc-badge--success">{{REUNIAO.STATUS}}</span></td>`,
      `<th>Status</th><td>{{REUNIAO.STATUS}}</td>`
    );

    // A2 — Participantes: sem Presença, e-mail maior, larguras novas, linhas vazias
    const participantesNovo = `<table class="doc-table doc-table--operacional">
  <thead><tr><th style="width:5%">#</th><th style="width:22%">Nome</th><th style="width:14%">Cargo</th><th style="width:14%">Empresa / Depto.</th><th style="width:13%">Telefone</th><th style="width:20%">E-mail</th><th style="width:12%">Assinatura</th></tr></thead>
  <tbody>
    <tr><td>1</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td></tr>
    <tr><td>2</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td></tr>
    <tr><td>3</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td></tr>
    <tr><td>4</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td></tr>
  </tbody>
</table>`;
    c = c.replace(/<table class="doc-table doc-table--operacional">\s*<thead><tr><th style="width:6%">#<\/th>[\s\S]*?<\/table>/, participantesNovo);

    // A3/G4 — nenhum exemplo pré-preenchido: badges de exemplo viram células vazias
    c = c.replace(/<td><span class="doc-badge doc-badge--(?:success|warning|navy|teal|gold)">[^<]*<\/span><\/td>/g, "<td>&nbsp;</td>");

    r.set("conteudo", c);
    app.save(r);
    console.log("[115] Ata v3.1 aplicada (status limpo, participantes redistribuídos, zero exemplos).");
  } catch (e) { console.log("[115] Ata: " + e); throw e; }
}, (app) => { /* down: reaplicar mig 112+114 restaura o estado anterior */ });
