/**
 * SDP · Component Library — aparência única dos 15 componentes semânticos (B4)
 * Especificação congelada: 05_COMPONENT_LIBRARY.md · Cláusulas: SC-CMP-01..06,
 * SC-DS-02..04, SC-FUND-01..03 · Contratos: CT-05 e CT-02(a).
 *
 * PRINCÍPIOS DESTA IMPLEMENTAÇÃO
 * 1. Aparência definida UMA única vez por componente (SC-DS-03), consumindo
 *    EXCLUSIVAMENTE Design Tokens por nome — nenhum valor visual literal
 *    (SC-DS-04 · CT-02a). Referências: { token } → estrutural (B2);
 *    { slot } → identidade, resolvida só em render com CompanyTheme (B6).
 * 2. Nenhum componente conhece documento, categoria ou empresa (SC-CMP-02..03):
 *    dados entram por contrato de propriedades; marca entra por slots
 *    preenchidos a partir do CompanyTheme recebido por parâmetro (nunca lido
 *    daqui — a leitura é da Brand Layer; a resolução física, da fachada/B8).
 * 3. `projetarComponente()` produz a PROJEÇÃO SEMÂNTICA isolada do nó
 *    (conteúdo + referências de aparência) para teste com fixture neutra
 *    (SC-CMP-05). Não é renderização: nenhuma marcação, nenhuma porta de
 *    saída, nenhum valor visual resolvido — projeção visual é do B6+.
 * 4. Comportamentos de página são DECLARADOS aqui (bloco `impressao`) e
 *    honrados pelo Print Engine no B7 (SC-PRT-01..06). A exceção única da
 *    Cover ao SC-PRT-01 está declarada NA DEFINIÇÃO da Cover (AR-01).
 * 5. Versionamento por componente (SC-CMP-06): alteração estrutural de
 *    componente publicado incrementa `versao` e dispara regeneração da
 *    suíte-sentinela (CT-11/B11).
 *
 * FRONTEIRA: módulo interno do DDS — consumo externo somente via Document API
 * (SC-ARQ-02 · CT-04). Consumidor oficial da aparência: Render Engine (B6).
 */
import { TOKENS_ESTRUTURAIS, SLOTS_IDENTIDADE } from '../design-tokens/index.js';
import { ERR, SdpError } from '../../engine/document-api/error-codes.js';
import { validarNo, TIPOS_DE_NO, TONS_BADGE, TIPOS_CALLOUT, ENFASES_CALLOUT, STATUS_APROVACAO, ESTADOS_WATERMARK, NIVEIS_CONFIDENCIALIDADE } from '../../engine/document-api/node-types.js';
import { formatarValor } from '../../engine/formatting/index.js';

export const SDP_MODULE = Object.freeze({
  nome: 'Component Library',
  camada: 'dds',
  especificacao: '05_COMPONENT_LIBRARY.md',
  implementadoEm: 'B4',
  implementado: true,
});

/* ── Referências tipadas a tokens (validação fail-fast no load) ─────────── */

/** Referência a token ESTRUTURAL (B2). Nome inexistente = erro de definição. */
const t = (nome) => {
  if (!(nome in TOKENS_ESTRUTURAIS)) {
    throw new SdpError(ERR.PROP_INVALIDA, `Component Library referencia token estrutural inexistente: "${nome}"`);
  }
  return Object.freeze({ token: nome });
};

/** Referência a SLOT de identidade (sem valor no DDS — SC-FUND-02); fallback estrutural opcional (06 §2.2). */
const slotIdentidade = (nome, fallbackEstrutural) => {
  if (!(nome in SLOTS_IDENTIDADE)) {
    throw new SdpError(ERR.PROP_INVALIDA, `Component Library referencia slot de identidade inexistente: "${nome}"`);
  }
  return Object.freeze(fallbackEstrutural ? { slot: nome, fallback: t(fallbackEstrutural) } : { slot: nome });
};

/** Campos do CompanyTheme consumíveis como slot de marca (07 §2). */
export const CAMPOS_MARCA = Object.freeze([
  'logo', 'companyName', 'slogan', 'legalName', 'cnpj', 'address', 'contacts',
]);
const slotMarca = (campo) => {
  if (!CAMPOS_MARCA.includes(campo)) {
    throw new SdpError(ERR.PROP_INVALIDA, `Component Library referencia slot de marca inexistente: "${campo}"`);
  }
  return campo;
};

function congelarProfundo(valor) {
  if (valor && typeof valor === 'object' && !Object.isFrozen(valor)) {
    Object.freeze(valor);
    for (const v of Object.values(valor)) congelarProfundo(v);
  }
  return valor;
}

/* ── Vocabulário transversal (definido uma única vez — SC-DS-03) ────────── */

/** Alinhamento semântico padrão de célula por tipoDado (Table/`05` §3.3). */
export const ALINHAMENTO_PADRAO_POR_TIPO = Object.freeze({
  texto: 'inicio', data: 'centro', moeda: 'fim', cpfCnpj: 'inicio', telefone: 'inicio',
});

/** As 8 seções obrigatórias da ficha de componente (05 §1 · SC-CMP-04). */
export const FICHA_SECOES = Object.freeze([
  'finalidade', 'responsabilidades', 'propriedades', 'dependencias',
  'tokensUtilizados', 'consumidores', 'restricoes', 'exemplo',
]);

export const SENTINELAS = Object.freeze(['Ata', 'Contrato', 'Proposta', 'PAD', 'Recibo']);

/** Matriz componente × sentinela (05 §5): obrigatorio ● · opcional ○ · nao-se-aplica —. */
export const MATRIZ_SENTINELA = Object.freeze({
  DocHeader:       { Ata: 'obrigatorio', Contrato: 'obrigatorio', Proposta: 'obrigatorio', PAD: 'obrigatorio', Recibo: 'obrigatorio' },
  DocFooter:       { Ata: 'obrigatorio', Contrato: 'obrigatorio', Proposta: 'obrigatorio', PAD: 'obrigatorio', Recibo: 'obrigatorio' },
  Section:         { Ata: 'obrigatorio', Contrato: 'obrigatorio', Proposta: 'obrigatorio', PAD: 'obrigatorio', Recibo: 'obrigatorio' },
  Paragraph:       { Ata: 'obrigatorio', Contrato: 'obrigatorio', Proposta: 'obrigatorio', PAD: 'obrigatorio', Recibo: 'obrigatorio' },
  ListBlock:       { Ata: 'obrigatorio', Contrato: 'obrigatorio', Proposta: 'opcional', PAD: 'obrigatorio', Recibo: 'nao-se-aplica' },
  Cover:           { Ata: 'nao-se-aplica', Contrato: 'opcional', Proposta: 'obrigatorio', PAD: 'nao-se-aplica', Recibo: 'nao-se-aplica' },
  Field:           { Ata: 'obrigatorio', Contrato: 'obrigatorio', Proposta: 'opcional', PAD: 'obrigatorio', Recibo: 'obrigatorio' },
  FieldGroup:      { Ata: 'obrigatorio', Contrato: 'obrigatorio', Proposta: 'opcional', PAD: 'obrigatorio', Recibo: 'obrigatorio' },
  Table:           { Ata: 'opcional', Contrato: 'opcional', Proposta: 'obrigatorio', PAD: 'obrigatorio', Recibo: 'obrigatorio' },
  Badge:           { Ata: 'opcional', Contrato: 'nao-se-aplica', Proposta: 'nao-se-aplica', PAD: 'obrigatorio', Recibo: 'nao-se-aplica' },
  Callout:         { Ata: 'opcional', Contrato: 'obrigatorio', Proposta: 'opcional', PAD: 'obrigatorio', Recibo: 'opcional' },
  SignatureBlock:  { Ata: 'obrigatorio', Contrato: 'obrigatorio', Proposta: 'opcional', PAD: 'obrigatorio', Recibo: 'obrigatorio' },
  RevisionHistory: { Ata: 'opcional', Contrato: 'obrigatorio', Proposta: 'nao-se-aplica', PAD: 'obrigatorio', Recibo: 'nao-se-aplica' },
  PageBreak:       { Ata: 'opcional', Contrato: 'obrigatorio', Proposta: 'obrigatorio', PAD: 'opcional', Recibo: 'nao-se-aplica' },
  Divider:         { Ata: 'opcional', Contrato: 'obrigatorio', Proposta: 'obrigatorio', PAD: 'opcional', Recibo: 'nao-se-aplica' },
  // DDS v1.1 — Biblioteca Documental Premium (Golden Layout: Ata de Reunião v3.0)
  MetadataBar:          { Ata: 'obrigatorio', Contrato: 'obrigatorio', Proposta: 'opcional', PAD: 'obrigatorio', Recibo: 'opcional' },
  ApprovalBlock:        { Ata: 'opcional', Contrato: 'opcional', Proposta: 'nao-se-aplica', PAD: 'obrigatorio', Recibo: 'nao-se-aplica' },
  Watermark:            { Ata: 'opcional', Contrato: 'obrigatorio', Proposta: 'opcional', PAD: 'opcional', Recibo: 'opcional' },
  ConfidentialityBanner:{ Ata: 'opcional', Contrato: 'opcional', Proposta: 'opcional', PAD: 'obrigatorio', Recibo: 'opcional' },
});

/* ── Aparências parciais compartilhadas (referência, nunca cópia) ───────── */

const TIPOGRAFIA_TITULO = Object.freeze({
  fonte: slotIdentidade('typography.brand.heading', 'typography.family.heading'),
  cor: slotIdentidade('color.brand.primary'),
});
const TIPOGRAFIA_CORPO = Object.freeze({
  fonte: slotIdentidade('typography.brand.body', 'typography.family.body'),
  tamanho: t('typography.size.body'),
  cor: t('color.text.primary'),
});
const TIPOGRAFIA_ROTULO = Object.freeze({
  tamanho: t('typography.size.caption'),
  cor: t('color.text.secondary'),
});
const APARENCIA_TABELA = Object.freeze({
  cabecalho: { superficie: t('tables.header.surface'), texto: t('tables.header.text'), tamanho: t('tables.header.typography.size') },
  celula: { tamanho: t('tables.cell.typography.size'), espacamentoInterno: t('tables.cell.padding') },
  zebra: { superficie: t('tables.zebra.surface'), aplicadaNaVariante: 'zebrada' },
  borda: t('tables.borda'),
  totalizadora: { enfase: 'forte', filete: t('border.brand.strong') },
  espacamento: { antes: t('spacing.block.before'), depois: t('spacing.block.after') },
});

/* ══ CATÁLOGO — os 15 componentes da especificação (05 §2-§4) ═══════════ */

export const COMPONENTES = congelarProfundo({

  /* ── 2.1 DocHeader ──────────────────────────────────────────────────── */
  DocHeader: {
    versao: '1.1',
    requerMarca: true,
    dependeDe: [],
    slotsMarca: [slotMarca('logo'), slotMarca('companyName'), slotMarca('slogan')],
    ficha: {
      finalidade: 'Cabeçalho institucional presente em todas as páginas.',
      responsabilidades: ['compor logo, nome da empresa e slogan a partir dos slots de marca', 'ocupar a área de cabeçalho do Master Layout', 'v1.1: identificar o documento (nome/categoria) quando informado'],
      propriedades: {
        variante: "'padrao' | 'compacta' (padrão 'padrao')",
        mostrarSlogan: 'bool (padrão true; slogan ausente na marca renderiza vazio de forma prevista)',
        documento: 'v1.1 (opcional, aditivo) — { nome, categoria? }: identificação do documento no cabeçalho (padrão definitivo, SDP Configuration Fase 1)',
      },
      dependencias: ['Brand Layer (slots logo/companyName/slogan)', 'Master Layout (área de cabeçalho)'],
      tokensUtilizados: ['Header', 'Colors (identidade via Brand)', 'Typography', 'Spacing', 'Borders'],
      consumidores: SENTINELAS,
      restricoes: ['zero conteúdo literal de empresa (anti-padrão migs 077/085/116)', 'um por documento', 'repetição por página é do Print Engine (SC-PRT-01)', 'v1.1: prioriza logotipo/nome do documento/categoria — evitar excesso de área colorida (padrão definitivo)'],
      exemplo: { tipo: 'DocHeader', props: { variante: 'padrao', documento: { nome: 'Contrato de Prestação de Serviços', categoria: 'Contratual' } } },
    },
    aparencia: {
      area: { altura: t('header.area.height') },
      logo: { origem: 'slot de marca (referência de asset — nunca embutido)' },
      nome: { ...TIPOGRAFIA_TITULO, tamanho: t('typography.size.title') },
      slogan: { tamanho: t('typography.size.caption'), cor: t('color.text.secondary') },
      documento: { tamanho: t('typography.size.caption'), cor: t('color.text.secondary') },
      fileteInferior: t('border.brand.accent'),
      variantes: { padrao: { exibeSlogan: true }, compacta: { exibeSlogan: false } },
    },
    impressao: { repetePorPagina: true, clausulas: ['SC-PRT-01'] },
    projetar(props, { marca }) {
      const variante = props.variante ?? 'padrao';
      const exibeSlogan = (props.mostrarSlogan ?? true) && variante === 'padrao';
      return {
        variante,
        logo: marca.logo,
        nome: marca.companyName,
        slogan: exibeSlogan ? (marca.slogan ?? null) : null,
        documento: props.documento ?? null,
      };
    },
  },

  /* ── 2.2 DocFooter (v1.1 — padrão definitivo, SDP Configuration Fase 1) ── */
  DocFooter: {
    versao: '1.1',
    requerMarca: true,
    dependeDe: [],
    slotsMarca: [slotMarca('legalName'), slotMarca('cnpj'), slotMarca('address'), slotMarca('contacts')],
    ficha: {
      finalidade: 'Rodapé institucional ancorado à base de todas as páginas — padrão definitivo em 3 colunas (v1.1): esquerda (dados legais), centro (identificação do documento), direita (data de geração; a paginação física "página N de M" continua sendo produzida nativamente pelo Print Engine via @page, independente desta coluna).',
      responsabilidades: ['compor dados legais (razão social, documento fiscal, endereço) por slots', 'v1.1: compor identificação do documento (nome/código/versão) no centro', 'v1.1: compor data de geração à direita', 'declarar paginação'],
      propriedades: {
        mostrarPaginacao: 'bool (padrão true)',
        mostrarDadosLegais: 'bool (padrão true)',
        documento: 'v1.1 (opcional, aditivo) — { nome, codigo?, versao? }: identificação do documento na coluna central',
        dataGeracao: 'v1.1 (opcional, aditivo) — texto/placeholder de data, coluna direita',
      },
      dependencias: ['Brand Layer (slots legalName/cnpj/contacts/address)', 'Master Layout', 'Print Engine (numeração e ancoragem)'],
      tokensUtilizados: ['Footer', 'Typography', 'Colors', 'Borders', 'Spacing'],
      consumidores: SENTINELAS,
      restricoes: [
        'zero dado legal literal (anti-padrão mig 116:49-50)', 'ancoragem à base é inviolável (SC-PRT-03)', 'um por documento',
        'v1.1: nunca inclui logotipo (padrão definitivo — discreto, altura mínima e constante, fundo branco, apenas um filete superior, sem ícones/caixas/elementos gráficos)',
      ],
      exemplo: { tipo: 'DocFooter', props: { mostrarPaginacao: true, documento: { nome: 'Contrato de Prestação de Serviços', codigo: 'CT-2026-001', versao: '1.0' }, dataGeracao: '{{documento.dataGeracao}}' } },
    },
    aparencia: {
      area: { altura: t('footer.area.height') },
      texto: { tamanho: t('footer.typography.size'), cor: t('color.text.secondary') },
      paginacao: { tamanho: t('footer.paginacao.size'), cor: t('footer.paginacao.cor') },
      fileteSuperior: t('border.block.subtle'),
    },
    impressao: { repetePorPagina: true, ancoradoNaBase: true, clausulas: ['SC-PRT-02', 'SC-PRT-03'] },
    projetar(props, { marca }) {
      const comDadosLegais = props.mostrarDadosLegais ?? true;
      // marca.address é estruturado (CompanyTheme.address — 07 §2: logradouro/
      // numero/complemento/cidade/uf/cep), não uma string de exibição — o
      // Formatting Engine (B5) já cataloga o formatador 'endereco' para essa
      // forma exata; reaproveitado aqui em vez de duplicar a lógica de
      // composição da linha de exibição (SC-CMP-06 · causa raiz do bug de
      // exibição "[object Object]" no rodapé).
      const enderecoFormatado = marca.address ? formatarValor(marca.address, 'endereco') : null;
      return {
        dadosLegais: comDadosLegais
          ? {
              // SDP-PO-012 (correções do PO — rodapé com identificação real):
              // nome fantasia abre a coluna institucional (aditivo).
              fantasia: marca.companyName ?? null,
              razaoSocial: marca.legalName,
              documentoFiscal: marca.cnpj,
              endereco: enderecoFormatado?.ok ? enderecoFormatado.valor : null,
              contatos: marca.contacts,
            }
          : null,
        documento: props.documento ?? null,
        dataGeracao: props.dataGeracao ?? null,
        // SDP-PO-012 (aditivo): emissão, validade final e canal institucional
        // do DOCUMENTO real — preenchidos pela composição do consumidor a
        // partir do estado da proposta/branding (nunca literais do template).
        emissao: props.emissao ?? null,
        validade: props.validade ?? null,
        canal: props.canal ?? null,
        paginacao: (props.mostrarPaginacao ?? true) ? { declarada: true, numeradaPor: 'print-engine' } : null,
      };
    },
  },

  /* ── 2.3 Section ────────────────────────────────────────────────────── */
  Section: {
    versao: '1.1',
    requerMarca: false,
    dependeDe: [],
    slotsMarca: [],
    ficha: {
      finalidade: 'Unidade estrutural numerável com título hierárquico.',
      responsabilidades: ['hierarquia (níveis 1..4)', 'numeração automática (calculada pelo Render Engine)', 'agrupamento de filhos', 'comportamento de quebra'],
      propriedades: { titulo: 'texto ou placeholder (obrigatório)', nivel: '1..4 (padrão 1)', numerada: 'bool (padrão true)', quebra: "'auto' | 'evitar-interna' | 'nova-pagina' (padrão 'auto')" },
      dependencias: ['nenhuma externa; contém filhos (Paragraph, Table, Field, Callout, Section…)'],
      tokensUtilizados: ['Typography (escala de títulos)', 'Spacing', 'Colors (texto/título)'],
      consumidores: SENTINELAS,
      restricoes: ['título nunca separado do primeiro bloco seguinte (SC-PRT-05)', 'aninhamento estritamente crescente'],
      exemplo: { tipo: 'Section', props: { titulo: 'Cláusulas Gerais', nivel: 1, numerada: true }, filhos: [] },
    },
    aparencia: {
      tituloPorNivel: {
        1: { ...TIPOGRAFIA_TITULO, tamanho: t('typography.size.title') },
        2: { ...TIPOGRAFIA_TITULO, tamanho: t('typography.size.subtitle') },
        3: { ...TIPOGRAFIA_TITULO, tamanho: t('typography.size.body') },
        4: { fonte: slotIdentidade('typography.brand.heading', 'typography.family.heading'), tamanho: t('typography.size.body'), cor: t('color.text.primary') },
      },
      espacamentoEntreSecoes: t('spacing.rhythm'),
      // v1.1 (DDS v1.1 — Golden Layout: Ata de Reunião v3.0, 2026-07-17): selo
      // numerado circular à esquerda do título de nível 1, no lugar do
      // número solto anterior. Refinamento aditivo (SC-CMP-06) — só se aplica
      // quando `numerada: true` e `nivel: 1`; níveis 2-4 mantêm a numeração
      // textual anterior (o Golden Layout só usa o selo nas 12 seções de
      // primeiro nível da Ata).
      selo: {
        diametro: t('badges.selo.diametro'),
        raio: t('radius.pleno'),
        superficie: slotIdentidade('color.brand.secondary'),
        texto: t('color.text.invertido'),
      },
      // Fase 7 (Campanha DDS Coverage 100%, 2026-07-21) — fecha a última
      // lacuna visual identificada na Auditoria de Regressão do Layout
      // Premium (SDP_AUDITORIA_REGRESSAO_LAYOUT_PREMIUM.md, Etapa 4: "Faixa
      // de seção (banner navy full-width) — Parcial... não fazia parte do
      // escopo daquela correção"). Mesma condição do selo acima (nivel 1 +
      // numerada — os dois sempre andaram juntos no Golden Layout original);
      // reaproveita `color.brand.primary` (o MESMO token já usado como
      // fundo do cabeçalho de Table/MetadataBar — nenhum token novo) e
      // `color.text.invertido` (mesmo já usado pelo selo, acima).
      faixa: {
        superficie: slotIdentidade('color.brand.primary'),
        texto: t('color.text.invertido'),
      },
    },
    impressao: { tituloJuntoAoPrimeiroBloco: true, clausulas: ['SC-PRT-04', 'SC-PRT-05'] },
    projetar(props) {
      return {
        titulo: props.titulo,
        nivel: props.nivel ?? 1,
        numerada: props.numerada ?? true,
        quebra: props.quebra ?? 'auto',
        numeracao: { calculadaPor: 'render-engine' },
        seloNumerico: (props.numerada ?? true) && (props.nivel ?? 1) === 1,
      };
    },
  },

  /* ── 2.4 Paragraph ──────────────────────────────────────────────────── */
  Paragraph: {
    versao: '1.0',
    requerMarca: false,
    dependeDe: [],
    slotsMarca: [],
    ficha: {
      finalidade: 'Bloco de texto corrido com placeholders inline e ênfases semânticas.',
      responsabilidades: ['portar texto e marcas inline semânticas (forte, enfase)', 'respeitar widows/orphans (controle do Print Engine)'],
      propriedades: { conteudo: 'texto rico semântico (obrigatório)', alinhamento: "'inicio' | 'centro' | 'justificado' (padrão 'inicio')" },
      dependencias: ['Placeholder Engine (inline — B5)'],
      tokensUtilizados: ['Typography (corpo)', 'Spacing', 'Colors'],
      consumidores: SENTINELAS,
      restricoes: ['ênfases são semânticas — a projeção visual é da Library', 'widows/orphans é do Print Engine (SC-PRT-05)'],
      exemplo: { tipo: 'Paragraph', props: { conteudo: 'O contratante {{responsavel.nome}} declara estar de acordo.' } },
    },
    aparencia: {
      texto: TIPOGRAFIA_CORPO,
      espacamentoApos: t('spacing.block.after'),
      enfases: { forte: 'enfase-forte', enfase: 'enfase-leve' },
    },
    impressao: { controleViuvasOrfas: true, clausulas: ['SC-PRT-05'] },
    projetar(props) {
      return { texto: props.conteudo, alinhamento: props.alinhamento ?? 'inicio' };
    },
  },

  /* ── 2.5 ListBlock ──────────────────────────────────────────────────── */
  ListBlock: {
    versao: '1.0',
    requerMarca: false,
    dependeDe: [],
    slotsMarca: [],
    ficha: {
      finalidade: 'Listas ordenadas e não ordenadas.',
      responsabilidades: ['itens aninháveis (até 3 níveis)', 'numeração/marcadores automáticos definidos pela Library'],
      propriedades: { ordenada: 'bool (padrão false)', itens: 'textos ou nós; aninhamento até 3 níveis (obrigatório)' },
      dependencias: ['nenhuma externa'],
      tokensUtilizados: ['Typography', 'Spacing'],
      consumidores: ['Ata', 'Contrato', 'PAD'],
      restricoes: ['marcador/numeração definidos pela Library, nunca pelo template'],
      exemplo: { tipo: 'ListBlock', props: { ordenada: true, itens: ['Primeiro item', 'Segundo item'] } },
    },
    aparencia: {
      item: TIPOGRAFIA_CORPO,
      recuoPorNivel: t('spacing.rhythm'),
      marcador: { ordenada: 'numerico-hierarquico', naoOrdenada: 'ponto' },
    },
    impressao: { clausulas: ['SC-PRT-05'] },
    projetar(props) {
      return { ordenada: props.ordenada ?? false, itens: props.itens };
    },
  },

  /* ── 2.6 PageBreak ──────────────────────────────────────────────────── */
  PageBreak: {
    versao: '1.0',
    requerMarca: false,
    dependeDe: [],
    slotsMarca: [],
    ficha: {
      finalidade: 'Quebra de página explícita.',
      responsabilidades: ['instruir o Print Engine e renderers paginados'],
      propriedades: { _nenhuma: 'componente sem propriedades' },
      dependencias: ['Print Engine (honra a instrução)', 'renderers não paginados (ignoram com registro)'],
      tokensUtilizados: ['nenhum'],
      consumidores: ['Proposta', 'Contrato'],
      restricoes: ['quebras consecutivas colapsam', 'nunca produz página em branco duplicada'],
      exemplo: { tipo: 'PageBreak' },
    },
    aparencia: {},
    impressao: { instrucao: 'nova-pagina', colapsaConsecutivas: true, ignoradaComRegistroEmNaoPaginados: true, clausulas: ['SC-PRT-04'] },
    projetar() {
      return { instrucao: 'nova-pagina' };
    },
  },

  /* ── 2.7 Cover ──────────────────────────────────────────────────────── */
  Cover: {
    versao: '1.0',
    requerMarca: true,
    dependeDe: [],
    slotsMarca: [slotMarca('logo'), slotMarca('companyName')],
    ficha: {
      finalidade: 'Capa de documento formal: título, subtítulo, destinatário, data e marca.',
      responsabilidades: ['página inicial completa dentro do Master Layout', 'marca por slots', 'quebra implícita ao final'],
      propriedades: { titulo: 'texto (obrigatório)', subtitulo: 'texto (opcional)', destinatario: 'texto/placeholder (opcional)', data: 'texto/placeholder (opcional)', variante: "'comercial' | 'institucional' (padrão 'institucional')" },
      dependencias: ['Brand Layer (slots)', 'PageBreak implícito ao final'],
      tokensUtilizados: ['Typography (display)', 'Colors (identidade)', 'Spacing', 'Page'],
      consumidores: ['Proposta', 'Contrato'],
      restricoes: ['única por documento', 'sempre a primeira página', 'supressão do DocHeader declarada aqui — nunca pelo template (SC-PRT-01, exceção única)'],
      exemplo: { tipo: 'Cover', props: { titulo: 'Proposta de Serviços', destinatario: '{{responsavel.nome}}', variante: 'comercial' } },
    },
    aparencia: {
      titulo: { ...TIPOGRAFIA_TITULO, tamanho: t('typography.size.display') },
      subtitulo: { tamanho: t('typography.size.subtitle'), cor: t('color.text.secondary') },
      destinatario: TIPOGRAFIA_CORPO,
      pagina: { formato: t('page.format') },
      espacamento: t('spacing.rhythm'),
      realce: slotIdentidade('color.brand.secondary'),
    },
    impressao: {
      primeiraPagina: true,
      // Exceção ÚNICA e FECHADA ao SC-PRT-01 (DDS-0.7A/AR-01): declarada na
      // definição do componente — o Print Engine a honra e valida no B7.
      suprimeDocHeaderNestaPagina: true,
      quebraImplicitaAoFinal: true,
      clausulas: ['SC-PRT-01 (exceção declarada)'],
    },
    projetar(props, { marca }) {
      return {
        variante: props.variante ?? 'institucional',
        titulo: props.titulo,
        subtitulo: props.subtitulo ?? null,
        destinatario: props.destinatario ?? null,
        data: props.data ?? null,
        marca: { logo: marca.logo, nome: marca.companyName },
      };
    },
  },

  /* ── 2.8 Divider ────────────────────────────────────────────────────── */
  Divider: {
    versao: '1.0',
    requerMarca: false,
    dependeDe: [],
    slotsMarca: [],
    ficha: {
      finalidade: 'Separador temático entre blocos.',
      responsabilidades: ['separação visual semântica, sem valor decorativo configurável'],
      propriedades: { variante: "'padrao' | 'sutil' (padrão 'padrao')" },
      dependencias: ['nenhuma'],
      tokensUtilizados: ['Borders', 'Spacing', 'Colors'],
      consumidores: SENTINELAS,
      restricoes: ['nunca como primeira/última marca de página (Print Engine suprime)'],
      exemplo: { tipo: 'Divider' },
    },
    aparencia: {
      variantes: {
        padrao: { linha: t('border.block.subtle') },
        sutil: { linha: { largura: t('border.width.hairline'), estilo: t('border.estilo.solida'), cor: t('color.border.subtle') } },
      },
      espacamento: t('spacing.rhythm'),
    },
    impressao: { suprimidoComoPrimeiraOuUltimaMarcaDePagina: true, clausulas: [] },
    projetar(props) {
      return { variante: props.variante ?? 'padrao' };
    },
  },

  /* ── 3.1 Field ──────────────────────────────────────────────────────── */
  Field: {
    versao: '1.0',
    requerMarca: false,
    dependeDe: [],
    slotsMarca: [],
    ficha: {
      finalidade: 'Par rótulo–valor identificado.',
      responsabilidades: ['exibir rótulo + valor formatado pelo Formatting conforme tipoDado'],
      propriedades: { rotulo: 'texto (obrigatório)', valor: 'literal ou placeholder', tipoDado: "'texto' | 'data' | 'moeda' | 'cpfCnpj' | 'telefone' (padrão 'texto')", obrigatorio: 'bool (padrão false)', agrupamento: 'id de grupo (opcional)', tom: `${TONS_BADGE.join(' | ')} (opcional — SDP-PO-013 rodada premium 2026-08-13; valor apresentado como selo colorido, mesma aparência de Badge)` },
      dependencias: ['Placeholder Engine (B5)', 'Formatting (B5)'],
      tokensUtilizados: ['Typography (rótulo/valor)', 'Spacing', 'Colors'],
      consumidores: ['Recibo', 'PAD', 'Contrato', 'Ata'],
      restricoes: ['valor obrigatório não resolvido = erro de geração fail-closed (B5)', 'rótulo e valor indissociáveis na quebra de página'],
      exemplo: { tipo: 'Field', props: { rotulo: 'Paciente', valor: '{{paciente.nome}}', obrigatorio: true } },
    },
    aparencia: {
      rotulo: TIPOGRAFIA_ROTULO,
      valor: TIPOGRAFIA_CORPO,
      espacoRotuloValor: t('spacing.rhythm'),
      // SDP-PO-013 (rodada premium, 2026-08-13) — mesmo mapa tons.* já
      // declarado em Badge.aparencia acima (mesmos tokens Badges/Colors);
      // usado pelo renderer HTML quando Field.tom está presente (ver
      // node-types.js/projetar acima) para apresentar o valor como selo,
      // não texto cru.
      tons: {
        neutro: { superficie: t('badges.neutro.surface'), texto: t('badges.neutro.text') },
        sucesso: { superficie: t('badges.sucesso.surface'), texto: t('badges.sucesso.text') },
        atencao: { superficie: t('badges.atencao.surface'), texto: t('badges.atencao.text') },
        critico: { superficie: t('badges.critico.surface'), texto: t('badges.critico.text') },
        info: { superficie: t('badges.info.surface'), texto: t('badges.info.text') },
      },
    },
    impressao: { rotuloEValorIndissociaveis: true, clausulas: ['SC-PRT-04'] },
    projetar(props) {
      return {
        rotulo: props.rotulo,
        valor: props.valor ?? null,
        tipoDado: props.tipoDado ?? 'texto',
        obrigatorio: props.obrigatorio ?? false,
        agrupamento: props.agrupamento ?? null,
        // SDP-PO-013 (rodada premium, 2026-08-13) — mesmo padrão de Badge
        // logo abaixo (props.tom ?? 'neutro'), mas aqui SEM default: `tom`
        // ausente preserva o Field como texto simples (comportamento atual
        // de todos os Fields já publicados) — só vira selo quando o
        // chamador pede explicitamente.
        tom: props.tom ?? null,
        formatadoPor: 'formatting',
      };
    },
  },

  /* ── 3.2 FieldGroup ─────────────────────────────────────────────────── */
  FieldGroup: {
    versao: '1.0',
    requerMarca: false,
    dependeDe: ['Field'],
    slotsMarca: [],
    ficha: {
      finalidade: 'Grade de Fields relacionados (ex.: bloco de identificação).',
      responsabilidades: ['organizar N campos em grade responsiva à página', 'título de grupo opcional', 'variante visual definida na Library (padrão | tabela)'],
      propriedades: { titulo: 'texto (opcional)', colunas: '1..3 (padrão 1)', variante: "'padrao' | 'tabela' (padrão 'padrao')", filhos: 'lista de Field' },
      dependencias: ['Field'],
      tokensUtilizados: ['Spacing', 'Borders', 'Typography', 'Colors'],
      consumidores: ['PAD', 'Contrato', 'Ata', 'Recibo', 'Proposta'],
      restricoes: ['evita quebra interna por padrão (SC-PRT-04)', 'variante "tabela" projeta os Field filhos diretamente em linhas rótulo/valor — mesmo padrão de fonte única de verdade já usado por Table.variante'],
      exemplo: { tipo: 'FieldGroup', props: { titulo: 'Identificação', colunas: 2, variante: 'tabela' }, filhos: [{ tipo: 'Field', props: { rotulo: 'Paciente', valor: '{{paciente.nome}}' } }] },
    },
    aparencia: {
      titulo: { fonte: slotIdentidade('typography.brand.heading', 'typography.family.heading'), tamanho: t('typography.size.subtitle'), cor: t('color.text.primary') },
      grade: { espacamento: t('spacing.rhythm') },
      contorno: t('border.block.subtle'),
      // SDP-PO-012 (rodada de acabamento visual — correção 2 do PO): a
      // variante "padrao" (usada pelo painel de Identificação, migration
      // 192) ganha fundo suave e cantos arredondados — aproxima da
      // referência homologada (570c2705…), que mostra um PAINEL, não uma
      // tabela de bordas retas. Reaproveita tokens JÁ EXISTENTES e já usados
      // por outros componentes (color.surface.block — mesma superfície da
      // variante "tabela" logo abaixo e da zebra de Table; radius.default —
      // mesmo raio do Callout) — nenhum valor visual novo (SC-DS-04).
      superficie: t('color.surface.block'),
      cantos: t('radius.default'),
      tabela: { rotuloSuperficie: t('color.surface.block'), contorno: t('border.block.subtle') },
    },
    impressao: { evitaQuebraInterna: true, clausulas: ['SC-PRT-04'] },
    projetar(props) {
      return {
        titulo: props.titulo ?? null,
        colunas: props.colunas ?? 1,
        variante: props.variante ?? 'padrao',
        filhos: { tipoPermitido: 'Field', projetadosPor: 'render-engine' },
      };
    },
  },

  /* ── 3.3 Table ──────────────────────────────────────────────────────── */
  Table: {
    versao: '1.0',
    requerMarca: false,
    dependeDe: [],
    slotsMarca: [],
    ficha: {
      finalidade: 'Dados tabulares (valores, itens, dados clínicos estruturados).',
      responsabilidades: ['colunas tipadas', 'linhas literais ou placeholder de array', 'linha totalizadora semântica', 'variantes visuais definidas na Library'],
      propriedades: { colunas: '{ chave, rotulo, tipoDado?, alinhamento? } (obrigatório)', linhas: 'array literal ou placeholder {{ns.lista}}', variante: "'padrao' | 'compacta' | 'zebrada' (padrão 'padrao')", totalizadora: 'declaração semântica de linha de total (opcional)' },
      dependencias: ['Placeholder Engine (arrays — B5)', 'Formatting (células tipadas — B5)'],
      tokensUtilizados: ['Tables', 'Typography', 'Colors', 'Borders', 'Spacing'],
      consumidores: ['Proposta', 'Recibo', 'PAD', 'Ata', 'Contrato'],
      restricoes: ['repetição de cabeçalho em quebra é inviolável (SC-PRT-06)', 'zero estilo por célula (SC-DS-02)'],
      exemplo: { tipo: 'Table', props: { colunas: [{ chave: 'descricao', rotulo: 'Descrição' }, { chave: 'valor', rotulo: 'Valor', tipoDado: 'moeda' }], linhas: '{{proposta.itens}}' } },
    },
    aparencia: APARENCIA_TABELA,
    impressao: { repeteCabecalhoEmQuebra: true, clausulas: ['SC-PRT-06'] },
    projetar(props) {
      return {
        colunas: props.colunas.map((c) => ({
          chave: c.chave,
          rotulo: c.rotulo,
          tipoDado: c.tipoDado ?? 'texto',
          alinhamento: c.alinhamento ?? ALINHAMENTO_PADRAO_POR_TIPO[c.tipoDado ?? 'texto'],
        })),
        linhas: props.linhas,
        variante: props.variante ?? 'padrao',
        totalizadora: props.totalizadora ?? null,
      };
    },
  },

  /* ── 3.4 Badge ──────────────────────────────────────────────────────── */
  Badge: {
    versao: '1.0',
    requerMarca: false,
    dependeDe: [],
    slotsMarca: [],
    ficha: {
      finalidade: 'Etiqueta de status semântico (status do documento, criticidade clínica).',
      responsabilidades: ['mapear tom semântico → aparência única da Library'],
      propriedades: { texto: 'texto (obrigatório)', tom: `${TONS_BADGE.join(' | ')} (padrão 'neutro')` },
      dependencias: ['nenhuma'],
      tokensUtilizados: ['Badges', 'Colors', 'Typography', 'Radius'],
      consumidores: ['PAD', 'Ata'],
      restricoes: ['tom é semântico; nenhuma cor direta', 'tons fechados — novo tom = MINOR do DDS'],
      exemplo: { tipo: 'Badge', props: { texto: 'Vigente', tom: 'sucesso' } },
    },
    aparencia: {
      tamanho: t('badges.typography.size'),
      raio: t('badges.radius'),
      tons: {
        neutro: { superficie: t('badges.neutro.surface'), texto: t('badges.neutro.text') },
        sucesso: { superficie: t('badges.sucesso.surface'), texto: t('badges.sucesso.text') },
        atencao: { superficie: t('badges.atencao.surface'), texto: t('badges.atencao.text') },
        critico: { superficie: t('badges.critico.surface'), texto: t('badges.critico.text') },
        info: { superficie: t('badges.info.surface'), texto: t('badges.info.text') },
      },
    },
    impressao: { clausulas: [] },
    projetar(props) {
      return { texto: props.texto, tom: props.tom ?? 'neutro' };
    },
  },

  /* ── 3.5 Callout ────────────────────────────────────────────────────── */
  Callout: {
    versao: '1.0',
    requerMarca: false,
    dependeDe: [],
    slotsMarca: [],
    ficha: {
      finalidade: 'Bloco de destaque (aviso, informação, atenção clínica, nota legal).',
      responsabilidades: ['mapear tipo → aparência única', 'portar conteúdo rico'],
      propriedades: { tipo: `${TIPOS_CALLOUT.join(' | ')} (obrigatório)`, titulo: 'texto (opcional)', conteudo: 'texto/placeholder ou nós (obrigatório)', tipoDado: "'texto' | 'data' | 'moeda' | ... (padrão 'texto') — mesmo domínio de Field.tipoDado; orienta o Formatting quando conteudo é um valor único", enfase: `${ENFASES_CALLOUT.join(' | ')} (padrão 'padrao' — SDP-PO-013 rodada premium 2026-08-13; 'destaque' dá peso tipográfico maior, reservado a totalizadores)` },
      dependencias: ['Placeholder Engine (conteúdo — B5)'],
      tokensUtilizados: ['Callouts', 'Colors', 'Borders', 'Radius', 'Spacing'],
      consumidores: ['PAD', 'Contrato', 'Recibo', 'Ata', 'Proposta'],
      restricoes: ['evita quebra interna (SC-PRT-04)', 'tipos fechados — novo tipo = MINOR do DDS'],
      exemplo: { tipo: 'Callout', props: { tipo: 'atencao', conteudo: 'Este plano deve ser revisado a cada 90 dias.' } },
    },
    aparencia: {
      raio: t('callouts.radius'),
      espacamentoInterno: t('callouts.padding'),
      titulo: { fonte: slotIdentidade('typography.brand.heading', 'typography.family.heading'), tamanho: t('typography.size.body') },
      tipos: {
        info: { superficie: t('callouts.info.surface'), filete: t('callouts.info.filete') },
        atencao: { superficie: t('callouts.atencao.surface'), filete: t('callouts.atencao.filete') },
        critico: { superficie: t('callouts.critico.surface'), filete: t('callouts.critico.filete') },
        nota: { superficie: t('callouts.nota.surface'), filete: t('callouts.nota.filete') },
      },
    },
    impressao: { evitaQuebraInterna: true, clausulas: ['SC-PRT-04'] },
    projetar(props) {
      return { tipo: props.tipo, titulo: props.titulo ?? null, conteudo: props.conteudo, tipoDado: props.tipoDado ?? 'texto', enfase: props.enfase ?? 'padrao' };
    },
  },

  /* ── 4.1 SignatureBlock ─────────────────────────────────────────────── */
  SignatureBlock: {
    versao: '1.0',
    requerMarca: (props) => (props.signatarios ?? []).some((s) => s && s.papel === 'empresa'),
    dependeDe: [],
    slotsMarca: [slotMarca('legalName'), slotMarca('cnpj')],
    ficha: {
      finalidade: 'Bloco de assinaturas.',
      responsabilidades: ['linhas de assinatura com nome/papel/documento/data', "signatário 'empresa' resolvido por slots"],
      propriedades: { signatarios: '{ nome?, papel, documento?, data? } (obrigatório, ≥1)', layoutGrupo: "'empilhado' | 'lado-a-lado' (padrão 'empilhado')", incluirTestemunhas: 'bool (padrão false)' },
      dependencias: ['Brand Layer (signatário empresa)', 'Formatting (datas/documentos — B5)'],
      tokensUtilizados: ['Typography', 'Spacing', 'Borders (linha de assinatura)'],
      consumidores: ['Contrato', 'Ata', 'PAD', 'Recibo'],
      restricoes: ['NUNCA quebra internamente entre páginas (SC-PRT-04)', 'dados da empresa jamais literais'],
      exemplo: { tipo: 'SignatureBlock', props: { signatarios: [{ nome: '{{responsavel.nome}}', papel: 'Contratante' }, { papel: 'empresa' }], layoutGrupo: 'lado-a-lado' } },
    },
    aparencia: {
      linhaAssinatura: { largura: t('border.width.medium'), estilo: t('border.estilo.solida'), cor: t('color.text.primary') },
      nome: { tamanho: t('typography.size.body'), cor: t('color.text.primary') },
      papel: TIPOGRAFIA_ROTULO,
      espacamentoEntreLinhas: t('spacing.rhythm'),
      layouts: ['empilhado', 'lado-a-lado'],
    },
    impressao: { nuncaQuebraInternamente: true, clausulas: ['SC-PRT-04'] },
    projetar(props, { marca }) {
      return {
        layoutGrupo: props.layoutGrupo ?? 'empilhado',
        incluirTestemunhas: props.incluirTestemunhas ?? false,
        signatarios: props.signatarios.map((s) =>
          s.papel === 'empresa'
            ? { nome: marca.legalName, papel: 'empresa', documento: marca.cnpj, data: s.data ?? null, viaSlots: true }
            // SDP-PO-012 (correções do PO — assinaturas premium): `imagem`
            // ({ referencia, proporcao? }) é ADITIVA e passa pela projeção
            // intacta — HTML/Print a renderizam sobre a linha; a porta DOCX
            // a embute em word/media (bytes fornecidos pelo chamador, a
            // porta continua pura/síncrona — mesmo contrato do logotipo).
            : { nome: s.nome ?? null, papel: s.papel ?? null, documento: s.documento ?? null, data: s.data ?? null, imagem: s.imagem ?? null, viaSlots: false },
        ),
      };
    },
  },

  /* ── 4.2 RevisionHistory ────────────────────────────────────────────── */
  RevisionHistory: {
    versao: '1.0',
    requerMarca: false,
    dependeDe: ['Table'],
    slotsMarca: [],
    ficha: {
      finalidade: 'Histórico de revisões de documento controlado.',
      responsabilidades: ['compor Table padronizada (versão, data, autor, descrição) a partir das entradas recebidas por propriedade — componente PURO, nunca busca dados (DDS-0.7A/AR-07)'],
      propriedades: { entradas: 'lista { versao, data, autor, descricao } | placeholder | omissa (a Document API materializa antes do render — 04 §2.8; ERR_HISTORICO_INDISPONIVEL é erro da API, não do componente)', titulo: 'texto (opcional)' },
      dependencias: ['Table'],
      tokensUtilizados: ['Tables (herdada)', 'Typography'],
      consumidores: ['PAD', 'Contrato', 'Ata'],
      restricoes: ['modo automático exige documento materializado', 'nunca dados digitados livres sem origem declarada'],
      exemplo: { tipo: 'RevisionHistory' },
    },
    aparencia: {
      herdaDe: 'Table',
      tabela: APARENCIA_TABELA,
      titulo: { fonte: slotIdentidade('typography.brand.heading', 'typography.family.heading'), tamanho: t('typography.size.subtitle'), cor: t('color.text.primary') },
    },
    impressao: { repeteCabecalhoEmQuebra: true, clausulas: ['SC-PRT-06'] },
    projetar(props) {
      return {
        composicao: 'Table',
        titulo: props.titulo ?? 'Histórico de Revisões',
        colunas: [
          { chave: 'versao', rotulo: 'Versão', tipoDado: 'texto', alinhamento: 'inicio' },
          { chave: 'data', rotulo: 'Data', tipoDado: 'data', alinhamento: 'centro' },
          { chave: 'autor', rotulo: 'Autor', tipoDado: 'texto', alinhamento: 'inicio' },
          { chave: 'descricao', rotulo: 'Descrição', tipoDado: 'texto', alinhamento: 'inicio' },
        ],
        linhas: props.entradas ?? { origem: 'document-api', nota: 'materializada pelo versionamento oficial antes da renderização (04 §2.8)' },
        variante: 'padrao',
      };
    },
  },

  /* ══ DDS v1.1 — Biblioteca Documental Premium (Golden Layout: Ata de ══════
     Reunião v3.0, 2026-07-17). 4 componentes novos, aditivos (SC-VER-02
     MINOR) — decisão registrada em ADR-012 e em
     `DDS2_COMPONENT_GAP_ANALYSIS.md` (por que estes 4 são genuinamente
     novos e os demais nomes do brief são reaproveitamento do catálogo
     já homologado, sem duplicação). ═══════════════════════════════════ */

  /* ── 5.1 MetadataBar ────────────────────────────────────────────────── */
  MetadataBar: {
    versao: '1.0',
    requerMarca: false,
    dependeDe: [],
    slotsMarca: [],
    ficha: {
      finalidade: 'Faixa fixa de identidade do documento (código, versão, categoria, classificação, responsável, emissão) — sempre a primeira peça de conteúdo após o cabeçalho/capa.',
      responsabilidades: ['exibir os campos de metadado do documento em faixa única', 'acento lateral de identidade (mesma gramática visual do Golden Layout)'],
      propriedades: { codigo: 'texto (obrigatório)', versao: 'texto (obrigatório)', categoria: 'texto (opcional)', classificacao: 'texto (opcional)', responsavel: 'texto (opcional)', emissao: 'texto/placeholder de data (opcional)', ultimaRevisao: 'texto/placeholder de data (opcional — extensão além do Golden Layout)', status: 'texto (opcional — extensão além do Golden Layout)' },
      dependencias: ['nenhuma externa'],
      tokensUtilizados: ['Tables (cabeçalho reaproveitado)', 'Typography', 'Borders', 'Colors (identidade via Brand)'],
      consumidores: ['Ata', 'Contrato', 'PAD'],
      restricoes: ['único por documento', 'zero dado literal de empresa (o próprio nome/razão social não é campo deste componente — isso é DocHeader/DocFooter)'],
      exemplo: { tipo: 'MetadataBar', props: { codigo: 'DOC-ADM-001', versao: '3.0', categoria: 'Administrativo', classificacao: 'Uso Interno', responsavel: '{{responsavel.nome}}', emissao: '{{documento.dataEmissao}}' } },
    },
    aparencia: {
      cabecalho: { superficie: t('tables.header.surface'), texto: t('tables.header.text'), tamanho: t('tables.header.typography.size') },
      corpo: { tamanho: t('typography.size.body'), cor: t('color.text.primary') },
      acentoLateral: t('border.brand.accent'),
      espacamento: { antes: t('spacing.block.before'), depois: t('spacing.block.after') },
    },
    impressao: { repetePorPagina: false, evitaQuebraInterna: true, clausulas: ['SC-PRT-04'] },
    projetar(props) {
      return {
        codigo: props.codigo,
        versao: props.versao,
        categoria: props.categoria ?? null,
        classificacao: props.classificacao ?? null,
        responsavel: props.responsavel ?? null,
        emissao: props.emissao ?? null,
        ultimaRevisao: props.ultimaRevisao ?? null,
        status: props.status ?? null,
      };
    },
  },

  /* ── 5.2 ApprovalBlock ──────────────────────────────────────────────── */
  ApprovalBlock: {
    versao: '1.0',
    requerMarca: false,
    dependeDe: [],
    slotsMarca: [],
    ficha: {
      finalidade: 'Estado de aprovação de workflow (pendente/aprovado/rejeitado) por aprovador — distinto de SignatureBlock (que é assinatura física/eletrônica, não estado de workflow).',
      responsabilidades: ['listar aprovadores com papel, status e data', 'mapear status → aparência (mesmos tons semânticos de Badge)'],
      propriedades: { aprovadores: `lista { nome, papel, status: ${STATUS_APROVACAO.join('|')}, data? } (obrigatório, ≥1) ou placeholder de array`, titulo: 'texto (opcional)' },
      dependencias: ['Formatting (datas — B5)'],
      tokensUtilizados: ['Badges (reaproveitados para o status)', 'Typography', 'Spacing', 'Borders'],
      consumidores: ['Ata', 'Contrato', 'PAD'],
      restricoes: ['status é semântico e fechado — novo status = MINOR do DDS', 'não substitui SignatureBlock; documentos que exigem assinatura E aprovação usam os dois componentes'],
      exemplo: { tipo: 'ApprovalBlock', props: { aprovadores: [{ nome: '{{responsavel.nome}}', papel: 'Coordenação', status: 'aprovado', data: '{{documento.dataAprovacao}}' }] } },
    },
    aparencia: {
      tamanho: t('typography.size.body'),
      rotulo: TIPOGRAFIA_ROTULO,
      statusTons: {
        pendente: { superficie: t('badges.neutro.surface'), texto: t('badges.neutro.text') },
        aprovado: { superficie: t('badges.sucesso.surface'), texto: t('badges.sucesso.text') },
        rejeitado: { superficie: t('badges.critico.surface'), texto: t('badges.critico.text') },
      },
      espacamentoEntreLinhas: t('spacing.rhythm'),
    },
    impressao: { evitaQuebraInterna: true, clausulas: ['SC-PRT-04'] },
    projetar(props) {
      return {
        titulo: props.titulo ?? 'Aprovação',
        aprovadores: props.aprovadores.map((a) => ({ nome: a.nome ?? null, papel: a.papel ?? null, status: a.status ?? 'pendente', data: a.data ?? null })),
      };
    },
  },

  /* ── 5.3 Watermark ──────────────────────────────────────────────────── */
  Watermark: {
    versao: '1.0',
    requerMarca: false,
    dependeDe: [],
    slotsMarca: [],
    ficha: {
      finalidade: 'Marca d\'água diagonal de estado do documento (rascunho, cópia, cancelado, confidencial) — nunca decorativa, sempre um estado fechado.',
      responsabilidades: ['declarar visualmente o estado do documento sem interferir na leitura'],
      propriedades: { texto: `${ESTADOS_WATERMARK.join(' | ')} (obrigatório)` },
      dependencias: ['nenhuma'],
      tokensUtilizados: ['Page (opacidade/rotação)', 'Typography', 'Colors'],
      consumidores: ['Ata (opcional)', 'Contrato (obrigatório — minuta não assinada nunca circula sem estado "rascunho" visível)', 'Proposta (opcional)', 'PAD (opcional)', 'Recibo (opcional)'],
      restricoes: ['único por documento', 'estados fechados — novo estado = MINOR do DDS', 'nunca reduz o contraste do conteúdo abaixo do mínimo de leitura'],
      exemplo: { tipo: 'Watermark', props: { texto: 'rascunho' } },
    },
    aparencia: {
      opacidade: t('page.watermark.opacidade'),
      rotacao: t('page.watermark.rotacao'),
      tamanho: t('typography.size.display'),
      tons: {
        rascunho: t('color.state.neutral'),
        copia: t('color.state.neutral'),
        cancelado: t('color.state.critical'),
        confidencial: t('color.state.critical'),
      },
    },
    impressao: { repetePorPagina: true, clausulas: [] },
    projetar(props) {
      return { texto: props.texto };
    },
  },

  /* ── 5.4 ConfidentialityBanner ──────────────────────────────────────── */
  ConfidentialityBanner: {
    versao: '1.0',
    requerMarca: false,
    dependeDe: [],
    slotsMarca: [],
    ficha: {
      finalidade: 'Faixa de destaque para o nível de classificação do documento — dado de saúde do paciente (PAD) exige sinalização forte além do campo "classificação" do MetadataBar; demais documentos usam-na sob demanda.',
      responsabilidades: ['mapear nível de confidencialidade → aparência única'],
      propriedades: { nivel: `${NIVEIS_CONFIDENCIALIDADE.join(' | ')} (obrigatório)` },
      dependencias: ['nenhuma'],
      tokensUtilizados: ['Badges (reaproveitados)', 'Typography', 'Colors'],
      consumidores: ['Ata (opcional)', 'Contrato (opcional)', 'Proposta (opcional)', 'PAD (obrigatório — dado de saúde/LGPD)', 'Recibo (opcional)'],
      restricoes: ['único por documento', 'níveis fechados — novo nível = MINOR do DDS'],
      exemplo: { tipo: 'ConfidentialityBanner', props: { nivel: 'confidencial' } },
    },
    aparencia: {
      tamanho: t('typography.size.caption'),
      niveis: {
        'publico':       { superficie: t('badges.info.surface'), texto: t('badges.info.text') },
        'uso-interno':   { superficie: t('badges.neutro.surface'), texto: t('badges.neutro.text') },
        'confidencial':  { superficie: t('badges.atencao.surface'), texto: t('badges.atencao.text') },
        'restrito':      { superficie: t('badges.critico.surface'), texto: t('badges.critico.text') },
      },
    },
    impressao: { repetePorPagina: false, clausulas: [] },
    projetar(props) {
      return { nivel: props.nivel };
    },
  },
});

export const NOMES_COMPONENTES = Object.freeze(Object.keys(COMPONENTES));

/* ── Operações da Library ───────────────────────────────────────────────── */

/**
 * Projeção semântica ISOLADA de um nó (SC-CMP-05 · CT-05).
 * Pura: nó + CompanyTheme (por parâmetro) → projeção imutável com conteúdo
 * resolvido dos slots de marca e referências de aparência POR NOME de token.
 * Fail-closed: nó inválido ou marca ausente (quando exigida) = erro, nunca
 * projeção parcial. O Render Engine (B6) é o consumidor oficial.
 */
export function projetarComponente(no, contexto = {}) {
  const erros = validarNo(no);
  if (erros.length > 0) {
    throw new SdpError(erros[0].codigo, erros[0].mensagem, { erros, componente: no?.tipo });
  }
  const def = COMPONENTES[no.tipo];
  const props = no.props ?? {};
  const precisaMarca = typeof def.requerMarca === 'function' ? def.requerMarca(props) : def.requerMarca;
  if (precisaMarca && !contexto.marca) {
    throw new SdpError(ERR.BRAND_AUSENTE, `${no.tipo} exige CompanyTheme resolvido — não existe documento sem marca (SC-ARQ-05)`, { componente: no.tipo });
  }
  return congelarProfundo({
    componente: no.tipo,
    versaoComponente: def.versao,
    conteudo: def.projetar(props, contexto),
    aparencia: def.aparencia,
    impressao: def.impressao,
  });
}

/** Coleta os nomes de tokens ({token}) e slots ({slot}) consumidos pela aparência de um componente. */
export function tokensDoComponente(nome) {
  const def = COMPONENTES[nome];
  if (!def) throw new SdpError(ERR.PROP_INVALIDA, `componente desconhecido: "${nome}"`);
  const tokens = new Set();
  const slots = new Set();
  (function coletar(v) {
    if (!v || typeof v !== 'object') return;
    if (typeof v.token === 'string') tokens.add(v.token);
    if (typeof v.slot === 'string') slots.add(v.slot);
    for (const filho of Object.values(v)) coletar(filho);
  })(def.aparencia);
  return { tokens: [...tokens], slots: [...slots] };
}

/** Registro de versões por componente (SC-CMP-06). */
export const VERSOES_COMPONENTES = Object.freeze(
  Object.fromEntries(NOMES_COMPONENTES.map((n) => [n, COMPONENTES[n].versao])),
);

/* Coerência estrutural fail-fast no load: catálogo 1:1 com os nós do B1. */
for (const nome of NOMES_COMPONENTES) {
  if (!(nome in TIPOS_DE_NO)) {
    throw new SdpError(ERR.ARVORE_NO_DESCONHECIDO, `Component Library define "${nome}" sem nó correspondente na árvore semântica (ADR-011)`);
  }
}
for (const nome of Object.keys(TIPOS_DE_NO)) {
  if (!(nome in COMPONENTES)) {
    throw new SdpError(ERR.ARVORE_NO_DESCONHECIDO, `nó "${nome}" sem definição de aparência na Component Library (SC-DS-03)`);
  }
}
