/**
 * SDP · Print Engine — composição paginada (B7)
 * Especificação congelada: 12_PRINT_ENGINE.md · Cláusulas: SC-PRT-01..07 ·
 * ADR-008 (Print First) · Contrato: CT-10 (híbrido).
 *
 * PRINCÍPIOS DESTA IMPLEMENTAÇÃO
 * 1. Único compositor paginado da SDP (SC-PRT-07 · 08_RENDER_ENGINE.md §1):
 *    consome o DocumentoRenderizavel do Render Engine (B6) — a MESMA árvore
 *    resolvida usada pelo renderer HTML contínuo — e produz a composição
 *    paginada nativa (@page + CSS Paged Media: break-*, widows, orphans,
 *    repetição de thead/tfoot). Herda o pipeline nativo paginado da decisão
 *    mig 111 (12 §1 — "Herda o pipeline nativo paginado").
 * 2. NÃO renderiza componentes (12 §8 — fronteira explícita): a aparência de
 *    cada um dos 15 tipos de nó já foi definida uma única vez pela Component
 *    Library (B4) e traduzida para marcação pela porta HTML (B6). Reaproveita
 *    renderizarNo/renderizarFilhos/blocoRoot/cssVar (exportação aditiva de
 *    engine/render/renderers/html.js, sem alteração de comportamento — ver
 *    B7_HOMOLOGACAO.md §divergências) em vez de duplicar os 15 templates de
 *    componente (SC-DS-03) ou a rastreabilidade de tokens (CT-02b).
 * 3. Fidelidade preview × papel (12 §7 item 2): a MESMA composição (mesmo
 *    HTML/CSS) serve tanto à impressão física (paginação nativa do navegador)
 *    quanto ao preview paginado do Studio (B12) — nenhum segundo compositor.
 * 4. Todo valor visual É token (SC-DS-04): nenhuma cor/medida literal neste
 *    arquivo — a geometria de página e as cores/tipografias do cabeçalho e
 *    rodapé chegam já resolvidas ({ valor, origem }) no DocumentoRenderizavel
 *    e são declaradas em :root (mesma técnica do B6 — blocoRoot), nunca
 *    embutidas como literal. Única exceção: o valor comportamental
 *    page.controle.linhasMinimas (família Page, aditivo B7 — "comportamento
 *    → Print/B7", ver dds/design-tokens/index.js), lido POR NOME do catálogo
 *    de tokens (nunca reescrito como literal neste arquivo).
 * 5. Fail-closed (12 §7 item 5): composição impossível dentro dos contratos —
 *    cabeçalho/rodapé ausentes (sem a exceção única da Cover) ou bloco
 *    indivisível contendo, em seu interior, uma quebra forçada que contradiz
 *    seu próprio contrato de não-quebra — lança ERR_PRINT_COMPOSICAO, nunca
 *    sobreposição ou corte silencioso.
 * 6. Determinismo (SC-GLD-02): função pura, sem timestamp/aleatoriedade —
 *    mesmo DocumentoRenderizavel → mesma composição byte a byte.
 * 7. Avisos (nunca silencioso — SC-ARQ-04): comportamentos de paginação REAL
 *    que dependem da renderização física do navegador (posição exata de
 *    quebra automática de conteúdo longo, supressão de Divider como
 *    primeira/última marca de página) são registrados em avisos[] e
 *    reservados à homologação visual (CT-10 híbrido), nunca calculados aqui
 *    sem um motor de layout real.
 *
 * FRONTEIRA: módulo interno da SDP — consumo externo somente via Document API
 * (sdp/index.js, B8). Import direto externo = violação SC-ARQ-02 (CT-04).
 */
import { TOKENS_ESTRUTURAIS } from '../../dds/design-tokens/index.js';
import { FOLHA_ESTRUTURAL_SDP_EMITIDA } from '../../dds/structural-stylesheet/index.js';
import { ERR, SdpError } from '../../engine/document-api/error-codes.js';
import { criarContextoRenderizacao, renderizarNo, renderizarFilhos, blocoRoot, cssVar } from '../../engine/render/renderers/html.js';

export const SDP_MODULE = Object.freeze({
  nome: 'Print Engine',
  camada: 'platform',
  especificacao: '12_PRINT_ENGINE.md',
  implementadoEm: 'B7',
  implementado: true,
});

/* Avisos da porta HTML já SUPERADOS pela composição paginada (12).
 * A porta HTML contínua (B6) registra estes avisos porque IGNORA os
 * comportamentos abaixo (fluxo contínuo, sem paginação real). O Print Engine
 * é exatamente quem os implementa — propagar os mesmos avisos aqui seria uma
 * afirmação falsa ("ignorado") sobre um comportamento que ESTE módulo honra.
 * Filtro fechado e documentado (nunca um filtro amplo/heurístico). */
const AVISOS_SUPERADOS_PELA_COMPOSICAO = [
  'DocHeader.impressao.repetePorPagina ignorado',
  'DocFooter.impressao.ancoradoNaBase ignorado',
  'DocFooter.paginacao ("página N de M") ignorada',
  'PageBreak ignorado como quebra física',
  'Cover.impressao.suprimeDocHeaderNestaPagina não aplicável',
  'SignatureBlock.impressao.nuncaQuebraInternamente não aplicável',
];

function avisoSuperado(mensagem) {
  return AVISOS_SUPERADOS_PELA_COMPOSICAO.some((prefixo) => mensagem.startsWith(prefixo));
}

function falharComposicao(mensagem, contexto = {}) {
  throw new SdpError(ERR.PRINT_COMPOSICAO, mensagem, contexto);
}

/* Extração dos nós estruturais (cabeçalho/rodapé/capa/corpo). */

function separarEstrutura(nos) {
  const headerNo = nos.find((n) => n.tipo === 'DocHeader') ?? null;
  const footerNo = nos.find((n) => n.tipo === 'DocFooter') ?? null;
  const conteudo = nos.filter((n) => n.tipo !== 'DocHeader' && n.tipo !== 'DocFooter');
  const temCover = conteudo[0]?.tipo === 'Cover';
  const coverNo = temCover ? conteudo[0] : null;
  const corpoNos = temCover ? conteudo.slice(1) : conteudo;
  return { headerNo, footerNo, coverNo, corpoNos };
}

/* SC-PRT-04: quebras consecutivas colapsam (nenhuma página em branco). */

function ehInstrucaoDeQuebra(no) {
  return no?.tipo === 'PageBreak' || (no?.tipo === 'Section' && no?.conteudo?.quebra === 'nova-pagina');
}

/** Busca recursiva (qualquer profundidade) por um nó de determinado tipo — usada para avisos que independem de aninhamento (ex.: Divider dentro de Section). */
function contemNoDoTipo(nos, tipo) {
  return nos.some((no) => no.tipo === tipo || (Array.isArray(no.filhos) && contemNoDoTipo(no.filhos, tipo)));
}

/** Colapsa PageBreak consecutivos (12 §4) — recursivo (Section aninhada). */
function colapsarQuebrasConsecutivas(nos) {
  const resultado = [];
  let ultimoFoiPageBreakPuro = false;
  for (const no of nos) {
    if (no.tipo === 'PageBreak') {
      if (ultimoFoiPageBreakPuro) continue; // colapsa: não repete quebra
      resultado.push(no);
      ultimoFoiPageBreakPuro = true;
      continue;
    }
    ultimoFoiPageBreakPuro = false;
    resultado.push(Array.isArray(no.filhos) ? { ...no, filhos: colapsarQuebrasConsecutivas(no.filhos) } : no);
  }
  return resultado;
}

/* ERR_PRINT_COMPOSICAO: contradição estrutural entre não-quebra e quebra
 * forçada aninhada (12 §7 item 5 — "bloco indivisível... impossível de
 * paginar dentro dos contratos"). Único caso estruturalmente alcançável na
 * árvore congelada (04/05): uma Section com quebra: 'evitar-interna' contendo,
 * em qualquer profundidade, uma instrução de quebra forçada (PageBreak ou
 * Section com quebra: 'nova-pagina'). Os demais componentes com contrato de
 * não-quebra (SignatureBlock, Callout, FieldGroup, Cover) são nós-folha ou só
 * aceitam filhos igualmente-folha (Field) na árvore congelada — não podem
 * conter uma quebra forçada por construção (validado no B1). */
function validarContradicoesDeQuebra(nos, caminho = '$') {
  nos.forEach((no, i) => {
    const aqui = `${caminho}[${i}]`;
    if (no.tipo === 'Section' && no.conteudo?.quebra === 'evitar-interna' && Array.isArray(no.filhos)) {
      const contemQuebraForcada = (function varrer(filhos) {
        return filhos.some((f) => ehInstrucaoDeQuebra(f) || (Array.isArray(f.filhos) && varrer(f.filhos)));
      })(no.filhos);
      if (contemQuebraForcada) {
        falharComposicao(
          `Section "${no.conteudo?.titulo}" (${aqui}) declara quebra:"evitar-interna" mas contém uma quebra forçada em seu interior — contradição estrutural impossível de paginar dentro dos contratos (SC-PRT-04)`,
          { caminho: aqui },
        );
      }
    }
    if (Array.isArray(no.filhos)) validarContradicoesDeQuebra(no.filhos, `${aqui}.filhos`);
  });
}

/* Folha de estilo da composição paginada (CSS Paged Media nativo). */

/** Título documental para o <title> (nome de arquivo do Salvar como PDF). */
function tituloDocumental(headerNo) {
  const nome = headerNo?.conteudo?.documento?.nome;
  return (typeof nome === 'string' && nome.trim()) ? nome.trim() : null;
}

function construirFolhaDeEstilo({ documentoRenderizavel, headerNo, footerNo, temPaginacao }) {
  const geometria = documentoRenderizavel.geometria;
  const orientacaoCss = geometria.orientacao?.valor === 'paisagem' ? 'landscape' : 'portrait';
  const margens = [geometria.margens.superior, geometria.margens.externa, geometria.margens.inferior, geometria.margens.interna]
    .map((m) => cssVar(m)).join(' ');
  const linhasMinimas = TOKENS_ESTRUTURAIS['page.controle.linhasMinimas'].valor;

  const regraPaginacao = temPaginacao
    ? `@page {
  @bottom-right {
    content: "página " counter(page) " de " counter(pages);
    font-size: ${cssVar(footerNo.estilo.paginacao.tamanho)};
    color: ${cssVar(footerNo.estilo.paginacao.cor)};
  }
}`
    : '';

  return `
${blocoRoot(documentoRenderizavel.mapaTokensResolvidos)}

/* Camada visual estrutural (Auditoria da Cadeia SDP, 2026-07-21): a MESMA
   folha reutilizada pelo Render Engine (B6) — nunca duplicada (SC-DS-03) —
   para que as classes doc-* reaproveitadas aqui (nota do princípio 2 acima:
   "não renderiza componentes... reaproveita a MESMA tradução nó→HTML")
   também tenham caixa/tipografia, não só as custom properties de :root. */
${FOLHA_ESTRUTURAL_SDP_EMITIDA}

@page {
  size: ${cssVar(geometria.formato)} ${orientacaoCss};
  margin: ${margens};
}
${regraPaginacao}

/* SC-PRT-01/02/06 - repeticao nativa: thead/tfoot repetem em toda pagina
   fragmentada; thead aninhado de Table/RevisionHistory (B6) repete
   independentemente, sem acao do template (SC-PRT-06). */
/* SDP-PO-013 (isonomia entre os 3 modos de exportação, rodada 15): o
   diálogo de impressão do navegador vem por padrão com "Gráficos de fundo"
   DESLIGADO — as faixas navy, selos e painéis do modelo premium sumiam no
   PDF salvo pelo usuário (era a maior divergência entre Imprimir e Baixar).
   print-color-adjust: exact é a instrução da própria plataforma web para
   "estas cores são conteúdo, não decoração" — os fundos passam a sair
   SEMPRE, sem depender de configuração do usuário. */
* { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }

table.doc-print-pagina { width: 100%; border-collapse: collapse; }
table.doc-print-pagina > thead { display: table-header-group; }
table.doc-print-pagina > tfoot { display: table-footer-group; }

/* SC-PRT-03 - rodape ancorado: tfoot e sempre o fragmento final de cada
   pagina da tabela de composicao - nunca flutua apos o conteudo. */

/* SC-PRT-04 - quebras semanticas honradas. */
.doc-section[data-quebra="nova-pagina"] { break-before: page; }
.doc-section[data-quebra="evitar-interna"] { break-inside: avoid; }
.doc-pagebreak { break-before: page; border: 0; height: 0; }
.doc-cover { break-after: page; break-inside: avoid; }
.doc-signature-block, .doc-callout, .doc-fieldgroup, .doc-field { break-inside: avoid; }

/* SDP-PO-013 rodada premium (2026-08-13) - achado real: no motor de
   paginacao do Chromium (page.pdf(), caminho distinto do screenshot/tela -
   so ali existe fragmentacao real em paginas), um bloco com
   break-inside:avoid que contem um filho display:inline-block (o selo
   .doc-badge de Field.tom) faz esse filho ser esticado a largura total do
   container durante o passo de fragmentacao - bug/particularidade do
   motor de paginacao, nao reproduz em tela nem em screenshot, mesmo sob
   emulateMedia(print). O .doc-field--selo especifico ja fica protegido
   contra quebra de pagina pelo .doc-fieldgroup pai (acima, break-inside:
   avoid, grid atomico) - reabrir break-inside aqui SOMENTE nele resolve o
   esticamento sem reabrir risco de quebra para os Fields comuns (rotulo +
   valor em texto simples, sem selo). */
.doc-field--selo { break-inside: auto; }

/* SC-PRT-05 - widows/orphans + titulo nunca separado do 1o bloco seguinte. */
.doc-paragraph, .doc-list, td { orphans: ${linhasMinimas}; widows: ${linhasMinimas}; }
.doc-section__titulo { break-after: avoid; }

/* SC-PRT-06 - linha de tabela nao quebra internamente (quebra entre linhas). */
table.doc-table tr, table.doc-revision tr { break-inside: avoid; }

/* Print First (ADR-008) - Elevation/Shadows sao efeito de tela (06 par.2.6-2.7),
   inexistentes na saida impressa; nenhuma regra desta folha os referencia. */
`.trim();
}

/**
 * Anota data-quebra em cada <section> renderizada (para a folha de estilo
 * aplicar break-before/break-inside), num ÚNICO passe de renderização — nunca
 * duplica a tradução de conteúdo (SC-DS-03). A ordem de aparição das tags
 * <section class="doc-section..."> no HTML final é a MESMA ordem de
 * travessia pré-ordem da árvore (a tag de abertura de cada Section é emitida
 * antes de suas filhas — mesmo template do B6), o que permite casar
 * deterministicamente cada ocorrência com seu quebra.
 */
function coletarQuebrasEmOrdem(nos) {
  const lista = [];
  (function visitar(ns) {
    for (const no of ns) {
      if (no.tipo === 'Section') lista.push(no.conteudo?.quebra ?? 'auto');
      if (Array.isArray(no.filhos)) visitar(no.filhos);
    }
  })(nos);
  return lista;
}

function anotarQuebrasDeSecao(nos, ctx) {
  const html = renderizarFilhos(nos, ctx);
  const quebras = coletarQuebrasEmOrdem(nos);
  let i = 0;
  return html.replace(/<section class="doc-section([^"]*)">/g, (match, sufixoClasse) => {
    const quebra = quebras[i] ?? 'auto';
    i += 1;
    return quebra === 'auto' ? match : `<section class="doc-section${sufixoClasse}" data-quebra="${quebra}">`;
  });
}

/* Composição principal.
 * comporImpressao(documentoRenderizavel) -> { html, avisos }. html é o
 * documento paginado completo (mesma composição usada por impressão direta,
 * empacotamento em PDF pelo Export Engine — B9 — e preview do Studio — B12). */
export function comporImpressao(documentoRenderizavel) {
  if (!documentoRenderizavel || !Array.isArray(documentoRenderizavel.nos) || !documentoRenderizavel.geometria || !documentoRenderizavel.mapaTokensResolvidos) {
    falharComposicao('comporImpressao exige um DocumentoRenderizavel válido ({ nos: [...], geometria, mapaTokensResolvidos })');
  }

  const { headerNo, footerNo, coverNo, corpoNos: corpoBruto } = separarEstrutura(documentoRenderizavel.nos);

  // SC-PRT-02: rodapé em TODAS as páginas — sem exceção alguma (12 §3/§7).
  if (!footerNo) {
    falharComposicao('DocFooter ausente — SC-PRT-02 exige rodapé em todas as páginas, sem exceção');
  }
  // SC-PRT-01: cabeçalho em todas as páginas; a única exceção (Cover, 1ª
  // página) não dispensa a EXISTÊNCIA do nó — apenas sua repetição naquela
  // página específica.
  if (!headerNo) {
    falharComposicao('DocHeader ausente — SC-PRT-01 exige cabeçalho em todas as páginas (exceção única: supressão pela Cover somente na 1ª página)');
  }

  const corpoNos = colapsarQuebrasConsecutivas(corpoBruto);
  validarContradicoesDeQuebra(corpoNos);

  const ctx = criarContextoRenderizacao();
  const headerHtml = renderizarNo(headerNo, ctx);
  const footerHtml = renderizarNo(footerNo, ctx);
  const coverHtml = coverNo ? renderizarNo(coverNo, ctx) : null;
  const corpoHtml = anotarQuebrasDeSecao(corpoNos, ctx);

  if (!coverNo && contemNoDoTipo(corpoNos, 'Divider')) {
    ctx.avisos.push('Divider.impressao.suprimidoComoPrimeiraOuUltimaMarcaDePagina não calculado nesta composição — depende da posição física real de quebra (só verificável na homologação visual, CT-10 híbrido)');
  }

  const temPaginacao = Boolean(footerNo.conteudo?.paginacao);
  const css = construirFolhaDeEstilo({ documentoRenderizavel, headerNo, footerNo, temPaginacao });

  // SC-PRT-01 exceção única: a Cover ocupa uma tabela própria SEM thead —
  // nenhum cabeçalho se repete na página da capa. A tabela principal (com
  // thead=cabeçalho) só começa depois, cobrindo a 2ª página em diante.
  // SC-PRT-02/03: AMBAS as tabelas têm tfoot=rodapé — a capa também tem
  // rodapé (a exceção do SC-PRT-01 é exclusiva do cabeçalho).
  const tabelaCover = coverNo
    ? `<table class="doc-print-pagina doc-print-pagina--capa"><tfoot><tr><td>${footerHtml}</td></tr></tfoot><tbody><tr><td>${coverHtml}</td></tr></tbody></table>`
    : '';
  const tabelaPrincipal = `<table class="doc-print-pagina"><thead><tr><td>${headerHtml}</td></tr></thead><tfoot><tr><td>${footerHtml}</td></tr></tfoot><tbody><tr><td>${corpoHtml}</td></tr></tbody></table>`;

  const html = [
    '<!DOCTYPE html>',
    '<html lang="pt-BR">',
    '<head>',
    '<meta charset="utf-8">',
    // SDP-PO-013 (13/08/2026): o <title> vira o NOME DE ARQUIVO sugerido no
    // "Salvar como PDF" do navegador — antes saía o código técnico do
    // template ("proposta-comercial"). Prioridade: título documental do
    // cabeçalho (DocHeader.documento.nome) → nome do template → genérico.
    `<title>${tituloDocumental(headerNo) ?? documentoRenderizavel.registro?.template?.nome ?? 'Documento — impressão'}</title>`,
    `<style>${css}</style>`,
    '</head>',
    '<body>',
    tabelaCover,
    tabelaPrincipal,
    '</body>',
    '</html>',
  ].join('\n');

  const avisos = ctx.avisos.filter((a) => !avisoSuperado(a));
  return Object.freeze({ html, avisos: Object.freeze(avisos) });
}

/** Nomes de tokens adicionais consumidos pela composição além dos já resolvidos pelo Render Engine (insumo de auditoria, mesmo espírito do CT-02b). */
export function tokensDaComposicao() {
  return ['page.controle.linhasMinimas'];
}
