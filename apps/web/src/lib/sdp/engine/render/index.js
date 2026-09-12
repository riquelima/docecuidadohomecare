/**
 * SDP · Render Engine — projeção árvore × Component Library × Master Layout ×
 * tokens × CompanyTheme (B6)
 * Especificação congelada: 08_RENDER_ENGINE.md · Cláusulas: SC-ARQ-03..06,
 * SC-DS-01..04, ADR-004/005/011.
 *
 * PRINCÍPIOS DESTA IMPLEMENTAÇÃO
 * 1. Único ponto onde árvore semântica (já RESOLVIDA pelo Placeholder Engine
 *    — B5), Component Library (B4), Master Layout (B6) e CompanyTheme (B3)
 *    se encontram para produzir uma projeção resolvida (08 §1).
 * 2. Núcleo AGNÓSTICO AO RENDERER (SC-ARQ-04 · CT-12): esta camada nunca
 *    conhece tecnologia de marcação/documento de saída — produz `DocumentoRenderizavel`, uma
 *    estrutura tecnologicamente neutra (nomes de token + valores resolvidos).
 *    A tradução para marcação concreta é exclusiva dos renderers plugáveis
 *    em `engine/render/renderers/*` (primeira porta: HTML, B6).
 * 3. Toda saída é RASTREÁVEL ao mapa de tokens (CT-02b): nenhum valor visual
 *    chega ao renderer sem nome de token/slot de origem.
 * 4. Fail-closed (SC-ARQ-05): sem CompanyTheme → ERR_BRAND_AUSENTE. Slot de
 *    identidade sem valor E sem fallback estrutural declarado na própria
 *    referência (06 §2.2) → ERR_BRAND_SLOT_AUSENTE — decisão registrada no
 *    B6 (gate herdado do risco residual #1 do B4_HOMOLOGACAO.md): nunca cor
 *    de marca inventada, nunca render parcial.
 * 5. Nenhuma projeção é armazenada como fonte (ADR-011/CT-07): esta função é
 *    pura — mesma árvore + mesmo CompanyTheme + mesmo DDS → mesma saída
 *    (determinismo — base da suíte-sentinela, SC-GLD-02). Não há timestamp
 *    nem valor não-determinístico nesta camada; materialização/emissão com
 *    metadados de auditoria é do B8/B9 (gate G-AR08).
 * 6. Numeração hierárquica de `Section` é calculada aqui (declarado pela
 *    Component Library como `calculadaPor: 'render-engine'`): contagem por
 *    profundidade real de aninhamento, reiniciada a cada nível de irmãos.
 *
 * FRONTEIRA: módulo interno da SDP — consumo externo somente via
 * Document API (SC-ARQ-02 · CT-04). Import direto externo é violação (CT-04).
 */
import { TOKENS_ESTRUTURAIS, SLOTS_IDENTIDADE } from '../../dds/design-tokens/index.js';
import { projetarComponente } from '../../dds/component-library/index.js';
import { GEOMETRIA_PAGINA } from '../../dds/master-layout/index.js';
import { DDS_VERSION } from '../../version.js';
import { ERR, SdpError } from '../document-api/error-codes.js';

export const SDP_MODULE = Object.freeze({
  nome: 'Render Engine',
  camada: 'engine',
  especificacao: '08_RENDER_ENGINE.md',
  implementadoEm: 'B6',
  implementado: true,
});

/**
 * Mapa slot de identidade → acessor no CompanyTheme (07 §2 · 06 §2.1-2.2).
 * Único lugar da SDP que interpreta o SHAPE dos campos opcionais de
 * aparência do CompanyTheme (`colors`, `typography`) — decisão de
 * implementação registrada no B6 (gate herdado do B3/B4): `organization_settings`
 * hoje não possui estes campos; a Brand Layer de produção já repassa `null`
 * de forma transparente e inalterada (`colors: registro.brand_colors ?? null`).
 * Este módulo apenas define o CONTRATO DE FORMATO esperado quando os dados
 * existirem — nenhuma alteração em Brand Layer, organization_settings ou
 * dado de produção (isso é decisão de implantação para o gate do B10).
 *
 * Shape esperado quando presente:
 *   CompanyTheme.colors     = { primary, primaryDark?, primarySoft?, secondary, secondaryDark?, secondarySoft?, accent, accentSoft? }
 *   CompanyTheme.typography = { heading?, body? }
 */
const ACESSOR_SLOT_MARCA = Object.freeze({
  'color.brand.primary':        (m) => m.colors?.primary,
  'color.brand.primary.dark':   (m) => m.colors?.primaryDark,
  'color.brand.primary.soft':   (m) => m.colors?.primarySoft,
  'color.brand.secondary':      (m) => m.colors?.secondary,
  'color.brand.secondary.dark': (m) => m.colors?.secondaryDark,
  'color.brand.secondary.soft': (m) => m.colors?.secondarySoft,
  'color.brand.accent':         (m) => m.colors?.accent,
  'color.brand.accent.soft':    (m) => m.colors?.accentSoft,
  'typography.brand.heading':   (m) => m.typography?.heading,
  'typography.brand.body':      (m) => m.typography?.body,
});

/* Coerência fail-fast no load: acessores 1:1 com os slots declarados no B2. */
for (const nome of Object.keys(SLOTS_IDENTIDADE)) {
  if (!(nome in ACESSOR_SLOT_MARCA)) {
    throw new SdpError(ERR.RENDER_TOKEN_DESCONHECIDO, `Render Engine sem acessor de marca para slot de identidade "${nome}" (06 §2.1-2.2)`);
  }
}
for (const nome of Object.keys(ACESSOR_SLOT_MARCA)) {
  if (!(nome in SLOTS_IDENTIDADE)) {
    throw new SdpError(ERR.RENDER_TOKEN_DESCONHECIDO, `Render Engine referencia slot de identidade inexistente no B2: "${nome}"`);
  }
}

function congelarProfundo(valor) {
  if (valor && typeof valor === 'object' && !Object.isFrozen(valor)) {
    Object.freeze(valor);
    for (const v of Object.values(valor)) congelarProfundo(v);
  }
  return valor;
}

/* ═══════════════ Resolução de tokens/slots (08 §3 itens 3-4) ═══════════════
 * Um resolvedor por chamada de `projetarDocumento` (nunca memo entre
 * chamadas — o CompanyTheme varia por render). Acumula em `mapaTokens` cada
 * token/slot efetivamente USADO pela árvore, com o valor final resolvido —
 * este mapa é a base da rastreabilidade exigida pelo CT-02(b). */
function criarResolvedor(marca) {
  const mapaTokens = new Map();

  function resolverToken(nome, visitados = new Set()) {
    if (mapaTokens.has(nome)) return mapaTokens.get(nome);
    if (visitados.has(nome)) {
      throw new SdpError(ERR.RENDER_TOKEN_DESCONHECIDO, `referência circular em token estrutural "${nome}"`);
    }
    visitados.add(nome);
    const def = TOKENS_ESTRUTURAIS[nome];
    if (!def) throw new SdpError(ERR.RENDER_TOKEN_DESCONHECIDO, `token estrutural desconhecido: "${nome}"`);

    let valor;
    if (def.valor !== undefined) {
      valor = def.valor;
    } else if (def.ref) {
      valor = resolverToken(def.ref, visitados);
    } else if (def.slot) {
      // Token estrutural cuja cor É um slot de marca (ex.: tables.header.surface
      // → slot color.brand.primary — 06 §1.4/§2.11). Sem fallback embutido
      // aqui (nenhuma referência de fallback declarada nesta forma do token —
      // mesma regra fail-closed dos slots sem fallback em `aparencia`).
      valor = resolverSlot(def.slot);
    } else if (def.composto) {
      valor = {};
      for (const [chave, v] of Object.entries(def.composto)) {
        valor[chave] = 'ref' in v ? resolverToken(v.ref, new Set(visitados)) : resolverSlot(v.slot);
      }
    } else {
      throw new SdpError(ERR.RENDER_TOKEN_DESCONHECIDO, `token "${nome}" sem valor, ref, slot ou composto`);
    }
    mapaTokens.set(nome, valor);
    return valor;
  }

  function resolverSlot(nome, fallbackToken) {
    if (mapaTokens.has(nome)) return mapaTokens.get(nome);
    if (!(nome in ACESSOR_SLOT_MARCA)) {
      throw new SdpError(ERR.RENDER_TOKEN_DESCONHECIDO, `slot de identidade desconhecido: "${nome}"`);
    }
    const bruto = ACESSOR_SLOT_MARCA[nome](marca);
    let valor;
    if (bruto !== undefined && bruto !== null && bruto !== '') {
      valor = bruto;
    } else if (fallbackToken) {
      // Fallback ESTRUTURAL declarado na própria referência (06 §2.2) — só
      // typography.brand.* o possui; brand color nunca tem fallback (SC-ARQ-05).
      valor = resolverToken(fallbackToken);
    } else {
      throw new SdpError(
        ERR.BRAND_SLOT_AUSENTE,
        `slot de marca "${nome}" sem valor no CompanyTheme e sem fallback estrutural (06 §2.2) — CompanyTheme incompleto para este render`,
        { slot: nome },
      );
    }
    mapaTokens.set(nome, valor);
    return valor;
  }

  /** Resolve uma referência simbólica `{ token }` | `{ slot, fallback? }` | valor literal semântico (passa intocado). */
  function resolverReferencia(ref) {
    if (ref && typeof ref === 'object' && !Array.isArray(ref)) {
      if ('token' in ref) return resolverToken(ref.token);
      if ('slot' in ref) return resolverSlot(ref.slot, ref.fallback?.token);
    }
    return ref;
  }

  /**
   * Resolve profundamente uma árvore de aparência (Component Library/Master
   * Layout). Toda folha `{token}`/`{slot}` vira `{ valor, origem }` — o
   * renderer usa `origem` (nome do token/slot) para construir a saída
   * rastreável (ex.: CSS custom property no renderer HTML), nunca o `valor`
   * bruto isolado sem o nome de origem (CT-02b).
   */
  function resolverAparencia(no) {
    if (no && typeof no === 'object' && !Array.isArray(no) && ('token' in no || 'slot' in no)) {
      return Object.freeze({ valor: resolverReferencia(no), origem: no.token ?? no.slot });
    }
    if (Array.isArray(no)) return Object.freeze(no.map(resolverAparencia));
    if (no && typeof no === 'object') {
      const resolvido = {};
      for (const [k, v] of Object.entries(no)) resolvido[k] = resolverAparencia(v);
      return Object.freeze(resolvido);
    }
    return no;
  }

  return { resolverAparencia, mapaTokens };
}

/* ═══════════════ Numeração hierárquica + projeção por nó (08 §3 item 5) ═══ */

function resolverNo(no, resolvedor, marca, numero, prefixoFilhos) {
  const projecao = projetarComponente(no, { marca });
  const estilo = resolvedor.resolverAparencia(projecao.aparencia);
  let conteudo = no.tipo === 'Section'
    ? { ...projecao.conteudo, numero }
    : projecao.conteudo;
  // PONTE B5→B6 (divergência registrada em B6_HOMOLOGACAO.md — ADR-006):
  // `renderizar()` do Placeholder Engine (B5) grava `celulasFormatadas` em
  // `props` de Table/RevisionHistory (dados já formatados por tipoDado —
  // 10 §3 Etapa 4), mas o `projetar()` da Component Library (B4, congelado)
  // não o repassa em `conteudo` — sua ficha (05 §3.3/§4.2) é anterior ao B5.
  // O Render Engine, como consumidor de ambos, faz a ponte aqui SEM alterar
  // B4 nem B5 (blocos já homologados). Recomenda-se ao B4/B5 futuro (MINOR)
  // incorporar `celulasFormatadas` diretamente em `projetar()`.
  if (no.props?.celulasFormatadas !== undefined) {
    conteudo = { ...conteudo, celulasFormatadas: no.props.celulasFormatadas };
  }
  const filhos = Array.isArray(no.filhos) ? resolverNos(no.filhos, resolvedor, marca, prefixoFilhos) : undefined;
  return congelarProfundo({
    tipo: no.tipo,
    versaoComponente: projecao.versaoComponente,
    conteudo,
    estilo,
    impressao: projecao.impressao,
    ...(filhos ? { filhos } : {}),
  });
}

/** Numera as `Section` de uma lista de irmãos (contagem reinicia a cada nível — 05 §2.3). */
function resolverNos(nos, resolvedor, marca, prefixoNumeracao) {
  let contadorSection = 0;
  return (nos ?? []).map((no) => {
    let numero = null;
    let prefixoFilhos = prefixoNumeracao;
    if (no.tipo === 'Section') {
      contadorSection += 1;
      const caminho = [...prefixoNumeracao, contadorSection];
      numero = (no.props?.numerada ?? true) ? caminho.join('.') : null;
      prefixoFilhos = caminho;
    }
    return resolverNo(no, resolvedor, marca, numero, prefixoFilhos);
  });
}

/* ═══════════════ Contrato DocumentoRenderizavel (04 §2.10 · 08 §4) ═══════════
 * árvore validada e resolvida + tokens resolvidos + CompanyTheme + versão DDS
 * + registro de renderização (versões DDS/template/marca — insumo CT-02b). */

/**
 * Projeta uma árvore JÁ RESOLVIDA (saída do Placeholder Engine — B5) em um
 * `DocumentoRenderizavel` tecnologicamente neutro. Fail-closed: árvore
 * malformada, marca ausente, ou slot de identidade sem valor/fallback
 * abortam ANTES de produzir qualquer saída parcial.
 */
export function projetarDocumento(arvoreResolvida, contexto = {}) {
  const { marca, template = null, categoria = null } = contexto;

  if (!arvoreResolvida || arvoreResolvida.tipo !== 'Document' || !Array.isArray(arvoreResolvida.filhos)) {
    throw new SdpError(ERR.RENDER_ARVORE_INVALIDA, 'projetarDocumento exige uma árvore semântica resolvida ({ tipo: "Document", filhos: [...] })');
  }
  if (!marca) {
    throw new SdpError(ERR.BRAND_AUSENTE, 'Render Engine exige CompanyTheme resolvido — não existe documento sem marca (SC-ARQ-05)');
  }

  const resolvedor = criarResolvedor(marca);
  const geometria = resolvedor.resolverAparencia(GEOMETRIA_PAGINA);
  const nos = resolverNos(arvoreResolvida.filhos, resolvedor, marca, []);

  const mapaTokensResolvidos = {};
  for (const nome of [...resolvedor.mapaTokens.keys()].sort()) {
    mapaTokensResolvidos[nome] = resolvedor.mapaTokens.get(nome);
  }

  return congelarProfundo({
    versaoDDS: DDS_VERSION,
    // Registro de renderização (08 §3 item 7): versões DDS/template/marca —
    // rastreabilidade sem timestamp (determinismo byte a byte, SC-GLD-02).
    // Artefato de emissão com metadados de auditoria (quando/quem) é do B8/B9.
    registro: {
      versaoDDS: DDS_VERSION,
      template: {
        nome: template ?? arvoreResolvida.meta?.template ?? null,
        categoria: categoria ?? arvoreResolvida.meta?.categoria ?? null,
        versaoDDSNaArvore: arvoreResolvida.meta?.versaoDDS ?? null,
      },
      marca: { origem: marca.origem ?? null },
    },
    marca,
    geometria,
    mapaTokensResolvidos,
    nos,
  });
}

/** Nomes de tokens/slots efetivamente usados por um DocumentoRenderizavel (insumo direto do CT-02b). */
export function tokensUsados(documentoRenderizavel) {
  return Object.keys(documentoRenderizavel.mapaTokensResolvidos);
}
