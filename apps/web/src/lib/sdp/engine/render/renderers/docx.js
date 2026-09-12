/**
 * SDP · Render Engine — porta DOCX (WordprocessingML real via biblioteca
 * `docx`) — 2026-07-24, decisão do usuário ("Opção A"): substituir o ".doc"
 * HTML-como-Word legado (documentExportService.js, débito técnico item 25 de
 * DECISOES_PENDENTES.md) por um Word NATIVO e EDITÁVEL, fechando o gate
 * G-AR15 (escopo DOCX do Export Engine, aberto desde o B9).
 *
 * Mesma fronteira da porta HTML (`renderers/html.js`): consome EXCLUSIVAMENTE
 * o `DocumentoRenderizavel` (árvore resolvida + tokens resolvidos + marca —
 * saída de `projetarDocumento`, B6) — nunca HTML, nunca a árvore crua, nunca
 * acesso a domínio. Toda cor/tamanho/fonte vem de `mapaTokensResolvidos`/
 * `estilo`/`geometria` (valores já resolvidos pela Brand Layer) — nenhum
 * valor visual literal novo além dos FALLBACKS neutros declarados abaixo
 * (usados apenas quando um token não participa do documento projetado).
 *
 * Fidelidade: Word não é um motor de página CSS — a tradução é SEMÂNTICA
 * (títulos, campos, tabelas, assinaturas como elementos nativos do Word,
 * com as cores/tipografia/hierarquia do DDS), não uma cópia pixel a pixel
 * do HTML premium. Limitações conscientes registradas em `avisos` (nunca
 * silenciosas — SC-ARQ-04): logotipo do cabeçalho e marca-d'água (Watermark)
 * não são emitidos nesta versão.
 */
import {
  Document, Paragraph, TextRun, ImageRun, Table, TableRow, TableCell,
  Header, Footer, PageNumber, AlignmentType, WidthType, BorderStyle,
  ShadingType, LevelFormat, VerticalAlign, TabStopType, HeightRule, LineRuleType,
} from 'docx';
import { dimensaoAssinaturaMm, MM_PARA_PX_96DPI } from '../dimensaoAssinatura.js';

/* ── Conversões de unidade/valor (puras) ─────────────────────────────────── */

/** '26mm' → twips (1mm = 56.6929 twips). */
function mmParaTwips(valorMm, fallbackMm) {
  const n = parseFloat(String(valorMm ?? '').replace('mm', ''));
  const mm = Number.isFinite(n) ? n : fallbackMm;
  return Math.round(mm * 56.6929);
}

/** '9.8pt' → half-points (unidade de fonte do OOXML). */
function ptParaHalfPoints(valorPt, fallbackPt) {
  const n = parseFloat(String(valorPt ?? '').replace('pt', ''));
  const pt = Number.isFinite(n) ? n : fallbackPt;
  return Math.round(pt * 2);
}

/** '#1B3C6F' → '1B3C6F' (docx usa hex sem '#'). */
function hex(cor, fallback) {
  const v = typeof cor === 'string' && /^#?[0-9a-fA-F]{6}$/.test(cor.trim()) ? cor.trim() : fallback;
  return v.replace('#', '').toUpperCase();
}

/**
 * Escolhe, numa pilha CSS de font-family, a primeira família SEGURA no Word
 * do usuário (Windows) — as famílias de impressão (Nimbus) não existem lá; a
 * própria pilha do DDS já declara os substitutos (Georgia/Arial). Se nenhuma
 * família segura estiver na pilha, usa a primeira declarada (o Word aplica a
 * substituição automática dele).
 */
const FONTES_SEGURAS_WORD = ['Georgia', 'Arial', 'Times New Roman', 'Calibri', 'Helvetica'];
function escolherFonte(pilhaCss, fallback) {
  const familias = String(pilhaCss ?? '').split(',').map((f) => f.trim().replace(/^["']|["']$/g, '')).filter(Boolean);
  return familias.find((f) => FONTES_SEGURAS_WORD.includes(f)) ?? familias[0] ?? fallback;
}

/* ── Tema DOCX derivado dos tokens resolvidos do documento ───────────────── */

function construirTema(documentoRenderizavel) {
  const mapa = documentoRenderizavel.mapaTokensResolvidos ?? {};
  const t = (chave, fallback) => (mapa[chave] !== undefined ? mapa[chave] : fallback);
  return {
    corPrimaria: hex(t('color.brand.primary', '#1B3C6F'), '#1B3C6F'),
    corAcento: hex(t('color.brand.secondary', '#A98547'), '#A98547'),
    corTexto: hex(t('color.text.primary', '#232A35'), '#232A35'),
    corTextoSecundario: hex(t('color.text.secondary', '#5B6472'), '#5B6472'),
    corTextoInvertido: hex(t('color.text.invertido', '#FFFFFF'), '#FFFFFF'),
    corSuperficieBloco: hex(t('color.surface.block', '#F7F8FA'), '#F7F8FA'),
    corBorda: hex(t('color.border.default', '#D7DCE3'), '#D7DCE3'),
    tabelaHeaderFundo: hex(t('tables.header.surface', '#1B3C6F'), '#1B3C6F'),
    tabelaHeaderTexto: hex(t('tables.header.text', '#FFFFFF'), '#FFFFFF'),
    tabelaZebra: hex(t('tables.zebra.surface', '#F7F8FA'), '#F7F8FA'),
    fonteCorpo: escolherFonte(t('typography.brand.body', ''), 'Arial'),
    fonteTitulo: escolherFonte(t('typography.brand.heading', ''), 'Georgia'),
    tamCorpo: ptParaHalfPoints(t('typography.size.body', '9.8pt'), 9.8),
    tamTitulo: ptParaHalfPoints(t('typography.size.title', '10.4pt'), 10.4),
    tamSubtitulo: ptParaHalfPoints(t('typography.size.subtitle', '10.6pt'), 10.6),
    tamLegenda: ptParaHalfPoints(t('typography.size.caption', '7.8pt'), 7.8),
    tamTabular: ptParaHalfPoints(t('typography.size.tabular', '8.8pt'), 8.8),
    tamRodape: ptParaHalfPoints(t('footer.typography.size', '6.9pt'), 6.9),
    // SDP-PO-013 (rodada premium, 2026-08-13) — Field.tom: mesmos tokens
    // `badges.*` já usados pela porta HTML (Badge/estiloContainer,
    // renderers/html.js) e pelo CSS vivo (.doc-badge--tom). Fallbacks
    // literais = os mesmos valores hoje resolvidos por color.state.* em
    // design-tokens/index.js (nunca inventados).
    tons: {
      sucesso: { texto: hex(t('badges.sucesso.text', '#16A34A'), '#16A34A'), superficie: hex(t('badges.sucesso.surface', '#EAF8EF'), '#EAF8EF') },
      neutro: { texto: hex(t('badges.neutro.text', '#5B6472'), '#5B6472'), superficie: hex(t('badges.neutro.surface', '#F7F8FA'), '#F7F8FA') },
      atencao: { texto: hex(t('badges.atencao.text', '#B7791F'), '#B7791F'), superficie: hex(t('badges.atencao.surface', '#FBF2E3'), '#FBF2E3') },
      critico: { texto: hex(t('badges.critico.text', '#C0392B'), '#C0392B'), superficie: hex(t('badges.critico.surface', '#FBEAE8'), '#FBEAE8') },
      info: { texto: hex(t('badges.info.text', '#0B6FA8'), '#0B6FA8'), superficie: hex(t('badges.info.surface', '#E9F3FA'), '#E9F3FA') },
    },
  };
}

/* ── Blocos utilitários ──────────────────────────────────────────────────── */

const SEM_BORDA = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
const BORDAS_INVISIVEIS = { top: SEM_BORDA, bottom: SEM_BORDA, left: SEM_BORDA, right: SEM_BORDA, insideHorizontal: SEM_BORDA, insideVertical: SEM_BORDA };

function bordaFina(tema) {
  return { style: BorderStyle.SINGLE, size: 4, color: tema.corBorda };
}

function texto(tema, conteudo, extra = {}) {
  return new TextRun({ text: String(conteudo ?? ''), font: tema.fonteCorpo, size: tema.tamCorpo, color: tema.corTexto, ...extra });
}

function paragrafoVazio() {
  return new Paragraph({ children: [] });
}

function celula(children, opcoes = {}) {
  return new TableCell({ children, verticalAlign: VerticalAlign.CENTER, ...opcoes });
}

const ALINHAMENTO = { inicio: AlignmentType.LEFT, centro: AlignmentType.CENTER, fim: AlignmentType.RIGHT, justificado: AlignmentType.JUSTIFIED };

/* ── Tradutores por tipo de nó (mesma cobertura da porta HTML) ───────────── */

function traduzirSection(no, tema, ctx) {
  const nivel = Math.min(Math.max(no.conteudo.nivel ?? 1, 1), 4);
  const comFaixa = !!no.conteudo.seloNumerico;
  let titulo;
  if (comFaixa) {
    // Faixa navy premium (mesma da porta HTML/impressão): célula única com
    // sombreamento + margens internas reais (paragraph shading não tem
    // padding no OOXML — tabela dá o respiro visual correto).
    //
    // SDP-PO-012 (correção 4 do PO — "círculos dourados verdadeiros 1:1"):
    // o número agora é um CÍRCULO DE VERDADE (imagem pré-gerada, mesmo
    // diâmetro/cor do selo da porta HTML — badges.selo.diametro/color.brand.
    // secondary), não mais texto dourado solto. A biblioteca `docx` não
    // expõe elipse pela API pública de shapes (`WpsShapeRun` sempre emite
    // `prstGeom prst="rect"` — verificado no pacote instalado), então uma
    // imagem é a única forma de um círculo verdadeiro no Word. Bytes vêm de
    // `ctx.imagens` (mesmo contrato do logotipo/assinaturas — porta
    // permanece pura/síncrona); falha ao carregar NÃO bloqueia — cai para o
    // número em texto de antes, com aviso (nunca silencioso, SC-ARQ-04).
    const filhosFaixa = [];
    const referenciaSelo = no.conteudo.numero ? `/branding/selos/selo-${no.conteudo.numero}.png` : null;
    const bytesSelo = referenciaSelo ? ctx?.imagens?.[referenciaSelo] : null;
    if (no.conteudo.numero && bytesSelo?.dados) {
      // 6mm (badges.selo.diametro) — mesmo diâmetro físico do círculo HTML.
      const diametroPx = Math.round(6 * MM_PARA_PX_96DPI);
      filhosFaixa.push(new ImageRun({ data: bytesSelo.dados, type: 'png', transformation: { width: diametroPx, height: diametroPx } }));
      filhosFaixa.push(new TextRun({ text: '  ', font: tema.fonteTitulo, size: tema.tamSubtitulo }));
    } else if (no.conteudo.numero) {
      if (referenciaSelo) ctx.avisos.push(`Section.selo (${referenciaSelo}) sem bytes carregados — número sai em texto (sem o círculo dourado)`);
      filhosFaixa.push(new TextRun({ text: `${no.conteudo.numero}`, bold: true, font: tema.fonteTitulo, size: tema.tamSubtitulo, color: tema.corAcento }));
      filhosFaixa.push(new TextRun({ text: '  ', font: tema.fonteTitulo, size: tema.tamSubtitulo }));
    }
    // SDP-PO-013 (isonomia, rodada 15): capitalização ORIGINAL do título —
    // o canônico (Print Engine) exibe "Identificação", o Word exibia
    // "IDENTIFICAÇÃO". Mesma hierarquia, mesmo texto, nos 3 modos.
    filhosFaixa.push(new TextRun({ text: String(no.conteudo.titulo ?? ''), bold: true, font: tema.fonteTitulo, size: tema.tamTitulo, color: tema.corTextoInvertido }));
    titulo = new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders: BORDAS_INVISIVEIS,
      rows: [new TableRow({
        children: [celula([new Paragraph({ alignment: AlignmentType.LEFT, children: filhosFaixa })], {
          shading: { type: ShadingType.SOLID, color: tema.corPrimaria, fill: tema.corPrimaria },
          margins: { top: 90, bottom: 90, left: 160, right: 160 },
        })],
      })],
    });
    return [new Paragraph({ children: [], spacing: { before: 120, after: 0 } }), titulo, new Paragraph({ children: [], spacing: { before: 0, after: 60 } }), ...traduzirFilhos(no.filhos, tema, ctx)];
  }
  if (nivel === 1) {
    // Seção nivel 1 SEM faixa (ex.: numerada: false): título navy em caixa
    // alta com sublinhado dourado — tratamento deliberado, nunca "texto solto".
    titulo = new Paragraph({
      keepNext: true, // Pagination Engine: título nunca fica sozinho no fim da página
      spacing: { before: 260, after: 140 },
      border: { bottom: { style: BorderStyle.SINGLE, size: 8, color: tema.corAcento, space: 3 } },
      children: [new TextRun({ text: String(no.conteudo.titulo ?? ''), bold: true, font: tema.fonteTitulo, size: tema.tamSubtitulo, color: tema.corPrimaria })],
    });
  } else {
    const prefixo = no.conteudo.numero ? `${no.conteudo.numero}. ` : '';
    titulo = new Paragraph({
      keepNext: true,
      spacing: { before: 220, after: 110 },
      children: [new TextRun({ text: `${prefixo}${no.conteudo.titulo ?? ''}`, bold: true, font: tema.fonteTitulo, size: tema.tamTitulo, color: tema.corPrimaria })],
    });
  }
  return [titulo, ...traduzirFilhos(no.filhos, tema, ctx)];
}

function traduzirParagraph(no, tema) {
  return [new Paragraph({
    alignment: ALINHAMENTO[no.conteudo.alinhamento] ?? AlignmentType.LEFT,
    spacing: { after: 120 },
    children: [texto(tema, no.conteudo.texto)],
  })];
}

/**
 * List Engine: níveis com recuo/hanging EXPLÍCITOS (config `sdp-lista-*` em
 * `renderizarDocx`) em vez de depender do bullet/numbering automático do
 * Word (que varia de instalação para instalação) — marcador e texto sempre
 * alinhados (hanging indent), espaçamento vertical consistente entre itens.
 */
function traduzirListBlock(no, tema) {
  const saida = [];
  const percorrer = (itens, ordenada, nivel) => {
    for (const item of itens ?? []) {
      const numeracao = { reference: ordenada ? 'sdp-lista-ordenada' : 'sdp-lista-nao-ordenada', level: Math.min(nivel, 2) };
      if (item && typeof item === 'object' && Array.isArray(item.itens)) {
        saida.push(new Paragraph({ numbering: numeracao, spacing: { after: 40 }, children: [texto(tema, item.texto ?? '')] }));
        percorrer(item.itens, item.ordenada, Math.min(nivel + 1, 2));
      } else {
        saida.push(new Paragraph({ numbering: numeracao, spacing: { after: 40 }, children: [texto(tema, item)] }));
      }
    }
  };
  percorrer(no.conteudo.itens, no.conteudo.ordenada, 0);
  return saida;
}

function traduzirField(no, tema) {
  const valor = no.conteudo.valor;
  if (valor === null || valor === undefined || valor === '') return []; // mesmo BUG-003 da porta HTML: campo opcional vazio é omitido
  // SDP-PO-013 (rodada premium, 2026-08-13) — Field.tom: mesmo achado da
  // porta HTML ("Situação" sem distinção visual de status). Word não expõe
  // pílula/selo com fundo em run de texto de forma confiável entre versões
  // — tradução SEMÂNTICA (mesmo princípio do cabeçalho deste arquivo):
  // negrito + cor do tom, sem tentar replicar pixel a pixel o fundo/raio da
  // porta HTML (.doc-badge). tema.tons é o mesmo mapa badges.* da porta HTML.
  const tom = no.conteudo.tom ? tema.tons[no.conteudo.tom] : null;
  return [new Paragraph({
    spacing: { after: 100 },
    children: [
      new TextRun({ text: String(no.conteudo.rotulo ?? ''), font: tema.fonteCorpo, size: tema.tamLegenda, color: tema.corTextoSecundario, allCaps: true }),
      new TextRun({ text: String(valor), font: tema.fonteCorpo, size: tema.tamCorpo, color: tom ? tom.texto : tema.corTexto, bold: !!tom, break: 1 }),
    ],
  })];
}

function traduzirFieldGroup(no, tema, ctx) {
  const saida = [];
  if (no.conteudo.titulo) {
    saida.push(new Paragraph({
      spacing: { before: 160, after: 80 },
      children: [new TextRun({ text: no.conteudo.titulo, bold: true, font: tema.fonteCorpo, size: tema.tamCorpo, color: tema.corPrimaria })],
    }));
  }
  const variante = no.conteudo.variante ?? 'padrao';
  // SDP-PO-012 (correção 2 do PO, achado na verificação visual real desta
  // rodada): a variante "padrao" com colunas>1 (usada pelo painel de
  // "Identificação" mesclado — migration 192) não tinha NENHUMA tradução de
  // grade aqui — caía direto em `traduzirFilhos`, que empilha cada Field em
  // seu próprio parágrafo de largura total (1 por linha). O resultado real
  // era uma lista vertical de 9 linhas, não o painel de 3 linhas × 3
  // colunas da porta HTML/PDF — a MESMA falha estrutural que a "correção 2"
  // pediu para consertar, só que sem cobertura na porta DOCX. Fundo cinza
  // (color.surface.block, mesmo token do CSS `.doc-fieldgroup`) + filete
  // superior sutil a partir da 2ª linha (mesma ideia dos divisores CSS)
  // aproxima o efeito visual sem exigir bordas/canto arredondado (`docx`
  // não expõe raio de canto em tabela — mesma limitação de biblioteca já
  // documentada para o selo circular).
  const colunasGrade = no.conteudo.colunas ?? 1;
  if (variante === 'padrao' && colunasGrade > 1) {
    const visiveis = (no.filhos ?? []).filter((f) => f?.conteudo?.valor !== null && f?.conteudo?.valor !== undefined && f?.conteudo?.valor !== '');
    if (visiveis.length === 0) return saida;
    const linhas = [];
    for (let i = 0; i < visiveis.length; i += colunasGrade) {
      const grupo = visiveis.slice(i, i + colunasGrade);
      const ehPrimeiraLinha = i === 0;
      const celulas = grupo.map((f) => {
        // SDP-PO-013 rodada premium (2026-08-13) — achado real na verificação
        // visual do .docx (a grade de colunas>1 é um caminho de tradução
        // PRÓPRIO, com suas células montadas aqui direto — nunca passa por
        // traduzirField, então o tratamento de Field.tom feito lá (linha
        // ~237) nunca era aplicado aqui; "Situação" saía em texto puro no
        // Word mesmo já saindo com selo colorido no HTML/PDF). Mesmo mapa
        // tema.tons, mesma tradução semântica (negrito + cor do tom).
        const tom = f.conteudo.tom ? tema.tons[f.conteudo.tom] : null;
        return celula([
          new Paragraph({
            border: ehPrimeiraLinha ? undefined : { top: { style: BorderStyle.SINGLE, size: 4, color: tema.corBorda } },
            spacing: { before: ehPrimeiraLinha ? 0 : 120 },
            children: [new TextRun({ text: String(f.conteudo.rotulo ?? ''), font: tema.fonteCorpo, size: tema.tamLegenda, color: tema.corTextoSecundario, allCaps: true })],
          }),
          new Paragraph({ children: [new TextRun({ text: String(f.conteudo.valor), font: tema.fonteCorpo, size: tema.tamCorpo, color: tom ? tom.texto : tema.corTexto, bold: !!tom })] }),
        ], {
          shading: { type: ShadingType.SOLID, color: tema.corSuperficieBloco, fill: tema.corSuperficieBloco },
          margins: { top: 100, bottom: 100, left: 140, right: 140 },
        });
      });
      // completa a última linha com células vazias (mesmo fundo) — grade
      // sempre com `colunasGrade` colunas, célula em branco nunca aparece
      // como "buraco" sem sombreamento.
      while (celulas.length < colunasGrade) {
        celulas.push(celula([paragrafoVazio()], { shading: { type: ShadingType.SOLID, color: tema.corSuperficieBloco, fill: tema.corSuperficieBloco } }));
      }
      linhas.push(new TableRow({ cantSplit: true, children: celulas }));
    }
    saida.push(new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, borders: BORDAS_INVISIVEIS, rows: linhas }), paragrafoVazio());
    return saida;
  }
  if (variante === 'tabela') {
    const colunas = no.conteudo.colunas ?? 1;
    const visiveis = (no.filhos ?? []).filter((f) => f?.conteudo?.valor !== null && f?.conteudo?.valor !== undefined && f?.conteudo?.valor !== '');
    const linhas = [];
    for (let i = 0; i < visiveis.length; i += colunas) {
      const grupo = visiveis.slice(i, i + colunas);
      const celulas = [];
      for (const f of grupo) {
        celulas.push(celula([new Paragraph({ children: [new TextRun({ text: String(f.conteudo.rotulo ?? ''), bold: true, font: tema.fonteCorpo, size: tema.tamTabular, color: tema.corTextoSecundario })] })], {
          shading: { type: ShadingType.SOLID, color: tema.corSuperficieBloco, fill: tema.corSuperficieBloco },
        }));
        celulas.push(celula([new Paragraph({ children: [new TextRun({ text: String(f.conteudo.valor ?? ''), font: tema.fonteCorpo, size: tema.tamTabular, color: tema.corTexto })] })]));
      }
      linhas.push(new TableRow({ cantSplit: true, children: celulas }));
    }
    if (linhas.length > 0) {
      saida.push(new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: { top: bordaFina(tema), bottom: bordaFina(tema), left: bordaFina(tema), right: bordaFina(tema), insideHorizontal: bordaFina(tema), insideVertical: bordaFina(tema) },
        margins: { top: 70, bottom: 70, left: 110, right: 110 },
        rows: linhas,
      }), paragrafoVazio());
    }
    return saida;
  }
  return [...saida, ...traduzirFilhos(no.filhos, tema, ctx)];
}

// Table Engine: altura mínima de linha (não some com o padding das células
// em telas/impressoras que ignoram margins de célula) — mesmo respiro
// vertical em qualquer visualizador OOXML.
const ALTURA_MINIMA_LINHA = { value: 320, rule: HeightRule.ATLEAST };

function traduzirTabelaGenerica({ colunas, linhasFonte }, tema) {
  const cabecalho = new TableRow({
    tableHeader: true, // repete em toda página quando a tabela continua
    cantSplit: true,
    height: ALTURA_MINIMA_LINHA,
    children: (colunas ?? []).map((c) => celula([new Paragraph({
      alignment: c.alinhamento === 'fim' ? AlignmentType.RIGHT : c.alinhamento === 'centro' ? AlignmentType.CENTER : AlignmentType.LEFT,
      children: [new TextRun({ text: String(c.rotulo ?? ''), bold: true, font: tema.fonteCorpo, size: tema.tamTabular, color: tema.tabelaHeaderTexto })],
    })], { shading: { type: ShadingType.SOLID, color: tema.tabelaHeaderFundo, fill: tema.tabelaHeaderFundo } })),
  });
  const corpo = (linhasFonte ?? []).map((linha, i) => new TableRow({
    cantSplit: true, // Pagination Engine: linha nunca quebra no meio entre páginas
    height: ALTURA_MINIMA_LINHA,
    children: (colunas ?? []).map((c) => celula([new Paragraph({
      alignment: c.alinhamento === 'fim' ? AlignmentType.RIGHT : c.alinhamento === 'centro' ? AlignmentType.CENTER : AlignmentType.LEFT,
      children: [new TextRun({ text: String(linha?.[c.chave] ?? ''), font: tema.fonteCorpo, size: tema.tamTabular, color: tema.corTexto })],
    })], i % 2 === 1 ? { shading: { type: ShadingType.SOLID, color: tema.tabelaZebra, fill: tema.tabelaZebra } } : {})),
  }));
  return [new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: { top: bordaFina(tema), bottom: bordaFina(tema), left: bordaFina(tema), right: bordaFina(tema), insideHorizontal: bordaFina(tema), insideVertical: bordaFina(tema) },
    margins: { top: 70, bottom: 70, left: 110, right: 110 }, // respiro interno premium (2mm/3mm dos tokens de célula)
    rows: [cabecalho, ...corpo],
  }), paragrafoVazio()];
}

function traduzirTable(no, tema) {
  const { colunas, celulasFormatadas, linhas } = no.conteudo;
  const linhasFonte = Array.isArray(celulasFormatadas) ? celulasFormatadas : (Array.isArray(linhas) ? linhas : []);
  return traduzirTabelaGenerica({ colunas, linhasFonte }, tema);
}

function traduzirRevisionHistory(no, tema) {
  // SDP-PO-013 (isonomia/refino, rodada 15): o título interno do componente
  // duplicava a faixa da Section que o contém ("Histórico de Revisões" duas
  // vezes em sequência, nos 3 modos). A faixa numerada é o título; o
  // componente entrega só a tabela. (Mesma supressão aplicada na porta HTML.)
  const titulo = null;
  const linhasFonte = Array.isArray(no.conteudo.celulasFormatadas) ? no.conteudo.celulasFormatadas : [];
  return [...(titulo ? [titulo] : []), ...traduzirTabelaGenerica({ colunas: no.conteudo.colunas, linhasFonte }, tema)];
}

function traduzirMetadataBar(no, tema) {
  const { codigo, versao, categoria, classificacao, responsavel, emissao, ultimaRevisao, status } = no.conteudo;
  const campos = [
    ['Código', codigo], ['Versão', versao], ['Categoria', categoria], ['Classificação', classificacao],
    ['Responsável', responsavel], ['Emissão', emissao], ['Última revisão', ultimaRevisao], ['Status', status],
  ].filter(([, v]) => v !== null && v !== undefined && v !== '');
  if (campos.length === 0) return [];
  const [tabela, respiro] = traduzirTabelaGenerica({
    colunas: campos.map(([rotulo]) => ({ chave: rotulo, rotulo, alinhamento: 'inicio' })),
    linhasFonte: [Object.fromEntries(campos.map(([rotulo, v]) => [rotulo, v]))],
  }, tema);
  return [tabela, respiro];
}

function traduzirSignatureBlock(no, tema, ctx) {
  const signatarios = no.conteudo.signatarios ?? [];
  if (signatarios.length === 0) return [];
  const porLinha = 2;
  const linhas = [];
  for (let i = 0; i < signatarios.length; i += porLinha) {
    const grupo = signatarios.slice(i, i + porLinha);
    linhas.push(new TableRow({
      cantSplit: true, // assinaturas nunca quebram no meio
      children: grupo.map((s) => {
        // SDP-PO-012 (assinaturas premium): imagem tratada embutida em
        // word/media — bytes fornecidos pelo chamador via opcoes.imagens
        // (mapa referencia → { dados, tipo, largura, altura }); a porta
        // continua pura/síncrona (mesmo contrato do logotipo). Falha de
        // bytes de uma imagem CONFIGURADA nunca é silenciosa: vira aviso
        // estrutural e o chamador (documentExportService) decide bloquear.
        const bytesImagem = s.imagem?.referencia ? ctx?.imagens?.[s.imagem.referencia] : null;
        if (s.imagem?.referencia && !bytesImagem) {
          ctx?.avisos?.push(`assinatura configurada sem bytes carregados (${s.imagem.referencia}) — validação institucional incompleta`);
        }
        const filhosCelula = [];
        if (bytesImagem?.dados) {
          // SDP-PO-012 (correção 3 do PO — equivalência visual PDF×DOCX):
          // MESMA função (`dimensaoAssinaturaMm`) usada pela via HTML/Print
          // — antes cada porta tinha sua própria cópia da fórmula (fonte
          // provável da divergência relatada: "assinatura da Fernanda muito
          // pequena no DOCX"). Fonte única = impossível divergir de novo.
          const proporcao = (bytesImagem.largura && bytesImagem.altura) ? bytesImagem.largura / bytesImagem.altura : (Number(s.imagem?.proporcao) || 3);
          const { alturaMm } = dimensaoAssinaturaMm(proporcao);
          const alturaAlvo = Math.round(alturaMm * MM_PARA_PX_96DPI);
          filhosCelula.push(new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 160 },
            children: [new ImageRun({
              data: bytesImagem.dados,
              type: bytesImagem.tipo ?? 'png',
              transformation: { width: Math.round(alturaAlvo * proporcao), height: alturaAlvo },
            })],
          }));
        } else {
          filhosCelula.push(new Paragraph({ children: [], spacing: { before: 460 } }));
        }
        filhosCelula.push(new Paragraph({
          alignment: AlignmentType.CENTER,
          border: { top: { style: BorderStyle.SINGLE, size: 6, color: tema.corTexto, space: 6 } },
          children: [new TextRun({ text: String(s.nome ?? ''), bold: true, font: tema.fonteCorpo, size: tema.tamCorpo, color: tema.corTexto })],
        }));
        filhosCelula.push(new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [new TextRun({ text: String(s.papel ?? ''), font: tema.fonteCorpo, size: tema.tamLegenda, color: tema.corTextoSecundario, allCaps: true })],
        }));
        if (s.data) {
          // Campo de data do aceite — mesma linha da via HTML/Print.
          filhosCelula.push(new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 120 },
            children: [new TextRun({ text: `Data: ${String(s.data)}`, font: tema.fonteCorpo, size: tema.tamLegenda, color: tema.corTextoSecundario })],
          }));
        }
        return celula(filhosCelula, { margins: { left: 240, right: 240 } });
      }),
    }));
  }
  // SDP-PO-012 (correção 5 do PO — encerramento do DOCX): removido o
  // `paragrafoVazio()` que fechava este bloco (linha em branco de altura
  // padrão sem função alguma — só engordava o espaço entre a última
  // assinatura e a próxima Section/rodapé, contribuindo para a "área vazia
  // muito maior na página final" apontada). O respiro visual real vem do
  // `spacing.before` da PRÓXIMA Section (traduzirSection) — não precisa de
  // um parágrafo extra aqui.
  // SDP-PO-012 (correção 3 do PO — robustez estrutural, mesmo padrão do
  // cabeçalho): tabela com `columnWidths` explícito em vez de depender do
  // `width:{type:PERCENTAGE}` por célula (que a lib `docx` ignora ao gerar
  // `w:tblGrid` quando nenhum `columnWidths` é passado — o mesmo bug de
  // `w:tblGrid` degenerado corrigido no cabeçalho). CORREÇÃO — este NÃO era
  // a causa raiz real do "V solto" da assinatura da Fernanda (hipótese
  // testada e descartada por bisseção binária completa do pacote .docx: o
  // fragmento continuava idêntico mesmo com `columnWidths` já aplicado). A
  // causa raiz real está em `docDefaults.pPrDefault` mais abaixo neste
  // arquivo (`spacing.line` sem `lineRule` explícito) — ver comentário lá.
  const colunaAssinaturaTwips = Math.round(LARGURA_UTIL_PAGINA_TWIPS / porLinha);
  return [new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    columnWidths: Array(porLinha).fill(colunaAssinaturaTwips),
    borders: BORDAS_INVISIVEIS,
    rows: linhas,
  })];
}

function traduzirCallout(no, tema) {
  // SDP-PO-013 (rodada premium, 2026-08-13) — Callout.enfase: 'destaque' dá
  // peso real ao único totalizador financeiro do documento ("Valor Total da
  // Proposta"), mesmo achado/mesma motivação da porta HTML
  // (.doc-callout--destaque, structural-stylesheet). Default 'padrao'
  // preserva exatamente o layout anterior — sem regressão nos demais usos.
  const destaque = no.conteudo.enfase === 'destaque';
  const filhos = [];
  if (no.conteudo.titulo) {
    filhos.push(new Paragraph({
      children: [new TextRun({
        text: destaque ? no.conteudo.titulo.toUpperCase() : no.conteudo.titulo,
        bold: true, font: tema.fonteCorpo, size: destaque ? tema.tamLegenda : tema.tamCorpo, color: destaque ? tema.corTextoSecundario : tema.corTexto,
      })],
    }));
  }
  filhos.push(new Paragraph({
    spacing: destaque ? { before: 60 } : undefined,
    children: destaque
      ? [new TextRun({ text: typeof no.conteudo.conteudo === 'string' ? no.conteudo.conteudo : '', bold: true, font: tema.fonteCorpo, size: Math.round(tema.tamTitulo * 1.6), color: tema.corPrimaria })]
      : [texto(tema, typeof no.conteudo.conteudo === 'string' ? no.conteudo.conteudo : '')],
  }));
  return [new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: { ...BORDAS_INVISIVEIS, left: { style: BorderStyle.SINGLE, size: destaque ? 28 : 18, color: tema.corAcento } },
    rows: [new TableRow({
      children: [celula(filhos, {
        shading: { type: ShadingType.SOLID, color: tema.corSuperficieBloco, fill: tema.corSuperficieBloco },
        margins: destaque ? { top: 200, bottom: 200, left: 260, right: 260 } : { top: 120, bottom: 120, left: 200, right: 200 },
      })],
    })],
  }), paragrafoVazio()];
}

function traduzirCover(no, tema) {
  const { titulo, subtitulo, destinatario, data, marca } = no.conteudo;
  const partes = [
    new Paragraph({ spacing: { before: 1200, after: 240 }, alignment: AlignmentType.CENTER, children: [new TextRun({ text: String(titulo ?? ''), bold: true, font: tema.fonteTitulo, size: tema.tamSubtitulo * 2, color: tema.corPrimaria })] }),
  ];
  for (const [valor, tam] of [[subtitulo, tema.tamSubtitulo], [destinatario, tema.tamCorpo], [data, tema.tamCorpo], [marca?.nome, tema.tamLegenda]]) {
    if (valor) partes.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 120 }, children: [new TextRun({ text: String(valor), font: tema.fonteCorpo, size: tam, color: tema.corTextoSecundario })] }));
  }
  return partes;
}

function traduzirApprovalBlock(no, tema) {
  const titulo = new Paragraph({
    spacing: { before: 200, after: 80 },
    children: [new TextRun({ text: String(no.conteudo.titulo ?? ''), bold: true, font: tema.fonteCorpo, size: tema.tamCorpo, color: tema.corPrimaria })],
  });
  const colunas = [
    { chave: 'nome', rotulo: 'Nome', alinhamento: 'inicio' },
    { chave: 'papel', rotulo: 'Papel', alinhamento: 'inicio' },
    { chave: 'status', rotulo: 'Status', alinhamento: 'centro' },
    { chave: 'data', rotulo: 'Data', alinhamento: 'centro' },
  ];
  return [titulo, ...traduzirTabelaGenerica({ colunas, linhasFonte: no.conteudo.aprovadores ?? [] }, tema)];
}

function traduzirConfidentialityBanner(no, tema) {
  return [new Paragraph({
    alignment: AlignmentType.CENTER,
    shading: { type: ShadingType.SOLID, color: tema.corSuperficieBloco, fill: tema.corSuperficieBloco },
    spacing: { after: 160 },
    children: [new TextRun({ text: String(no.conteudo.nivel ?? '').toUpperCase(), font: tema.fonteCorpo, size: tema.tamLegenda, color: tema.corTextoSecundario, allCaps: true })],
  })];
}

function traduzirBadge(no, tema) {
  return [new Paragraph({
    children: [new TextRun({ text: String(no.conteudo.texto ?? ''), bold: true, font: tema.fonteCorpo, size: tema.tamLegenda, color: tema.corPrimaria, allCaps: true })],
  })];
}

function traduzirDivider(no, tema) {
  return [new Paragraph({ spacing: { before: 120, after: 120 }, border: { bottom: bordaFina(tema) }, children: [] })];
}

function traduzirPageBreak() {
  return [new Paragraph({ pageBreakBefore: true, children: [] })];
}

const TRADUTORES = {
  Section: traduzirSection,
  Paragraph: traduzirParagraph,
  ListBlock: traduzirListBlock,
  Field: traduzirField,
  FieldGroup: traduzirFieldGroup,
  Table: traduzirTable,
  RevisionHistory: traduzirRevisionHistory,
  MetadataBar: traduzirMetadataBar,
  SignatureBlock: traduzirSignatureBlock,
  Callout: traduzirCallout,
  Cover: traduzirCover,
  ApprovalBlock: traduzirApprovalBlock,
  ConfidentialityBanner: traduzirConfidentialityBanner,
  Badge: traduzirBadge,
  Divider: traduzirDivider,
  PageBreak: traduzirPageBreak,
};

function traduzirFilhos(filhos, tema, ctx) {
  const saida = [];
  for (const no of filhos ?? []) {
    if (no.tipo === 'DocHeader' || no.tipo === 'DocFooter' || no.tipo === 'Watermark') continue; // tratados fora do fluxo (cabeçalho/rodapé de seção; Watermark: aviso em renderizarDocx)
    const fn = TRADUTORES[no.tipo];
    if (!fn) {
      ctx.avisos.push(`tipo de nó "${no.tipo}" sem tradução na porta DOCX — ignorado com registro (SC-ARQ-04)`);
      continue;
    }
    saida.push(...fn(no, tema, ctx));
  }
  return saida;
}

/* ── Cabeçalho/rodapé de seção (DocHeader/DocFooter → Header/Footer Word) ── */

function encontrarNo(nos, tipo) {
  return (nos ?? []).find((n) => n.tipo === tipo) ?? null;
}

/**
 * Header Engine — bloco de imagem (logotipo, quando embutido) em tabela de
 * 1 linha/2 colunas SEM bordas: logo à esquerda, texto institucional à
 * direita, formando um ÚNICO bloco visual (pedido explícito do usuário —
 * "logo + nome como um bloco só", não elementos empilhados/centralizados
 * cada um por conta própria). Sem logo, cai no empilhamento centralizado
 * (fallback consciente, já coberto por aviso em `construirHeader`).
 *
 * CAUSA RAIZ do título em 2 linhas (achado na verificação visual real desta
 * rodada — três tentativas de fonte/percentual NÃO tiveram nenhum efeito
 * visível, o que era o sinal de que o percentual nunca chegava a valer):
 * `TableCell.width` em `{type:PERCENTAGE}` só é uma DICA de layout — quem
 * decide a largura real de cada coluna é `w:tblGrid` (a definição de grade
 * da tabela, em twips ABSOLUTOS). Sem `columnWidths` explícito, a biblioteca
 * `docx` emite `<w:gridCol w:w="100"/›` (mesmo valor de placeholder) para
 * TODAS as colunas — LibreOffice (e, por extensão, o Word) usa essa grade
 * quase-igual como base real, então logo/texto saíam ~50/50 não importa o
 * `larguraLogoPct` pedido. `columnWidths` (em twips, calculado a partir da
 * largura útil real da página) faz `tblGrid` refletir o percentual pedido
 * de verdade — sem isto, QUALQUER ajuste de proporção nesta tabela (não só
 * o título do cabeçalho) seria cosmético e nunca surtiria efeito real.
 */
const LARGURA_UTIL_PAGINA_TWIPS = mmParaTwips('182mm', 182); // 210mm - 14mm - 14mm (margens padrão)

function construirBlocoLogoTexto(logoEmbutido, blocoTexto, larguraLogoPct) {
  const colLogo = Math.round((larguraLogoPct / 100) * LARGURA_UTIL_PAGINA_TWIPS);
  const colTexto = LARGURA_UTIL_PAGINA_TWIPS - colLogo;
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    columnWidths: [colLogo, colTexto],
    borders: BORDAS_INVISIVEIS,
    rows: [new TableRow({
      cantSplit: true,
      children: [
        celula([new Paragraph({
          alignment: AlignmentType.LEFT,
          children: [new ImageRun({
            data: logoEmbutido.dados,
            type: logoEmbutido.tipo ?? 'png',
            transformation: { width: logoEmbutido.largura ?? 160, height: logoEmbutido.altura ?? 60 },
          })],
        })], { width: { size: colLogo, type: WidthType.DXA }, margins: { right: 160 } }),
        celula(blocoTexto, { width: { size: colTexto, type: WidthType.DXA } }),
      ],
    })],
  });
}

/** Cabeçalho COMPACTO (páginas 2+): uma linha discreta — nome + documento — com o filete dourado. */
function construirHeaderCompacto(noHeader, tema, logoEmbutido) {
  if (!noHeader) return undefined;
  const { nome, documento } = noHeader.conteudo;
  const temLogo = !!logoEmbutido?.dados;
  // SDP-PO-012 (correção 1 do PO): mesma prioridade do cabeçalho da 1ª
  // página — com `documento.nome`, ele é o título (nome da empresa não
  // aparece); sem, mantém o texto anterior (nome da empresa). Título usa
  // `tamCorpo` (mesma alavanca de tamanho do cabeçalho da 1ª página, ver
  // `construirHeader` — `tamTitulo` sozinho ainda quebrava em 2 linhas na
  // verificação visual real desta rodada) — este cabeçalho compacto já usa
  // a coluna de texto mais larga (88%), então o ganho vem só da fonte.
  const partes = documento?.nome
    ? [new TextRun({ text: String(documento.nome), bold: true, font: tema.fonteTitulo, size: tema.tamCorpo, color: tema.corPrimaria })]
    : [new TextRun({ text: String(nome ?? ''), bold: true, font: tema.fonteTitulo, size: tema.tamTitulo, color: tema.corPrimaria })];
  const linha = new Paragraph({ alignment: (temLogo && !documento?.nome) ? AlignmentType.LEFT : AlignmentType.CENTER, children: partes });
  const filhos = [];
  if (temLogo) {
    // Miniatura do logo (metade do tamanho do cabeçalho institucional) —
    // mesma identidade visual, discreta o suficiente para uma linha.
    filhos.push(construirBlocoLogoTexto({
      ...logoEmbutido,
      largura: Math.round((logoEmbutido.largura ?? 160) * 0.45),
      altura: Math.round((logoEmbutido.altura ?? 60) * 0.45),
    }, [linha], 12));
  } else {
    filhos.push(linha);
  }
  filhos.push(new Paragraph({ border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: tema.corAcento } }, children: [], spacing: { after: 80 } }));
  return new Header({ children: filhos });
}

function construirHeader(noHeader, tema, ctx, logoEmbutido) {
  if (!noHeader) return undefined;
  const { logo, nome, documento, slogan } = noHeader.conteudo;
  const temLogo = !!logoEmbutido?.dados;
  // SDP-PO-012 (correção 1 do PO): quando `documento.nome` está presente,
  // ele é o TÍTULO PRINCIPAL do cabeçalho — o nome fantasia da marca NUNCA
  // substitui o título (a fantasia já vive no rodapé/conteúdo institucional).
  // Mesma hierarquia da porta HTML (structural-stylesheet, `.doc-header--
  // documento`) — aditivo: sem `documento`, o comportamento é o de sempre
  // (nome da empresa como título), nenhuma regressão para outros templates.
  const temTituloDocumento = !!documento?.nome;

  if (temTituloDocumento) {
    // SDP-PO-013 rodada 20 (cabeçalho definitivo — referência visual
    // homologada pelo PO, 13/08/2026): mesma reestruturação em DUAS FAIXAS
    // da porta HTML (ver structural-stylesheet, `.doc-header--documento`) —
    // faixa 1 = tira de marca compacta (logo reduzido + nome fantasia,
    // mesmo bloco/proporção 12%/88% já usado por `construirHeaderCompacto`)
    // com o filete dourado ao pé dela; faixa 2 = título do documento como
    // parágrafo autônomo, maior, sem dividir coluna com o logo — resolve na
    // raiz a limitação anterior (título espremido na coluna de texto ao
    // lado do logo, tamanho limitado pelo espaço disponível na MESMA linha).
    const nomeMarca = new Paragraph({
      alignment: temLogo ? AlignmentType.LEFT : AlignmentType.CENTER,
      children: [new TextRun({ text: String(nome ?? ''), bold: true, font: tema.fonteTitulo, size: tema.tamCorpo, color: tema.corTextoSecundario })],
    });
    const filhos = [];
    if (temLogo) {
      filhos.push(construirBlocoLogoTexto({
        ...logoEmbutido,
        largura: Math.round((logoEmbutido.largura ?? 160) * 0.45),
        altura: Math.round((logoEmbutido.altura ?? 60) * 0.45),
      }, [nomeMarca], 12));
    } else {
      filhos.push(nomeMarca);
    }
    // Filete inferior dourado — fecha a tira de marca (mesmo papel do
    // `fileteInferior` da porta HTML, agora só sob a faixa 1).
    filhos.push(new Paragraph({ border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: tema.corAcento } }, children: [], spacing: { after: 120 } }));
    // Título — bloco autônomo, com a largura inteira da página; proporção
    // igual à porta HTML (typography.size.title × 1.5, era × 1.25 quando
    // dividia linha com o logo).
    const tamTituloDocumento = Math.round(tema.tamTitulo * 1.5);
    filhos.push(new Paragraph({
      alignment: AlignmentType.LEFT,
      spacing: { before: 80 },
      children: [new TextRun({ text: String(documento.nome), bold: true, font: tema.fonteTitulo, size: tamTituloDocumento, color: tema.corPrimaria })],
    }));
    if (slogan) {
      filhos.push(new Paragraph({
        alignment: AlignmentType.LEFT,
        children: [new TextRun({ text: String(slogan), italics: true, font: tema.fonteCorpo, size: tema.tamLegenda, color: tema.corTextoSecundario })],
      }));
    }
    return new Header({ children: filhos });
  }

  // Sem `documento` — comportamento anterior, inalterado (nome fantasia
  // como título, faixa única).
  const alinhamento = temLogo ? AlignmentType.LEFT : AlignmentType.CENTER;
  const blocoTexto = [
    new Paragraph({
      alignment: alinhamento,
      spacing: temLogo ? {} : { before: 40 },
      children: [new TextRun({ text: String(nome ?? ''), bold: true, font: tema.fonteTitulo, size: Math.round(tema.tamSubtitulo * 1.25), color: tema.corPrimaria })],
    }),
  ];
  if (slogan) {
    blocoTexto.push(new Paragraph({
      alignment: alinhamento,
      children: [new TextRun({ text: String(slogan), italics: true, font: tema.fonteCorpo, size: tema.tamLegenda, color: tema.corTextoSecundario })],
    }));
  }

  const filhos = [];
  if (temLogo) {
    // Logo REAL embutido (2026-07-24, evolução do módulo): os bytes chegam
    // via `opcoes.logo` (buscados pelo chamador a partir da REFERÊNCIA de
    // asset da marca — esta porta permanece pura/síncrona, nunca faz I/O).
    filhos.push(construirBlocoLogoTexto(logoEmbutido, blocoTexto, 30));
  } else {
    if (logo?.referencia) {
      ctx.avisos.push('DocHeader.logo não emitido — bytes do logotipo não fornecidos em opcoes.logo (o chamador busca a referência de asset); cabeçalho usa o nome da empresa em texto');
    }
    filhos.push(...blocoTexto);
  }
  // Filete inferior dourado — mesmo papel do `fileteInferior` da porta HTML.
  filhos.push(new Paragraph({ border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: tema.corAcento } }, children: [], spacing: { after: 120 } }));
  return new Header({ children: filhos });
}

function construirFooter(noFooter, tema) {
  if (!noFooter) return undefined;
  // SDP-PO-012 (correções do PO): rodapé com identificação REAL do documento
  // — fantasia + razão + CNPJ + endereço | Proposta + número + versão + canal
  // | emissão + validade + geração + página X de Y (campo nativo do Word).
  const { dadosLegais, documento, dataGeracao, emissao, validade, canal } = noFooter.conteudo;
  const linhaLegal = (txt, negrito = false) => new Paragraph({ children: [new TextRun({ text: String(txt ?? ''), bold: negrito, font: tema.fonteCorpo, size: tema.tamRodape, color: tema.corTextoSecundario })] });
  const colEsquerda = [];
  if (dadosLegais) {
    if (dadosLegais.fantasia) colEsquerda.push(linhaLegal(dadosLegais.fantasia, true));
    colEsquerda.push(linhaLegal(dadosLegais.razaoSocial), linhaLegal(dadosLegais.documentoFiscal));
    if (dadosLegais.endereco) colEsquerda.push(linhaLegal(dadosLegais.endereco));
  }
  const linhaCentro = (txt) => new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: String(txt ?? ''), font: tema.fonteCorpo, size: tema.tamRodape, color: tema.corTextoSecundario })] });
  const colCentro = [];
  if (documento) {
    colCentro.push(linhaCentro(documento.nome));
    if (documento.codigo) colCentro.push(linhaCentro(documento.codigo));
    if (documento.versao) colCentro.push(linhaCentro(String(documento.versao)));
    if (canal) colCentro.push(linhaCentro(canal));
  }
  const linhaDireita = (txt) => new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: String(txt ?? ''), font: tema.fonteCorpo, size: tema.tamRodape, color: tema.corTextoSecundario })] });
  const colDireita = [];
  if (emissao) colDireita.push(linhaDireita(emissao));
  if (validade) colDireita.push(linhaDireita(validade));
  if (dataGeracao) colDireita.push(linhaDireita(dataGeracao));
  // Paginação nativa "página N de M" — no Word ela é um CAMPO real (atualiza
  // sozinho), equivalente ao @bottom-right do Print Engine na via impressa.
  colDireita.push(new Paragraph({
    alignment: AlignmentType.RIGHT,
    children: [
      new TextRun({ text: 'página ', font: tema.fonteCorpo, size: tema.tamRodape, color: tema.corTextoSecundario }),
      new TextRun({ children: [PageNumber.CURRENT], font: tema.fonteCorpo, size: tema.tamRodape, color: tema.corTextoSecundario }),
      new TextRun({ text: ' de ', font: tema.fonteCorpo, size: tema.tamRodape, color: tema.corTextoSecundario }),
      new TextRun({ children: [PageNumber.TOTAL_PAGES], font: tema.fonteCorpo, size: tema.tamRodape, color: tema.corTextoSecundario }),
    ],
  }));
  const linha = new TableRow({
    children: [
      celula(colEsquerda.length ? colEsquerda : [paragrafoVazio()]),
      celula(colCentro.length ? colCentro : [paragrafoVazio()]),
      celula(colDireita),
    ],
  });
  return new Footer({
    children: [
      new Paragraph({ border: { top: { style: BorderStyle.SINGLE, size: 4, color: tema.corBorda } }, children: [], spacing: { after: 60 } }),
      new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, borders: BORDAS_INVISIVEIS, rows: [linha] }),
    ],
  });
}

/* ── Porta pública ───────────────────────────────────────────────────────── */

/**
 * `renderizarDocx(documentoRenderizavel)` → `{ documento, avisos }`, onde
 * `documento` é um `Document` da biblioteca `docx`, pronto para
 * `Packer.toBlob`/`Packer.toBuffer` (a serialização binária é responsabilidade
 * do chamador — Export Engine — porque é assíncrona; esta porta permanece
 * síncrona e determinística como as demais).
 */
export function renderizarDocx(documentoRenderizavel, opcoes = {}) {
  const ctx = { avisos: [], imagens: opcoes.imagens ?? {} };
  const tema = construirTema(documentoRenderizavel);
  const geo = documentoRenderizavel.geometria ?? {};

  const noHeader = encontrarNo(documentoRenderizavel.nos, 'DocHeader');
  const noFooter = encontrarNo(documentoRenderizavel.nos, 'DocFooter');
  if (encontrarNo(documentoRenderizavel.nos, 'Watermark')) {
    ctx.avisos.push('Watermark não emitida na porta DOCX nesta versão (marca-d\'água OOXML exige VML por cabeçalho) — limitação registrada, nunca silenciosa');
  }

  const corpo = traduzirFilhos(documentoRenderizavel.nos, tema, ctx);
  if (corpo.length === 0) corpo.push(paragrafoVazio());

  const documento = new Document({
    styles: {
      default: {
        document: {
          run: { font: tema.fonteCorpo, size: tema.tamCorpo, color: tema.corTexto },
          // Typography Engine: ritmo vertical consistente (entrelinha 1.15)
          // + controle de viúvas/órfãs em TODO parágrafo do documento.
          // SDP-PO-012 (correção 3 do PO, causa raiz REAL do "V solto" da
          // assinatura da Fernanda — achada só agora, depois de descartar
          // imagem/tblGrid/tabela por bisseção binária de todo o pacote
          // .docx real): `spacing.line` sem `lineRule` explícito é omisso
          // no OOXML gerado (a lib `docx` não escreve `w:lineRule`, e a
          // ECMA-376 diz que o padrão nesse caso é "auto" — mas o
          // LibreOffice, na prática, trata a ausência como altura de linha
          // QUASE-EXATA e RECORTA qualquer conteúdo do parágrafo (inclusive
          // imagem inline) que ultrapasse ~276 twips (~4,9mm). A assinatura
          // da Fernanda é proporcionalmente mais "alta" (quase 4:3) que a
          // do William (larga e baixa, ~4,6:1) — por isso só a dela ficava
          // visivelmente cortada a um fragmento do topo. `lineRule: AUTO`
          // explícito remove a ambiguidade para qualquer motor de render
          // (Word e LibreOffice) — nunca mais depende de um padrão
          // implícito que diverge entre eles.
          paragraph: { spacing: { line: 276, lineRule: LineRuleType.AUTO }, widowControl: true },
        },
      },
    },
    // List Engine: recuo/hanging EXPLÍCITOS por nível (não deixa a critério
    // do padrão do Word instalado) — marcador e início do texto sempre
    // alinhados, recuo cresce 360 twips (~0.63cm) por nível, 3 níveis (mesmo
    // teto de `traduzirListBlock`).
    numbering: {
      config: [
        {
          reference: 'sdp-lista-ordenada',
          levels: [0, 1, 2].map((nivel) => ({
            level: nivel,
            format: LevelFormat.DECIMAL,
            text: `%${nivel + 1}.`,
            alignment: AlignmentType.LEFT,
            style: { paragraph: { indent: { left: 360 + nivel * 360, hanging: 260 } } },
          })),
        },
        {
          reference: 'sdp-lista-nao-ordenada',
          levels: [0, 1, 2].map((nivel) => ({
            level: nivel,
            format: LevelFormat.BULLET,
            text: ['•', '◦', '▪'][nivel],
            alignment: AlignmentType.LEFT,
            style: { paragraph: { indent: { left: 360 + nivel * 360, hanging: 200 } } },
          })),
        },
      ],
    },
    sections: [{
      properties: {
        page: {
          size: { width: mmParaTwips('210mm', 210), height: mmParaTwips('297mm', 297) },
          margin: {
            top: mmParaTwips(geo.margens?.superior?.valor, 16),
            right: mmParaTwips(geo.margens?.externa?.valor, 14),
            bottom: mmParaTwips(geo.margens?.inferior?.valor, 14),
            left: mmParaTwips(geo.margens?.interna?.valor, 14),
            header: mmParaTwips('8mm', 8),
            footer: mmParaTwips('8mm', 8),
          },
        },
        // Header Engine premium: `titlePage` PRECISA estar dentro de
        // `properties` (não como irmão dela) — é o que emite `<w:titlePg/>`
        // no sectPr; sem ele, Word/LibreOffice ignoram silenciosamente os
        // headers/footers `type="first"` e usam sempre o `default` em TODAS
        // as páginas (bug real encontrado nesta rodada via QA visual: 1ª
        // página saía idêntica às demais, sem slogan/categoria/logo maior).
        titlePage: !!noHeader,
      },
      // 1ª página institucional (logo + marca completa), demais páginas com
      // versão compacta de menor altura — mesma identidade visual.
      ...(noHeader ? { headers: { first: construirHeader(noHeader, tema, ctx, opcoes.logo), default: construirHeaderCompacto(noHeader, tema, opcoes.logo) } } : {}),
      ...(noFooter ? (() => { const f = construirFooter(noFooter, tema); return { footers: { first: f, default: f } }; })() : {}),
      children: corpo,
    }],
  });

  return { documento, avisos: ctx.avisos };
}
