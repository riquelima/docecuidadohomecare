/**
 * documentos-premium/tokens.js — SDP-PO-014 (reconstrução do zero da camada
 * documental premium, 14/08/2026).
 *
 * FONTE ÚNICA dos tokens visuais documentais. Nenhum outro arquivo desta
 * camada declara medida, cor, fonte ou espaçamento literal — nem o HTML, nem
 * o CSS, nem o renderer DOCX, nem o paginador. Os três motores (HTML/
 * impressão/PDF e DOCX) leem daqui, e é isso que torna a equivalência da
 * §16 do comando do PO uma propriedade estrutural em vez de uma coincidência
 * mantida à mão.
 *
 * Unidades: tudo declarado em MILÍMETROS (geometria) e PONTOS (tipografia),
 * porque essas são as duas unidades que sobrevivem intactas aos três
 * destinos — CSS (mm/pt são unidades nativas), impressão (@page) e OOXML
 * (twips = pt * 20; EMU = mm * 36000). Pixel não aparece em lugar nenhum:
 * é unidade de tela, não de documento.
 *
 * Por que não reaproveitamos `lib/sdp/dds/design-tokens`: aquele conjunto
 * governa os 55 templates da SDP e está amarrado à árvore de componentes
 * legada (DocHeader/FieldGroup/MetadataBar...). A camada premium é uma
 * composição documental própria, com cabeçalho de duas faixas, cartões,
 * numeração em círculo e rodapé institucional que não existem naquele
 * vocabulário. Misturar os dois conjuntos foi exatamente a origem do CSS
 * acumulado que o PO mandou parar.
 */

/* ─────────────────────────── Conversores ─────────────────────────── */

export const MM_POR_POLEGADA = 25.4;
export const TWIPS_POR_PONTO = 20;
export const EMU_POR_MM = 36000;

export const mmParaTwips = (mm) => Math.round((mm / MM_POR_POLEGADA) * 1440);
export const mmParaEmu = (mm) => Math.round(mm * EMU_POR_MM);
export const ptParaTwips = (pt) => Math.round(pt * TWIPS_POR_PONTO);
export const ptParaMeioPonto = (pt) => Math.round(pt * 2);
export const mmParaPx96 = (mm) => (mm / MM_POR_POLEGADA) * 96;

/* ─────────────────────────── Identidade ──────────────────────────── */

/**
 * Paleta institucional obrigatória (§6 do comando do PO). `azul` e `dourado`
 * são literais definidos pelo PO; todos os demais são derivados declarados
 * uma única vez — nenhum tom é inventado no meio do CSS.
 */
export const CORES = Object.freeze({
  azul: '#1B3C6F',
  azulEscuro: '#12294D',
  azulClaro: '#3A5F94',
  azulFundo: '#EEF2F8',
  azulFundoForte: '#E2E9F4',
  /** Fundo da caixa de rodapé no modelo da Biblioteca. */
  azulSuave: '#E8EEF6',

  dourado: '#A98547',
  douradoEscuro: '#8A6C36',
  douradoClaro: '#C9AC74',
  douradoFundo: '#FBF7EF',

  tinta: '#1F2937',
  tintaSuave: '#4B5563',
  tintaFraca: '#6B7280',

  papel: '#FFFFFF',
  papelAlt: '#F8FAFC',
  filete: '#DCE3ED',
  fileteForte: '#C3CEDE',

  vazio: '#9AA5B4',

  /**
   * Verde institucional — amostrado do próprio logo documental (#399196) e
   * escurecido para manter contraste legível em corpo pequeno impresso.
   * Usado na tarja de categoria e na linha de controle do cabeçalho.
   */
  verde: '#2E7A80',
  verdeClaro: '#56B1A2',
});

/**
 * Famílias tipográficas. Restritas deliberadamente a fontes presentes tanto
 * no Windows quanto no Word e resolvíveis por html2canvas — fonte web
 * carregada por @font-face rasteriza inconsistentemente no PDF e não existe
 * no DOCX, produzindo justamente a divergência entre motores que a §16
 * proíbe.
 */
export const FONTES = Object.freeze({
  titulo: "Georgia, 'Times New Roman', 'Liberation Serif', serif",
  corpo: "'Segoe UI', Calibri, 'Helvetica Neue', Arial, sans-serif",
  tituloDocx: 'Georgia',
  corpoDocx: 'Calibri',
});

/* ─────────────────────────── Página A4 ───────────────────────────── */

/**
 * Geometria da página. `area` é derivada, nunca redigitada: é o que impede o
 * terceiro restatement de "210 − 14 − 14" que existia hoje espalhado entre o
 * print-engine, o documentExportService e o renderer DOCX.
 */
const LARGURA_MM = 210;
const ALTURA_MM = 297;
const MARGEM = Object.freeze({ topo: 14, direita: 16, base: 13, esquerda: 16 });
/**
 * Faixas fixas de cada página, em mm.
 *
 * O cabeçalho cresceu de 28 para 45mm na decisão do PO de 15/08 (2ª rodada),
 * que adotou o modelo documental da Biblioteca: barra dupla, bloco de
 * identidade, chips de metadados, selo de situação e linha de controle.
 * A altura entra aqui e em nenhum outro lugar — `area.corpo` é derivado, e o
 * paginador lê o corpo derivado, então a paginação se ajusta sozinha.
 *
 * O rodapé foi para 20mm quando virou CAIXA (3ª rodada): filete dourado
 * mais quatro linhas de identificação institucional medem 19,5mm reais.
 * Reservar menos não "aperta" o rodapé — ele cresce assim mesmo e come o
 * corpo, e aí o paginador passa a contar com uma altura que a página não
 * tem. A faixa reservada precisa ser sempre >= a altura real desenhada.
 */
/**
 * FAIXAS de cabeçalho e rodapé — altura RESERVADA em cada página, da qual o
 * corpo é derivado por subtração (ver PAGINA.corpo abaixo).
 *
 * `cabecalho: 35.9` (7ª rodada, 16/08/2026 — pedido do PO: "diminuir pela
 * metade o espaçamento entre o cabeçalho e o início da proposta").
 *
 * O valor NÃO foi escolhido no olho. Medido no Chromium, sobre uma proposta
 * real renderizada pela porta HTML: o conteúdo do cabeçalho termina no filete
 * dourado a 31,8mm do topo da faixa. Com a faixa em 40mm sobravam 8,2mm de
 * espaço morto até a primeira faixa de título. Metade disso é 4,1mm, logo
 * 31,8 + 4,1 = 35,9mm.
 *
 * Consequência deliberada: o corpo GANHA 4,1mm de altura útil por página, o
 * que pode reduzir a contagem de páginas de um documento no limite. Isso é
 * ganho de composição, não efeito colateral — mas é o motivo de a paginação
 * ter sido reconferida nesta rodada.
 */
const FAIXA = Object.freeze({ cabecalho: 35.9, rodape: 20 });

export const PAGINA = Object.freeze({
  formato: 'A4',
  orientacao: 'retrato',
  largura: LARGURA_MM,
  altura: ALTURA_MM,
  margem: MARGEM,
  faixa: FAIXA,
  area: Object.freeze({
    largura: LARGURA_MM - MARGEM.esquerda - MARGEM.direita,
    altura: ALTURA_MM - MARGEM.topo - MARGEM.base,
    /** Altura útil do corpo: área total menos as duas faixas fixas. */
    corpo: ALTURA_MM - MARGEM.topo - MARGEM.base - FAIXA.cabecalho - FAIXA.rodape,
  }),
});

/* ─────────────────────────── Tipografia ──────────────────────────── */

export const TIPOGRAFIA = Object.freeze({
  tituloDocumento: { tamanho: 15, altura: 1.15, peso: 700, familia: 'titulo', cor: CORES.azul, espacamento: 0.1 },
  tituloSecao: { tamanho: 11, altura: 1.25, peso: 700, familia: 'titulo', cor: CORES.azul, espacamento: 0.1 },
  subtitulo: { tamanho: 9, altura: 1.3, peso: 600, familia: 'corpo', cor: CORES.azulClaro, espacamento: 0.4 },
  corpo: { tamanho: 9, altura: 1.45, peso: 400, familia: 'corpo', cor: CORES.tinta },
  corpoForte: { tamanho: 9, altura: 1.45, peso: 600, familia: 'corpo', cor: CORES.tinta },
  rotulo: { tamanho: 7, altura: 1.25, peso: 600, familia: 'corpo', cor: CORES.tintaFraca, espacamento: 0.5 },
  valor: { tamanho: 9.5, altura: 1.3, peso: 600, familia: 'corpo', cor: CORES.tinta },
  tabelaCabecalho: { tamanho: 7.5, altura: 1.2, peso: 700, familia: 'corpo', cor: CORES.papel, espacamento: 0.4 },
  tabelaCelula: { tamanho: 8.5, altura: 1.3, peso: 400, familia: 'corpo', cor: CORES.tinta },
  // 16 → 11 (PO, 16/08/2026): "diminuir o tamanho da letra dos números dos
  // valores, manter um nível acima ao tamanho da fonte normal". 11 não é um
  // valor novo — é o degrau imediatamente acima do corpo (9) nesta mesma
  // escala, o mesmo de `tituloSecao`. A 16 o número competia com o título do
  // documento; a 11 ele lidera o bloco sem gritar.
  destaqueValor: { tamanho: 11, altura: 1.2, peso: 700, familia: 'titulo', cor: CORES.azul },
  nota: { tamanho: 7.5, altura: 1.4, peso: 400, familia: 'corpo', cor: CORES.tintaSuave },
  assinaturaNome: { tamanho: 8.5, altura: 1.25, peso: 700, familia: 'corpo', cor: CORES.tinta },
  assinaturaCargo: { tamanho: 7.5, altura: 1.25, peso: 400, familia: 'corpo', cor: CORES.tintaFraca },
  // Rodapé no modelo da Biblioteca (decisão do PO 15/08, 3ª rodada): caixa
  // azul clara, tudo em azul institucional — não em cinza. O contraste da
  // caixa já separa o rodapé do corpo, então o texto não precisa desbotar.
  rodape: { tamanho: 6.9, altura: 1.4, peso: 400, familia: 'corpo', cor: CORES.azul },
  rodapeForte: { tamanho: 6.9, altura: 1.4, peso: 700, familia: 'corpo', cor: CORES.azul },
  rodapeSeparador: { tamanho: 6.9, altura: 1.4, peso: 400, familia: 'corpo', cor: CORES.douradoEscuro },

  /* Cabeçalho documental (modelo Biblioteca — decisão do PO 15/08). */
  // A tarja de categoria é DOURADA — o mesmo dourado dos selos numerados dos
  // blocos (decisão do PO, 15/08, 4ª rodada). Passou por verde e por navy
  // antes de chegar aqui; o dourado é o que a amarra ao resto da identidade
  // do documento em vez de repetir o azul do nome institucional logo abaixo.
  cabecalhoCategoria: { tamanho: 6.5, altura: 1.2, peso: 700, familia: 'corpo', cor: CORES.dourado, espacamento: 1.4 },
  cabecalhoInstituicao: { tamanho: 13, altura: 1.15, peso: 700, familia: 'titulo', cor: CORES.azul, espacamento: 0.3 },
  cabecalhoTipo: { tamanho: 7.5, altura: 1.25, peso: 400, familia: 'corpo', cor: CORES.tintaFraca, espacamento: 0.9 },
  chipRotulo: { tamanho: 5.5, altura: 1.15, peso: 700, familia: 'corpo', cor: CORES.tintaFraca, espacamento: 0.5 },
  chipValor: { tamanho: 8, altura: 1.2, peso: 700, familia: 'corpo', cor: CORES.azul },
});

/* ─────────────────────────── Espaçamento ─────────────────────────── */

export const ESPACO = Object.freeze({
  xs: 1,
  sm: 2,
  md: 3.5,
  lg: 5,
  xl: 7,
  entreSecoes: 5.5,
  aposTituloSecao: 2.5,
  interno: 3,
  gradeColuna: 3,
  gradeLinha: 2.5,
});

export const BORDA = Object.freeze({
  fina: 0.25,
  media: 0.4,
  filete: 0.8,
  espessa: 1.2,
});

export const RAIO = Object.freeze({
  cartao: 2.2,
  chip: 1.4,
  selo: 1.2,
});

/* ─────────────────────────── Componentes ─────────────────────────── */

/**
 * Círculo dourado da numeração de seção — 1:1 verdadeiro (§6).
 *
 * A centralização do número é feita por FLEX, não por `line-height` igual ao
 * diâmetro. O truque do line-height funciona no navegador e falha na
 * rasterização do PDF (o html2canvas recalcula a caixa de linha e o número
 * sobe), que foi exatamente o desalinhamento visto no primeiro PDF real.
 */
export const SELO = Object.freeze({
  // Ajuste do PO (15/08, 2ª rodada): o selo estava grande demais para o
  // título — 6,6mm contra 2,5mm de altura de caixa alta, quase três vezes.
  // Ele dominava a faixa e fazia o título PARECER desalinhado mesmo com os
  // centros coincidindo (medido: 46,81mm × 46,90mm). Em 5,0mm o selo fica
  // pouco maior que o corpo do texto, e a faixa afina junto.
  diametro: 5,
  fundo: CORES.dourado,
  // Ajuste do PO (15/08, 3ª rodada): o número é NAVY, a mesma cor do fundo
  // da faixa. Em branco o algarismo brigava com o dourado; em navy ele lê
  // como um recorte da própria faixa dentro do círculo.
  texto: CORES.azul,
  tamanhoTexto: 6.2,
  folgaDireita: 2.4,
});

/**
 * FAIXA DE TÍTULO DE SEÇÃO — padrão definido pelo PO (15/08/2026): barra
 * azul-marinho preenchida, ocupando a largura útil, com o selo dourado à
 * esquerda e o título em branco.
 *
 * Além da identidade, a barra resolve um problema de composição que o título
 * solto tinha: sem ela, o texto do título começava recuado (depois do selo)
 * enquanto parágrafos e cartões começavam na margem, e o documento lia como
 * se tivesse duas margens esquerdas. Com a barra, o bloco inteiro passa a
 * ter uma só borda esquerda.
 */
export const FAIXA_TITULO = Object.freeze({
  fundo: CORES.azul,
  texto: CORES.papel,
  respiroVertical: 1.9,
  respiroHorizontal: 3,
  raio: 1.2,
});

export const CARTAO = Object.freeze({
  fundo: CORES.papelAlt,
  borda: CORES.filete,
  larguraBorda: BORDA.fina,
  raio: RAIO.cartao,
  respiro: ESPACO.interno,
});

export const TABELA = Object.freeze({
  fundoCabecalho: CORES.azul,
  fundoZebra: CORES.azulFundo,
  borda: CORES.filete,
  larguraBorda: BORDA.fina,
  respiroCelula: 1.8,
  alturaMinimaLinha: 6,
});

export const CABECALHO = Object.freeze({
  /**
   * MODELO DOCUMENTAL DA BIBLIOTECA — decisão do PO de 15/08/2026 (2ª rodada
   * de refino), tomada sobre a referência do documento OPE-ATA-001.
   *
   * Esta decisão REVOGA, para o cabeçalho, as vedações da §7 do SDP-PO-014
   * quanto a barra de metadados, ficha técnica e categoria do documento: o
   * PO passou a exigir exatamente esses elementos. Permanecem válidas as
   * demais vedações da §7 — nunca o logo principal do sistema, nunca o logo
   * do produto, nunca "Salutis Care OS", nunca a chave técnica
   * `proposta-comercial`, e o título documental exato continua obrigatório
   * (agora como a linha de tipo do documento).
   *
   * O regime é o mesmo de sempre: uma faixa de altura fixa, materializada
   * pelo renderizador em todas as páginas, com o corpo derivado por
   * subtração — nada aqui é posicionado por cálculo em tempo de desenho.
   */

  // Barra superior bipartida: azul à esquerda, dourado à direita.
  barraAltura: 1.1,
  barraFracaoAzul: 0.62,

  folgaAposBarra: 4.2,

  alturaLogo: 14,
  larguraMaximaLogo: 30,
  folgaLogoDivisor: 5,
  folgaDivisorTexto: 5,
  divisorEspessura: 0.3,

  // Chips de metadados: duas colunas, duas linhas.
  chipLargura: 31,
  // Altura declarada: é ela que permite centralizar o conteúdo pela célula
  // em vez de depender do respiro simétrico, que o html2canvas não honra.
  chipAltura: 9,
  chipFolga: 2.2,
  chipRespiroV: 1.4,
  chipRespiroH: 2.2,
  chipRaio: 1.2,

  // O selo de situação ("APROVADA") foi RETIRADO por decisão do PO
  // (15/08, 3ª rodada). Com ele fora, os chips passam a ser o único conteúdo
  // da coluna direita e centralizam verticalmente contra o bloco de
  // identidade — que é o alinhamento que o PO pediu.

  folgaAntesFilete: 3.4,
  espessuraFilete: BORDA.media,
  corFilete: CORES.azul,
  /**
   * A LINHA DE CONTROLE ("Documento controlado · Gestão Comercial") foi
   * retirada por decisão do PO (15/08, 4ª rodada), junto com a repetição
   * dela no rodapé. Não sobrou campo morto: saiu do view-model e das três
   * portas. Este respiro é o que separa o filete do primeiro bloco.
   */
  folgaAposFilete: 2,
});

export const RODAPE = Object.freeze({
  /**
   * MODELO DA BIBLIOTECA — decisão do PO de 15/08/2026 (3ª rodada).
   *
   * O rodapé deixou de ser três colunas de texto solto e passou a ser uma
   * CAIXA: filete dourado no topo, fundo azul claro, cantos arredondados,
   * logo à esquerda, identificação da empresa no centro-esquerda e
   * paginação/controle à direita. Mesma família visual do cabeçalho.
   */
  filete: 0.7,
  corFilete: CORES.dourado,
  fundo: CORES.azulSuave,
  raio: 1.6,
  respiroVertical: 2.6,
  respiroHorizontal: 3.4,
  larguraColunaLogo: 9,
  alturaLogo: 7,
  larguraColunaDireita: 0.32,
  corSeparador: CORES.douradoEscuro,
  /**
   * Pictogramas de canal (site, e-mail, WhatsApp) ao lado de cada linha da
   * coluna direita. O lado é próximo da altura de caixa alta do texto do
   * rodapé: menor que isso vira mancha, maior compete com a tipografia.
   */
  ladoIcone: 2.6,
  folgaIcone: 1.4,
});

export const ASSINATURA = Object.freeze({
  larguraLinha: 62,
  espessuraLinha: BORDA.media,
  corLinha: CORES.tintaSuave,
  alturaAtivo: 13,
  folgaAtivoLinha: 1,
  folgaEntreBlocos: ESPACO.xl,

  /**
   * Respiros do bloco de assinatura — PO, 16/08/2026 (7ª rodada):
   * "aumentar o respiro entre o campo de assinatura e a data" e "dar o
   * respiro e melhor distribuição dos espaços" nas assinaturas institucionais.
   *
   * `folgaAntesData` (md → xl) é o vão entre o cargo do signatário e a linha
   * "Data: __/__/____". Com 3,5mm a data encostava no cargo e lia como uma
   * terceira linha da assinatura, e não como o campo separado que é.
   *
   * `folgaAcimaDoBloco` é novo: reserva ar ANTES da fileira de assinaturas,
   * separando-a do texto que a precede. Antes o bloco começava colado no
   * parágrafo anterior — o que, num par de assinaturas institucionais, tirava
   * a solenidade que o elemento pede.
   *
   * `folgaLateralEntreAssinaturas` amplia a calha entre as duas colunas: com
   * duas assinaturas lado a lado, é o que impede que nome e cargo de uma
   * pareçam continuar na outra.
   */
  folgaAntesData: ESPACO.xl,
  folgaAcimaDoBloco: ESPACO.lg,
  folgaLateralEntreAssinaturas: ESPACO.lg,
});

/**
 * Regras de quebra. O paginador é quem decide de fato onde a página termina;
 * estes números são os limiares que ele usa, declarados aqui para que
 * impressão e PDF cheguem exatamente ao mesmo corte.
 */
export const QUEBRA = Object.freeze({
  /** Tolerância de transbordo antes de empurrar um bloco para a página seguinte. */
  toleranciaMm: 1.5,
  /**
   * Ocupação mínima aceitável da última página. Aferido na inspeção visual
   * da rodada: com 0,18 a última página saía com metade em branco e o
   * conjunto lia como documento interrompido, não como documento que
   * terminou. 0,5 mantém a última página com corpo sem forçar transbordo —
   * o balanceamento só move o que cabe.
   */
  ocupacaoMinimaUltimaPagina: 0.62,
  /** Um título de seção nunca fica sozinho: exige esta altura de conteúdo junto. */
  alturaMinimaAposTitulo: 12,
  /**
   * Fração da página abaixo da qual a unidade de ABERTURA de um bloco é
   * empurrada junto com o resto do bloco. Sem isto, um título seguido só de
   * um aviso curto fecha a página enquanto o conteúdo real do bloco começa
   * na seguinte — a "faixa órfã" exata que o PO apontou. Acima desta fração
   * a unidade já tem corpo suficiente para justificar a página.
   */
  fracaoMaximaAberturaOrfa: 0.4,
  /** Linhas mínimas de tabela que devem acompanhar o cabeçalho da tabela. */
  linhasMinimasTabela: 2,
});

/* ─────────────────── Projeção para os motores ────────────────────── */

/**
 * Variáveis CSS emitidas na raiz do documento. É a ÚNICA ponte entre os
 * tokens e a folha de estilo — a folha não repete valores, referencia estas
 * variáveis. (No PDF elas são resolvidas pelo próprio navegador antes da
 * rasterização, e no DOCX não são usadas: lá o renderer lê os tokens
 * diretamente, o que é o mesmo dado sem a indireção do CSS.)
 */
export function variaveisCss() {
  const v = {
    '--pp-azul': CORES.azul,
    '--pp-azul-escuro': CORES.azulEscuro,
    '--pp-azul-claro': CORES.azulClaro,
    '--pp-azul-fundo': CORES.azulFundo,
    '--pp-azul-fundo-forte': CORES.azulFundoForte,
    '--pp-dourado': CORES.dourado,
    '--pp-dourado-escuro': CORES.douradoEscuro,
    '--pp-dourado-claro': CORES.douradoClaro,
    '--pp-dourado-fundo': CORES.douradoFundo,
    '--pp-tinta': CORES.tinta,
    '--pp-tinta-suave': CORES.tintaSuave,
    '--pp-tinta-fraca': CORES.tintaFraca,
    '--pp-azul-suave': CORES.azulSuave,
    '--pp-verde': CORES.verde,
    '--pp-verde-claro': CORES.verdeClaro,
    '--pp-papel': CORES.papel,
    '--pp-papel-alt': CORES.papelAlt,
    '--pp-filete': CORES.filete,
    '--pp-filete-forte': CORES.fileteForte,
    '--pp-vazio': CORES.vazio,

    '--pp-fonte-titulo': FONTES.titulo,
    '--pp-fonte-corpo': FONTES.corpo,

    '--pp-pagina-largura': `${PAGINA.largura}mm`,
    '--pp-pagina-altura': `${PAGINA.altura}mm`,
    '--pp-margem-topo': `${PAGINA.margem.topo}mm`,
    '--pp-margem-direita': `${PAGINA.margem.direita}mm`,
    '--pp-margem-base': `${PAGINA.margem.base}mm`,
    '--pp-margem-esquerda': `${PAGINA.margem.esquerda}mm`,
    '--pp-area-largura': `${PAGINA.area.largura}mm`,
    '--pp-faixa-cabecalho': `${PAGINA.faixa.cabecalho}mm`,
    '--pp-faixa-rodape': `${PAGINA.faixa.rodape}mm`,
    '--pp-corpo-altura': `${PAGINA.area.corpo}mm`,

    '--pp-selo-diametro': `${SELO.diametro}mm`,
    '--pp-selo-folga': `${SELO.folgaDireita}mm`,
    '--pp-selo-texto': `${SELO.tamanhoTexto}pt`,
    '--pp-faixa-titulo-fundo': FAIXA_TITULO.fundo,
    '--pp-faixa-titulo-texto': FAIXA_TITULO.texto,
    '--pp-faixa-titulo-respiro-v': `${FAIXA_TITULO.respiroVertical}mm`,
    '--pp-faixa-titulo-respiro-h': `${FAIXA_TITULO.respiroHorizontal}mm`,
    '--pp-faixa-titulo-raio': `${FAIXA_TITULO.raio}mm`,
    '--pp-cartao-raio': `${RAIO.cartao}mm`,
    '--pp-chip-raio': `${RAIO.chip}mm`,
    '--pp-cartao-respiro': `${CARTAO.respiro}mm`,
    '--pp-borda-fina': `${BORDA.fina}mm`,
    '--pp-borda-media': `${BORDA.media}mm`,
    '--pp-filete-espessura': `${BORDA.filete}mm`,

    /* Cabeçalho documental — modelo Biblioteca (decisão do PO 15/08). */
    '--pp-cab-barra-altura': `${CABECALHO.barraAltura}mm`,
    '--pp-cab-barra-azul': `${(CABECALHO.barraFracaoAzul * 100).toFixed(2)}%`,
    '--pp-cab-folga-apos-barra': `${CABECALHO.folgaAposBarra}mm`,
    '--pp-cab-divisor-espessura': `${CABECALHO.divisorEspessura}mm`,
    '--pp-cab-folga-logo-divisor': `${CABECALHO.folgaLogoDivisor}mm`,
    '--pp-cab-folga-divisor-texto': `${CABECALHO.folgaDivisorTexto}mm`,
    '--pp-cab-chip-largura': `${CABECALHO.chipLargura}mm`,
    '--pp-cab-chip-altura': `${CABECALHO.chipAltura}mm`,
    '--pp-cab-chip-folga': `${CABECALHO.chipFolga}mm`,
    '--pp-cab-chip-respiro-v': `${CABECALHO.chipRespiroV}mm`,
    '--pp-cab-chip-respiro-h': `${CABECALHO.chipRespiroH}mm`,
    '--pp-cab-chip-raio': `${CABECALHO.chipRaio}mm`,
    '--pp-cab-folga-antes-filete': `${CABECALHO.folgaAntesFilete}mm`,
    '--pp-cab-filete-espessura': `${CABECALHO.espessuraFilete}mm`,
    '--pp-cab-filete-cor': CABECALHO.corFilete,
    '--pp-cab-folga-apos-filete': `${CABECALHO.folgaAposFilete}mm`,

    '--pp-logo-altura': `${CABECALHO.alturaLogo}mm`,
    '--pp-logo-largura-max': `${CABECALHO.larguraMaximaLogo}mm`,

    '--pp-rodape-filete': `${RODAPE.filete}mm`,
    '--pp-rodape-filete-cor': RODAPE.corFilete,
    '--pp-rodape-fundo': RODAPE.fundo,
    '--pp-rodape-raio': `${RODAPE.raio}mm`,
    '--pp-rodape-respiro-v': `${RODAPE.respiroVertical}mm`,
    '--pp-rodape-respiro-h': `${RODAPE.respiroHorizontal}mm`,
    '--pp-rodape-coluna-logo': `${RODAPE.larguraColunaLogo}mm`,
    '--pp-rodape-logo-altura': `${RODAPE.alturaLogo}mm`,
    '--pp-rodape-coluna-direita': `${(RODAPE.larguraColunaDireita * 100).toFixed(0)}%`,
    '--pp-rodape-separador': RODAPE.corSeparador,
    '--pp-rodape-icone': `${RODAPE.ladoIcone}mm`,
    '--pp-rodape-icone-folga': `${RODAPE.folgaIcone}mm`,

    '--pp-assinatura-linha': `${ASSINATURA.larguraLinha}mm`,
    '--pp-assinatura-ativo': `${ASSINATURA.alturaAtivo}mm`,
    '--pp-assinatura-folga-data': `${ASSINATURA.folgaAntesData}mm`,
    '--pp-assinatura-folga-acima': `${ASSINATURA.folgaAcimaDoBloco}mm`,
    '--pp-assinatura-folga-lateral': `${ASSINATURA.folgaLateralEntreAssinaturas}mm`,

    '--pp-esp-xs': `${ESPACO.xs}mm`,
    '--pp-esp-sm': `${ESPACO.sm}mm`,
    '--pp-esp-md': `${ESPACO.md}mm`,
    '--pp-esp-lg': `${ESPACO.lg}mm`,
    '--pp-esp-xl': `${ESPACO.xl}mm`,
    '--pp-esp-secoes': `${ESPACO.entreSecoes}mm`,
    '--pp-esp-apos-titulo': `${ESPACO.aposTituloSecao}mm`,
    '--pp-grade-coluna': `${ESPACO.gradeColuna}mm`,
    '--pp-grade-linha': `${ESPACO.gradeLinha}mm`,
    '--pp-tabela-respiro': `${TABELA.respiroCelula}mm`,
  };
  for (const [chave, ficha] of Object.entries(TIPOGRAFIA)) {
    const base = `--pp-t-${chave.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`;
    v[`${base}-tamanho`] = `${ficha.tamanho}pt`;
    v[`${base}-altura`] = String(ficha.altura);
    v[`${base}-peso`] = String(ficha.peso);
    if (ficha.cor) v[`${base}-cor`] = ficha.cor;
    if (ficha.espacamento) v[`${base}-espacamento`] = `${ficha.espacamento}pt`;
  }
  return v;
}

/** Bloco `:root{…}` pronto para a folha de estilo. */
export function blocoRaizCss() {
  const decls = Object.entries(variaveisCss())
    .map(([k, valor]) => `  ${k}: ${valor};`)
    .join('\n');
  return `:root {\n${decls}\n}`;
}

/** Ficha tipográfica resolvida (usada pelo renderer DOCX e pelo paginador). */
export function tipografia(nome) {
  const ficha = TIPOGRAFIA[nome];
  if (!ficha) throw new Error(`[documentos-premium/tokens] tipografia desconhecida: ${nome}`);
  return { ...ficha, familiaCss: FONTES[ficha.familia], familiaDocx: ficha.familia === 'titulo' ? FONTES.tituloDocx : FONTES.corpoDocx };
}

export { VERSAO_TOKENS } from './versoes.js';
