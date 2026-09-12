/**
 * dashboardCache/memoryProvider.js — TASK-DASH-002
 * Consolidação Definitiva da Plataforma Oficial de Dashboards.
 *
 * Implementação ATUAL (única existente) do contrato de cache do Dashboard:
 * cache em memória de processo (Map), com TTL por chave. Implementa
 * exatamente o contrato definido em `provider.js`.
 *
 * IMPORTANTE: nenhum consumidor deve importar este arquivo diretamente.
 * Todo consumidor (ex.: dashboardService.js) deve importar exclusivamente
 * `./provider.js` (ou o barrel `./index.js`). Isso é o que permite, no
 * futuro, substituir esta implementação por `redisProvider.js` sem alterar
 * nenhum consumidor — basta trocar o import dentro de `provider.js`.
 */

const _store = new Map();

/** @returns {any|null} valor em cache, ou null se ausente/expirado */
function get(chave) {
  const entrada = _store.get(chave);
  if (!entrada) return null;
  if (Date.now() - entrada.criadoEm > entrada.ttlMs) {
    _store.delete(chave);
    return null;
  }
  return entrada.valor;
}

/** Grava um valor em cache com TTL próprio (ms). */
function set(chave, valor, ttlMs) {
  _store.set(chave, { valor, criadoEm: Date.now(), ttlMs });
}

/** Remove uma única chave do cache. */
function del(chave) {
  _store.delete(chave);
}

/** Limpa todo o cache (ex.: após ação que altera dados oficiais). */
function clear() {
  _store.clear();
}

export const memoryProvider = { get, set, del, clear };
export default memoryProvider;
