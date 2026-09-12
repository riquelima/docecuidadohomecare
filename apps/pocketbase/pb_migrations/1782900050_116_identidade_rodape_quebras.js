/// <reference path="../pb_data/types.d.ts" />
// Migration 116 — Homologação DS v3 (rodada 2, product owner 2026-07-13):
//   1. CABEÇALHO: Nome Fantasia "Doce Cuidado Home Care" + slogan "Abraço que
//      acolhe!" (a razão social GWF saía do placeholder EMPRESA.NOME_FANTASIA,
//      que resolve para a razão social) + Cel. informado.
//   2. RODAPÉ: dados institucionais LITERAIS enviados pelo product owner —
//      razão social GWF alinhada com o CNPJ na mesma linha; endereço/cel.;
//      fim dos separadores "··" órfãos (placeholders vazios).
//   3. QUEBRAS: faixa de seção nunca separa do conteúdo (band gruda no que
//      vem depois); órfãs/viúvas controladas — o respiro no topo da página
//      seguinte vem da margem do @page (26mm).
//   4. ATA: slots "QR Code/Assinatura Digital" REMOVIDOS do corpo (decisão:
//      só voltam quando a assinatura eletrônica existir — hoje poluem; o CSS
//      .doc-qr-slot permanece no Theme para o futuro).
// Idempotente por marcadores.
migrate((app) => {
  const CSS_MARCA = "/* === DS-V3.3 QUEBRAS+RODAPE (mig 116) === */";
  const CSS = `
${CSS_MARCA}
.doc-section__band{ break-after:avoid; page-break-after:avoid; break-inside:avoid; }
.doc-section table, .doc-callout, .doc-closing{ orphans:3; widows:3; }
@media print{
  .doc-footer__col--left{ width:72%; }
  .doc-footer__col--right{ width:22%; }
}
`;
  try {
    const layouts = app.findRecordsByFilter("pbc_doc_layouts", "padrao = true", "", 1, 0);
    if (!layouts || layouts.length === 0) { console.log("[116] layout padrão ausente"); return; }
    const layout = layouts[0];

    let cab = layout.get("cabecalho") || "";
    if (!cab.includes("Abraço que acolhe!")) {
      cab = cab
        .replace(/<div class="doc-header__company">[\s\S]*?<\/div>/, `<div class="doc-header__company">Doce Cuidado Home Care</div>`)
        .replace(/<div class="doc-header__doc-name">[\s\S]*?<\/div>/, `<div class="doc-header__doc-name">Abraço que acolhe!</div>`)
        .replace(/<div class="doc-header__meta">[\s\S]*?<\/div>\s*<\/div>\s*<\/div>$/, `<div class="doc-header__meta">
      <div>Cel.: (16) 98125-8339</div>
      <div>Emitido em {{DATA.HOJE}}</div>
    </div>
  </div>
</div>`);
      layout.set("cabecalho", cab);
    }

    let rod = layout.get("rodape") || "";
    if (!rod.includes("65.800.822-0001/00")) {
      rod = rod.replace(/<div class="doc-footer__col doc-footer__col--left">[\s\S]*?<\/div>/, `<div class="doc-footer__col doc-footer__col--left">
      <span class="doc-footer__brand">Doce Cuidado Home Care</span> — Abraço que acolhe!<br>
      GWF Intermediação e Gestão de Cuidadores LTDA · CNPJ 65.800.822-0001/00<br>
      Rua Abraão Caixe, 430 · cmpl. 138 · Jardim Irajá · 14020-630 · Ribeirão Preto/SP · Cel.: (16) 98125-8339
    </div>`);
      layout.set("rodape", rod);
    }

    const css = layout.get("css_custom") || "";
    if (!css.includes(CSS_MARCA)) layout.set("css_custom", css + "\n" + CSS);

    app.save(layout);
    console.log("[116] Identidade (cabeçalho/rodapé) + quebras aplicadas.");
  } catch (e) { console.log("[116] layout: " + e); throw e; }

  // Ata — remove os slots QR/Assinatura Digital
  try {
    const regs = app.findRecordsByFilter("templates", `nome = "Ata de Reunião"`, "", 1, 0);
    if (regs && regs.length > 0) {
      const r = regs[0];
      const c = (r.get("conteudo") || "").replace(/<p class="doc-text" style="text-align:center">[\s\S]*?doc-qr-slot[\s\S]*?<\/p>\s*/, "");
      r.set("conteudo", c);
      app.save(r);
      console.log("[116] Ata: slots QR/assinatura digital removidos.");
    }
  } catch (e) { console.log("[116] ata: " + e); }
}, (app) => { /* down: reaplicar migs 089/112 restaura */ });
