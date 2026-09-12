/**
 * providers/createObservableCache.js
 *
 * Fase 4 do Smart Header Center — "Atualização em Tempo Real". Infra
 * mínima, genérica e SEM regra de negócio: transforma qualquer função
 * `async () => dados` já existente (as `buscarXxx()` dos Providers, Fase 2,
 * não alteradas) em algo com cache + notificação de mudança, sem que quem
 * chama `buscarXxx()` precise saber que isso existe — é 100% aditivo.
 *
 * Não sabe nada sobre Smart Header, engines, PocketBase ou domainEvents —
 * é usado PELOS Providers (que decidem quando invalidar/atualizar,
 * inclusive a partir de eventos de domínio, ver CoverageProvider.js), nunca
 * o contrário. Não é exportado pelo barrel público (`providers/index.js`
 * só expõe `providers` e `providerObservables`, nunca este arquivo
 * diretamente) — é detalhe de implementação interno dos Providers.
 *
 * Contrato de cada instância:
 *   invalidate()      — descarta o valor em cache (getSnapshot volta a undefined)
 *   refresh(...args)  — chama fetchFn(...args), atualiza o cache, notifica
 *                        os subscribers e retorna o novo valor
 *   getSnapshot()      — valor em cache (undefined se nunca buscado/invalidado)
 *   subscribe(fn)      — fn(novoValor) chamada a cada refresh() bem-sucedido;
 *                        retorna função de cleanup (mesmo padrão de
 *                        `eventBus.subscribe()`, ver domainEvents/bus.js)
 *
 * Erros do próprio `fetchFn` NÃO são tratados aqui — cada Provider já trata
 * as próprias falhas de IO (RB-008, `try/catch` devolvendo `null`) antes de
 * chegar aqui; este helper só armazena o que `fetchFn` devolver.
 */

export function createObservableCache(fetchFn) {
  let cache;
  let hasCache = false;
  const listeners = new Set();

  function notify() {
    for (const fn of listeners) {
      try {
        fn(cache);
      } catch (e) {
        // Um listener quebrado nunca pode derrubar os demais nem o Provider
        // — mesmo princípio de resiliência do DomainEventBus (bus.js).
        console.warn('[SmartHeader createObservableCache] listener falhou:', e?.message ?? e);
      }
    }
  }

  return {
    invalidate() {
      hasCache = false;
      cache = undefined;
    },

    async refresh(...args) {
      const dados = await fetchFn(...args);
      cache = dados;
      hasCache = true;
      notify();
      return dados;
    },

    getSnapshot() {
      return hasCache ? cache : undefined;
    },

    subscribe(fn) {
      if (typeof fn !== 'function') return () => {};
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };
}

export default createObservableCache;
