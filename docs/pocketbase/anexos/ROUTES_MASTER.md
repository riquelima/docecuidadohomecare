# ROUTES_MASTER — Mapa de Rotas

> Documento de conhecimento gerado por leitura direta de `apps/web/src/App.jsx`.
> Nenhum arquivo de código foi alterado. Origem: TASK-KNOWLEDGE-001, 2026-07-03.
>
> **Estado atual do código.** A tabela de rotas
> protegidas abaixo foi **reescrita** para refletir o roteador real
> (`apps/web/src/App.jsx`) na data desta revalidação — o roteador mudou
> substancialmente desde 03/07/2026 (Workspace do Paciente, Central de Documentos/
> Document Studio, Comercial expandido com Leads/Contratos/Competências,
> Biblioteca de Componentes, e três rotas antigas viraram redirect permanente).
> Rotas confirmadas removidas do documento original: `/documentos` (página
> `DocumentosPage.jsx` movida para `pages/_to_delete/`, sem rota) e
> `/gestao-documentos` como rota de página própria (hoje é redirect, ver abaixo).

## Rotas públicas (fora do `ProtectedRoute`)

| Rota | Página | Observação |
|---|---|---|
| `/` | *(redirect permanente → `/login`)* | Não renderiza `HomePage.jsx` — esse componente foi removido do repositório (CONSOLIDATION-001, 02/08/2026); a rota raiz hoje só redireciona para o login. |
| `/login` | `LoginPage.jsx` | Autenticação — único componente de rota pública carregado estaticamente (não `React.lazy`). |

## Rotas protegidas (dentro de `ProtectedRoute` + `RoleGuard` por rota)

Todas as rotas abaixo são renderizadas dentro do layout principal (`AppShell` —
Sidebar + Header/PageHeader/main/HelpPanel, ocultos em `focusMode`) e passam por
`RoleGuard path="..."` (componente `G` em `App.jsx`) antes de montar a página —
controle de acesso por papel é feito nesta camada, não no PocketBase (coleções
usam a mesma regra genérica `@request.auth.id != ''`). Toda página roteada é
`React.lazy()` desde a SPRINT-PERF-001 (02/08/2026); `<Suspense>` envolve `<Routes>`.

| Rota | Página | Domínio |
|---|---|---|
| `/dashboard` | `DashboardPage.jsx` | Visão geral |
| `/cadastro` | *(redirect permanente → `/pacientes`)* | Legado (F1-D) |
| `/pacientes` | `PacientesPage.jsx` | Pacientes |
| `/pacientes/:id` | `PacienteWorkspacePage.jsx` | Workspace do Paciente (ADR-D035) — reusa a permissão de `/pacientes` |
| `/cuidadoras` | `CuidadorasPage.jsx` | Cuidadoras |
| `/escala` | `EscalaPage.jsx` | Escala/Atendimentos |
| `/adiantamentos` | `AdiantamentosPage.jsx` | Financeiro (profissional) |
| `/pagamentos` | `PagamentosPage.jsx` | Financeiro (profissional) |
| `/recebimentos` | `RecebimentosPage.jsx` | Financeiro (cliente) |
| `/despesas` | `DespesasPage.jsx` | Financeiro (administrativo) |
| `/fluxo-caixa` | `FluxoCaixaPage.jsx` | Financeiro (consolidado) |
| `/gestao-documentos` | *(redirect permanente → `/documentos-central`)* | Legado (EPIC-022 Fase 2) — antiga tela de administração de templates |
| `/documentos-central` | `DocumentCenterPainelPage.jsx` | Central de Documentos — painel (Sprint B1 · B-01, SDP-4) |
| `/documentos-central/todos` | `DocumentCenterPage.jsx` | Central de Documentos — todos os documentos |
| `/documentos-central/publicacoes` | *(redirect permanente → `/document-studio`)* | "Publicações" não existe mais como tela própria |
| `/documentos-central/anexos` | `DocumentCenterAnexosPage.jsx` | Anexos (arquivos externos vinculados a paciente/profissional/contrato) |
| `/document-studio` | `DocumentStudioPage.jsx` | Document Studio (SDP) — única tela de "Modelos" do sistema |
| `/biblioteca-componentes` | `BibliotecaComponentesPage.jsx` | Biblioteca de componentes documentais |
| `/historico` | `HistoricoPage.jsx` | Histórico consolidado |
| `/alertas` | `AlertasPage.jsx` | Alertas (`pb_hooks`) |
| `/relatorios` | `RelatoriosPage.jsx` | Relatórios/exportação |
| `/leads` | `LeadsPage.jsx` | Comercial (pipeline pré-proposta) |
| `/propostas` | `PropostasPage.jsx` | Comercial |
| `/contratos` | `ContratosPage.jsx` | Comercial |
| `/plano-assistencial` | `PlanoAssistencialPage.jsx` | Assistencial |
| `/financeiro-config` | `ConfigFinanceiraPage.jsx` | Comercial (Contrato + Config Faturamento) |
| `/conferencia-competencia` | `ConferenciaCompetenciaPage.jsx` | Financeiro (EPIC-FIN-004) |
| `/competencias` | `CompetenciasPage.jsx` | Financeiro (EPIC-COMP-001) |
| `/configuracoes` | `ConfiguracoesPage.jsx` | Sistema (inclui abas "usuarios"/"backup", ver abaixo) |
| `/usuarios` | *(redirect permanente → `/configuracoes?aba=usuarios`)* | CONSOLIDAÇÃO-002 (03/08/2026) — `UsuariosPage.jsx` aposentada |
| `/backup` | *(redirect permanente → `/configuracoes?aba=backup`)* | CONSOLIDAÇÃO-002 (03/08/2026) — `BackupPage.jsx` aposentada |
| `/saude-sistema` | `SystemHealthPage.jsx` | Auditoria de integridade |
| `/pendencias` | `PendenciasPage.jsx` | Central de Pendências Operacionais |
| `/eventos-assistenciais` | `EventosAssistenciaisPage.jsx` | Assistencial (prescrições + agenda, consolidado em abas, TASK-HML-007+) |

## Observações

- **`/agenda-eventos` não existe mais como rota própria** — a versão de 03/07/2026
 deste documento a listava como rota separada (`AgendaEventosPage.jsx`); hoje a
 funcionalidade de agenda está consolidada em abas dentro de
 `/eventos-assistenciais` (comentário `PA-3.2`/`TASK-HML-007+` em `App.jsx`).
- **Duas páginas sem rota registrada** continuam presentes em `pages/`:
 `GestaoFinanceiraPage.jsx` e `CalendarioPage.jsx` — **atenção:** na verificação de
 03/07/2026 (`CODIGO_MORTO_E_VIOLACOES.md` §2) elas ainda existiam como arquivo órfão;
 na revalidação de 04/08/2026, **nenhuma das duas foi encontrada em `apps/web/src/pages/`
 (nem em `pages/_to_delete/`)** — parecem ter sido removidas do repositório desde então.
 Ver nota correspondente em `anexos/CODIGO_MORTO_E_VIOLACOES.md`.
- `/cadastro`, `/gestao-documentos`, `/documentos-central/publicacoes`, `/usuarios` e
 `/backup` são todos redirects permanentes (`<Navigate replace>`), não páginas —
 mantidos por compatibilidade de links/favoritos salvos.
- `/` deixou de renderizar uma página própria: hoje é só `<Navigate to="/login" replace>`.
