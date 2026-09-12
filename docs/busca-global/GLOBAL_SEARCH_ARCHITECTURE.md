# Arquitetura da Busca Global (Ctrl+K)

> Atualizado na sprint **BUSCA GLOBAL — FASE 2** (03/08/2026). Documento novo — não existia uma arquitetura da Busca Global registrada em `docs/architecture/` antes desta sprint (as Fases 1 e 1.1 documentaram decisões só em comentário de código, nos próprios arquivos de `apps/web/src/lib/globalSearch/`).

## 1. Visão geral

A Busca Global (`Ctrl+K`) é orquestrada por `GlobalSearchEngine.js`, que consulta um `SearchProviderRegistry` de Providers independentes — cada categoria de resultado (Pacientes, Profissionais, Escalas, Financeiro, Contratos, Documentos, **Páginas**, Comandos, **Configurações**) é um Provider isolado, sem conhecimento uns dos outros. O Engine nunca acessa dado nenhum diretamente — sempre via um Provider.

```
GlobalSearchEngine → SearchProviderRegistry → { PatientsProvider, ProfessionalsProvider,
 SchedulesProvider, FinancialProvider, ContractsProvider, DocumentsProvider,
 PagesProvider, CommandsProvider, SettingsProvider }
```

## 2. Diagnóstico da Fase 2 (causa raiz do gap reportado)

A homologação encontrou que pesquisar "Sistema" (aba dentro de `/configuracoes`) não retornava nenhum resultado, e o mesmo valia para diversas páginas de nível 2/3. Investigação:

- `PagesProvider.js` (categoria "Páginas") lia de `MENU_GROUPS` (`lib/menuConfig.js`) — uma **seleção curada** de itens para a Sidebar, não a lista completa de rotas do sistema. Rotas reais sem entrada de menu (`/usuarios`, `/backup`, `/biblioteca-componentes`) nunca apareciam na busca, mesmo sendo páginas existentes e acessíveis.
- `ConfiguracoesPage.jsx` organiza 8 seções internas (`ABAS_ADMIN`: Usuários, **Sistema**, Perfis, Módulos, Auditoria, Backup/Restauração, Motor de Escalas, Personalizar) inteiramente em `useState` — sem nenhum endereço de URL. Nenhuma dessas seções tinha, antes desta sprint, uma rota própria para apontar — "Sistema" não podia aparecer em lugar nenhum da busca, porque não existia destino navegável para ele.
- `SettingsProvider.js` (Fase 1.1) já havia tentado cobrir parte disso com uma lista de 10 itens escolhidos à mão, mas nunca incluiu "Sistema" e, por decisão própria da Fase 1.1 (documentada em comentário), apontava tudo para `/configuracoes` sem contexto de aba — limitação que essa mesma Fase 1.1 já registrou como "recomendação de Fase 2".

## 3. Nova fonte de verdade: a Árvore Oficial de Rotas

`apps/web/src/lib/routeTree.js` — `ROUTE_TREE` — é a nova fonte primária. Cada entrada espelha um `<Route>` real de `App.jsx` (30 rotas estáticas, ver arquivo para a lista completa e o racional de cada exclusão: redirects puros, `/pacientes/:id` dinâmica, `/login` pública).

`PagesProvider.js` passou a consumir `getTopLevelRoutes` deste arquivo em vez de `MENU_GROUPS`. `MENU_GROUPS`/`Sidebar.jsx` **não foram alterados** — o Menu continua exatamente como antes (decisão deliberada, ver §5).

Não existia uma segunda definição de rotas concorrente no projeto: `ROUTE_ROLES` (`lib/roles.js`) é RBAC por rota, não uma lista de rotas em si — por isso não houve necessidade de "consolidar duas fontes", só de substituir a fonte errada (`MENU_GROUPS`) pela certa (as rotas reais de `App.jsx`, agora espelhadas em `routeTree.js`).

### 3.1 Sub-rotas sem URL própria

`/configuracoes` ganhou suporte **aditivo** a `?aba=<id>` (`ConfiguracoesPage.jsx`) — sem `?aba=` (ou com valor inválido para o role), o comportamento é idêntico a antes. Cada uma das 8 abas agora tem uma rota real (`/configuracoes?aba=config_sistema`, etc.) e uma entrada em `ROUTE_TREE[...].subRotas`, consumida por `SettingsProvider.js` via `getSubRoutes`. RBAC dessas sub-rotas é herdado 100% da rota pai (`podeAcessar(role, '/configuracoes')`) — nenhuma permissão nova.

As demais páginas do sistema foram inspecionadas (amostra: Usuários, Document Studio, Dashboard, Relatórios, Backup, Saúde do Sistema, Biblioteca de Componentes) e nenhuma reproduz o padrão "aba sem URL" — `/configuracoes` é hoje o único caso.

## 4. Metadados por rota

Cada nó da árvore carrega: `path`/`route`, `title`, `modulo`, `grupoLabel`, `breadcrumb` (array, trilha completa), `nivel`, `icon`, `emMenu` (rastreabilidade), `aliases`, `keywords`, `descricao` (quando existir). `PagesProvider`/`SettingsProvider` pontuam a busca contra título (peso 3), aliases (peso 2.5), grupo/keywords (peso 1) — mesmo mecanismo de ranking já usado por todos os outros Providers (`bestFieldScore`, `normalizeSearchText.js`, inalterado nesta sprint).

O resultado de busca preenche `subtitle` com o **breadcrumb oficial completo** (`pagina.breadcrumb.join(' › ')`) — nunca reconstruído manualmente, sempre lido de `ROUTE_TREE`. É o único campo de texto secundário que `GlobalSearchResultsPanel.jsx` renderiza; título+breadcrumb+ícone juntos cobrem o requisito de "nunca mostrar apenas o nome da página" sem exigir nenhuma mudança de layout no painel.

## 5. Decisão: Menu não foi tornado "consumidor" da árvore em código

A ambição original da sprint ("o Menu passa a ser apenas um consumidor dessa árvore") foi avaliada e **não implementada como acoplamento em runtime** nesta entrega: fazer `menuConfig.js`/`Sidebar.jsx` importarem de `routeTree.js` tocaria diretamente a navegação/layout da Sidebar — proibido pela seção RESTRIÇÕES da sprint ("NÃO alterar navegação. NÃO alterar layout."). A alternativa escolhida — cada nó da árvore carrega `emMenu` (derivado por inspeção manual desta entrega) e há um teste de consistência (`routeTree.test.js`) que falha se `MENU_GROUPS` e `ROUTE_TREE` divergirem — entrega o mesmo valor prático (uma fonte, nunca duas listas divergentes) sem o risco de regressão na Sidebar. Ver relatório da sprint, seção de alternativas descartadas.

## 6. RBAC

Inalterado. Todo Provider desta categoria filtra por `podeAcessar(role, rota)` (`lib/roles.js`) — o mesmo guard usado por `RoleGuard`/`App.jsx`. Nenhuma nova permissão, nenhuma rota exposta a um role que não a tinha antes.

## 7. Cache e performance

`GlobalSearchEngine.js` já cacheava por `(role, termo normalizado)` com TTL de 30s (Fase 1, inalterado). `getTopLevelRoutes`/`getSubRoutes` achatam `ROUTE_TREE` uma única vez, no carregamento do módulo (`const PAGINAS = getTopLevelRoutes` em `PagesProvider.js`, mesmo padrão de antes com `MENU_GROUPS`) — a árvore nunca é reconstruída a cada busca. `ROUTE_TREE` é um array estático em memória (não vem de rede/PocketBase) — sem necessidade de dataset cache (`datasetCache.js`, usado só pelos Providers que leem coleções remotas).

## 8. Favoritos e Command Palette (preparação, não implementação)

Favoritos (`searchFavorites.js`) e Histórico (`searchHistory.js`) já existiam desde a Fase 1.1 e funcionam sobre o mesmo *shape* de resultado (`{ id, type, title, subtitle, route, icon }`) que `PagesProvider`/`SettingsProvider` continuam produzindo — nenhuma mudança necessária para que páginas/sub-rotas da nova árvore sejam favoritáveis ou apareçam em "Recentes": já funcionam hoje, sem código novo.

Command Palette: `CommandsProvider.js` (Fase 1.1) já é estruturalmente independente e não foi alterado. Não há preparação adicional pendente para esta sprint — a arquitetura de Providers desacoplados (Engine → Registry → Provider) já é, por si, a preparação pedida.

## 9. Cobertura

Ver relatório da sprint (BUSCA GLOBAL — FASE 2) para a contagem exata de rotas indexadas antes/depois e o cálculo de cobertura.

## Ver também

`apps/web/src/lib/routeTree.js` (fonte, comentário de topo com o racional completo) · `apps/web/src/lib/globalSearch/providers/PagesProvider.js` · `apps/web/src/lib/globalSearch/providers/SettingsProvider.js` · `apps/web/src/pages/ConfiguracoesPage.jsx` (`?aba=`) · `apps/web/src/lib/globalSearch/__tests__/` ·
