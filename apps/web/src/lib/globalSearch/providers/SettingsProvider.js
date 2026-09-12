/**
 * SettingsProvider.js — Busca Global, categoria "Configurações" (Fase 1.1 →
 * Fase 2 → HOTFIX ranking).
 *
 * BUSCA GLOBAL — FASE 2: a lista de 10 itens da Fase 1.1 foi substituída
 * pelas sub-rotas oficiais de `lib/routeTree.js` (`getSubRoutes()`) — a
 * mesma fonte de verdade agora usada por `PagesProvider.js`. Isso resolve
 * duas inconsistências que a lista manual anterior tinha:
 *
 *   1. "Sistema" (a aba citada no relatório de homologação que motivou a
 *      Fase 2) nunca esteve na lista da Fase 1.1 — ela cobria só 10 rótulos
 *      escolhidos à mão, sem correspondência 1:1 com as 8 abas reais de
 *      `ABAS_ADMIN` (`ConfiguracoesPage.jsx`). Agora as 8 abas reais (com
 *      seus `id`s exatos) é que definem os itens desta categoria.
 *   2. Cada item agora navega para `/configuracoes?aba=<id>` — a aba certa
 *      abre direto (ver suporte aditivo a `?aba=` em `ConfiguracoesPage.jsx`).
 *
 * HOTFIX (ranking) — troca de `bestFieldScore` por `rankMatch` (hierarquia
 * estrita de 5 tiers). Ver `rankMatch.js` e `HOTFIX_RANKING_RELATORIO.md`
 * para o motivo (a busca "sistema" tinha 4 resultados válidos concorrendo
 * sem hierarquia previsível entre título/alias/keyword).
 *
 * CONSOLIDAÇÃO-002 (2026-08-03): até esta sprint, "Usuários" (`/usuarios`) E
 * "Backup / Restauração" (`/backup`) também existiam como PÁGINA própria
 * (categoria "Páginas", `PagesProvider.js`/`ROUTE_TREE`), duplicando o
 * resultado que já vinha desta categoria "Configurações" — exatamente a
 * duplicidade que a Busca revelou e que o PO decidiu eliminar na raiz
 * (arquitetura, não só na UI). Os dois nós de topo foram removidos de
 * `ROUTE_TREE` (ver `routeTree.js`); `/usuarios` e `/backup` agora só
 * aparecem na Busca Global UMA vez cada, como os resultados
 * "Configurações › Usuários" e "Configurações › Backup / Restauração"
 * (esta categoria, este Provider).
 *
 * RBAC: sub-rotas não têm URL/rota própria — herdam o RBAC da rota PAI
 * (`podeAcessar(role, subRota.parentPath)`), a mesma regra de acesso que já
 * protege `/configuracoes` inteira (`ROUTE_ROLES['/configuracoes'] =
 * ['admin']`, `lib/roles.js`). Nenhuma permissão nova, nenhuma alteração de
 * RBAC.
 *
 * BUSCA GLOBAL — FASE FINAL (2026-08-03): `getSubRoutes()` passou a achatar
 * TAMBÉM as sub-rotas de outras páginas (Dashboard, Reabilitação, Escala,
 * Configuração Financeira, Histórico — ver `routeTree.js`), não só as 8
 * abas de `/configuracoes`. Este Provider continua exclusivo da categoria
 * "Configurações" — filtra por `parentPath === '/configuracoes'` para não
 * badgear como "Configuração" uma seção que na verdade é parte de uma
 * página comum (ex.: "Dashboard Executivo" não é uma configuração). As
 * demais sub-rotas (fora de `/configuracoes`) são indexadas por
 * `PagesProvider.js`, sob a categoria "Página" — a mesma da página-mãe.
 */
import { getSubRoutes } from '@/lib/routeTree';
import { podeAcessar } from '@/lib/roles';
import { rankMatch } from '../rankMatch';

/** Achata as sub-rotas da Árvore Oficial de Rotas uma única vez (estático) — só as de /configuracoes (ver nota acima). */
const SUB_ROTAS = getSubRoutes().filter((sub) => sub.parentPath === '/configuracoes');

export const SettingsProvider = {
  id: 'configuracoes',
  label: 'Configurações',
  icon: 'Settings',

  async search(normalizedQuery, { role, limit = 10 } = {}) {
    return SUB_ROTAS
      .filter((item) => podeAcessar(role, item.parentPath))
      .map((item) => ({
        item,
        ...rankMatch(normalizedQuery, {
          title: item.title,
          aliases: item.aliases,
          breadcrumb: item.breadcrumb,
          keywords: item.keywords,
        }),
      }))
      .filter((entry) => entry.tier > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map(({ item, score }) => ({
        id: item.route,
        type: 'configuracoes',
        title: item.title,
        subtitle: item.breadcrumb.join(' › '),
        route: item.route,
        icon: item.icon,
        score,
      }));
  },
};

export default SettingsProvider;
