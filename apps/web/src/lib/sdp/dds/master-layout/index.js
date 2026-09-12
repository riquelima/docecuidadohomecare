/**
 * SDP · Master Layout — geometria única de página A4 (B6)
 * Especificação congelada: 06_DESIGN_TOKENS.md §2.8 + 12_PRINT_ENGINE.md §2
 * Cláusulas: SC-DS-03, SC-PRT-01..03
 *
 * PRINCÍPIOS DESTA IMPLEMENTAÇÃO
 * 1. Responsabilidade EXCLUSIVA: geometria de página (mancha, áreas de
 *    cabeçalho/rodapé, sangria) — nunca comportamento de paginação real
 *    (quebra, ancoragem, "página N de M"), que é do Print Engine (B7).
 * 2. Único consumidor direto dos tokens da família `Page` (06 §2.8) —
 *    exclusivamente por referência `{ token }`, nunca valor literal (SC-DS-04).
 * 3. `geometriaPagina()` retorna a geometria SIMBÓLICA (referências de token,
 *    não resolvidas) — a resolução para valor final é do Render Engine (B6),
 *    que é quem conhece o CompanyTheme e monta o mapa de tokens da saída.
 * 4. Comportamento de página em renderer não-paginado (HTML contínuo): a
 *    geometria ainda se aplica como moldura visual (margens/formato), mas
 *    ancoragem/repetição por página são comportamentos que o renderer HTML
 *    do B6 IGNORA COM REGISTRO (SC-ARQ-04) — plena aplicação é do B7.
 *
 * FRONTEIRA: módulo interno da SDP — consumo externo somente via
 * Document API (sdp/index.js). Import direto externo = violação SC-ARQ-02 (CT-04).
 */
import { TOKENS_ESTRUTURAIS } from '../design-tokens/index.js';
import { ERR, SdpError } from '../../engine/document-api/error-codes.js';

export const SDP_MODULE = Object.freeze({
  nome: 'Master Layout',
  camada: 'dds',
  especificacao: '06_DESIGN_TOKENS.md §2.8 + 12_PRINT_ENGINE.md §2',
  implementadoEm: 'B6',
  implementado: true,
});

/** Referência a token ESTRUTURAL da família Page (validação fail-fast no load). */
const t = (nome) => {
  if (!(nome in TOKENS_ESTRUTURAIS)) {
    throw new SdpError(ERR.PROP_INVALIDA, `Master Layout referencia token estrutural inexistente: "${nome}"`);
  }
  if (TOKENS_ESTRUTURAIS[nome].familia !== 'Page') {
    throw new SdpError(ERR.PROP_INVALIDA, `Master Layout só referencia tokens da família Page: "${nome}" é da família "${TOKENS_ESTRUTURAIS[nome].familia}"`);
  }
  return Object.freeze({ token: nome });
};

/**
 * Exceção única e documentada: a SUPERFÍCIE da página (`color.surface.page`,
 * família Colors — 06 §2.1 "superfícies: página, bloco, destaque") é
 * geometria-adjacente e consumida aqui como o fundo da moldura da página —
 * mesmo padrão do `tables.header.surface` referenciar `color.*` por nome
 * (06 §1.4, referência entre famílias é permitida e preferida). Continua
 * sendo referência simbólica `{ token }`, nunca valor literal (SC-DS-04).
 */
const tCor = (nome) => {
  if (!(nome in TOKENS_ESTRUTURAIS)) {
    throw new SdpError(ERR.PROP_INVALIDA, `Master Layout referencia token estrutural inexistente: "${nome}"`);
  }
  return Object.freeze({ token: nome });
};

function congelarProfundo(valor) {
  if (valor && typeof valor === 'object' && !Object.isFrozen(valor)) {
    Object.freeze(valor);
    for (const v of Object.values(valor)) congelarProfundo(v);
  }
  return valor;
}

/** Nomes das áreas da página (única geometria — SC-DS-03). */
export const AREAS_PAGINA = Object.freeze(['cabecalho', 'conteudo', 'rodape']);

/**
 * Geometria SIMBÓLICA da página (referências de token, não resolvidas).
 * Fonte única da mancha gráfica consumida pelo Render Engine (B6) e,
 * plenamente, pelo Print Engine (B7 — comportamento de paginação real).
 */
export const GEOMETRIA_PAGINA = congelarProfundo({
  formato: t('page.format'),
  orientacao: t('page.orientation'),
  margens: {
    superior: t('page.margin.top'),
    inferior: t('page.margin.bottom'),
    externa: t('page.margin.outer'),
    interna: t('page.margin.inner'),
  },
  areas: {
    cabecalho: { altura: t('page.area.header') },
    rodape: { altura: t('page.area.footer') },
  },
  sangria: t('page.sangria'),
  fundo: tCor('color.surface.page'),
});

/**
 * Geometria simbólica da página (função de acesso — mesma instância imutável).
 * A resolução para valores finais é do Render Engine, que possui o mapa de
 * tokens da saída (CT-02b).
 */
export function geometriaPagina() {
  return GEOMETRIA_PAGINA;
}

/** Coleta os nomes de tokens ({token}) referenciados pela geometria (insumo do rastreamento CT-02b). */
export function tokensDaGeometria() {
  const tokens = new Set();
  (function coletar(v) {
    if (!v || typeof v !== 'object') return;
    if (typeof v.token === 'string') tokens.add(v.token);
    for (const filho of Object.values(v)) coletar(filho);
  })(GEOMETRIA_PAGINA);
  return [...tokens];
}
