/**
 * SearchProviderRegistry.js — Busca Global (Ctrl+K), Fase 1.
 *
 * Registro central e único ponto de acesso aos Search Providers. Implementa
 * a arquitetura pedida na especificação:
 *
 *   GlobalSearchEngine → SearchProviderRegistry → PatientsProvider,
 *   ProfessionalsProvider, SchedulesProvider, FinancialProvider,
 *   ContractsProvider, DocumentsProvider, PagesProvider
 *
 * Regras estruturais (não negociáveis, ver README da Fase 1):
 *   - Nenhum Provider conhece outro — cada um só lê seu próprio Service/dado.
 *   - O Engine nunca acessa coleções diretamente — sempre via um Provider
 *     obtido deste Registry.
 *   - `register()` é idempotente por `id` (um `import` duplicado, ex. em
 *     testes que reimportam `providers/index.js`, nunca duplica entradas).
 *
 * Preparado para expansão futura (Fase 2 — Comandos Rápidos, Histórico,
 * Favoritos, Busca Inteligente): basta um novo módulo em `providers/` +
 * `register(novoProvider)` em `providers/index.js`. Nenhuma mudança aqui.
 */

/** @type {Map<string, object>} id -> provider */
const providers = new Map();

/**
 * Contrato esperado de um Search Provider (duck-typed — sem TypeScript neste
 * projeto). Providers concretos vivem em `./providers/*.js`.
 *
 * @typedef {object} SearchProvider
 * @property {string} id — identificador único e estável (ex.: 'pacientes')
 * @property {string} label — rótulo da categoria exibido no painel de resultados
 * @property {string} icon — nome do ícone lucide-react (mesma convenção de menuConfig.js)
 * @property {(role: string) => boolean} [isAllowed] — RBAC: omitido = sempre permitido
 * @property {(normalizedQuery: string, ctx: { role: string, limit: number, rawQuery: string }) => Promise<Array<object>>} search
 */

/**
 * Registra um Provider. Idempotente — registrar o mesmo `id` de novo apenas
 * substitui a entrada anterior (não duplica, não lança).
 *
 * @param {SearchProvider} provider
 */
export function registerSearchProvider(provider) {
  if (!provider || typeof provider.id !== 'string' || !provider.id) {
    throw new Error('registerSearchProvider: provider inválido — precisa de um `id` string.');
  }
  if (typeof provider.search !== 'function') {
    throw new Error(`registerSearchProvider("${provider.id}"): precisa implementar search().`);
  }
  providers.set(provider.id, provider);
}

/** Remove um Provider do Registry (uso principal: isolamento em testes). */
export function unregisterSearchProvider(id) {
  providers.delete(id);
}

/** Limpa todo o Registry (uso exclusivo de testes). */
export function clearSearchProviders() {
  providers.clear();
}

/** @returns {SearchProvider[]} todos os Providers registrados, ordem de registro */
export function getSearchProviders() {
  return [...providers.values()];
}

/** @returns {SearchProvider | undefined} */
export function getSearchProvider(id) {
  return providers.get(id);
}

/**
 * Providers visíveis para um role — já filtrados por RBAC (`isAllowed`).
 * Provider sem `isAllowed` é tratado como público a qualquer usuário
 * autenticado (mesma convenção de `podeAcessar()` em lib/roles.js: rota não
 * mapeada = acessível).
 *
 * @param {string} role
 * @returns {SearchProvider[]}
 */
export function getAllowedSearchProviders(role) {
  return getSearchProviders().filter((provider) => (
    typeof provider.isAllowed !== 'function' || provider.isAllowed(role)
  ));
}
