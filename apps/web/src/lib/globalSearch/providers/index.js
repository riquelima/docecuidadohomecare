/**
 * providers/index.js — ponto único de registro dos Search Providers da Busca
 * Global (Fase 1) no `SearchProviderRegistry`.
 *
 * Importar este módulo (uma vez, no boot da árvore de busca — ver
 * `hooks/useGlobalSearch.js`) é o suficiente para popular o Registry. Nenhum
 * outro arquivo precisa conhecer a lista de Providers.
 *
 * Ordem de registro = ordem de exibição das categorias no painel de
 * resultados (`GlobalSearchResultsPanel.jsx` preserva a ordem dos grupos
 * devolvidos pelo Engine).
 */
import { registerSearchProvider, getAllowedSearchProviders } from '../SearchProviderRegistry';
import PatientsProvider from './PatientsProvider';
import ProfessionalsProvider from './ProfessionalsProvider';
import SchedulesProvider from './SchedulesProvider';
import FinancialProvider from './FinancialProvider';
import ContractsProvider from './ContractsProvider';
import DocumentsProvider from './DocumentsProvider';
import PagesProvider from './PagesProvider';
// Fase 1.1 — dois novos Providers (Comandos Rápidos e Configurações),
// registrados exatamente pelo mesmo mecanismo dos 7 da Fase 1 — nenhuma
// mudança na arquitetura Engine → Registry → Providers, só mais 2 entradas.
import CommandsProvider from './CommandsProvider';
import SettingsProvider from './SettingsProvider';

let registered = false;

/**
 * Registra todos os Providers (Fase 1 + Fase 1.1). Idempotente — chamadas
 * repetidas (ex.: HMR em dev, múltiplos componentes montando
 * `useGlobalSearch`) não duplicam entradas no Registry.
 */
export function registerDefaultSearchProviders() {
  if (registered) return;
  [
    PatientsProvider,
    ProfessionalsProvider,
    SchedulesProvider,
    FinancialProvider,
    ContractsProvider,
    DocumentsProvider,
    PagesProvider,
    CommandsProvider,
    SettingsProvider,
  ].forEach(registerSearchProvider);
  registered = true;
}

/**
 * Fase 1.1 — "preload dos providers após login" (requisito de performance).
 * Aquece em segundo plano o cache de dataset de cada Provider permitido
 * pro `role` atual (só os que implementam `preload()` — os Providers
 * estáticos, como Comandos/Páginas/Configurações, não têm dataset remoto
 * pra aquecer). Best-effort: nunca lança, nunca bloqueia a UI — é chamado
 * de um `useEffect` sem `await` (ver hooks/useGlobalSearch.js).
 *
 * @param {string} role
 */
export function preloadSearchProviders(role) {
  registerDefaultSearchProviders();
  getAllowedSearchProviders(role).forEach((provider) => {
    if (typeof provider.preload === 'function') {
      provider.preload();
    }
  });
}

export default registerDefaultSearchProviders;
