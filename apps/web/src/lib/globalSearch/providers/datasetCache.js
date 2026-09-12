/**
 * datasetCache.js — cache local por Provider, compartilhado (padrão, não
 * instância) por todos os `providers/*.js` da Busca Global.
 *
 * Por que cada Provider cacheia seu próprio dataset em vez de filtrar via
 * `filter: "campo ~ termo"` direto no PocketBase: o operador `~` (LIKE do
 * SQLite) não ignora acentos — "joao" nunca bateria com um registro "João"
 * no banco. Como a Fase 1 exige busca sem acento, a comparação final precisa
 * acontecer em JS (`normalizeSearchText.js`), então cada Provider traz um
 * conjunto de candidatos já limitado (mesmo teto que os outros lookups deste
 * projeto já usam — ex.: `pacientesService.listar()` cobre até 1500
 * registros) e cacheia por um TTL curto — evita refazer a mesma consulta a
 * cada tecla, sem servir dado obsoleto por muito tempo.
 *
 * Isolado num módulo próprio (não duplicado em cada Provider) — muda o TTL
 * num único lugar se necessário.
 */

const DEFAULT_TTL_MS = 30_000;

/**
 * Cria um cache com uma única entrada (o dataset completo do Provider).
 * `loader` só roda quando o cache está vazio ou expirado; chamadas
 * concorrentes durante o carregamento reaproveitam a mesma Promise (evita
 * disparar N requisições iguais quando várias categorias buscam ao mesmo
 * tempo).
 *
 * @param {() => Promise<any[]>} loader
 * @param {number} [ttlMs]
 */
export function createDatasetCache(loader, ttlMs = DEFAULT_TTL_MS) {
  let data = null;
  let loadedAt = 0;
  /** @type {Promise<any[]> | null} */
  let inflight = null;

  const cache = {
    async get() {
      const isFresh = data !== null && (Date.now() - loadedAt) < ttlMs;
      if (isFresh) return data;
      if (inflight) return inflight;

      inflight = loader()
        .then((result) => {
          data = Array.isArray(result) ? result : [];
          loadedAt = Date.now();
          inflight = null;
          return data;
        })
        .catch((err) => {
          inflight = null;
          throw err;
        });

      return inflight;
    },
    /** Uso exclusivo de testes — força o próximo `get()` a recarregar. */
    invalidate() {
      data = null;
      loadedAt = 0;
      inflight = null;
    },
    /**
     * Fase 1.1 — "preload dos providers após login" (requisito de
     * performance): aquece o cache em segundo plano, sem propagar erro (uma
     * falha de preload nunca deve aparecer pro usuário — a busca real,
     * quando o usuário efetivamente digitar algo, tenta de novo via `get()`
     * normalmente). Best-effort, silenciosa.
     */
    async preload() {
      try {
        await cache.get();
      } catch {
        // best-effort — falha de preload não é reportada; get() real (quando
        // o usuário buscar) tenta de novo.
      }
    },
  };

  return cache;
}

export default createDatasetCache;
