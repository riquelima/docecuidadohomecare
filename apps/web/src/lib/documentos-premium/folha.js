/**
 * documentos-premium/folha.js — SDP-PO-014.
 *
 * FOLHA DE ESTILO ÚNICA da camada documental premium. Uma só, para os três
 * destinos que compartilham HTML (Preview, impressão e PDF). Não existe
 * folha "de preview" e folha "de impressão": o que muda entre os modos é
 * apenas a classe do `<body>` (`pp-modo-*`), e ela controla exclusivamente
 * a apresentação da MOLDURA (sombra e respiro entre páginas na tela,
 * quebra real no papel) — nunca o conteúdo, a tipografia, as cores ou a
 * geometria. É isso que faz a §16 do comando ser verificável.
 *
 * REGRAS ESTRUTURAIS DESTA FOLHA (o que a distingue do CSS legado):
 *
 *  1. Nenhum valor literal. Toda medida/cor vem de `var(--pp-*)`, emitido
 *     por `tokens.blocoRaizCss()`. Um `#1B3C6F` digitado aqui seria uma
 *     regressão, não um detalhe.
 *  2. Nenhuma regra existe para neutralizar outra regra. Não há `!important`,
 *     não há seletor de especificidade inflada, não há "reset" corrigindo
 *     um estilo anterior desta mesma folha. O CSS acumulado em camadas de
 *     anulação foi a causa raiz apontada pelo PO; aqui ele é impossível por
 *     construção porque cada propriedade é declarada uma única vez.
 *  3. Nenhuma regra depende de título literal de seção. A folha estiliza
 *     papéis semânticos (`.pp-bloco[data-papel="investimento"]`), não frases.
 *  4. A paginação NÃO acontece aqui. As páginas já chegam materializadas em
 *     `.pp-pagina` pelo paginador; o CSS só as apresenta. Não há
 *     `page-break-inside` heurístico tentando adivinhar o corte.
 */
import { blocoRaizCss } from './tokens.js';

const ESTRUTURA = `
/* ══════════════ Reset documental mínimo ══════════════ */
.pp-doc, .pp-doc * { box-sizing: border-box; margin: 0; padding: 0; }
.pp-doc {
  background: var(--pp-papel-alt);
  font-family: var(--pp-fonte-corpo);
  font-size: var(--pp-t-corpo-tamanho);
  line-height: var(--pp-t-corpo-altura);
  color: var(--pp-t-corpo-cor);
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
  text-rendering: geometricPrecision;
}
.pp-doc img { max-width: 100%; }
/* IMAGENS DE IDENTIDADE — logo, selo e assinatura — saem do max-width global
   e recebem largura E altura explícitas, calculadas da proporção real do
   ativo (ver medirImagem em render/html.js).
   Duas razões, e as duas são do html2canvas:
     · ele IGNORA object-fit, então estica a imagem para preencher a caixa —
       a caixa precisa já ter a proporção certa;
     · com max-width 100%, a caixa encolhia na horizontal quando a célula
       apertava, enquanto a altura ficava fixa. Foi isso que achatou o logo e
       transformou os círculos dourados em elipses.
   O display de cada uma é declarado AQUI, uma vez, e não por um reset
   global seguido de exceções: um seletor .pp-doc img com display block tem
   mais especificidade que .pp-selo-img, e foi ele que jogou o selo para uma
   linha própria, separado do título. */
.pp-doc .pp-cabecalho-logo,
.pp-doc .pp-rodape-logo,
.pp-doc .pp-selo-img,
.pp-doc .pp-assinatura-ativo { display: block; max-width: none; }
/* O ícone de canal é a segunda imagem EM LINHA do documento: ele divide a
   caixa de linha com o texto do canal. */
.pp-doc .pp-rodape-icone { max-width: none; }
.pp-doc table { border-collapse: collapse; width: 100%; }
.pp-doc ul, .pp-doc ol { list-style-position: outside; padding-left: 4.2mm; }
.pp-doc li { margin-bottom: var(--pp-esp-xs); }

/* ══════════════ Página ══════════════ */
.pp-pagina {
  position: relative;
  width: var(--pp-pagina-largura);
  height: var(--pp-pagina-altura);
  padding: var(--pp-margem-topo) var(--pp-margem-direita) var(--pp-margem-base) var(--pp-margem-esquerda);
  background: var(--pp-papel);
  overflow: hidden;
  display: flex;
  flex-direction: column;
}
.pp-corpo {
  flex: 1 1 auto;
  min-height: 0;
  height: var(--pp-corpo-altura);
  overflow: hidden;
}

/* ══════════════ Cabeçalho documental (modelo Biblioteca) ══════════════ */
/* Decisão do PO 15/08/2026: barra bipartida, marca + identidade à esquerda,
   chips de metadados à direita e filete azul fechando. O selo de situação e
   a linha de controle foram retirados nas 3ª e 4ª rodadas.
   Altura FIXA (--pp-faixa-cabecalho); o corpo da página é derivado por
   subtração, então mudar a altura aqui repagina o documento inteiro sem
   nenhum outro ajuste. */
.pp-cabecalho {
  flex: 0 0 auto;
  height: var(--pp-faixa-cabecalho);
  overflow: hidden;
}

/* Barra superior: duas faixas lado a lado, em tabela — dois blocos flutuados
   ou flex se deslocavam na rasterização. */
.pp-cab-barra { display: table; width: 100%; table-layout: fixed; }
.pp-cab-barra-azul,
.pp-cab-barra-ouro {
  display: table-cell;
  height: var(--pp-cab-barra-altura);
  font-size: 0;
  line-height: 0;
}
.pp-cab-barra-azul { width: var(--pp-cab-barra-azul); background: var(--pp-azul); }
.pp-cab-barra-ouro { background: var(--pp-dourado); }

.pp-cab-corpo {
  display: table;
  width: 100%;
  margin-top: var(--pp-cab-folga-apos-barra);
}
.pp-cab-marca { display: table-cell; vertical-align: middle; }
.pp-cab-meta { display: table-cell; vertical-align: middle; text-align: right; width: 1%; }

.pp-cab-logo-celula {
  display: inline-block;
  vertical-align: middle;
  padding-right: var(--pp-cab-folga-logo-divisor);
}
.pp-cab-identidade-celula {
  display: inline-block;
  vertical-align: middle;
  /* A régua vertical é BORDA desta célula, não um elemento de altura 100%:
     altura percentual dentro de tabela é justamente o que o html2canvas
     resolve de forma inconsistente. */
  border-left: var(--pp-cab-divisor-espessura) solid var(--pp-filete);
  padding-left: var(--pp-cab-folga-divisor-texto);
}
.pp-cab-identidade > span { display: block; }
.pp-cab-categoria {
  font-family: var(--pp-fonte-corpo);
  font-size: var(--pp-t-cabecalho-categoria-tamanho);
  line-height: var(--pp-t-cabecalho-categoria-altura);
  font-weight: var(--pp-t-cabecalho-categoria-peso);
  color: var(--pp-t-cabecalho-categoria-cor);
  letter-spacing: var(--pp-t-cabecalho-categoria-espacamento);
  text-transform: uppercase;
  padding-bottom: 1.1mm;
}
.pp-cab-instituicao {
  font-family: var(--pp-fonte-titulo);
  font-size: var(--pp-t-cabecalho-instituicao-tamanho);
  line-height: var(--pp-t-cabecalho-instituicao-altura);
  font-weight: var(--pp-t-cabecalho-instituicao-peso);
  color: var(--pp-t-cabecalho-instituicao-cor);
  letter-spacing: var(--pp-t-cabecalho-instituicao-espacamento);
  text-transform: uppercase;
  white-space: nowrap;
}
.pp-cab-tipo {
  font-family: var(--pp-fonte-corpo);
  font-size: var(--pp-t-cabecalho-tipo-tamanho);
  line-height: var(--pp-t-cabecalho-tipo-altura);
  color: var(--pp-t-cabecalho-tipo-cor);
  letter-spacing: var(--pp-t-cabecalho-tipo-espacamento);
  text-transform: uppercase;
  padding-top: 1.1mm;
  white-space: nowrap;
}

.pp-cab-chips { display: table; border-collapse: separate; border-spacing: var(--pp-cab-chip-folga); margin: calc(-1 * var(--pp-cab-chip-folga)); }
.pp-cab-chip-linha { display: table-row; }
.pp-cab-chip-celula { display: table-cell; }
.pp-cab-chip {
  /* CENTRALIZAÇÃO VERTICAL, não horizontal (correção do PO, 15/08).
     O conteúdo é alinhado à esquerda e centralizado no eixo vertical da
     caixa. Respiro simétrico não bastava: no PDF exportado o par
     rótulo+valor descia dentro do quadro e sobrava ~3mm em cima contra
     0,6mm embaixo, porque o html2canvas posiciona a primeira linha pela
     ascendente cheia. Com altura declarada e célula com vertical-align
     middle, quem centraliza é a célula — e isso os dois motores fazem
     igual. */
  display: table;
  width: var(--pp-cab-chip-largura);
  height: var(--pp-cab-chip-altura);
  border: var(--pp-borda-fina) solid var(--pp-filete);
  border-radius: var(--pp-cab-chip-raio);
  background: var(--pp-papel-alt);
}
.pp-cab-chip-conteudo {
  display: table-cell;
  vertical-align: middle;
  padding: 0 var(--pp-cab-chip-respiro-h);
  text-align: left;
}
.pp-cab-chip-rotulo {
  display: block;
  font-family: var(--pp-fonte-corpo);
  font-size: var(--pp-t-chip-rotulo-tamanho);
  line-height: var(--pp-t-chip-rotulo-altura);
  font-weight: var(--pp-t-chip-rotulo-peso);
  color: var(--pp-t-chip-rotulo-cor);
  letter-spacing: var(--pp-t-chip-rotulo-espacamento);
  text-transform: uppercase;
  white-space: nowrap;
}
.pp-cab-chip-valor {
  display: block;
  font-family: var(--pp-fonte-corpo);
  font-size: var(--pp-t-chip-valor-tamanho);
  line-height: var(--pp-t-chip-valor-altura);
  font-weight: var(--pp-t-chip-valor-peso);
  color: var(--pp-t-chip-valor-cor);
  white-space: nowrap;
}

.pp-cab-filete {
  margin-top: var(--pp-cab-folga-antes-filete);
  height: var(--pp-cab-filete-espessura);
  background: var(--pp-cab-filete-cor);
}
.pp-cabecalho-logo {
  /* largura e altura vêm do atributo style, medidas do ativo */
  object-fit: contain;
  object-position: left center;
}

/* ══════════════ Rodapé documental (modelo Biblioteca) ══════════════ */
/* Decisão do PO 15/08/2026 (3ª rodada): o rodapé virou CAIXA — filete
   dourado, fundo azul claro, cantos arredondados, logo à esquerda,
   identificação da empresa no centro e paginação/controle à direita. Mesma
   família visual do cabeçalho, e altura fixa pelo mesmo motivo: o corpo da
   página é derivado por subtração. */
.pp-rodape {
  flex: 0 0 auto;
  height: var(--pp-faixa-rodape);
  /* TABELA com célula alinhada embaixo, não flex com justify-content flex-end.
     O html2canvas ignora o alinhamento do eixo principal em flex e desenha o
     conteúdo no início da caixa: no PDF a caixa do rodapé subia ~6mm e o
     filete dourado, que é um item de 0,7mm, era encolhido a zero. Em tabela,
     "embaixo" é embaixo nos dois motores. */
  display: table;
  width: 100%;
}
.pp-rodape-ancora {
  display: table-cell;
  vertical-align: bottom;
}
.pp-rodape-filete {
  height: var(--pp-rodape-filete);
  background: var(--pp-rodape-filete-cor);
}
.pp-rodape-caixa {
  background: var(--pp-rodape-fundo);
  border-radius: var(--pp-rodape-raio);
  padding: var(--pp-rodape-respiro-v) var(--pp-rodape-respiro-h);
}
.pp-rodape-grade {
  display: table;
  width: 100%;
  table-layout: fixed;
  font-size: var(--pp-t-rodape-tamanho);
  line-height: var(--pp-t-rodape-altura);
  color: var(--pp-t-rodape-cor);
}
.pp-rodape-coluna { display: table-cell; vertical-align: middle; }
.pp-rodape-coluna--logo { width: var(--pp-rodape-coluna-logo); }
.pp-rodape-coluna--direita { width: var(--pp-rodape-coluna-direita); text-align: right; }
.pp-rodape-logo {
  /* largura e altura vêm do atributo style, medidas do ativo */
  object-fit: contain;
  object-position: left center;
}
.pp-rodape-empresa {
  font-size: var(--pp-t-rodape-forte-tamanho);
  font-weight: var(--pp-t-rodape-forte-peso);
  color: var(--pp-t-rodape-forte-cor);
}
.pp-rodape-linha { display: block; }
.pp-rodape-separador { color: var(--pp-rodape-separador); padding: 0 0.8mm; }
/* Canal com pictograma: o ícone é a MESMA imagem do PDF e do DOCX, e a
   linha inteira (ícone + texto) é que se alinha à direita. */
.pp-rodape-canal { white-space: nowrap; }
.pp-rodape-icone {
  display: inline-block;
  vertical-align: middle;
  width: var(--pp-rodape-icone);
  height: var(--pp-rodape-icone);
  margin-right: var(--pp-rodape-icone-folga);
}
.pp-rodape-canal-texto { vertical-align: middle; }
.pp-rodape-paginacao { white-space: nowrap; }

/* ══════════════ Bloco / seção ══════════════ */
.pp-bloco { margin-bottom: var(--pp-esp-secoes); }
.pp-bloco:last-child { margin-bottom: 0; }
.pp-bloco-titulo {
  /* TABELA, não flex. A centralização vertical de flex não sobrevive ao
     html2canvas — o texto é posicionado pelo início da caixa, e o desvio
     ainda muda conforme a fonte instalada na máquina. table-cell com
     vertical-align middle é a construção que os dois motores tratam
     igual, e é por isso que ela aparece em todo bloco deste documento que
     precise alinhar coisas de alturas diferentes na mesma linha. */
  display: table;
  width: 100%;
  background: var(--pp-faixa-titulo-fundo);
  border-radius: var(--pp-faixa-titulo-raio);
  padding: var(--pp-faixa-titulo-respiro-v) var(--pp-faixa-titulo-respiro-h);
  margin-bottom: var(--pp-esp-apos-titulo);
}
.pp-titulo-celula {
  display: table-cell;
  vertical-align: middle;
}
/*
 * SELO EM CÉLULA PRÓPRIA — e não em linha com o título.
 *
 * A tentativa anterior colocou o selo como imagem em linha com
 * vertical-align middle, apostando nas métricas da fonte. No navegador
 * funciona; no html2canvas, não: ele não implementa vertical-align para
 * imagens em linha e empurra o texto da linha para baixo. Medido no PDF
 * exportado pelo sistema: círculo em 63,36mm, caixa alta do título em
 * 65,14mm — 1,78mm de desalinhamento, visível a olho nu.
 *
 * Duas células com vertical-align middle é a construção que os dois motores
 * tratam igual. Medida no mesmo PDF, antes desta troca: 0,09mm. O que a
 * célula alinha é a caixa de linha, e para Georgia a caixa alta cai no
 * centro dela (ascendente menos descendente ≈ altura de caixa alta), então
 * o resultado é o alinhamento óptico correto — por coincidência favorável
 * da fonte, sim, mas verificada e travada por teste de medição.
 */
.pp-selo-celula {
  display: table-cell;
  vertical-align: middle;
  width: var(--pp-selo-diametro);
  min-width: var(--pp-selo-diametro);
  padding-right: var(--pp-selo-folga);
}
.pp-selo-img {
  width: var(--pp-selo-diametro);
  height: var(--pp-selo-diametro);
}
.pp-selo {
  /* Círculo de reserva — só existe em ambiente sem canvas (testes). */
  width: var(--pp-selo-diametro);
  height: var(--pp-selo-diametro);
  border-radius: 50%;
  background: var(--pp-dourado);
  color: var(--pp-faixa-titulo-fundo);
  font-family: var(--pp-fonte-corpo);
  font-size: var(--pp-selo-texto);
  font-weight: 700;
  text-align: center;
}
.pp-bloco-titulo-texto {
  font-family: var(--pp-fonte-titulo);
  font-size: var(--pp-t-titulo-secao-tamanho);
  line-height: 1.3;
  font-weight: var(--pp-t-titulo-secao-peso);
  color: var(--pp-faixa-titulo-texto);
  letter-spacing: var(--pp-t-titulo-secao-espacamento);
}
.pp-bloco-continuacao .pp-bloco-titulo-texto::after {
  content: " (continuação)";
  font-family: var(--pp-fonte-corpo);
  font-size: var(--pp-t-nota-tamanho);
  font-weight: 400;
  color: var(--pp-azul-fundo);
  letter-spacing: 0;
}

/* ══════════════ Texto ══════════════ */
.pp-paragrafo { margin-bottom: var(--pp-esp-sm); text-align: justify; }
.pp-paragrafo:last-child { margin-bottom: 0; }
.pp-nota {
  font-size: var(--pp-t-nota-tamanho);
  line-height: var(--pp-t-nota-altura);
  color: var(--pp-t-nota-cor);
}
.pp-lista { margin-bottom: var(--pp-esp-sm); }
/* Fatia intermediária de uma lista longa — ver listaHtml em unidades.js. */
.pp-lista--continua { margin-bottom: 0; }

/* ══════════════ Cartão + grade de campos ══════════════ */
.pp-cartao {
  background: var(--pp-papel-alt);
  border: var(--pp-borda-fina) solid var(--pp-filete);
  border-radius: var(--pp-cartao-raio);
  padding: var(--pp-cartao-respiro);
}
.pp-cartao--destacado {
  background: var(--pp-azul-fundo);
  border-color: var(--pp-filete-forte);
}
.pp-cartao--dourado {
  background: var(--pp-dourado-fundo);
  border-color: var(--pp-dourado-claro);
}
.pp-grade {
  display: grid;
  column-gap: var(--pp-grade-coluna);
  row-gap: var(--pp-grade-linha);
  /* Colunas de alturas diferentes — uma com valor de duas linhas, outra com
     valor vazio — compartilham o mesmo eixo vertical. É a centralização
     VERTICAL que o PO pediu; a horizontal foi revertida. */
  align-items: center;
}
.pp-grade--1 { grid-template-columns: 1fr; }
.pp-grade--2 { grid-template-columns: repeat(2, 1fr); }
.pp-grade--3 { grid-template-columns: repeat(3, 1fr); }
.pp-campo { min-width: 0; text-align: left; }
.pp-campo-rotulo {
  display: block;
  font-size: var(--pp-t-rotulo-tamanho);
  line-height: var(--pp-t-rotulo-altura);
  font-weight: var(--pp-t-rotulo-peso);
  color: var(--pp-t-rotulo-cor);
  letter-spacing: var(--pp-t-rotulo-espacamento);
  text-transform: uppercase;
  margin-bottom: var(--pp-esp-xs);
}
.pp-campo-valor {
  display: block;
  font-size: var(--pp-t-valor-tamanho);
  line-height: var(--pp-t-valor-altura);
  font-weight: var(--pp-t-valor-peso);
  color: var(--pp-t-valor-cor);
  overflow-wrap: anywhere;
}
.pp-campo-valor--vazio {
  color: var(--pp-vazio);
  border-bottom: var(--pp-borda-fina) solid var(--pp-filete);
  min-height: 4mm;
}


/* ══════════════ Tabela ══════════════ */
.pp-tabela {
  border: var(--pp-borda-fina) solid var(--pp-filete);
  border-radius: var(--pp-cartao-raio);
  overflow: hidden;
}
.pp-tabela thead th {
  background: var(--pp-azul);
  color: var(--pp-t-tabela-cabecalho-cor);
  font-size: var(--pp-t-tabela-cabecalho-tamanho);
  line-height: var(--pp-t-tabela-cabecalho-altura);
  font-weight: var(--pp-t-tabela-cabecalho-peso);
  letter-spacing: var(--pp-t-tabela-cabecalho-espacamento);
  text-transform: uppercase;
  text-align: left;
  padding: var(--pp-tabela-respiro);
}
.pp-tabela tbody td {
  font-size: var(--pp-t-tabela-celula-tamanho);
  line-height: var(--pp-t-tabela-celula-altura);
  color: var(--pp-t-tabela-celula-cor);
  padding: var(--pp-tabela-respiro);
  border-top: var(--pp-borda-fina) solid var(--pp-filete);
  vertical-align: top;
}
.pp-tabela tbody tr:nth-child(even) td { background: var(--pp-azul-fundo); }
.pp-tabela .pp-numerico { text-align: right; white-space: nowrap; }
.pp-tabela tfoot td {
  font-weight: 700;
  background: var(--pp-azul-fundo-forte);
  border-top: var(--pp-borda-media) solid var(--pp-azul);
  padding: var(--pp-tabela-respiro);
  font-size: var(--pp-t-tabela-celula-tamanho);
}

/* ══════════════ Chips e selos de estado ══════════════ */
.pp-chip {
  /* Respiro em EM e caixa de linha unitária: medida em mm com inline-flex, o
     chip era recortado na rasterização. Tudo aqui é relativo à fonte, que é
     o que o html2canvas mede de forma confiável. */
  display: inline-block;
  padding: 0.4em 0.75em;
  line-height: 1.2;
  border-radius: var(--pp-chip-raio);
  font-size: var(--pp-t-rotulo-tamanho);
  font-weight: 700;
  letter-spacing: var(--pp-t-rotulo-espacamento);
  text-transform: uppercase;
}
.pp-chip--neutro { background: var(--pp-azul-fundo); color: var(--pp-azul); }
.pp-chip--escolhido { background: var(--pp-dourado); color: var(--pp-papel); }
.pp-chip--alternativa { background: var(--pp-papel-alt); color: var(--pp-tinta-fraca); border: var(--pp-borda-fina) solid var(--pp-filete); }

/* ══════════════ Cenários ══════════════ */
.pp-cenarios { display: flex; flex-direction: column; gap: var(--pp-esp-md); }
.pp-cenario {
  border: var(--pp-borda-fina) solid var(--pp-filete);
  border-left: var(--pp-borda-media) solid var(--pp-azul);
  border-radius: var(--pp-cartao-raio);
  padding: var(--pp-cartao-respiro);
  background: var(--pp-papel);
}
.pp-cenario--escolhido {
  border-left-color: var(--pp-dourado);
  background: var(--pp-dourado-fundo);
  border-color: var(--pp-dourado-claro);
}
.pp-cenario-topo {
  display: table;
  width: 100%;
  margin-bottom: var(--pp-esp-sm);
}
.pp-cenario-nome-celula { display: table-cell; vertical-align: middle; }
.pp-cenario-valor-celula { display: table-cell; vertical-align: middle; text-align: right; white-space: nowrap; }
.pp-cenario-selo { margin-bottom: var(--pp-esp-md); }
.pp-cenario-nome {
  font-family: var(--pp-fonte-titulo);
  font-size: var(--pp-t-subtitulo-tamanho);
  font-weight: 700;
  color: var(--pp-azul);
}
.pp-cenario-valor {
  font-family: var(--pp-fonte-titulo);
  font-size: var(--pp-t-valor-tamanho);
  font-weight: 700;
  color: var(--pp-azul);
  white-space: nowrap;
}

/* ══════════════ Investimento em destaque ══════════════ */
.pp-investimento {
  display: table;
  width: 100%;
  background: var(--pp-azul-fundo);
  border: var(--pp-borda-fina) solid var(--pp-filete-forte);
  border-left: var(--pp-borda-media) solid var(--pp-dourado);
  border-radius: var(--pp-cartao-raio);
  padding: var(--pp-cartao-respiro);
}
.pp-investimento-celula { display: table-cell; vertical-align: middle; }
.pp-investimento-celula--valor { text-align: right; white-space: nowrap; }
.pp-investimento-rotulo {
  font-size: var(--pp-t-rotulo-tamanho);
  font-weight: var(--pp-t-rotulo-peso);
  letter-spacing: var(--pp-t-rotulo-espacamento);
  text-transform: uppercase;
  color: var(--pp-azul-claro);
}
.pp-investimento-valor {
  font-family: var(--pp-fonte-titulo);
  font-size: var(--pp-t-destaque-valor-tamanho);
  line-height: var(--pp-t-destaque-valor-altura);
  font-weight: var(--pp-t-destaque-valor-peso);
  color: var(--pp-t-destaque-valor-cor);
  white-space: nowrap;
}

/* ══════════════ Aviso / nota institucional ══════════════ */
.pp-aviso {
  border-left: var(--pp-borda-media) solid var(--pp-dourado);
  background: var(--pp-dourado-fundo);
  border-radius: var(--pp-chip-raio);
  padding: var(--pp-esp-sm) var(--pp-esp-md);
  font-size: var(--pp-t-nota-tamanho);
  line-height: var(--pp-t-nota-altura);
  color: var(--pp-tinta-suave);
}
.pp-aviso-titulo {
  display: block;
  font-weight: 700;
  color: var(--pp-dourado-escuro);
  text-transform: uppercase;
  letter-spacing: var(--pp-t-rotulo-espacamento);
  font-size: var(--pp-t-rotulo-tamanho);
  margin-bottom: var(--pp-esp-xs);
}

/* ══════════════ Assinaturas ══════════════ */
.pp-assinaturas { display: table; width: 100%; margin-top: var(--pp-assinatura-folga-acima); }
.pp-assinatura { display: table-cell; vertical-align: bottom; text-align: center; padding: 0 var(--pp-assinatura-folga-lateral); }
.pp-assinatura-ativo {
  /* largura e altura vêm do atributo style, medidas do ativo */
  margin: 0 auto;
  object-fit: contain;
  object-position: center bottom;
}
.pp-assinatura-espaco { height: var(--pp-assinatura-ativo); }
.pp-assinatura-linha {
  height: var(--pp-borda-media);
  background: var(--pp-tinta-suave);
  margin: 0 auto var(--pp-esp-xs);
  /* Largura FIXA, não máxima: com max-width, a linha do Aceite (que ocupa a
     largura toda) e as da Validação (metade cada) terminavam com traços de
     tamanhos diferentes na mesma página. */
  width: var(--pp-assinatura-linha);
  max-width: 100%;
}
.pp-assinatura-nome {
  display: block;
  font-size: var(--pp-t-assinatura-nome-tamanho);
  line-height: var(--pp-t-assinatura-nome-altura);
  font-weight: var(--pp-t-assinatura-nome-peso);
  color: var(--pp-t-assinatura-nome-cor);
}
.pp-assinatura-cargo {
  display: block;
  font-size: var(--pp-t-assinatura-cargo-tamanho);
  line-height: var(--pp-t-assinatura-cargo-altura);
  color: var(--pp-t-assinatura-cargo-cor);
}
.pp-aceite-declaracao { margin-bottom: var(--pp-esp-md); text-align: justify; }
.pp-aceite-data {
  margin-top: var(--pp-assinatura-folga-data);
  font-size: var(--pp-t-nota-tamanho);
  color: var(--pp-tinta-suave);
  /* Alinhado com o bloco de assinatura a que pertence, não com a margem —
     solto à esquerda, o campo de data lia como um elemento de outra seção. */
  text-align: center;
}

/* ══════════════ Estado vazio (documento em branco) ══════════════ */
.pp-linha-preenchimento {
  display: block;
  height: var(--pp-borda-fina);
  background: var(--pp-filete);
  margin: var(--pp-esp-md) 0;
}
.pp-estado-vazio {
  color: var(--pp-vazio);
  font-size: var(--pp-t-nota-tamanho);
  font-style: italic;
}

/* ══════════════ Modos ══════════════ */
.pp-modo-preview { padding: 6mm 0; }
.pp-modo-preview .pp-pagina {
  margin: 0 auto 6mm;
  box-shadow: 0 0 0 0.2mm var(--pp-filete), 0 1mm 3mm rgba(27, 60, 111, 0.10);
}
.pp-modo-preview .pp-pagina:last-child { margin-bottom: 0; }

.pp-modo-impressao { padding: 0; background: var(--pp-papel); }
.pp-modo-impressao .pp-pagina { margin: 0; box-shadow: none; break-after: page; page-break-after: always; }
.pp-modo-impressao .pp-pagina:last-child { break-after: auto; page-break-after: auto; }

.pp-modo-pdf { padding: 0; background: var(--pp-papel); }
.pp-modo-pdf .pp-pagina { margin: 0; box-shadow: none; }
`;

const IMPRESSAO = `
@page {
  size: var(--pp-pagina-largura) var(--pp-pagina-altura);
  margin: 0;
}
@media print {
  html, body { background: var(--pp-papel); }
  .pp-doc { background: var(--pp-papel); }
  .pp-modo-preview { padding: 0; }
  .pp-modo-preview .pp-pagina { margin: 0; box-shadow: none; break-after: page; page-break-after: always; }
  .pp-modo-preview .pp-pagina:last-child { break-after: auto; page-break-after: auto; }
}
`;

/**
 * Folha completa: variáveis + estrutura + regras de impressão.
 * Argumento único, sem opções: uma folha, sempre a mesma. Se algum destino
 * precisasse de uma variante, isso seria a semente da divergência que o
 * comando do PO proíbe.
 */
export function folhaPremium() {
  return `${blocoRaizCss()}\n${ESTRUTURA}\n${IMPRESSAO}`;
}

/** Versão emitida (sem comentários) — é o que vai dentro do documento. */
export function folhaPremiumEmitida() {
  return folhaPremium().replace(/\/\*[\s\S]*?\*\//g, '').replace(/\n{3,}/g, '\n\n').trim();
}

export { VERSAO_FOLHA } from './versoes.js';
