/**
 * SDP CUTOVER FINAL · Etapa 3.1 (2026-07-22) — lookup de CATALOGO por
 * código de template, para o Form Renderer genérico (Document Studio).
 *
 * O Registry persistente (PocketBase real) só grava `placeholders`
 * (lista achatada `{namespace, campo, chave}`, sem `tipo`/`cardinalidade` —
 * ver `manifestoPlaceholders()` em `lib/sdp/platform/template-registry/
 * index.js`). O CATALOGO rico (tipo: texto/data/moeda/cpfCnpj;
 * cardinalidade: escalar/array) só existe no `contexto.js` de cada
 * template, importado hoje pelo `manifesto.js` (`importarCatalogo`) só para
 * validação no momento da publicação — nunca para consumo em runtime pela
 * UI. Esta função reabre esse acesso, de forma pontual e read-only, para o
 * Form Renderer poder escolher o campo certo (data picker, textarea, etc.)
 * em vez de tratar tudo como texto cru.
 *
 * Fail-soft por design: se o código não estiver no manifesto local (ex.:
 * template publicado por outro caminho, sem módulo `contexto.js` local),
 * retorna `null` — o Form Renderer cai de volta para os `placeholders`
 * achatados do próprio Registry (menos rico, mas sempre disponível).
 */
import { MANIFESTO_TEMPLATES } from './manifesto.js';

const cacheCatalogoPorCodigo = new Map();

/**
 * @param {string} codigo
 * @returns {Promise<Array<{namespace: string, campo: string, tipo: string, cardinalidade: string}>|null>}
 */
export async function obterCatalogoPorCodigo(codigo) {
  if (cacheCatalogoPorCodigo.has(codigo)) return cacheCatalogoPorCodigo.get(codigo);

  const item = MANIFESTO_TEMPLATES.find((m) => m.codigo === codigo);
  if (!item?.importarCatalogo) {
    cacheCatalogoPorCodigo.set(codigo, null);
    return null;
  }

  const mod = await item.importarCatalogo();
  const catalogo = Object.freeze(mod.CATALOGO ?? []);
  cacheCatalogoPorCodigo.set(codigo, catalogo);
  return catalogo;
}

/** Só para testes — evita vazamento de cache entre casos. */
export function _limparCachePorCodigoParaTeste() {
  cacheCatalogoPorCodigo.clear();
}
