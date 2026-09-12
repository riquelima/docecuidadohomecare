/**
 * pbClient.js — Wrapper centralizado para queries PocketBase
 * Sprint A0.2 — Padronização de contratos de dados
 *
 * Objetivo: garantir que ListResult (objeto PocketBase com .items, .page, etc.)
 * NUNCA vaze diretamente para Pages ou Components. Toda query passa por aqui
 * e retorna um tipo controlado.
 *
 * Tipos de retorno:
 *   paginado()       → { dados: Record[], paginacao: { page, perPage, totalItems, totalPages } }
 *   listaLimitada()  → Record[]
 *   primeiro()       → Record | null
 *   contar()         → number
 */

import pb from '@/lib/pocketbaseClient';

/**
 * BUG-009 (2026-07-06): resolve filtros parametrizados `{:nome}` + `params`.
 *
 * O SDK do PocketBase NÃO faz essa substituição sozinho dentro de `getList()`
 * — é preciso montar a string final com `pb.filter(raw, params)` (helper
 * oficial do SDK, que também escapa os valores) ANTES de enviar a query.
 * Vários Services (`financeiroService`, `atendimentosService`,
 * `cuidadorasService`, `pacientesService`) já usavam a notação `{:inicio}` +
 * um `params:{...}` ao lado, mas como esse binding nunca era feito, o
 * PocketBase recebia o filtro com os placeholders literais
 * (`data >= {:inicio}`) — sintaxe que ele não consegue interpretar — e
 * respondia 400 "Something went wrong while processing your request."
 * (reproduzido no Dashboard Executivo via `despesas.listarPorPeriodo`).
 *
 * Corrigido em um único lugar (aqui, na camada de DAL compartilhada por todo
 * o projeto) em vez de em cada Service individualmente — nenhuma chamada
 * existente precisa mudar sua sintaxe `filter`/`params`.
 */
function resolverOpcoes(options) {
  if (options?.filter && typeof options.filter === 'string' && options.filter.includes('{:') && options.params) {
    const { params, ...resto } = options;
    return { ...resto, filter: pb.filter(options.filter, params) };
  }
  return options;
}

/**
 * Query paginada — para tabelas com paginação UI.
 * Substitui getList() + acesso a .items/.totalPages na camada de Page.
 *
 * @param {string} collection
 * @param {number} page
 * @param {number} perPage
 * @param {object} options — filter, sort, expand, $autoCancel, etc.
 * @returns {{ dados: object[], paginacao: { page, perPage, totalItems, totalPages } }}
 */
export async function paginado(collection, page, perPage, options = {}) {
  // TEMPORÁRIO — INVESTIGAÇÃO (2026-07-13): rastreio do desaparecimento
  // intermitente de registros em telas com useDataTableController (relatado
  // 2x na aba Modelos). Ativar com localStorage.setItem('debug_tabelas','1')
  // no console do navegador ANTES de reproduzir; desativar com
  // localStorage.removeItem('debug_tabelas'). Remover este bloco e o de
  // catch logo abaixo assim que a causa raiz for confirmada. FIM TEMPORÁRIO (ver abaixo)
  const DEBUG = typeof window !== 'undefined' && window.localStorage?.getItem('debug_tabelas') === '1';
  const resolved = resolverOpcoes(options);
  if (DEBUG) {
    console.group(`[DEBUG_TABELAS] paginado("${collection}")`);
    console.log('request → ' + JSON.stringify({ page, perPage, filter: resolved.filter, sort: resolved.sort, expand: resolved.expand }));
  }
  try {
    const result = await pb.collection(collection).getList(page, perPage, resolved);
    if (DEBUG) {
      console.log('response ← ' + JSON.stringify({
        totalItems: result.totalItems,
        totalPages: result.totalPages,
        itemsLength: result.items?.length,
        ids: result.items?.map(i => i.id),
      }));
      console.groupEnd();
    }
    return {
      dados: result.items,
      paginacao: {
        page: result.page,
        perPage: result.perPage,
        totalItems: result.totalItems,
        totalPages: result.totalPages,
      },
    };
  } catch (err) {
    if (DEBUG) {
      console.error('EXCEÇÃO no paginado() —', { collection, status: err?.status, message: err?.message, data: err?.data, err });
      console.groupEnd();
    }
    throw err;
  }
  // FIM TEMPORÁRIO
}

/**
 * Lista limitada — para lookups internos, sem paginação UI.
 * Substitui getList(1, N, opts).then(r => r.items).
 *
 * @param {string} collection
 * @param {number} limite — número máximo de registros a retornar
 * @param {object} options — filter, sort, expand, $autoCancel, etc.
 * @returns {object[]}
 */
export async function listaLimitada(collection, limite, options = {}) {
  const result = await pb.collection(collection).getList(1, limite, resolverOpcoes(options));
  return result.items;
}

/**
 * Primeiro registro que satisfaz o filtro.
 * Substitui getList(1, 1, opts).then(r => r.items[0] ?? null).
 *
 * @param {string} collection
 * @param {object} options — filter, sort, expand, $autoCancel, etc.
 * @returns {object | null}
 */
export async function primeiro(collection, options = {}) {
  const result = await pb.collection(collection).getList(1, 1, resolverOpcoes(options));
  return result.items[0] ?? null;
}

/**
 * Contagem de registros que satisfazem o filtro.
 * Substitui getList(1, 1, opts).then(r => r.totalItems).
 *
 * @param {string} collection
 * @param {object} options — filter, $autoCancel, etc.
 * @returns {number}
 */
export async function contar(collection, options = {}) {
  const result = await pb.collection(collection).getList(1, 1, resolverOpcoes(options));
  return result.totalItems;
}
