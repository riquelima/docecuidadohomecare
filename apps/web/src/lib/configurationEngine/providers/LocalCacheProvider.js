/**
 * configurationEngine/providers/LocalCacheProvider.js
 *
 * Cache em localStorage com TTL embutido no payload.
 * Persiste entre refreshes de página (diferente do MemoryCacheProvider).
 *
 * REGRA DE OURO: localStorage é APENAS cache temporário.
 *   Nunca é fonte oficial de preferências.
 *   A fonte oficial é sempre o PocketBase (user_preferences).
 *
 * CONTRATO:
 *   get(key: string): any | null
 *   set(key: string, value: any, ttlMs: number): void
 *   del(key: string): void
 *   clear(): void             — limpa APENAS chaves com prefixo ce_pref_
 *   has(key: string): boolean
 *
 * Prefixo: 'ce_pref_' para isolar entradas do Configuration Engine
 * de outros dados do localStorage (temas legados dc_*, etc.).
 *
 * Não importar diretamente — usar via CacheManager.
 */

const PREFIX = 'ce_pref_';

function _fullKey(key) {
  return key.startsWith(PREFIX) ? key : `${PREFIX}${key}`;
}

/** Retorna valor em cache, ou null se ausente/expirado/corrompido. */
function get(key) {
  try {
    const raw = localStorage.getItem(_fullKey(key));
    if (!raw) return null;
    const entry = JSON.parse(raw);
    if (!entry || !entry.createdAt || !entry.ttlMs) return null;
    if (Date.now() - entry.createdAt > entry.ttlMs) {
      localStorage.removeItem(_fullKey(key));
      return null;
    }
    return entry.value;
  } catch {
    return null;
  }
}

/** Grava valor com TTL embutido (ms). Silencia erros de quota. */
function set(key, value, ttlMs) {
  try {
    localStorage.setItem(_fullKey(key), JSON.stringify({
      value,
      createdAt: Date.now(),
      ttlMs,
    }));
  } catch {
    // localStorage cheio ou indisponível (ex.: modo privado restrito)
    // Não propaga erro — o CacheManager fará fallback para PocketBase
  }
}

/** Remove uma chave. */
function del(key) {
  try {
    localStorage.removeItem(_fullKey(key));
  } catch { /* noop */ }
}

/** Limpa todas as chaves com prefixo 'ce_pref_'. Não toca em outras chaves. */
function clear() {
  try {
    const toRemove = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(PREFIX)) toRemove.push(k);
    }
    toRemove.forEach(k => localStorage.removeItem(k));
  } catch { /* noop */ }
}

/** Verifica se a chave existe e está válida (não expirada). */
function has(key) {
  return get(key) !== null;
}

export const LocalCacheProvider = { get, set, del, clear, has };
export default LocalCacheProvider;
