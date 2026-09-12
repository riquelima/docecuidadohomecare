/**
 * documentos-sdp/taxonomia · index.js
 *
 * DOCUMENT TYPE UX (2026-08-26) — fonte ÚNICA de ordem de exibição e rótulo
 * amigável para `sdp_templates.categoria`. Não é fonte de dado (isso
 * continua sendo o Template Registry via `useSdpTemplateRegistry`) — é
 * fonte de APRESENTAÇÃO, consumida por todo seletor de modelo/documento do
 * sistema (`GerarDocumentoModal`, `GerarDocumentoWizard`, `GerarContratoModal`,
 * `ContratoViewModal`, `DocumentStudioPage`).
 *
 * Contexto (ver docs/document-platform/DOCUMENT_TYPE_UX_AUDITORIA_2026-08-26.md):
 * antes deste módulo, a ordem visível em qualquer seletor era a ordem
 * cronológica de `created` das linhas em `sdp_templates` — acidente de
 * seed, nunca uma decisão de produto — e cada componente tinha (ou não
 * tinha) seu próprio vocabulário de rótulo de categoria, dois deles já
 * divergentes entre si (`recibo` era "Financeiro" num componente e "Recibo"
 * noutro).
 *
 * Decisão de design: usar as 6 categorias JÁ existentes em
 * `sdp_templates.categoria` (texto livre por decisão de schema, migration
 * 126 — "taxonomia do Registry × categorias_documento é dúvida em aberto,
 * nenhum domínio fechado imposto aqui") em vez de introduzir uma taxonomia
 * nova que exigiria migração de dado. Dentro de cada categoria, ordena por
 * nome (alfabético, `pt-BR`) — sustentável: um template novo já nasce na
 * posição correta, sem precisar editar uma lista hardcoded de ordem por
 * template a cada publicação.
 *
 * Categorias fora das 6 conhecidas (o campo é texto livre — nada impede
 * uma futura categoria nova) não quebram nada: `rotuloCategoria` devolve o
 * valor bruto como fallback, e `ordenarTemplates`/`agruparTemplatesPorCategoria`
 * posicionam categorias desconhecidas depois de todas as conhecidas (nunca
 * escondem um template, nunca lançam).
 */

/** Ordem oficial das categorias de documento — única lista, usada por todo seletor. */
export const ORDEM_CATEGORIAS = [
  'proposta',
  'contrato',
  'plano_assistencial',
  'recibo',
  'declaracao',
  'outro',
];

/**
 * Rótulo amigável canônico por categoria. Onde os vocabulários locais
 * pré-existentes divergiam (`CATEGORIA_LABEL` em GerarDocumentoWizard.jsx x
 * `CATEGORIAS_SDP` em GerarDocumentoModal.jsx), escolhido o termo mais
 * preciso do ponto de vista de negócio (ver auditoria, seção F).
 */
export const ROTULO_CATEGORIA = {
  proposta: 'Proposta',
  contrato: 'Contrato',
  plano_assistencial: 'Assistencial',
  recibo: 'Financeiro',
  declaracao: 'Declaração',
  outro: 'Outros',
};

const CATEGORIA_DESCONHECIDA_ROTULO = 'Outros';

/** Rótulo amigável para uma categoria. Nunca lança — categoria ausente/desconhecida cai no fallback. */
export function rotuloCategoria(categoria) {
  if (!categoria) return CATEGORIA_DESCONHECIDA_ROTULO;
  return ROTULO_CATEGORIA[categoria] || categoria;
}

/** Posição de uma categoria na ordem oficial. Desconhecidas vão para o fim (depois de todas as conhecidas), nunca para o início. */
function indiceCategoria(categoria) {
  const indice = ORDEM_CATEGORIAS.indexOf(categoria);
  return indice === -1 ? ORDEM_CATEGORIAS.length : indice;
}

/**
 * Ordena uma lista de templates: primeiro por posição da categoria na
 * ordem oficial, depois por nome (alfabético, `pt-BR`, insensível a maiúsc.).
 * Não muta o array recebido.
 */
export function ordenarTemplates(templates) {
  return [...(templates || [])].sort((a, b) => {
    const diferencaCategoria = indiceCategoria(a?.categoria) - indiceCategoria(b?.categoria);
    if (diferencaCategoria !== 0) return diferencaCategoria;
    return String(a?.nome ?? '').localeCompare(String(b?.nome ?? ''), 'pt-BR', { sensitivity: 'base' });
  });
}

/**
 * Agrupa uma lista de templates por categoria, já na ordem oficial (grupos
 * e itens dentro de cada grupo). Formato pensado para alimentar
 * `Select.Group` do design system ou qualquer lista com cabeçalho de seção.
 *
 * @returns {{categoria: string, rotulo: string, itens: object[]}[]}
 */
export function agruparTemplatesPorCategoria(templates) {
  const ordenados = ordenarTemplates(templates);
  const grupos = new Map();
  for (const template of ordenados) {
    const categoria = template?.categoria || 'outro';
    if (!grupos.has(categoria)) grupos.set(categoria, []);
    grupos.get(categoria).push(template);
  }
  return [...grupos.entries()].map(([categoria, itens]) => ({
    categoria,
    rotulo: rotuloCategoria(categoria),
    itens,
  }));
}

/**
 * CORREÇÃO — ORDENAÇÃO ALFABÉTICA DEFINITIVA (2026-09-01): decisão de
 * produto revista — os seletores de modelo/documento (Wizard "Gerar
 * Documento", `GerarDocumentoModal`, `DocumentStudioPage`) não devem mais
 * agrupar nem ordenar por categoria. Cada um deve exibir uma ÚNICA lista
 * PLANA, alfabética por nome, cruzando todas as categorias/origens.
 *
 * `ordenarTemplates`/`agruparTemplatesPorCategoria` (acima) continuam
 * existindo tal como estão — não foram alteradas — para não quebrar
 * nenhum outro consumidor que legitimamente dependa de agrupamento por
 * categoria. Esta função é a fonte separada para "lista de seleção de
 * modelo/documento", que nunca deve considerar `categoria` como critério.
 *
 * Critério de ordenação: (1) `nome`, alfabético `pt-BR`, insensível a
 * maiúsc./minúsc. e a acento (`sensitivity: 'base'`); (2) em caso de
 * empate de nome, `codigo` como desempate determinístico — nunca deixa a
 * ordem final depender da ordem de chegada dos dados. Não muta o array
 * recebido.
 */
export function ordenarModelosDocumentos(templates) {
  return [...(templates || [])].sort((a, b) => {
    const diferencaNome = String(a?.nome ?? '').localeCompare(String(b?.nome ?? ''), 'pt-BR', { sensitivity: 'base' });
    if (diferencaNome !== 0) return diferencaNome;
    return String(a?.codigo ?? '').localeCompare(String(b?.codigo ?? ''), 'pt-BR', { sensitivity: 'base' });
  });
}
