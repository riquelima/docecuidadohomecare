/**
 * SDP · Placeholder Engine — sintaxe e resolução de caminhos (10 §3 Etapa 1)
 * Sintaxe preservada do legado (10 §1): `{{namespace.campo}}`, arrays
 * `{{ns.lista}}`, índices `{{ns.lista.0.campo}}` (notação de ponto — a mesma
 * validada estruturalmente no B1: `engine/validation/index.js`,
 * RE_PLACEHOLDER_BEM_FORMADO). Puro: nenhum acesso a coleção — opera
 * exclusivamente sobre o `contexto` já montado e entregue pelo chamador
 * (10 §4.1 — Pureza).
 */

/** Placeholder BEM FORMADO — mesma regra do B1 (validation/index.js). */
export const RE_PLACEHOLDER_BEM_FORMADO = /^\{\{\s*[a-zA-Z_]\w*(?:\.\w+)+\s*\}\}$/;

/** Ocorrências de placeholder dentro de um texto maior (uso com matchAll). */
export const RE_PLACEHOLDER_OCORRENCIA = /\{\{\s*([a-zA-Z_]\w*(?:\.\w+)+)\s*\}\}/g;

/** true se a string INTEIRA é um único placeholder — ex.: Table.linhas, Field.valor (04 §2.4/§2.5). */
export function ehPlaceholderPuro(texto) {
  return typeof texto === 'string' && RE_PLACEHOLDER_BEM_FORMADO.test(texto.trim());
}

/** true se a string contém ao menos um placeholder, puro ou embutido em texto ("composto"). */
export function contemPlaceholder(texto) {
  if (typeof texto !== 'string') return false;
  return new RegExp(RE_PLACEHOLDER_OCORRENCIA.source).test(texto);
}

/** Extrai o caminho ("ns.campo...") de um placeholder puro; `null` se a string não for um placeholder puro. */
export function extrairCaminhoPuro(texto) {
  if (!ehPlaceholderPuro(texto)) return null;
  return texto.trim().slice(2, -2).trim();
}

/**
 * Navega o `contexto` pelo caminho pontilhado. Suporta índice numérico quando
 * o nó corrente é array (10 §3 — "{{ns.lista.0.campo}}"). Nunca lança:
 * caminho não encontrado é `resolvido: false` (ausência não é erro na
 * Resolução — 10 §3 Etapa 1).
 */
export function resolverCaminho(contexto, caminho) {
  const segmentos = String(caminho).split('.');
  let atual = contexto;
  for (const seg of segmentos) {
    if (atual === undefined || atual === null) return { resolvido: false, valor: undefined };
    if (Array.isArray(atual)) {
      if (!/^\d+$/.test(seg)) return { resolvido: false, valor: undefined };
      atual = atual[Number(seg)];
    } else if (typeof atual === 'object') {
      if (!(seg in atual)) return { resolvido: false, valor: undefined };
      atual = atual[seg];
    } else {
      return { resolvido: false, valor: undefined };
    }
  }
  return { resolvido: atual !== undefined, valor: atual };
}

/** Namespace (primeiro segmento) de um caminho — base da checagem de catálogo (10 §2). */
export function namespaceDoCaminho(caminho) {
  return String(caminho).split('.')[0];
}

/**
 * Chave de catálogo de um caminho: os DOIS primeiros segmentos ("namespace.campo"
 * — 10 §2). Segmentos adicionais (índice + subcampo de item de array, ex.:
 * "proposta.itens.0.descricao") não exigem entrada própria no catálogo — a
 * forma dos itens de um array vem dinamicamente do contexto (10 §2: catálogo
 * registra o campo array, não a forma de cada item).
 */
export function chaveCatalogo(caminho) {
  const [ns, campo] = String(caminho).split('.');
  return campo !== undefined ? `${ns}.${campo}` : ns;
}
