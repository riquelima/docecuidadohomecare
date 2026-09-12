/**
 * PagesProvider.js — Busca Global, categoria "Páginas" (Fase 1 → Fase 2 →
 * HOTFIX ranking).
 *
 * BUSCA GLOBAL — FASE 2: passou a ler de `lib/routeTree.js` (a Árvore
 * Oficial de Rotas — espelha `App.jsx`), não mais de `MENU_GROUPS`
 * (`lib/menuConfig.js`, uma seleção curada para a Sidebar). Isso é o que
 * corrige o gap relatado na homologação ("Configurações → Sistema" e outras
 * páginas de nível 2/3/4 não apareciam na busca): `MENU_GROUPS` nunca teve
 * `/usuarios`, `/backup` ou `/biblioteca-componentes` (rotas reais, só sem
 * item de menu) — `ROUTE_TREE` tem todas as rotas reais do sistema. Ver
 * `lib/routeTree.js` para o racional completo e o que foi deliberadamente
 * excluído (redirects, rota dinâmica de paciente, `/login`).
 *
 * HOTFIX (ranking) — troca de `bestFieldScore` (pesos livres) por
 * `rankMatch` (hierarquia estrita de 5 tiers: título exato > título início >
 * alias > breadcrumb > keyword). Motivo: a busca "sistema" batia tanto no
 * título de uma sub-rota de Configurações quanto na keyword do nó de nível
 * superior `/configuracoes` ("Configurações") e no título de `/saude-sistema`
 * ("Saúde do Sistema") — com pesos livres, a ordem entre esses 3 resultados
 * dependia de como os pesos combinavam, não de uma hierarquia previsível. Ver
 * `rankMatch.js` e `HOTFIX_RANKING_RELATORIO.md`.
 *
 * `podeAcessar()` (lib/roles.js) continua sendo o MESMO guard de RBAC que
 * `RoleGuard` usa em App.jsx para proteger cada `<Route>` — nenhuma mudança
 * de RBAC nesta sprint, só a fonte da lista de páginas e o critério de
 * ranking.
 *
 * Sem RBAC próprio (`isAllowed`) no nível do Provider — o filtro é por
 * página individual dentro de `search()`, já que cada rota tem sua própria
 * lista de roles (não um módulo único como as outras categorias).
 *
 * BUSCA GLOBAL — FASE FINAL (2026-08-03): além dos 32 nós de topo
 * (`getTopLevelRoutes()`), este Provider passa a indexar também as
 * sub-rotas (`getSubRoutes()`) que NÃO pertencem a `/configuracoes` — seções
 * internas de páginas comuns que ganharam deep-link (`?aba=`) nesta sprint:
 * Dashboard (3 layouts), Reabilitação (2 abas), Escala (4 views),
 * Configuração Financeira (3 seções) e Histórico (2 abas). Continuam com
 * `type: 'paginas'` (badge "Página", igual à página-mãe) — as sub-rotas de
 * `/configuracoes` continuam exclusivas de `SettingsProvider.js` (badge
 * "Configuração"), ver nota lá. RBAC herdado da rota PAI
 * (`podeAcessar(role, sub.parentPath)`), mesmo mecanismo já usado por
 * `SettingsProvider.js` — nenhuma alteração de RBAC.
 */
import { getTopLevelRoutes, getSubRoutes } from '@/lib/routeTree';
import { podeAcessar } from '@/lib/roles';
import { rankMatch } from '../rankMatch';

/** Achata a Árvore Oficial de Rotas uma única vez (array estático — nunca muda em runtime). */
const PAGINAS = getTopLevelRoutes();

/** Sub-rotas fora de /configuracoes (ver nota acima) — essas, sim, são categoria "Página". */
const SUB_PAGINAS = getSubRoutes().filter((sub) => sub.parentPath !== '/configuracoes');

export const PagesProvider = {
  id: 'paginas',
  label: 'Páginas',
  icon: 'Compass',

  async search(normalizedQuery, { role, limit = 10 } = {}) {
    const paginasRankeadas = PAGINAS
      .filter((pagina) => podeAcessar(role, pagina.path))
      .map((pagina) => ({
        resultado: {
          id: pagina.path,
          type: 'paginas',
          title: pagina.title,
          // "Cada resultado deverá informar claramente: Título, Breadcrumb
          // completo, Módulo" (BUSCA GLOBAL — FASE 2) — o painel de resultados
          // (`GlobalSearchResultsPanel.jsx`) só tem um campo secundário de
          // texto (`subtitle`); reaproveitá-lo com o breadcrumb oficial
          // completo (em vez de recalcular um breadcrumb próprio — requisito
          // "nunca reconstruir breadcrumb manualmente") satisfaz o requisito
          // sem exigir nenhuma mudança de layout no painel.
          subtitle: pagina.breadcrumb.join(' › '),
          route: pagina.path,
          icon: pagina.icon,
        },
        ...rankMatch(normalizedQuery, {
          title: pagina.title,
          aliases: pagina.aliases,
          breadcrumb: pagina.breadcrumb,
          // `grupoLabel` (ex.: "Financeiro") entra como keyword — mesmo
          // peso relativo que já tinha antes desta hotfix (nunca disputava
          // posição com título/alias, só ampliava recall).
          keywords: [...(pagina.keywords || []), pagina.grupoLabel],
        }),
      }));

    // BUSCA GLOBAL — FASE FINAL: mesma mecânica de ranking, aditiva — ver
    // SUB_PAGINAS acima.
    const subPaginasRankeadas = SUB_PAGINAS
      .filter((sub) => podeAcessar(role, sub.parentPath))
      .map((sub) => ({
        resultado: {
          id: sub.route,
          type: 'paginas',
          title: sub.title,
          subtitle: sub.breadcrumb.join(' › '),
          route: sub.route,
          icon: sub.icon,
        },
        ...rankMatch(normalizedQuery, {
          title: sub.title,
          aliases: sub.aliases,
          breadcrumb: sub.breadcrumb,
          keywords: sub.keywords,
        }),
      }));

    return [...paginasRankeadas, ...subPaginasRankeadas]
      .filter((entry) => entry.tier > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map(({ resultado, score }) => ({ ...resultado, score }));
  },
};

export default PagesProvider;
