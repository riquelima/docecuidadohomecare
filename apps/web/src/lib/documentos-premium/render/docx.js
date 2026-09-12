/**
 * documentos-premium/render/docx.js — SDP-PO-014.
 *
 * PORTA DOCX do documento premium. Consome o MESMO view-model, a MESMA
 * ordem de blocos (`planoDeBlocos`) e os MESMOS tokens que a porta HTML —
 * é um renderer próprio, não uma segunda árvore com regras paralelas (§4).
 *
 * O QUE ESTE ARQUIVO DELIBERADAMENTE NÃO FAZ:
 *
 *  · Não reconstrói a proposta. Não consulta domínio, não decide modalidade,
 *    não resolve cenário, não formata moeda nem data: tudo isso já chegou
 *    resolvido no view-model. Se este arquivo precisasse de uma dessas
 *    decisões, ela estaria duplicada — e duplicada é como ela diverge.
 *  · Não faz cirurgia OOXML. Não abre o pacote gerado para trocar texto, não
 *    injeta conteúdo por marcador, não corrige o documento depois de pronto.
 *    O único pós-processamento é `Packer`, da própria biblioteca.
 *  · Não usa bitmaps pré-fabricados para elementos gráficos. O círculo
 *    dourado da numeração é desenhado no momento, a partir do mesmo token de
 *    diâmetro e cor da porta HTML — 1:1 verdadeiro por construção (§6), e
 *    não uma família de nove PNGs que precisa ser reeditada a cada ajuste.
 *
 * Paginação: o Word pagina sozinho. A §16 permite essa diferença — o que ela
 * não permite é composição inferior. Por isso os blocos indivisíveis do
 * catálogo viram `keepLines`/`keepNext` aqui, e o bloco de assinaturas é uma
 * tabela sem quebra: o Word chega a um corte possivelmente diferente, mas
 * nunca a um título órfão nem a uma assinatura sozinha.
 */
import {
  Document, Packer, Paragraph, TextRun, ImageRun, Table, TableRow, TableCell,
  Header, Footer, PageNumber, AlignmentType, WidthType, BorderStyle, VerticalAlign,
  HeadingLevel, TabStopType, HeightRule, TableLayoutType, LineRuleType,
} from 'docx';
import { planoDeBlocos, TITULO_DOCUMENTO } from '../blocos.js';
import { desenharSelo } from './selo.js';
import { ativoRecortado, caixaDaProporcao } from './imagem.js';
import { desenharIcones } from './icones.js';
import { normalizarViewModel } from '../viewModel/compatibilidade.js';
import {
  CORES, FONTES, PAGINA, SELO, TIPOGRAFIA, CABECALHO, ASSINATURA, FAIXA_TITULO, RODAPE,
  mmParaTwips, ptParaTwips, ptParaMeioPonto,
} from '../tokens.js';

const HEX = (cor) => String(cor).replace('#', '').toUpperCase();
const SEM_BORDA = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
const BORDAS_NENHUMA = { top: SEM_BORDA, bottom: SEM_BORDA, left: SEM_BORDA, right: SEM_BORDA };

function borda(cor, tamanho = 4) {
  return { style: BorderStyle.SINGLE, size: tamanho, color: HEX(cor) };
}

/* ─────────────────────── Tipografia compartilhada ─────────────────── */

function run(texto, nomeTipografia, extras = {}) {
  const t = TIPOGRAFIA[nomeTipografia];
  return new TextRun({
    text: texto == null ? '' : String(texto),
    font: t.familia === 'titulo' ? FONTES.tituloDocx : FONTES.corpoDocx,
    size: ptParaMeioPonto(t.tamanho),
    bold: t.peso >= 600,
    color: HEX(extras.cor || t.cor || CORES.tinta),
    allCaps: !!extras.caixaAlta,
    italics: !!extras.italico,
    // O espaçamento entre letras é parte da tipografia do token, não enfeite:
    // as tarjas em caixa alta do cabeçalho (categoria, tipo, controle) só
    // leem como tarja com ele. Sem isto o DOCX saía apertado onde o HTML
    // saía espaçado — diferença de identidade visual, que a §16 não admite.
    characterSpacing: t.espacamento ? ptParaTwips(t.espacamento) : undefined,
  });
}

function paragrafo(texto, nomeTipografia, extras = {}) {
  return new Paragraph({
    children: [run(texto, nomeTipografia, extras)],
    alignment: extras.alinhamento,
    spacing: { before: extras.antes ?? 0, after: extras.depois ?? 80, line: Math.round((TIPOGRAFIA[nomeTipografia].altura || 1.3) * 240) },
    keepLines: extras.manterLinhas !== false,
    keepNext: !!extras.manterProximo,
    indent: extras.recuo,
  });
}

/* ──────────────────────── Recursos gráficos ───────────────────────── */

async function bytesDe(url) {
  if (!url) return null;
  try {
    const resposta = await fetch(url);
    if (!resposta.ok) return null;
    return new Uint8Array(await resposta.arrayBuffer());
  } catch {
    return null;
  }
}

/**
 * Selo numerado — MESMO bitmap da porta HTML (`render/selo.js`). Antes eram
 * dois desenhos independentes do mesmo círculo, com fator de fonte e
 * correção ótica próprios; qualquer ajuste precisava ser feito duas vezes e,
 * inevitavelmente, divergia.
 */
function circuloDourado(numero) {
  const selo = desenharSelo(numero);
  return selo ? selo.bytes : null;
}

const mmParaPontos = (mm) => (mm / 25.4) * 72;

/**
 * `transformation` do ImageRun é medida em PIXELS DE 96 dpi — a biblioteca
 * multiplica o valor por 9525 EMU, que é o EMU de um pixel a 96 dpi. Passar
 * pontos ali encolhia toda imagem do DOCX em 72/96 = 75% do tamanho correto:
 * o selo saía com 4,95 mm em vez de 6,6 mm e o logo com 13,5 mm em vez de
 * 18 mm. O erro era silencioso porque a proporção continuava certa — só a
 * escala estava errada, e só em um dos quatro destinos.
 */
const mmParaPixels = (mm) => (mm / 25.4) * 96;

/**
 * Parágrafo que contém APENAS uma imagem.
 *
 * `w:spacing w:line` sem `w:lineRule` é "auto" pela norma, mas o LibreOffice
 * o trata como altura travada: a imagem de 18mm era recortada na altura da
 * caixa de linha do texto (~4mm) e sobrava só a tipografia do pé do logo.
 * Declarar `atLeast` com a altura da própria imagem elimina a interpretação
 * — a linha nunca pode ser mais baixa que o que ela contém.
 */
function paragrafoDeImagem(bytes, larguraMm, alturaMm, extras = {}) {
  return new Paragraph({
    alignment: extras.alinhamento,
    keepNext: true,
    spacing: {
      before: 0,
      after: extras.depois ?? 0,
      line: ptParaTwips(mmParaPontos(alturaMm)),
      lineRule: LineRuleType.AT_LEAST,
    },
    children: bytes
      ? [new ImageRun({
        data: bytes,
        transformation: { width: mmParaPixels(larguraMm), height: mmParaPixels(alturaMm) },
        type: 'png',
      })]
      : [new TextRun({ text: '' })],
  });
}

/**
 * Largura útil da página (mesma conta do token `PAGINA.util`, refeita aqui em
 * mm para alimentar as larguras DXA das tabelas). Toda célula recebe largura
 * EXPLÍCITA: uma célula sem `w:tcW` numa tabela de largura percentual é
 * resolvida de forma diferente por cada leitor de OOXML — foi assim que o
 * título da faixa apareceu centralizado no LibreOffice sem que nenhum
 * parágrafo pedisse centralização.
 */
const LARGURA_UTIL = PAGINA.largura - PAGINA.margem.esquerda - PAGINA.margem.direita;

/**
 * Toda tabela usa LARGURA ABSOLUTA em DXA + layout fixo.
 *
 * Com `w:tblW w:type="pct"`, o LibreOffice descartava as larguras de célula e
 * distribuía as colunas em partes iguais: o título da faixa azul começava na
 * metade da página (parecendo centralizado, embora nenhum parágrafo pedisse
 * isso) e a célula do logo no cabeçalho ficava com ~100mm, empurrando o
 * título documental para duas linhas. Em DXA com layout fixo, o leitor é
 * obrigado a honrar as larguras que o renderizador calculou — que são as
 * mesmas da porta HTML.
 */
const LARGURA_TABELA = { size: mmParaTwips(LARGURA_UTIL), type: WidthType.DXA };

/** Largura DXA de uma coluna de `n` colunas iguais dentro da largura útil. */
const colunaIgual = (n) => ({ size: mmParaTwips(LARGURA_UTIL / n), type: WidthType.DXA });

/**
 * Grade de colunas em twips. É `w:tblGrid` — e SEM ela o `docx` emite uma
 * grade de colunas de 100 twips iguais, que com layout fixo é justamente a
 * distribuição em partes iguais que se queria evitar. A largura de célula
 * (`w:tcW`) sozinha não decide nada: quem manda no layout fixo é a grade.
 */
const grade = (...mm) => mm.map((v) => mmParaTwips(v));
const gradeIgual = (n) => grade(...Array.from({ length: n }, () => LARGURA_UTIL / n));

/* ─────────────────────────── Cabeçalho ────────────────────────────── */

/**
 * Cabeçalho documental — modelo da Biblioteca (decisão do PO 15/08/2026).
 *
 * Mesma composição da porta HTML, traduzida para OOXML: barra bipartida,
 * corpo com marca à esquerda e metadados à direita e o
 * filete azul. As portas leem os MESMOS campos de `vm.cabecalho` — nenhum
 * rótulo, código ou categoria é decidido aqui.
 *
 * As barras horizontais são bordas inferiores de parágrafos vazios, não
 * imagens nem tabelas fantasma: é a construção nativa de régua no OOXML. A
 * barra bipartida precisa de duas células lado a lado porque cada metade tem
 * cor própria — uma borda só não sabe mudar de cor no meio.
 */
function barraBipartida() {
  const larguraAzul = LARGURA_UTIL * CABECALHO.barraFracaoAzul;
  const celula = (largura, cor) => new TableCell({
    width: { size: mmParaTwips(largura), type: WidthType.DXA },
    shading: { fill: HEX(cor) },
    borders: BORDAS_NENHUMA,
    margins: { top: 0, bottom: 0, left: 0, right: 0 },
    children: [new Paragraph({
      spacing: {
        before: 0, after: 0,
        line: ptParaTwips(mmParaPontos(CABECALHO.barraAltura)),
        lineRule: LineRuleType.EXACT,
      },
      children: [new TextRun({ text: '', size: 2 })],
    })],
  });
  return new Table({
    width: LARGURA_TABELA,
    layout: TableLayoutType.FIXED,
    columnWidths: grade(larguraAzul, LARGURA_UTIL - larguraAzul),
    borders: BORDAS_NENHUMA,
    rows: [new TableRow({
      cantSplit: true,
      height: { value: mmParaTwips(CABECALHO.barraAltura), rule: HeightRule.EXACT },
      children: [celula(larguraAzul, CORES.azul), celula(LARGURA_UTIL - larguraAzul, CORES.dourado)],
    })],
  });
}

function chipDocx(chip) {
  return new TableCell({
    width: { size: mmParaTwips(CABECALHO.chipLargura), type: WidthType.DXA },
    shading: { fill: HEX(CORES.papelAlt) },
    borders: {
      top: borda(CORES.filete, 2), bottom: borda(CORES.filete, 2),
      left: borda(CORES.filete, 2), right: borda(CORES.filete, 2),
    },
    margins: {
      top: ptParaTwips(mmParaPontos(CABECALHO.chipRespiroV)),
      bottom: ptParaTwips(mmParaPontos(CABECALHO.chipRespiroV)),
      left: ptParaTwips(mmParaPontos(CABECALHO.chipRespiroH)),
      right: ptParaTwips(mmParaPontos(CABECALHO.chipRespiroH)),
    },
    // Texto à esquerda; o que se centraliza é o par rótulo+valor no eixo
    // vertical da caixa, pela própria célula (correção do PO, 15/08).
    verticalAlign: VerticalAlign.CENTER,
    children: [
      new Paragraph({ spacing: { before: 0, after: 10 }, children: [run(chip.rotulo, 'chipRotulo', { caixaAlta: true })] }),
      new Paragraph({ spacing: { before: 0, after: 0 }, children: [run(chip.valor || '—', 'chipValor')] }),
    ],
  });
}

/** Célula sem conteúdo, só para abrir espaço entre chips. */
function celulaVazia(larguraMm) {
  return new TableCell({
    width: { size: mmParaTwips(larguraMm), type: WidthType.DXA },
    borders: BORDAS_NENHUMA,
    margins: { top: 0, bottom: 0, left: 0, right: 0 },
    children: [new Paragraph({ spacing: { before: 0, after: 0 }, children: [new TextRun({ text: '', size: 2 })] })],
  });
}

/**
 * Chips em tabela com COLUNA e LINHA de respiro entre eles.
 *
 * No CSS os quatro chips são caixas separadas por `border-spacing`. O OOXML
 * não tem equivalente: células vizinhas encostam, e as quatro bordas viravam
 * uma grade única — a mesma informação, mas com outra leitura visual. As
 * faixas vazias reconstroem o afastamento com o recurso que existe.
 */
function chipsDocx(chips) {
  const l = CABECALHO.chipLargura;
  const f = CABECALHO.chipFolga;
  const linhas = [];
  for (let i = 0; i < chips.length; i += 2) {
    if (linhas.length) {
      linhas.push(new TableRow({
        cantSplit: true,
        height: { value: mmParaTwips(f), rule: HeightRule.EXACT },
        children: [celulaVazia(l), celulaVazia(f), celulaVazia(l)],
      }));
    }
    const fatia = chips.slice(i, i + 2);
    const celulas = [fatia[0] ? chipDocx(fatia[0]) : celulaVazia(l), celulaVazia(f)];
    celulas.push(fatia[1] ? chipDocx(fatia[1]) : celulaVazia(l));
    linhas.push(new TableRow({
      cantSplit: true,
      height: { value: mmParaTwips(CABECALHO.chipAltura), rule: HeightRule.ATLEAST },
      children: celulas,
    }));
  }
  return new Table({
    width: { size: mmParaTwips(l * 2 + f), type: WidthType.DXA },
    layout: TableLayoutType.FIXED,
    columnWidths: grade(l, f, l),
    alignment: AlignmentType.RIGHT,
    borders: BORDAS_NENHUMA,
    rows: linhas,
  });
}

async function montarCabecalho(vm) {
  const c = vm.cabecalho || {};

  // MESMO ativo recortado que a porta HTML consome: a moldura transparente do
  // arquivo é removida antes de medir, senão o Word dimensiona o vazio junto
  // e o logo sai pequeno e fora do centro vertical dentro de uma caixa
  // aritmeticamente correta.
  const ativo = await ativoRecortado(vm.marca.logoDocx || vm.marca.logo);
  const bytes = await bytesDe(ativo.url);
  // Quando a largura máxima morde, a ALTURA cede junto: fixar a altura e
  // apenas cortar a largura é o que achatava o logo.
  const caixa = caixaDaProporcao(
    ativo.proporcao, CABECALHO.alturaLogo, CABECALHO.larguraMaximaLogo,
  );

  const larguraLogo = caixa.larguraMm + CABECALHO.folgaLogoDivisor;
  const larguraMeta = CABECALHO.chipLargura * 2 + CABECALHO.chipFolga;
  const larguraIdentidade = LARGURA_UTIL - larguraLogo - larguraMeta;

  const celulaLogo = new TableCell({
    width: { size: mmParaTwips(larguraLogo), type: WidthType.DXA },
    borders: BORDAS_NENHUMA,
    margins: { top: 0, bottom: 0, left: 0, right: 0 },
    verticalAlign: VerticalAlign.CENTER,
    children: [paragrafoDeImagem(bytes, caixa.larguraMm, caixa.alturaMm)],
  });

  // A régua vertical é a BORDA ESQUERDA desta célula — no OOXML é o mesmo
  // recurso nativo que o border-left do HTML, e acompanha a altura da linha
  // sem precisar de altura percentual.
  const celulaIdentidade = new TableCell({
    width: { size: mmParaTwips(larguraIdentidade), type: WidthType.DXA },
    borders: {
      top: SEM_BORDA, bottom: SEM_BORDA, right: SEM_BORDA,
      left: borda(CORES.filete, 4),
    },
    margins: { top: 0, bottom: 0, left: ptParaTwips(mmParaPontos(CABECALHO.folgaDivisorTexto)), right: 0 },
    verticalAlign: VerticalAlign.CENTER,
    children: [
      ...(c.categoria ? [new Paragraph({ spacing: { before: 0, after: 40 }, children: [run(c.categoria, 'cabecalhoCategoria', { caixaAlta: true })] })] : []),
      ...(c.instituicao ? [new Paragraph({ spacing: { before: 0, after: 40 }, children: [run(c.instituicao, 'cabecalhoInstituicao', { caixaAlta: true })] })] : []),
      new Paragraph({
        spacing: { before: 0, after: 0 },
        children: [run(c.tipoDocumento || vm.documento.titulo || TITULO_DOCUMENTO, 'cabecalhoTipo', { caixaAlta: true })],
      }),
    ],
  });

  const filhosMeta = [chipsDocx((c.chips || []).filter((x) => x && x.rotulo))];

  const celulaMeta = new TableCell({
    width: { size: mmParaTwips(larguraMeta), type: WidthType.DXA },
    borders: BORDAS_NENHUMA,
    margins: { top: 0, bottom: 0, left: 0, right: 0 },
    verticalAlign: VerticalAlign.CENTER,
    children: filhosMeta,
  });

  const corpo = new Table({
    width: LARGURA_TABELA,
    layout: TableLayoutType.FIXED,
    columnWidths: grade(larguraLogo, larguraIdentidade, larguraMeta),
    borders: BORDAS_NENHUMA,
    rows: [new TableRow({
      cantSplit: true,
      height: { value: mmParaTwips(CABECALHO.alturaLogo), rule: HeightRule.ATLEAST },
      children: [celulaLogo, celulaIdentidade, celulaMeta],
    })],
  });

  const respiroAposBarra = new Paragraph({
    spacing: {
      before: 0, after: 0,
      line: ptParaTwips(mmParaPontos(CABECALHO.folgaAposBarra)),
      lineRule: LineRuleType.EXACT,
    },
    children: [new TextRun({ text: '', size: 2 })],
  });

  const filete = new Paragraph({
    spacing: {
      before: ptParaTwips(mmParaPontos(CABECALHO.folgaAntesFilete)),
      after: ptParaTwips(mmParaPontos(CABECALHO.folgaAposFilete)),
    },
    border: { bottom: { style: BorderStyle.SINGLE, size: 8, color: HEX(CABECALHO.corFilete) } },
    children: [new TextRun({ text: '' })],
  });

  return new Header({ children: [barraBipartida(), respiroAposBarra, corpo, filete] });
}

/* ───────────────────────────── Rodapé ─────────────────────────────── */

/**
 * Rodapé documental — modelo da Biblioteca (decisão do PO 15/08/2026, 3ª
 * rodada). Mesma composição da porta HTML: filete dourado, caixa azul clara,
 * logo à esquerda, identificação da empresa e paginação à direita.
 *
 * A caixa colorida é o sombreamento de uma célula, e o filete dourado é a
 * borda superior dela — não há retângulo desenhado nem imagem de fundo.
 */
/**
 * Rodapé documental. Mesmas duas colunas do view-model que as outras portas
 * desenham — identificação institucional à esquerda, canais e paginação à
 * direita. A caixa colorida é o sombreamento de uma célula e o filete
 * dourado é a borda superior dela; não há retângulo desenhado nem imagem.
 */
async function montarRodape(vm) {
  const rod = vm.rodape || {};

  const ativo = await ativoRecortado(vm.marca.logoDocx || vm.marca.logo);
  const bytesLogo = await bytesDe(ativo.url);
  const caixaLogo = caixaDaProporcao(
    ativo.proporcao, RODAPE.alturaLogo, RODAPE.larguraColunaLogo - 2,
  );

  const icones = desenharIcones(
    (rod.canais || []).map((c) => c.tipo), RODAPE.ladoIcone, TIPOGRAFIA.rodape.cor,
  );
  const iconesBytes = new Map();
  for (const [tipo, icone] of icones) {
    const bytes = await bytesDe(icone.dataUrl);
    if (bytes) iconesBytes.set(tipo, bytes);
  }

  const larguraDireita = LARGURA_UTIL * RODAPE.larguraColunaDireita;
  const larguraLogo = RODAPE.larguraColunaLogo;
  const larguraCentro = LARGURA_UTIL - larguraLogo - larguraDireita;

  const fundo = { fill: HEX(RODAPE.fundo) };
  const bordaTopo = { style: BorderStyle.SINGLE, size: 12, color: HEX(RODAPE.corFilete) };
  const semLateral = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
  const bordasCaixa = { top: bordaTopo, bottom: semLateral, left: semLateral, right: semLateral };
  const margens = {
    top: ptParaTwips(mmParaPontos(RODAPE.respiroVertical)),
    bottom: ptParaTwips(mmParaPontos(RODAPE.respiroVertical)),
    left: ptParaTwips(mmParaPontos(RODAPE.respiroHorizontal)),
    right: ptParaTwips(mmParaPontos(RODAPE.respiroHorizontal)),
  };

  const linhaRodape = (texto, papel, alinhamento) => new Paragraph({
    alignment: alinhamento,
    spacing: { before: 0, after: 0, line: Math.round(TIPOGRAFIA.rodape.altura * 240) },
    children: [run(texto, papel)],
  });

  const celulaLogo = new TableCell({
    width: { size: mmParaTwips(larguraLogo), type: WidthType.DXA },
    shading: fundo,
    borders: bordasCaixa,
    margins: { ...margens, right: 0 },
    verticalAlign: VerticalAlign.CENTER,
    children: [paragrafoDeImagem(bytesLogo, caixaLogo.larguraMm, caixaLogo.alturaMm)],
  });

  const celulaCentro = new TableCell({
    width: { size: mmParaTwips(larguraCentro), type: WidthType.DXA },
    shading: fundo,
    borders: bordasCaixa,
    margins: { ...margens, left: ptParaTwips(mmParaPontos(2.6)) },
    verticalAlign: VerticalAlign.CENTER,
    children: (rod.identificacao || []).map(
      (l) => linhaRodape(l.texto, l.forte ? 'rodapeForte' : 'rodape', AlignmentType.LEFT),
    ),
  });

  const paginacao = new Paragraph({
    alignment: AlignmentType.RIGHT,
    spacing: { before: 0, after: 0, line: Math.round(TIPOGRAFIA.rodape.altura * 240) },
    children: [
      run('Página ', 'rodape'),
      new TextRun({ children: [PageNumber.CURRENT], font: FONTES.corpoDocx, size: ptParaMeioPonto(TIPOGRAFIA.rodape.tamanho), color: HEX(TIPOGRAFIA.rodape.cor) }),
      run(' de ', 'rodape'),
      new TextRun({ children: [PageNumber.TOTAL_PAGES], font: FONTES.corpoDocx, size: ptParaMeioPonto(TIPOGRAFIA.rodape.tamanho), color: HEX(TIPOGRAFIA.rodape.cor) }),
    ],
  });

  const celulaDireita = new TableCell({
    width: { size: mmParaTwips(larguraDireita), type: WidthType.DXA },
    shading: fundo,
    borders: bordasCaixa,
    margins: margens,
    verticalAlign: VerticalAlign.CENTER,
    children: [
      // Cada canal leva o pictograma à esquerda do texto, na mesma linha —
      // a mesma imagem que o HTML e o PDF usam.
      ...(rod.canais || []).map((c) => {
        const icone = iconesBytes.get(c.tipo);
        const lado = mmParaPixels(RODAPE.ladoIcone);
        return new Paragraph({
          alignment: AlignmentType.RIGHT,
          spacing: { before: 0, after: 0, line: Math.round(TIPOGRAFIA.rodape.altura * 240) },
          children: [
            ...(icone ? [
              new ImageRun({ data: icone, transformation: { width: lado, height: lado }, type: 'png' }),
              new TextRun({ text: ' ' }),
            ] : []),
            run(c.texto, 'rodape'),
          ],
        });
      }),
      paginacao,
    ],
  });

  const caixa = new Table({
    width: LARGURA_TABELA,
    layout: TableLayoutType.FIXED,
    columnWidths: grade(larguraLogo, larguraCentro, larguraDireita),
    borders: BORDAS_NENHUMA,
    rows: [new TableRow({ cantSplit: true, children: [celulaLogo, celulaCentro, celulaDireita] })],
  });

  return new Footer({ children: [caixa] });
}

/* ────────────────────────── Blocos do corpo ───────────────────────── */

/**
 * Título de seção como FAIXA azul-marinho — mesmo padrão da porta HTML
 * (decisão do PO, 15/08/2026). No OOXML a faixa é uma tabela de uma célula
 * com sombreamento: é a construção nativa de "bloco com fundo", e mantém o
 * selo dourado e o texto branco na mesma linha, como no documento em tela.
 */
function tituloBloco(item, seloBytes) {
  const respiroV = ptParaTwips(mmParaPontos(FAIXA_TITULO.respiroVertical));
  const respiroH = ptParaTwips(mmParaPontos(FAIXA_TITULO.respiroHorizontal));
  // `w:tcW` INCLUI as margens da célula no OOXML — por isso o respiro
  // horizontal entra na conta da largura, e não só o diâmetro do selo.
  const larguraSelo = FAIXA_TITULO.respiroHorizontal + SELO.diametro + SELO.folgaDireita;
  const fundo = { fill: HEX(FAIXA_TITULO.fundo) };

  // DUAS CÉLULAS, como na porta HTML (.pp-selo-celula / .pp-titulo-celula).
  // Antes o selo era uma imagem INLINE dentro do parágrafo do título: a
  // imagem de 6,6mm é mais alta que a caixa de linha do texto, e o Word (e o
  // LibreOffice) não crescem a linha de forma confiável — o círculo saía
  // decepado pela borda superior da faixa. Em célula própria, com alinhamento
  // vertical central, a altura da linha da tabela é que se ajusta, e selo e
  // título ficam centralizados um em relação ao outro por construção.
  const celulas = [];
  if (seloBytes) {
    celulas.push(new TableCell({
      shading: fundo,
      width: { size: mmParaTwips(larguraSelo), type: WidthType.DXA },
      margins: { top: respiroV, bottom: respiroV, left: respiroH, right: 0 },
      borders: BORDAS_NENHUMA,
      verticalAlign: VerticalAlign.CENTER,
      children: [paragrafoDeImagem(seloBytes, SELO.diametro, SELO.diametro)],
    }));
  } else if (item.numero != null) {
    celulas.push(new TableCell({
      shading: fundo,
      width: { size: mmParaTwips(larguraSelo), type: WidthType.DXA },
      margins: { top: respiroV, bottom: respiroV, left: respiroH, right: 0 },
      borders: BORDAS_NENHUMA,
      verticalAlign: VerticalAlign.CENTER,
      children: [new Paragraph({
        spacing: { before: 0, after: 0 },
        keepNext: true,
        children: [run(`${item.numero}`, 'tituloSecao', { cor: FAIXA_TITULO.texto })],
      })],
    }));
  }

  celulas.push(new TableCell({
    shading: fundo,
    width: {
      size: mmParaTwips(celulas.length ? LARGURA_UTIL - larguraSelo : LARGURA_UTIL),
      type: WidthType.DXA,
    },
    margins: {
      top: respiroV,
      bottom: respiroV,
      left: celulas.length ? ptParaTwips(mmParaPontos(SELO.folgaDireita)) : respiroH,
      right: respiroH,
    },
    borders: BORDAS_NENHUMA,
    verticalAlign: VerticalAlign.CENTER,
    children: [new Paragraph({
      children: [run(item.titulo, 'tituloSecao', { cor: FAIXA_TITULO.texto })],
      spacing: { before: 0, after: 0 },
      keepNext: true,
      keepLines: true,
    })],
  }));

  return new Table({
    width: LARGURA_TABELA,
    layout: TableLayoutType.FIXED,
    columnWidths: celulas.length === 2
      ? grade(larguraSelo, LARGURA_UTIL - larguraSelo)
      : grade(LARGURA_UTIL),
    borders: BORDAS_NENHUMA,
    rows: [new TableRow({ cantSplit: true, children: celulas })],
  });
}

/** Respiro antes de uma faixa de título (a tabela não aceita `spacing.before`). */
function respiroAntesDaFaixa() {
  // `keepNext` no respiro é o que impede que a faixa de título fique órfã no
  // pé da página: sem ele, o Word considera este parágrafo vazio um ponto de
  // quebra legítimo entre o respiro e a faixa que vem logo abaixo.
  return new Paragraph({
    spacing: { before: 0, after: 60 },
    keepNext: true,
    children: [new TextRun({ text: '' })],
  });
}

function gradeCampos(campos, colunas, modoLinhas) {
  const linhas = [];
  for (let i = 0; i < campos.length; i += colunas) {
    const fatia = campos.slice(i, i + colunas);
    while (fatia.length < colunas) fatia.push({ rotulo: '', valor: '' });
    linhas.push(new TableRow({
      children: fatia.map((c) => new TableCell({
        width: colunaIgual(colunas),
        borders: BORDAS_NENHUMA,
        margins: { top: 60, bottom: 60, left: 60, right: 60 },
        // Alinhamento VERTICAL, como na porta HTML: colunas de alturas
        // diferentes compartilham o eixo; o texto continua à esquerda.
        verticalAlign: VerticalAlign.CENTER,
        children: [
          new Paragraph({ spacing: { after: 20 }, children: [run(c.rotulo, 'rotulo', { caixaAlta: true })] }),
          new Paragraph({
            spacing: { after: 0 },
            border: (!c.valor && modoLinhas) ? { bottom: borda(CORES.filete, 4) } : undefined,
            children: [run(c.valor || (modoLinhas ? ' ' : ''), 'valor')],
          }),
        ],
      })),
    }));
  }
  return new Table({
    width: LARGURA_TABELA,
    layout: TableLayoutType.FIXED,
    columnWidths: gradeIgual(colunas),
    borders: {
      top: borda(CORES.filete), bottom: borda(CORES.filete),
      left: borda(CORES.filete), right: borda(CORES.filete),
      insideHorizontal: SEM_BORDA, insideVertical: SEM_BORDA,
    },
    shading: { fill: HEX(CORES.papelAlt) },
    rows: linhas,
  });
}

function tabela(colunas, linhas, rodape) {
  const cabecalho = new TableRow({
    tableHeader: true,
    children: colunas.map((c) => new TableCell({
      width: colunaIgual(colunas.length),
      shading: { fill: HEX(CORES.azul) },
      margins: { top: 60, bottom: 60, left: 80, right: 80 },
      borders: BORDAS_NENHUMA,
      children: [new Paragraph({
        alignment: c.numerico ? AlignmentType.RIGHT : AlignmentType.LEFT,
        spacing: { after: 0 },
        children: [run(c.rotulo, 'tabelaCabecalho', { caixaAlta: true })],
      })],
    })),
  });

  const corpo = linhas.map((l, i) => new TableRow({
    children: colunas.map((c) => new TableCell({
      width: colunaIgual(colunas.length),
      shading: i % 2 === 1 ? { fill: HEX(CORES.azulFundo) } : undefined,
      margins: { top: 60, bottom: 60, left: 80, right: 80 },
      borders: { top: borda(CORES.filete, 2), bottom: SEM_BORDA, left: SEM_BORDA, right: SEM_BORDA },
      children: [new Paragraph({
        alignment: c.numerico ? AlignmentType.RIGHT : AlignmentType.LEFT,
        spacing: { after: 0 },
        children: [run(l[c.chave], 'tabelaCelula')],
      })],
    })),
  }));

  const pe = rodape ? [new TableRow({
    children: [
      new TableCell({
        width: { size: mmParaTwips(LARGURA_UTIL * (colunas.length - 1) / colunas.length), type: WidthType.DXA },
        columnSpan: colunas.length - 1,
        shading: { fill: HEX(CORES.azulFundoForte) },
        margins: { top: 60, bottom: 60, left: 80, right: 80 },
        borders: { top: borda(CORES.azul, 8), bottom: SEM_BORDA, left: SEM_BORDA, right: SEM_BORDA },
        children: [new Paragraph({ spacing: { after: 0 }, children: [run(rodape.rotulo, 'corpoForte')] })],
      }),
      new TableCell({
        width: colunaIgual(colunas.length),
        shading: { fill: HEX(CORES.azulFundoForte) },
        margins: { top: 60, bottom: 60, left: 80, right: 80 },
        borders: { top: borda(CORES.azul, 8), bottom: SEM_BORDA, left: SEM_BORDA, right: SEM_BORDA },
        children: [new Paragraph({ alignment: AlignmentType.RIGHT, spacing: { after: 0 }, children: [run(rodape.valor, 'corpoForte')] })],
      }),
    ],
  })] : [];

  return new Table({
    width: LARGURA_TABELA,
    layout: TableLayoutType.FIXED,
    columnWidths: gradeIgual(colunas.length),
    borders: {
      top: borda(CORES.filete), bottom: borda(CORES.filete),
      left: borda(CORES.filete), right: borda(CORES.filete),
      insideHorizontal: SEM_BORDA, insideVertical: SEM_BORDA,
    },
    rows: [cabecalho, ...corpo, ...pe],
  });
}

function aviso(a) {
  if (!a) return [];
  return [new Table({
    width: LARGURA_TABELA,
    layout: TableLayoutType.FIXED,
    columnWidths: grade(LARGURA_UTIL),
    borders: { top: SEM_BORDA, bottom: SEM_BORDA, left: borda(CORES.dourado, 12), right: SEM_BORDA, insideHorizontal: SEM_BORDA, insideVertical: SEM_BORDA },
    rows: [new TableRow({
      children: [new TableCell({
        width: LARGURA_TABELA,
        shading: { fill: HEX(CORES.douradoFundo) },
        margins: { top: 80, bottom: 80, left: 120, right: 120 },
        borders: BORDAS_NENHUMA,
        children: [
          new Paragraph({ spacing: { after: 30 }, children: [run(a.titulo, 'rotulo', { caixaAlta: true, cor: CORES.douradoEscuro })] }),
          new Paragraph({ spacing: { after: 0 }, children: [run(a.texto, 'nota')] }),
        ],
      })],
    })],
  })];
}

function cartaoCenario(c) {
  const detalhes = [
    c.escala ? { rotulo: 'Escala', valor: c.escala } : null,
    c.plantoesMes ? { rotulo: 'Plantões/mês', valor: c.plantoesMes } : null,
    c.equipe.length ? { rotulo: 'Equipe', valor: c.equipe.join(' · ') } : null,
    c.servicos.length ? { rotulo: 'Serviços incluídos', valor: c.servicos.join(' · ') } : null,
  ].filter(Boolean);

  const conteudo = [
    new Paragraph({
      spacing: { after: 40 },
      tabStops: [{ type: TabStopType.RIGHT, position: mmParaTwips(PAGINA.area.largura - 8) }],
      children: [
        run(c.nome, 'subtitulo', { cor: CORES.azul }),
        new TextRun({ text: '\t' }),
        run(c.valorMensal, 'valor', { cor: CORES.azul }),
      ],
    }),
    new Paragraph({
      spacing: { after: 60 },
      children: [run(c.escolhido ? 'ESCOLHIDO' : 'ALTERNATIVA', 'rotulo', {
        caixaAlta: true, cor: c.escolhido ? CORES.douradoEscuro : CORES.tintaFraca,
      })],
    }),
    ...detalhes.map((d) => new Paragraph({
      spacing: { after: 20 },
      children: [run(`${d.rotulo}: `, 'rotulo'), run(d.valor, 'corpo')],
    })),
    ...(c.observacoes ? [new Paragraph({ spacing: { after: 0 }, children: [run(c.observacoes, 'nota')] })] : []),
  ];

  return new Table({
    width: LARGURA_TABELA,
    layout: TableLayoutType.FIXED,
    columnWidths: grade(LARGURA_UTIL),
    borders: {
      top: borda(CORES.filete), bottom: borda(CORES.filete), right: borda(CORES.filete),
      left: borda(c.escolhido ? CORES.dourado : CORES.azul, 12),
      insideHorizontal: SEM_BORDA, insideVertical: SEM_BORDA,
    },
    rows: [new TableRow({
      cantSplit: true,
      children: [new TableCell({
        width: LARGURA_TABELA,
        shading: c.escolhido ? { fill: HEX(CORES.douradoFundo) } : undefined,
        margins: { top: 100, bottom: 100, left: 140, right: 140 },
        borders: BORDAS_NENHUMA,
        children: conteudo,
      })],
    })],
  });
}

async function blocoAssinaturas(assinantes) {
  const celulas = await Promise.all(assinantes.map(async (a) => {
    // Recorte antes de medir, igual à porta HTML: as duas assinaturas têm
    // molduras transparentes diferentes entre si, e sem recorte elas saem com
    // traços de espessuras visivelmente distintas lado a lado.
    const ativoA = a.imagem ? await ativoRecortado(a.imagem) : null;
    const bytes = ativoA ? await bytesDe(ativoA.url) : null;
    const caixaA = caixaDaProporcao(
      ativoA?.proporcao ?? 3, ASSINATURA.alturaAtivo, ASSINATURA.larguraLinha,
    );
    const filhos = [];
    filhos.push(paragrafoDeImagem(bytes, caixaA.larguraMm, caixaA.alturaMm, {
      alinhamento: AlignmentType.CENTER, depois: 20,
    }));
    filhos.push(new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 30 },
      border: { bottom: borda(CORES.tintaSuave, 6) },
      children: [new TextRun({ text: '' })],
    }));
    filhos.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 10 }, children: [run(a.nome, 'assinaturaNome')] }));
    filhos.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 0 }, children: [run(a.cargo, 'assinaturaCargo')] }));
    return new TableCell({
      width: colunaIgual(assinantes.length || 1),
      borders: BORDAS_NENHUMA,
      // Calha lateral vinda do token, para a folga entre as duas assinaturas
      // ser a mesma nas três portas (antes eram 200 twips fixos aqui).
      margins: {
        left: mmParaTwips(ASSINATURA.folgaLateralEntreAssinaturas),
        right: mmParaTwips(ASSINATURA.folgaLateralEntreAssinaturas),
      },
      children: filhos,
    });
  }));

  // O Word não aceita `margin-top` em tabela: o respiro acima do bloco vem
  // de um parágrafo vazio com altura exata, equivalente ao
  // `--pp-assinatura-folga-acima` da porta HTML e ao deslocamento vertical
  // da porta PDF.
  const respiroAcima = new Paragraph({
    spacing: { before: 0, after: 0, line: mmParaTwips(ASSINATURA.folgaAcimaDoBloco), lineRule: LineRuleType.EXACT },
    children: [new TextRun({ text: '' })],
  });

  const tabela = new Table({
    width: LARGURA_TABELA,
    layout: TableLayoutType.FIXED,
    columnWidths: gradeIgual(celulas.length || 1),
    borders: BORDAS_NENHUMA,
    rows: [new TableRow({ cantSplit: true, children: celulas })],
  });

  return [respiroAcima, tabela];
}

/* ─────────────────────────── Corpo do doc ─────────────────────────── */

async function corpoDoDocumento(vm) {
  const plano = planoDeBlocos(vm);
  const filhos = [];

  for (const item of plano) {
    const selo = item.numero != null ? circuloDourado(item.numero) : null;
    const conteudo = await conteudoDoBloco(item, vm);
    if (!conteudo.length) continue;                 // §13: bloco sem conteúdo não existe
    if (filhos.length) filhos.push(respiroAntesDaFaixa());
    filhos.push(tituloBloco(item, selo));
    // NENHUM parágrafo vazio entre a faixa e o conteúdo. O respiro depois do
    // título passa a ser `spacing.before` do primeiro elemento de conteúdo
    // (ou a margem superior da primeira célula, quando ele é uma tabela).
    //
    // Um parágrafo vazio ali era um ponto de quebra legítimo para o Word: por
    // mais `keepNext` que se pusesse na faixa, o cálculo passava por um
    // parágrafo intermediário e a faixa acabava sozinha no pé da página. Sem
    // o parágrafo, faixa e conteúdo são vizinhos diretos e o `keepNext` da
    // faixa liga um ao outro — que é o que a §16 exige da porta DOCX, já que
    // ela é a única que pagina por conta própria.
    filhos.push(...conteudo);
  }
  return filhos;
}

async function conteudoDoBloco(item, vm) {
  const modoLinhas = item.modo === 'linhas';
  switch (item.id) {
    case 'apresentacao':
      return vm.apresentacao.paragrafos.map((p) => paragrafo(p, 'corpo', { alinhamento: AlignmentType.JUSTIFIED }));
    case 'partes':
      return [gradeCampos(vm.partes.campos, 3, modoLinhas)];
    case 'objetivo':
      return vm.objetivo.texto ? [paragrafo(vm.objetivo.texto, 'corpo', { alinhamento: AlignmentType.JUSTIFIED })] : [];
    case 'contexto':
      return vm.contexto.itens.map((i) => paragrafo(i, 'corpo', { recuo: { left: 240 } }));
    case 'solucao':
      // Mesma sequência da porta HTML — parágrafos, lista (mesmo recuo de
      // 240 twips já usado por `contexto`/`servicos`/`equipe`) e fechamento.
      // Fallback vazio pelo mesmo motivo documentado em `unidades.js`.
      return [
        ...vm.solucao.paragrafos.map((p) => paragrafo(p, 'corpo', { alinhamento: AlignmentType.JUSTIFIED })),
        ...(vm.solucao.itens || []).map((i) => paragrafo(i, 'corpo', { recuo: { left: 240 } })),
        ...(vm.solucao.fechamento || []).map((p) => paragrafo(p, 'corpo', { alinhamento: AlignmentType.JUSTIFIED })),
      ];
    case 'cenarios': {
      if (!vm.cenarios.itens.length) return [];
      const saida = [...aviso(vm.cenarios.aviso)];
      for (const c of vm.cenarios.itens) {
        saida.push(new Paragraph({ spacing: { after: 60 }, children: [new TextRun({ text: '' })] }));
        saida.push(cartaoCenario(c));
      }
      return saida;
    }
    case 'comparativo': {
      if (!vm.comparativo.linhas.length) return [];
      return [tabela(vm.comparativo.colunas, vm.comparativo.linhas, null), ...aviso(vm.comparativo.nota)];
    }
    case 'servicos':
      return vm.servicos.itens.map((i) => paragrafo(i, 'corpo', { recuo: { left: 240 } }));
    case 'equipe':
      return vm.equipe.itens.map((i) => paragrafo(i, 'corpo', { recuo: { left: 240 } }));
    case 'cobertura':
      return vm.cobertura.paragrafos.map((p) => paragrafo(p, 'corpo', { alinhamento: AlignmentType.JUSTIFIED }));
    case 'investimento': {
      const inv = vm.investimento;
      return [new Table({
        width: LARGURA_TABELA,
        layout: TableLayoutType.FIXED,
        columnWidths: grade(LARGURA_UTIL),
        borders: {
          top: borda(CORES.fileteForte), bottom: borda(CORES.fileteForte), right: borda(CORES.fileteForte),
          left: borda(CORES.dourado, 12), insideHorizontal: SEM_BORDA, insideVertical: SEM_BORDA,
        },
        rows: [new TableRow({
          cantSplit: true,
          children: [new TableCell({
            width: LARGURA_TABELA,
            shading: { fill: HEX(CORES.azulFundo) },
            margins: { top: 120, bottom: 120, left: 140, right: 140 },
            borders: BORDAS_NENHUMA,
            children: [
              new Paragraph({
                tabStops: [{ type: TabStopType.RIGHT, position: mmParaTwips(PAGINA.area.largura - 8) }],
                spacing: { after: inv.detalhe ? 40 : 0 },
                children: [
                  run(inv.rotulo, 'rotulo', { caixaAlta: true, cor: CORES.azulClaro }),
                  new TextRun({ text: '\t' }),
                  run(inv.valor || '—', 'destaqueValor'),
                ],
              }),
              ...(inv.detalhe ? [new Paragraph({ spacing: { after: 0 }, children: [run(inv.detalhe, 'nota')] })] : []),
            ],
          })],
        })],
      })];
    }
    case 'memoria':
      return vm.memoria.linhas.length
        ? [tabela(vm.memoria.colunas, vm.memoria.linhas, vm.memoria.total ? { rotulo: 'Total', valor: vm.memoria.total } : null)]
        : [];
    case 'condicoes':
      return [gradeCampos(vm.condicoes.campos, 3, modoLinhas)];
    case 'aceite': {
      const a = vm.aceite;
      return [
        paragrafo(a.declaracao, 'corpo', { alinhamento: AlignmentType.JUSTIFIED, depois: 200 }),
        ...(await blocoAssinaturas([{ nome: a.nome, cargo: a.papel, imagem: '', proporcao: null }])),
        // `antes` sai do token, não de um literal — mesma folga que a porta
        // HTML aplica em `.pp-aceite-data` e a PDF em `folgaAntesData`.
        paragrafo(`${a.rotuloData}: ____ / ____ / ________`, 'nota',
          { antes: mmParaTwips(ASSINATURA.folgaAntesData), alinhamento: AlignmentType.CENTER }),
      ];
    }
    case 'validacao':
      return vm.validacao.assinantes.length ? await blocoAssinaturas(vm.validacao.assinantes) : [];
    case 'revisoes':
      return vm.revisoes.linhas.length ? [tabela(vm.revisoes.colunas, vm.revisoes.linhas, null)] : [];
    default:
      throw new Error(`[documentos-premium/docx] bloco sem tradutor: ${item.id}`);
  }
}

/**
 * Renderiza o DOCX premium a partir do view-model canônico.
 * @returns {Promise<{documento: Document, paraBlob: () => Promise<Blob>, paraBuffer: () => Promise<ArrayBuffer>}>}
 */
export async function renderizarPremiumDocx(entrada) {
  const vm = normalizarViewModel(entrada);
  if (!vm?.marca?.logo) {
    const erro = new Error('Logo para Documentos não configurado — o DOCX premium não é emitido sem ele.');
    erro.code = 'ERR_LOGO_DOCUMENTAL_AUSENTE';
    throw erro;
  }

  const documento = new Document({
    creator: vm.marca.nomeFantasia || 'Doce Cuidado Home Care',
    title: [vm.documento.titulo, vm.documento.numero].filter(Boolean).join(' — '),
    description: vm.documento.titulo,
    styles: {
      default: {
        document: {
          run: { font: FONTES.corpoDocx, size: ptParaMeioPonto(TIPOGRAFIA.corpo.tamanho), color: HEX(CORES.tinta) },
          paragraph: { spacing: { line: 276, lineRule: LineRuleType.AUTO } },
        },
      },
    },
    sections: [{
      properties: {
        page: {
          size: { width: mmParaTwips(PAGINA.largura), height: mmParaTwips(PAGINA.altura) },
          // GEOMETRIA IDÊNTICA À DA PORTA HTML (§16). No Word, `header` é a
          // distância do topo do papel até o início do cabeçalho, e `top` é
          // onde o CORPO começa — não onde o cabeçalho começa. Reservar
          // apenas 4mm entre os dois deixava a faixa de cabeçalho sem espaço:
          // o logo de 18mm era decepado, restando só a assinatura tipográfica
          // do rodapé do logo. O corpo precisa começar depois da faixa
          // inteira, exatamente como no HTML: margem + faixa.
          margin: {
            top: mmParaTwips(PAGINA.margem.topo + PAGINA.faixa.cabecalho),
            right: mmParaTwips(PAGINA.margem.direita),
            bottom: mmParaTwips(PAGINA.margem.base + PAGINA.faixa.rodape),
            left: mmParaTwips(PAGINA.margem.esquerda),
            header: mmParaTwips(PAGINA.margem.topo),
            footer: mmParaTwips(PAGINA.margem.base),
          },
        },
      },
      headers: { default: await montarCabecalho(vm) },
      footers: { default: await montarRodape(vm) },
      children: await corpoDoDocumento(vm),
    }],
  });

  return {
    documento,
    paraBlob: () => Packer.toBlob(documento),
    paraBuffer: async () => {
      const blob = await Packer.toBlob(documento);
      return blob.arrayBuffer();
    },
  };
}
