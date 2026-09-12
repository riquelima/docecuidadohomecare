/**
 * Document Studio · Projeção bidirecional Árvore Semântica ↔ TipTap (B12)
 * Especificação: DDS1_IMPLEMENTATION_PLAN.md §2-B12 · ADR-004 (TipTap como
 * consumidor) · ADR-011 (árvore como fonte da verdade) · 08_RENDER_ENGINE.md §5.
 *
 * Ciclo (ADR-004): árvore → projeção de edição (mapeamento nó↔nó) → edição
 * → conversão de volta → validação estrutural → persistência DA ÁRVORE.
 * O TipTap NUNCA é fonte da verdade nem formato de persistência — a projeção
 * produzida aqui é descartável, exatamente como qualquer saída do Render
 * Engine (08 §1), e nunca é gravada por si (CT-07).
 *
 * Mapeamento nó↔nó (ADR-004): dos 15 tipos da Component Library, 4 têm
 * CORRESPONDÊNCIA DE EDIÇÃO real no editor — Section/Paragraph/ListBlock/
 * FieldGroup (justamente os que compõem texto/estrutura livre em todos os 5
 * sentinelas). Os 11 restantes (DocHeader, DocFooter, Cover, Divider,
 * PageBreak, Field, Table, Badge, Callout, SignatureBlock, RevisionHistory)
 * viram BLOCOS ATÔMICOS não editáveis (ADR-004: "nós sem correspondência de
 * edição aparecem como blocos atômicos") — decisão deliberada, não uma
 * limitação: são justamente os nós com restrição normativa de "zero
 * conteúdo literal de empresa" (DocHeader/DocFooter/SignatureBlock, 05 §2.1/
 * 2.2/4.1) ou com dados tipados sensíveis a corrupção por edição livre
 * (Table/Field com tipoDado, Badge/Callout com domínio fechado) — manter
 * esses nós como payload opaco elimina estruturalmente qualquer risco de
 * edição livre destruir a semântica ou reintroduzir dado literal de marca,
 * o mesmo espírito do incidente mig 119 (ver `document-studio.test.js`).
 *
 * Cada bloco atômico carrega `{ sdpTipo, sdpProps }` — o `props` do nó
 * ORIGINAL, verbatim (clone JSON) — o que torna a conversão de volta
 * TRIVIALMENTE sem perda para esses 11 tipos. Os 4 tipos editáveis separam
 * apenas a fração que vira conteúdo editável (texto de Paragraph, itens de
 * ListBlock) do restante das propriedades (que permanece em `attrs`,
 * também verbatim) — nenhuma propriedade é descartada em nenhum dos casos.
 *
 * FRONTEIRA (CT-04 · SC-ARQ-02): este módulo consome EXCLUSIVAMENTE a
 * fachada pública da SDP (`@/lib/sdp`) — nenhum import de
 * `@/lib/sdp/{engine,dds,platform}/*`. Zero acesso a collection (SC-ARQ-08).
 * Zero renderer próprio (SC-ARQ-04) — este módulo não projeta HTML/PDF, só
 * converte estrutura de dados.
 */
import { TIPOS_DE_NO, validar, ERR, SdpError, congelarProfundo } from '@/lib/sdp';

/** Os 4 tipos com projeção de edição real (ADR-004) — os demais são atômicos. */
export const TIPOS_EDITAVEIS = Object.freeze(['Section', 'Paragraph', 'ListBlock', 'FieldGroup']);

/** Complemento automático a partir do catálogo oficial de nós (`TIPOS_DE_NO`, via fachada) — nunca lista hardcoded duplicada. */
export const TIPOS_ATOMICOS = Object.freeze(
  Object.keys(TIPOS_DE_NO).filter((tipo) => !TIPOS_EDITAVEIS.includes(tipo)).sort(),
);

/** Nome do tipo TipTap correspondente a cada tipo SDP editável. */
const TIPO_TIPTAP_DE_SDP = Object.freeze({
  Section: 'sdpSection',
  Paragraph: 'sdpParagraph',
  ListBlock: 'sdpList',
  FieldGroup: 'sdpFieldGroup',
});
/** Inverso — nome do tipo SDP a partir do tipo TipTap (só os 4 editáveis; atômicos usam `attrs.sdpTipo`). */
const TIPO_SDP_DE_TIPTAP = Object.freeze(
  Object.fromEntries(Object.entries(TIPO_TIPTAP_DE_SDP).map(([sdp, tt]) => [tt, sdp])),
);

/** Clone JSON-safe (mesma técnica de serialização canônica usada pela SDP — `tree.js`). `undefined` retorna `undefined` (nunca vira `null`). */
function clone(valor) {
  return valor === undefined ? undefined : JSON.parse(JSON.stringify(valor));
}

function falhaProjecao(codigo, mensagem, contexto) {
  throw new SdpError(codigo, mensagem, contexto);
}

/* ═══════════════════════ ListBlock — itens (recursivo, até 3 níveis) ═════ */

function itemParaNoTipTap(item) {
  if (item && typeof item === 'object' && Array.isArray(item.itens)) {
    const { itens, ...restoDoItem } = item;
    return {
      type: 'sdpListItem',
      attrs: { aninhado: true, extras: clone(restoDoItem) },
      content: [{ type: 'sdpList', attrs: {}, content: itens.map(itemParaNoTipTap) }],
    };
  }
  return {
    type: 'sdpListItem',
    attrs: { aninhado: false },
    content: [{ type: 'paragraph', content: [{ type: 'text', text: String(item) }] }],
  };
}

function noTipTapParaItem(noItem) {
  if (noItem?.attrs?.aninhado) {
    const listaFilha = (noItem.content ?? [])[0];
    return { ...clone(noItem.attrs.extras ?? {}), itens: (listaFilha?.content ?? []).map(noTipTapParaItem) };
  }
  const paragrafo = (noItem?.content ?? [])[0];
  return (paragrafo?.content ?? []).map((t) => t.text ?? '').join('');
}

/* ═══════════════════════ nó SDP → nó TipTap ══════════════════════════════ */

/** Converte UM nó da árvore semântica no nó de projeção TipTap correspondente. */
export function noParaProjecao(no) {
  if (!no || typeof no.tipo !== 'string') {
    falhaProjecao(ERR.ARVORE_NO_DESCONHECIDO, 'noParaProjecao: nó inválido (esperado { tipo, props, filhos? })', { no });
  }

  if (TIPOS_EDITAVEIS.includes(no.tipo)) {
    switch (no.tipo) {
      case 'Section':
        return {
          type: TIPO_TIPTAP_DE_SDP.Section,
          attrs: clone(no.props ?? {}),
          content: (no.filhos ?? []).map(noParaProjecao),
        };
      case 'FieldGroup':
        return {
          type: TIPO_TIPTAP_DE_SDP.FieldGroup,
          attrs: clone(no.props ?? {}),
          content: (no.filhos ?? []).map(noParaProjecao),
        };
      case 'Paragraph': {
        const { conteudo, ...attrs } = no.props ?? {};
        return {
          type: TIPO_TIPTAP_DE_SDP.Paragraph,
          attrs: clone(attrs),
          content: [{ type: 'text', text: conteudo ?? '' }],
        };
      }
      case 'ListBlock': {
        const { itens, ...attrs } = no.props ?? {};
        return {
          type: TIPO_TIPTAP_DE_SDP.ListBlock,
          attrs: clone(attrs),
          content: (itens ?? []).map(itemParaNoTipTap),
        };
      }
      default:
        // inalcançável — TIPOS_EDITAVEIS é fechado aos 4 casos acima.
        falhaProjecao(ERR.ARVORE_NO_DESCONHECIDO, `tipo editável sem conversor implementado: ${no.tipo}`, { tipo: no.tipo });
    }
  }

  // Bloco atômico (ADR-004) — payload verbatim, zero perda por construção.
  return { type: 'sdpAtomicBlock', attrs: { sdpTipo: no.tipo, sdpProps: clone(no.props ?? {}) } };
}

/** Converte a árvore semântica completa (`{ tipo: 'Document', meta, filhos }`) num documento de projeção TipTap (`{ type: 'doc', ... }`). */
export function arvoreParaProjecao(arvore) {
  if (!arvore || arvore.tipo !== 'Document' || !Array.isArray(arvore.filhos)) {
    falhaProjecao(ERR.ARVORE_INVALIDA, 'arvoreParaProjecao exige uma árvore semântica raiz { tipo: "Document", filhos: [...] }', { arvore });
  }
  return Object.freeze({
    type: 'doc',
    attrs: { meta: clone(arvore.meta ?? null) },
    content: arvore.filhos.map(noParaProjecao),
  });
}

/* ═══════════════════════ nó TipTap → nó SDP ══════════════════════════════ */

function noDaProjecaoParaNo(noProjecao) {
  const tipoSdp = TIPO_SDP_DE_TIPTAP[noProjecao?.type];
  if (tipoSdp) {
    switch (tipoSdp) {
      case 'Section':
        return { tipo: 'Section', props: clone(noProjecao.attrs ?? {}), filhos: (noProjecao.content ?? []).map(noDaProjecaoParaNo) };
      case 'FieldGroup':
        return { tipo: 'FieldGroup', props: clone(noProjecao.attrs ?? {}), filhos: (noProjecao.content ?? []).map(noDaProjecaoParaNo) };
      case 'Paragraph': {
        const texto = (noProjecao.content ?? []).map((t) => t.text ?? '').join('');
        return { tipo: 'Paragraph', props: { ...clone(noProjecao.attrs ?? {}), conteudo: texto } };
      }
      case 'ListBlock': {
        const itens = (noProjecao.content ?? []).map(noTipTapParaItem);
        return { tipo: 'ListBlock', props: { ...clone(noProjecao.attrs ?? {}), itens } };
      }
      default:
        falhaProjecao(ERR.ARVORE_NO_DESCONHECIDO, `tipo editável sem conversor reverso implementado: ${tipoSdp}`, { tipo: tipoSdp });
    }
  }

  if (noProjecao?.type === 'sdpAtomicBlock') {
    const { sdpTipo, sdpProps } = noProjecao.attrs ?? {};
    if (typeof sdpTipo !== 'string') {
      falhaProjecao(ERR.ARVORE_NO_DESCONHECIDO, 'bloco atômico da projeção sem "sdpTipo" — projeção corrompida ou adulterada fora do editor', { noProjecao });
    }
    const propsClonadas = clone(sdpProps ?? {});
    // Fidelidade exata ao nó ORIGINAL (04 §2.9: `PageBreak` literal não tem
    // chave `props`) — nós sem nenhuma propriedade voltam sem a chave
    // `props`, em vez de introduzir `props: {}` onde a árvore de origem não
    // tinha nenhuma (os builders/templates da SDP nunca produzem `props: {}`
    // explícito — só omitem a chave, ex.: builder.js `PageBreak()` retorna
    // `{ tipo: 'PageBreak' }`).
    if (Object.keys(propsClonadas).length === 0) return { tipo: sdpTipo };
    return { tipo: sdpTipo, props: propsClonadas };
  }

  falhaProjecao(ERR.ARVORE_NO_DESCONHECIDO, `nó de projeção com tipo desconhecido para a SDP: "${noProjecao?.type}" — persistência recusada (fail-closed)`, { tipo: noProjecao?.type });
}

/**
 * Converte um documento de projeção TipTap de volta na árvore semântica —
 * e VALIDA estruturalmente antes de retornar (fail-closed, ADR-004: "edição
 * → conversão de volta → validação estrutural → persistência da árvore").
 * Nunca retorna árvore parcial/inválida; quem chama recebe exceção
 * (`ERR_ARVORE_INVALIDA` com o relatório de erros em `contexto.erros`).
 */
export function projecaoParaArvore(projecao) {
  if (!projecao || projecao.type !== 'doc' || !Array.isArray(projecao.content)) {
    falhaProjecao(ERR.ARVORE_INVALIDA, 'projecaoParaArvore exige um documento de projeção TipTap raiz { type: "doc", content: [...] }', { projecao });
  }
  const arvore = {
    tipo: 'Document',
    meta: clone(projecao.attrs?.meta ?? null),
    filhos: projecao.content.map(noDaProjecaoParaNo),
  };
  const resultado = validar(arvore);
  if (!resultado.valida) {
    falhaProjecao(
      ERR.ARVORE_INVALIDA,
      'árvore reconstruída a partir da projeção do Studio é estruturalmente inválida — edição rejeitada, persistência recusada (fail-closed, ADR-004)',
      { erros: resultado.erros },
    );
  }
  return congelarProfundo(arvore);
}
