# ROUTES_MASTER — Mapa de Rotas

> Documento de conhecimento gerado por leitura direta de `apps/web/src/App.jsx`.
> Nenhum arquivo de código foi alterado para produzi-lo.
>
> A tabela de rotas protegidas espelha o roteador real (`apps/web/src/App.jsx`).
> Não existem mais as rotas `/documentos` (a página `DocumentosPage.jsx` saiu do
> roteador) nem `/gestao-documentos` como página própria — esta última é hoje um
> redirect, ver abaixo.

## Rotas públicas (fora do `ProtectedRoute`)

| Rota | Página | Observação |
|---|---|---|
| `/` | *(redirect permanente → `/login`)* | Não renderiza `HomePage.jsx` — esse componente não existe mais no repositório; a rota raiz só redireciona para o login. |
| `/login` | `LoginPage.jsx` | Autenticação — único componente de rota pública carregado estaticamente (não `React.lazy`). |

## Rotas protegidas (dentro de `ProtectedRoute` + `RoleGuard` por rota)

Todas as rotas abaixo são renderizadas dentro do layout principal (`AppShell` —
Sidebar + Header/PageHeader/main/HelpPanel, ocultos em `focusMode`) e passam por
`RoleGuard path="..."` (componente `G` em `App.jsx`) antes de montar a página —
controle de acesso por papel é feito nesta camada, não no PocketBase (coleções
usam a mesma regra genérica `@request.auth.id != ''`). Toda página roteada é
`React.lazy()`; `<Suspense>` envolve `<Routes>`.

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
| `/documentos-central` | `DocumentCenterPainelPage.jsx` | Central de Documentos — painel |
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

- **`/agenda-eventos` não existe como rota própria** — a funcionalidade de agenda
 (antiga `AgendaEventosPage.jsx`) está consolidada em abas dentro de
 `/eventos-assistenciais`.
- **`GestaoFinanceiraPage.jsx` e `CalendarioPage.jsx` não existem mais.** Já foram
 páginas sem rota registrada; hoje não estão nem em `apps/web/src/pages/` nem em
 `pages/_to_delete/`. Documentos antigos que as citam como consumidoras estão
 desatualizados nesse ponto.
- `/cadastro`, `/gestao-documentos`, `/documentos-central/publicacoes`, `/usuarios` e
 `/backup` são todos redirects permanentes (`<Navigate replace>`), não páginas —
 mantidos por compatibilidade de links/favoritos salvos.
- `/` deixou de renderizar uma página própria: hoje é só `<Navigate to="/login" replace>`.
