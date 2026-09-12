/// <reference path="../pb_data/types.d.ts" />
// Migration 117 — HOMOLOGAÇÃO VISUAL FINAL (PIXEL PERFECT), product owner
// 2026-07-13. A Ata de Reunião (referência v3) chegou a ~90%; esta migration
// fecha os 10% restantes. TODAS as mudanças abaixo são de Theme (GLOBAL —
// beneficiam os 56 templates), porque a Ata já não precisa de nenhum ajuste
// estrutural/de conteúdo próprio: o gap identificado estava inteiramente no
// cabeçalho/rodapé/CSS compartilhados. Nada de novo componente, placeholder,
// estrutura ou conteúdo foi criado — apenas refino visual do que já existe.
//
// CLASSIFICAÇÃO (conforme solicitado):
//   [GLOBAL] 1. Cabeçalho: remove a linha "Documento Institucional" (kicker) —
//            a identidade fica em 3 linhas (Logo / Doce Cuidado Home Care /
//            Abraço que acolhe!), sem divisor entre logo e texto (um bloco só).
//   [GLOBAL] 2. Rodapé: reescrita completa com os dados literais informados,
//            SEM "·" ou qualquer separador decorativo, CNPJ corrigido para
//            65.800.822/0001-00 (formato correto, usado nos contratos), em
//            linhas limpas, layout em 2 colunas de texto (identidade | endereço).
//   [GLOBAL] 3. Faixa de seção: centralização do número já era flex (mig 115,
//            G1) — mantida; padding do miolo passa a ser simétrico.
//   [GLOBAL] 4. Tabelas: table.doc-5w2h ganha a MESMA moldura (borda/raio/
//            overflow) de table.doc-table, e o padding das células é unificado
//            — fim da inconsistência visual entre os dois tipos de tabela.
//   [GLOBAL] 5. Assinaturas: .doc-sign-grid reduz o respiro vertical vazio
//            acima da linha de assinatura (14mm → 8mm), grade mais compacta
//            e intencional — mesmo componente, sem estrutura nova.
//   [GLOBAL] 6. Tipografia: antialiasing/renderização otimizada para nitidez
//            de tela e impressão; line-height do texto corrido reforçado.
// Nenhuma alteração ESPECÍFICA na Ata foi necessária nesta rodada — o que
// restava era 100% Theme. Idempotente por marcador.
migrate((app) => {
  const CSS_MARCA = "/* === DS-V3.4 HOMOLOGACAO VISUAL FINAL (mig 117) === */";
  const CSS = `
${CSS_MARCA}
/* 6. Tipografia — nitidez de tela/impressão */
body{ -webkit-font-smoothing:antialiased; -moz-osx-font-smoothing:grayscale; text-rendering:optimizeLegibility; }
p.doc-text{ line-height:1.6; }

/* 1. Cabeçalho — identidade em bloco único (sem kicker, sem divisor) */
.doc-header__kicker{ display:none !important; }
.doc-header__mid{ border-left:none !important; padding-left:4mm !important; }
.doc-header__company{ margin:0 !important; line-height:1.15; }
.doc-header__doc-name{ margin-top:0.6mm !important; }

/* 3. Faixa de seção — miolo com respiro simétrico (número já centralizado via flex, mig 115) */
.doc-section__band-inner{ padding:2.6mm 3mm !important; }

/* 4. Tabelas — table.doc-5w2h ganha a mesma moldura de table.doc-table */
table.doc-5w2h{ border:var(--doc-border-soft); border-radius:var(--doc-radius); overflow:hidden; }
table.doc-5w2h th, table.doc-5w2h td{ padding:2mm 3mm; }

/* 5. Assinaturas — grade mais compacta, menos vazio acima da linha */
.doc-sign-grid{ margin-top:6mm; }
.doc-sign-grid__cell{ padding-top:8mm; }

/* 2. Rodapé — layout em 2 colunas de texto, sem separadores decorativos */
@media print{
  .doc-footer__col--left{ width:50%; }
  .doc-footer__col--right{ width:44%; text-align:right; }
}
.doc-footer__col--left, .doc-footer__col--right{ line-height:1.55; }
`;

  try {
    const layouts = app.findRecordsByFilter("pbc_doc_layouts", "padrao = true", "", 1, 0);
    if (!layouts || layouts.length === 0) { console.log("[117] layout padrão ausente"); return; }
    const layout = layouts[0];

    // 1. Cabeçalho — remove a linha kicker "Documento Institucional"
    let cab = layout.get("cabecalho") || "";
    if (cab.includes("doc-header__kicker")) {
      cab = cab.replace(/<div class="doc-header__kicker">[\s\S]*?<\/div>\s*/, "");
      layout.set("cabecalho", cab);
    }

    // 2. Rodapé — reescrita literal (sem "·", CNPJ correto)
    let rod = layout.get("rodape") || "";
    if (!rod.includes("65.800.822/0001-00")) {
      rod = rod
        .replace(/<div class="doc-footer__col doc-footer__col--left">[\s\S]*?<\/div>\s*<div class="doc-footer__col doc-footer__col--right">[\s\S]*?<\/div>/,
`<div class="doc-footer__col doc-footer__col--left">
      <span class="doc-footer__brand">Doce Cuidado Home Care</span><br>
      Abraço que acolhe!<br>
      GWF Intermediação e Gestão de Cuidadores LTDA<br>
      CNPJ 65.800.822/0001-00
    </div>
    <div class="doc-footer__col doc-footer__col--right">
      Rua Abraão Caixe, 430<br>
      Compl. 138<br>
      Jardim Irajá<br>
      CEP 14020-630<br>
      Ribeirão Preto/SP<br>
      Cel.: (16) 98125-8339
    </div>`);
      layout.set("rodape", rod);
    }

    const css = layout.get("css_custom") || "";
    if (!css.includes(CSS_MARCA)) layout.set("css_custom", css + "\n" + CSS);

    app.save(layout);
    console.log("[117] Homologação visual final aplicada (cabeçalho/rodapé/CSS).");
  } catch (e) { console.log("[117] layout: " + e); throw e; }
}, (app) => { /* down: reaplicar mig 116 restaura cabeçalho/rodapé/CSS anteriores */ });
