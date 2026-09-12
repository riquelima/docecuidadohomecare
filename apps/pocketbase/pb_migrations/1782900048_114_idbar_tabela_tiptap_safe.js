/// <reference path="../pb_data/types.d.ts" />
// Migration 114 — Correção de homologação do DS v3 (print do product owner,
// 2026-07-13): a barra de identificação era <div>/<span> — o TipTap não tem
// esses nós no schema e o EDITOR a exibia como texto corrido ("Versão1.0"),
// com risco de achatamento definitivo ao salvar pelo Studio. Causa raiz
// corrigida: a barra vira TABELA (nó de 1ª classe do TipTap — estrutura
// preservada em editor, preview, impressão e Word). Também corrige a REGRA
// DE POSIÇÃO: em documentos-carta (que não abrem com <h1>) a barra vai para
// o TOPO ABSOLUTO — nunca mais no meio do texto (caso "Comunicado de
// Retorno"). Substitui TODAS as barras div (migs 112/113) pela versão
// tabela; idempotente pelo marcador data-ds3="idbar-t".
migrate((app) => {
  const CSS_MARCA = "/* === DS-V3.1 IDBAR TABELA (mig 114) === */";
  const CSS_V31 = `
${CSS_MARCA}
table.doc-table--idbar{ width:100%; margin:0 0 5mm 0; border-collapse:separate; border-spacing:0;
  border:var(--doc-border-soft); border-left:1.2mm solid var(--doc-gold); border-radius:var(--doc-radius);
  background:var(--doc-bg-alt); overflow:hidden; }
table.doc-table--idbar th{ padding:1.8mm 3mm 0.4mm 3mm; font-size:6.4pt; font-weight:700; letter-spacing:0.8pt;
  text-transform:uppercase; color:var(--doc-gold-dark); text-align:left; background:transparent; border:none;
  border-right:0.5pt solid var(--doc-line-soft); }
table.doc-table--idbar td{ padding:0 3mm 1.8mm 3mm; font-size:8.6pt; font-weight:600; color:var(--doc-navy);
  border:none; border-right:0.5pt solid var(--doc-line-soft); }
table.doc-table--idbar th:last-child, table.doc-table--idbar td:last-child{ border-right:none; }
`;

  const idbarTabela = (celulas) => {
    const ths = celulas.map((c) => `<th>${c[0]}</th>`).join("");
    const tds = celulas.map((c) => `<td>${c[1]}</td>`).join("");
    return `<table class="doc-table doc-table--idbar" data-ds3="idbar-t"><thead><tr>${ths}</tr></thead><tbody><tr>${tds}</tr></tbody></table>\n`;
  };

  // 1) CSS da variante tabela (append idempotente no layout padrão)
  try {
    const layouts = app.findRecordsByFilter("pbc_doc_layouts", "padrao = true", "", 1, 0);
    if (layouts && layouts.length > 0) {
      const css = layouts[0].get("css_custom") || "";
      if (!css.includes(CSS_MARCA)) {
        layouts[0].set("css_custom", css + "\n" + CSS_V31);
        app.save(layouts[0]);
        console.log("[114] CSS da idbar-tabela anexado.");
      }
    }
  } catch (e) { console.log("[114] CSS: " + e); throw e; }

  // 2) Trocar div→tabela em todos os templates + reposicionar
  const RX_DIV_IDBAR = /<div class="doc-idbar" data-ds3="idbar">[\s\S]*?\n<\/div>\s*/;
  let corrigidos = 0, pulados = 0;
  const registros = app.findRecordsByFilter("templates", "id != ''", "-created", 500, 0);
  for (const r of registros) {
    try {
      let conteudo = r.get("conteudo") || "";
      if (conteudo.includes('data-ds3="idbar-t"')) { pulados++; continue; }
      const nome = r.get("nome") || "Documento";
      const ehAta = nome === "Ata de Reunião";

      // remove a barra div (se existir)
      conteudo = conteudo.replace(RX_DIV_IDBAR, "");

      const barra = ehAta
        ? idbarTabela([["Código", "DOC-ADM-001"], ["Versão", "3.0"], ["Categoria", "Administrativo"], ["Classificação", "Uso Interno"], ["Responsável", "{{SISTEMA.USUARIO_ATUAL}}"], ["Emissão", "{{DATA.HOJE_EXTENSO}}"]])
        : idbarTabela([["Documento", nome], ["Versão", "1.0"], ["Classificação", "Uso Interno"], ["Responsável", "{{SISTEMA.USUARIO_ATUAL}}"], ["Emissão", "{{DATA.HOJE_EXTENSO}}"]]);

      // REGRA DE POSIÇÃO corrigida: só ancora no título se o documento COMEÇA
      // com <h1 (título de abertura); senão, topo absoluto (cartas/comunicados).
      const comecaComTitulo = /^\s*<h1[\s>]/i.test(conteudo);
      if (comecaComTitulo) {
        const m = /^(\s*<h1[\s\S]*?<\/h1>\s*(?:<p class="doc-subtitle">[\s\S]*?<\/p>\s*)?)/i.exec(conteudo);
        conteudo = conteudo.slice(0, m[1].length) + "\n" + barra + conteudo.slice(m[1].length);
      } else {
        conteudo = barra + conteudo;
      }

      r.set("conteudo", conteudo);
      app.save(r);
      corrigidos++;
    } catch (e) {
      console.log("[114] Falha em '" + (r.get("nome") || r.id) + "': " + e);
    }
  }
  console.log("[114] Idbar tabela: " + corrigidos + " templates corrigidos, " + pulados + " já conformes.");
}, (app) => { /* down: sem reversão automática — barra anterior recuperável via migs 112/113 */ });
