/**
 * configurationEngine/providers/MemoryCacheProvider.js
 *
 * Cache em memória de processo (Map) com TTL por chave.
 * Implementa o contrato do CacheManager para o Configuration Engine.
 *
 * Segue o mesmo padrão de dashboardCache/memoryProvider.js.
 *
 * CONTRATO:
 *   get(key: string): any | null
 *   set(key: string, value: any, ttlMs: number): void
 *   del(key: string): void
 *   clear(): void
 *   has(key: string): boolean
 *
 * IMPORTANTE: não importar diretamente nos consumers.
 * Usar exclusivamente via CacheManager.
 *
 * Escopo: por sessão de browser (não persiste entre refreshes de página).
 * TTL padrão sugerido: 5 minutos (300_000 ms) para dados de preferências.
 */

const _store = new Map();

/** Retorna valor em cache, ou null se ausente/expirado. */
function get(key) {
  const entry = _store.get(key);
  if (!entry) return null;
  if (Date.now() - entry.createdAt > entry.ttlMs) {
    _store.delete(key);
    return null;
  }
  return entry.value;
}

/** Grava valor em cache com TTL próprio (ms). */
function set(key, value, ttlMs) {
  _store.set(key, { value, createdAt: Date.now(), ttlMs });
}

/** Remove uma chave do cache. */
function del(key) {
  _store.delete(key);
}

/** Limpa todo o cache de memória. */
function clear() {
  _store.clear();
}

/** Verifica se a chave existe e está válida (não expirada). */
function has(key) {
  return get(key) !== null;
}

/** Retorna todas as chaves ativas (não expiradas). Útil para debug/diagnóstico. */
function keys() {
  const now = Date.now();
  const active = [];
  for (const [k, entry] of _store.entries()) {
    if (now - entry.createdAt <= entry.ttlMs) active.push(k);
  }
  return active;
}

export const MemoryCacheProvider = { get, set, del, clear, has, keys };
export default MemoryCacheProvider;
