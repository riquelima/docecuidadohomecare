/// <reference path="../pb_data/types.d.ts" />
// Migration 118 — HOMOLOGAÇÃO VISUAL BASEADA NO ESTADO ATUAL (product owner,
// 2026-07-14). Diferente das migrations anteriores: NADA aqui foi assumido a
// partir do histórico de migrations. Cada item foi auditado direto no
// registro vivo (pbc_doc_layouts.padrao=true e templates."Ata de Reunião")
// via a API do PocketBase antes de qualquer alteração. Achados reais (não
// suposições):
//   (a) Cabeçalho: telefone AINDA presente em .doc-header__meta — a mig 117
//       só removeu o kicker, não o telefone (confundi os dois pedidos).
//   (b) Rodapé: a mig 117 alongou a coluna direita para 6 linhas de endereço,
//       mas os offsets negativos de posição fixa na impressão (-22mm em
//       header E footer, herdados das migs 111/115) NUNCA bateram com as
//       margens reais do @page (26mm/24mm) — eram valores "no olho", não
//       calculados. Com 6 linhas a coluna passou a exigir mais altura que a
//       margem reservada, e o offset desalinhado piora a sobreposição —
//       causa raiz do rodapé "subindo"/cortando texto.
//   (c) Ata: a seção "Desenvolvimento" AINDA tem um parágrafo inteiro de
//       instrução de preenchimento ("Registre aqui o desenvolvimento...") —
//       nenhuma migration anterior tratou este texto (o G4 da mig 115 só
//       mirava badges de exemplo, não parágrafos de instrução).
//   (d) table.doc-table--decisoes/--plano-acao/--riscos são usadas no HTML
//       da Ata mas não têm NENHUMA regra própria no css_custom — herdam só o
//       .doc-table base, sem distinção visual entre os 3 tipos de tabela.
// Cada correção abaixo ataca a causa raiz confirmada, sem hacks de
// posicionamento manual: os offsets de impressão passam a ser EXATAMENTE
// iguais (com sinal invertido) às margens do próprio @page — uma fórmula
// documentada e acoplada, não mais um número ajustado à mão.
migrate((app) => {
  const CSS_MARCA = "/* === DS-V3.5 HOMOLOGACAO ESTADO ATUAL (mig 118) === */";
  const CSS = `
${CSS_MARCA}
/* (a) Cabeçalho — meta agora só tem "Emitido em"; encolhe e recentraliza o bloco */
.doc-header__row{ max-width:150mm; margin:0 auto; }
.doc-header__meta{ width:34mm !important; }
/* Slogan como assinatura institucional discreta (sem versalete, ~35% menor) */
.doc-header__doc-name{ font-size:6.6pt !important; text-transform:none !important; letter-spacing:0.2pt !important; }

/* (b) Rodapé — offsets de impressão IGUAIS às margens do @page (26mm/24mm),
   não mais um valor "no olho". Fórmula: offset = -(margem correspondente). */
@media print{
  .doc-header{ top:-26mm !important; }
  .doc-footer{ bottom:-24mm !important; }
}

/* (d) Tabelas semânticas da Ata — distinção visual própria (mesma linguagem
   de cor já usada em .doc-callout), sem novo componente. */
table.doc-table--decisoes thead th{ background:var(--doc-navy); }
table.doc-table--decisoes{ border-left:1.2mm solid var(--doc-gold); }
table.doc-table--plano-acao thead th{ background:var(--doc-navy); }
table.doc-table--plano-acao{ border-left:1.2mm solid var(--doc-info); }
table.doc-table--riscos thead th{ background:var(--doc-navy); }
table.doc-table--riscos{ border-left:1.2mm solid var(--doc-danger); }
`;

  try {
    const layouts = app.findRecordsByFilter("pbc_doc_layouts", "padrao = true", "", 1, 0);
    if (!layouts || layouts.length === 0) { console.log("[118] layout padrão ausente"); return; }
    const layout = layouts[0];

    // (a) Cabeçalho — remove telefone; sobra só "Emitido em"
    let cab = layout.get("cabecalho") || "";
    if (cab.includes("Cel.: (16) 98125-8339") && cab.includes("doc-header__meta")) {
      cab = cab.replace(/<div>Cel\.: \(16\) 98125-8339<\/div>\s*/, "");
      layout.set("cabecalho", cab);
    }

    // (b) Rodapé — endereço em 3 linhas limpas (vírgula = pontuação padrão de
    // endereço, não separador decorativo), cabendo com folga na margem de
    // impressão sem alterar nenhuma informação do texto literal já aprovado.
    let rod = layout.get("rodape") || "";
    if (rod.includes("Compl. 138<br>")) {
      rod = rod.replace(
        /Rua Abraão Caixe, 430<br>\s*Compl\. 138<br>\s*Jardim Irajá<br>\s*CEP 14020-630<br>\s*Ribeirão Preto\/SP<br>\s*Cel\.: \(16\) 98125-8339/,
        `Rua Abraão Caixe, 430, Compl. 138, Jardim Irajá<br>
      CEP 14020-630, Ribeirão Preto/SP<br>
      Cel.: (16) 98125-8339`
      );
      layout.set("rodape", rod);
    }

    const css = layout.get("css_custom") || "";
    if (!css.includes(CSS_MARCA)) layout.set("css_custom", css + "\n" + CSS);

    app.save(layout);
    console.log("[118] Layout padrão corrigido (cabeçalho/rodapé/CSS) com base no estado real.");
  } catch (e) { console.log("[118] layout: " + e); throw e; }

  // (c) Ata — remove o parágrafo de instrução de preenchimento em "Desenvolvimento"
  try {
    const regs = app.findRecordsByFilter("templates", `nome = "Ata de Reunião"`, "", 1, 0);
    if (!regs || regs.length === 0) { console.log("[118] Ata não encontrada."); return; }
    const r = regs[0];
    let c = r.get("conteudo") || "";
    const instrucao = '<p class="doc-text"><em>Registre aqui o desenvolvimento da reunião — debates, contribuições, esclarecimentos e deliberações intermediárias. Este campo aceita listas, tabelas, imagens, links e marcações do editor.</em></p>';
    if (c.includes(instrucao)) {
      c = c.replace(instrucao, '<p class="doc-text">&nbsp;</p>');
      r.set("conteudo", c);
      app.save(r);
      console.log("[118] Ata: texto de instrução removido de Desenvolvimento.");
    } else {
      console.log("[118] Ata: parágrafo de instrução não encontrado (já limpo?).");
    }
  } catch (e) { console.log("[118] ata: " + e); throw e; }
}, (app) => { /* down: reaplicar mig 117 restaura cabeçalho/rodapé/CSS anteriores */ });
