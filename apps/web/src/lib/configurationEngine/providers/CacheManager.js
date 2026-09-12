/**
 * configurationEngine/providers/CacheManager.js
 *
 * Orquestra o cache em 3 níveis para o Configuration Engine:
 *
 *   Nível 1 — Memory (MemoryCacheProvider)
 *     Rápido, volátil, por sessão.
 *     TTL: 5 minutos por padrão.
 *
 *   Nível 2 — Local (LocalCacheProvider)
 *     localStorage com TTL embutido.
 *     Persiste entre refreshes.
 *     TTL: 30 minutos por padrão.
 *
 *   Nível 3 — PocketBase (fonte de verdade)
 *     Acessado pelos services (preferencesService, settingsService).
 *     NÃO gerenciado pelo CacheManager — ele apenas coordena
 *     os dois níveis locais.
 *
 * Fluxo de leitura (get):
 *   1. Memória hit → retorna imediatamente.
 *   2. Memória miss → tenta Local.
 *      2a. Local hit → promove para Memória → retorna.
 *      2b. Local miss → retorna null (caller busca no PocketBase).
 *
 * Fluxo de escrita (set):
 *   Escreve nos dois níveis simultaneamente com seus respectivos TTLs.
 *
 * Fluxo de invalidação (del / clear):
 *   Invalida nos dois níveis.
 *
 * REGRA: nenhum componente React importa este arquivo diretamente.
 *   Todo acesso é via configurationEngine.js (getCached, setCached, clearCache).
 */

import { MemoryCacheProvider } from './MemoryCacheProvider.js';
import { LocalCacheProvider }  from './LocalCacheProvider.js';

// TTLs padrão
const TTL_MEMORY_MS = 5  * 60 * 1000; //  5 minutos
const TTL_LOCAL_MS  = 30 * 60 * 1000; // 30 minutos

/**
 * Lê o cache nos dois níveis.
 * Retorna o valor se encontrado e válido, ou null.
 *
 * @param {string} key
 * @returns {any|null}
 */
function get(key) {
  // Nível 1: memória
  const fromMemory = MemoryCacheProvider.get(key);
  if (fromMemory !== null) return fromMemory;

  // Nível 2: localStorage
  const fromLocal = LocalCacheProvider.get(key);
  if (fromLocal !== null) {
    // Promove para memória (warm-up)
    MemoryCacheProvider.set(key, fromLocal, TTL_MEMORY_MS);
    return fromLocal;
  }

  return null;
}

/**
 * Escreve nos dois níveis com TTLs independentes.
 *
 * @param {string} key
 * @param {any}    value
 * @param {object} [options]
 * @param {number} [options.memoryTtlMs]  — padrão: TTL_MEMORY_MS (5 min)
 * @param {number} [options.localTtlMs]   — padrão: TTL_LOCAL_MS (30 min)
 */
function set(key, value, options = {}) {
  const memoryTtl = options.memoryTtlMs ?? TTL_MEMORY_MS;
  const localTtl  = options.localTtlMs  ?? TTL_LOCAL_MS;

  MemoryCacheProvider.set(key, value, memoryTtl);
  LocalCacheProvider.set(key, value, localTtl);
}

/**
 * Invalida uma chave em ambos os níveis.
 * Chamar antes de buscar dados frescos do PocketBase.
 *
 * @param {string} key
 */
function del(key) {
  MemoryCacheProvider.del(key);
  LocalCacheProvider.del(key);
}

/**
 * Limpa todos os dados de cache do Configuration Engine em ambos os níveis.
 * Não toca em dados de outros módulos no localStorage (prefixo isolado).
 */
function clear() {
  MemoryCacheProvider.clear();
  LocalCacheProvider.clear();
}

/**
 * Verifica se a chave existe em qualquer nível de cache.
 *
 * @param {string} key
 * @returns {boolean}
 */
function has(key) {
  return MemoryCacheProvider.has(key) || LocalCacheProvider.has(key);
}

/**
 * Diagnóstico: retorna informações sobre o estado do cache.
 * Útil para debugging — não expor na UI de produção.
 */
function inspect() {
  return {
    memoryKeys: MemoryCacheProvider.keys?.() ?? [],
    ttls: { memory: TTL_MEMORY_MS, local: TTL_LOCAL_MS },
  };
}

export const CacheManager = { get, set, del, clear, has, inspect };
export default CacheManager;
