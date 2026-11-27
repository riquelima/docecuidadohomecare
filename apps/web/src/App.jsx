
import React, { useState, useEffect, lazy, Suspense } from 'react';
import { HelmetProvider } from 'react-helmet-async';
import { Route, Routes, BrowserRouter as Router, Navigate } from 'react-router-dom';
import { Toaster } from 'sonner';
import { PacienteWizardsHost } from '@/lib/pacienteWizards';
import { AuthProvider } from '@/contexts/AuthContext';
import { PreferencesProvider } from '@/contexts/PreferencesContext';
import { BadgeProvider } from '@/contexts/BadgeContext';
import { HelpProvider } from '@/contexts/HelpContext';
import { PageHeaderProvider } from '@/contexts/PageHeaderContext';
import ScrollToTop from '@/components/ScrollToTop';
import ProtectedRoute from '@/components/ProtectedRoute.jsx';
import RoleGuard from '@/components/RoleGuard';
import AppShell from '@/components/AppShell';
import LoadingSpinner from '@/components/LoadingSpinner';
import TestEnvironmentBanner from '@/components/TestEnvironmentBanner';
import TituloDaJanela from '@/components/TituloDaJanela.jsx';
// CONSOLIDATION-001 (2026-08-02): `HomePage.jsx` (landing pública, nunca
// montada em nenhuma <Route> abaixo) foi removida — código morto saturado
// de branding antigo "Doce Cuidado Home Care"/"DC", zero rota/link real.
import LoginPage from '@/pages/LoginPage';
import { useMobileDetection } from '@/hooks/useMobileDetection';
// SPRINT-PERF-001 (02/08/2026): TODAS as páginas roteadas abaixo (tudo que
// só existe DENTRO de /*, pós-login) passaram de `import` estático para
// `React.lazy()`. Antes, o bundle principal (index-*.js) carregava o
// código de ~30 telas — incluindo libs pesadas usadas por só uma delas
// (Document Studio/tiptap, Excel/xlsx, PDF/jspdf+html2canvas, Word/docx) —
// mesmo quando o usuário só ia abrir o Dashboard. Agora cada página vira o
// seu próprio chunk, baixado sob demanda na primeira navegação até ela.
// `LoginPage` continua estática de propósito: é a primeira tela que a
// maioria das sessões renderiza (antes de qualquer rota protegida existir),
// então adiá-la só trocaria "0 chunk extra" por "1 round-trip extra" sem
// nenhum ganho — ela já é pequena e não usa nenhuma lib pesada.
// Nenhuma destas páginas teve seu código/comportamento alterado — só COMO
// o JS chega ao navegador. Ver <Suspense> em torno de <Routes> abaixo.
const DashboardPage = lazy(() => import('@/pages/DashboardPage'));
const PacientesPage = lazy(() => import('@/pages/PacientesPage.jsx'));
const PacienteWorkspacePage = lazy(() => import('@/pages/PacienteWorkspacePage.jsx'));
const CuidadorasPage = lazy(() => import('@/pages/CuidadorasPage.jsx'));
const EscalaPage = lazy(() => import('@/pages/EscalaPage.jsx'));
const AdiantamentosPage = lazy(() => import('@/pages/AdiantamentosPage.jsx'));
const PagamentosPage = lazy(() => import('@/pages/PagamentosPage.jsx'));
const RecebimentosPage = lazy(() => import('@/pages/RecebimentosPage.jsx'));
const AlertasPage = lazy(() => import('@/pages/AlertasPage.jsx'));
const RelatoriosPage = lazy(() => import('@/pages/RelatoriosPage.jsx'));
const DespesasPage = lazy(() => import('@/pages/DespesasPage.jsx'));
// EPIC-022 Fase 2 (Reorganização da Central de Documentos) — GestaoDocumentosPage
// (/gestao-documentos, admin de templates legado) aposentada: rota abaixo virou
// redirect para /documentos-central. Import removido — as 3 abas da página
// (Templates/Gerar Documento/Documentos Gerados) já têm equivalente completo em
// Central de Documentos (Document Studio / GerarDocumentoWizard / "Todos os
// Documentos"), e sua fonte de dado principal (`templates`, legado) está zerada
// e sem reposição desde a Base Zero (EPIC-022 Fase 1) + SDP Cutover Final.
// Arquivo GestaoDocumentosPage.jsx preservado no repositório, não referenciado.
// Sprint B1 · B-01 — Central de Documentos (Document Center, SDP-4).
// Ver DOCUMENT_CENTER_BPS.md §2. Resolve RT-03 (registro de rota, adiado
// desde AUD-003): DocumentCenterPage nunca teve rota até esta entrega.
// Consolidação Documentos/Anexos — correção de escopo (2026-07-23): import
// de `DocumentosPage` (/documentos, RH/cuidadoras) removido — a página foi
// retirada do repositório, sem rota nem entrada de menu.
// Gestão documental de Profissionais agora exclusivamente em Documentos
// (/documentos-central/anexos).
const DocumentCenterPainelPage = lazy(() => import('@/pages/DocumentCenterPainelPage.jsx'));
const DocumentCenterPage = lazy(() => import('@/pages/DocumentCenterPage.jsx'));
// "Publicações" não existe mais como tela própria — arquivo removido do
// repositório; a rota '/documentos-central/publicacoes' (abaixo) é um
// redirect permanente para '/document-studio' ("Modelos"), única tela
// documental do sistema.
// EPIC-022 Fase 2 (conclusão) — "Anexos", extraída da aba homônima de
// GestaoDocumentosPage (aposentada) para não perder a capacidade (arquivos
// externos vinculados a paciente/profissional/contrato, `documentos_arquivos`).
const DocumentCenterAnexosPage = lazy(() => import('@/pages/DocumentCenterAnexosPage.jsx'));
// B13 - Fase 4A - Etapa 2: tela NOVA e standalone do Document Studio da SDP
// (nucleo do B12 finalmente com UI React) - nao substitui GestaoDocumentosPage
// nem nenhum consumidor legado mapeado no B13_CUTOVER.md (nao e migracao de
// consumidor, proibida nesta fase - ver B13_IMPLANTACAO_SDP.md).
const DocumentStudioPage = lazy(() => import('@/pages/DocumentStudioPage.jsx'));
const BibliotecaComponentesPage = lazy(() => import('@/pages/BibliotecaComponentesPage.jsx'));
const FluxoCaixaPage = lazy(() => import('@/pages/FluxoCaixaPage.jsx'));
const ConfigFinanceiraPage = lazy(() => import('@/pages/ConfigFinanceiraPage.jsx'));
const ConferenciaCompetenciaPage = lazy(() => import('@/pages/ConferenciaCompetenciaPage.jsx'));
const CompetenciasPage = lazy(() => import('@/pages/CompetenciasPage.jsx'));
const LeadsPage = lazy(() => import('@/pages/LeadsPage.jsx'));
const PropostasPage = lazy(() => import('@/pages/PropostasPage.jsx'));
const ContratosPage = lazy(() => import('@/pages/ContratosPage.jsx'));
const PlanoAssistencialPage = lazy(() => import('@/pages/PlanoAssistencialPage.jsx'));
const HistoricoPage = lazy(() => import('@/pages/HistoricoPage.jsx'));
// CONSOLIDAÇÃO-002 (2026-08-03): UsuariosPage.jsx e BackupPage.jsx
// (rotas /usuarios e /backup) aposentadas — duplicavam, como tela própria,
// exatamente o que já existia dentro de Central de Configurações
// (ConfiguracoesPage.jsx, abas "usuarios"/"backup"). Import removido; as
// duas rotas abaixo agora são redirect permanente (mesmo padrão já usado
// para /cadastro, /gestao-documentos e /documentos-central/publicacoes).
// Os dois arquivos foram removidos do repositório na reestruturação de
// 2026-09 (estavam em quarentena `pages/_to_delete/` desde então apenas
// por restrição do ambiente de entrega da época); recuperáveis pelo
// histórico do Git.
const ConfiguracoesPage = lazy(() => import('@/pages/ConfiguracoesPage.jsx'));
const SystemHealthPage = lazy(() => import('@/pages/SystemHealthPage.jsx'));
const PendenciasPage = lazy(() => import('@/pages/PendenciasPage.jsx'));
const EventosAssistenciaisPage = lazy(() => import('@/pages/EventosAssistenciaisPage.jsx'));
// BUGFIX-017 (BUG-E2E-003, 2026-08-19): o <Routes> autenticado abaixo nunca
// teve rota coringa — qualquer caminho sem correspondência exata (link
// antigo, favorito, digitação errada, ou a rota /pad testada na missão E2E,
// que nunca existiu) renderizava a área de conteúdo em branco dentro do
// AppShell. Ver rota `path="*"` no final de <Routes> mais abaixo.
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage.jsx'));

// ACADEMIA-001 — Academia (treinamento interno do produto). Mesmo padrão de
// `React.lazy()` das demais páginas pós-login (SPRINT-PERF-001): cada tela é
// seu próprio chunk, baixado só na primeira navegação até ela. O catálogo em
// código (`lib/academy`) já é importado pela ajuda contextual (HelpPanel), mas
// as PÁGINAS — que trazem junto tabelas, quiz e geração de certificado — só
// chegam ao navegador de quem realmente abre a Academia.
const AcademiaPage = lazy(() => import('@/pages/AcademiaPage.jsx'));
const AcademiaCursoPage = lazy(() => import('@/pages/AcademiaCursoPage.jsx'));
const AcademiaAulaPage = lazy(() => import('@/pages/AcademiaAulaPage.jsx'));
const AcademiaAvaliacaoPage = lazy(() => import('@/pages/AcademiaAvaliacaoPage.jsx'));
const AcademiaCertificadosPage = lazy(() => import('@/pages/AcademiaCertificadosPage.jsx'));
const AcademiaAdminPage = lazy(() => import('@/pages/AcademiaAdminPage.jsx'));

// Wrapper que aplica RoleGuard por rota
const G = ({ path, children }) => <RoleGuard path={path}>{children}</RoleGuard>;

// SPRINT-PERF-002 (02/08/2026) — auditoria pediu pra revisar os 3 imports
// dinâmicos abaixo (coverageService/workflowService/financialService), que o
// build real também reporta como "importado dinâmico + estático" (cada um
// desses serviços tem outras chamadas estáticas em hooks/páginas, além
// deste `import()`). DECISÃO: manter como está, não converter pra estático.
// O comentário original ("Lazy import para evitar importação circular") não
// é sobre performance/bundle — é uma técnica deliberada pra QUEBRAR um ciclo
// de importação ESM na inicialização (Workflow/Coverage/Financial Engine são
// módulos protegidos nesta sprint, e nenhum dos dois pedidos de otimização
// autoriza mexer no timing/registro de consumidores de Domain Events deles).
// Como esses 3 módulos JÁ são estaticamente alcançáveis a partir de outros
// pontos do app, o Rollup nunca vai conseguir tirá-los do chunk principal
// de qualquer forma — então não há ganho de bundle possível aqui, e
// converter pra estático só pra silenciar o warning arriscaria reintroduzir
// o bug de ciclo que este `import()` foi escrito para evitar. Warning aceito
// e documentado, não "corrigido" — ver relatório desta sprint, Etapa 3.
// F2.1: registrar consumidores de Domain Events do CoverageEngine na inicialização
import('@/services/coverageService').then(({ ce }) => ce.registrarConsumidores()).catch(() => {});

// W1: registrar consumidores de Domain Events do WorkflowEngine na inicialização
import('@/services/workflowService').then(({ wfe }) => wfe.registrarConsumidores()).catch(() => {});

// A0.1: registrar consumidores do FinancialEngine (idempotente — guard em events.js)
import('@/services/financialService').then(({ fe }) => fe.registrarConsumidores()).catch(() => {});

// FASE 3 — CACHE FOUNDATION (Night Shift, 26/08/2026): registrar consumidor
// de invalidação do cache do Dashboard (idempotente — guard em dashboardService.js)
import('@/services/dashboardService').then(({ registrarConsumidorDashboard }) => registrarConsumidorDashboard()).catch(() => {});

// Caso alguma navegação client-side do SPA aponte para `/`, delega o carregamento
// completo ao servidor (Vite em dev / Vercel em produção), que entrega a
// homepage institucional (`home.html`) na URL raiz `/`.
function HomepageRedirect() {
  useEffect(() => {
    window.location.replace('/');
  }, []);
  return null;
}

function App() {
  const [focusMode, setFocusMode] = useState(false);
  const { isMobile } = useMobileDetection();

  useEffect(() => {
    const handler = (e) => setFocusMode(e.detail);
    window.addEventListener('dc_focus_mode', handler);
    return () => window.removeEventListener('dc_focus_mode', handler);
  }, []);

  return (
    <HelmetProvider>
    <TestEnvironmentBanner />
    <AuthProvider>
      <Router>
        <ScrollToTop />
        <Toaster position={isMobile ? 'top-center' : 'top-right'} richColors />
        {/* Fase A (ajuste pós-aprovação) — docs/architecture/JORNADA_PACIENTE.md:
            host único dos Wizards de Paciente, acionável de qualquer lugar via
            `abrirConfiguracaoOperacional(paciente)` (lib/pacienteWizards). */}
        <PacienteWizardsHost />
        <Routes>
          <Route path="/" element={<HomepageRedirect />} />
          <Route path="/login" element={<LoginPage />} />

          <Route
            path="/*"
            element={
              <ProtectedRoute>
                <PreferencesProvider>
                {/* Sufixo do título da janela ("- Nome Fantasia") num lugar
                    só; cada página declara apenas o próprio nome. Precisa
                    ficar DENTRO do PreferencesProvider: é de lá que vem o
                    Nome Fantasia. */}
                <TituloDaJanela />
                <BadgeProvider>
                <HelpProvider>
                <PageHeaderProvider>
                {/* AppShell (2026-07-25): árvore JSX puramente visual
                    (Sidebar + coluna Header/PageHeader/main/HelpPanel)
                    extraída para components/AppShell.jsx — ver aquele
                    arquivo para o porquê da extração. App.jsx continua
                    100% responsável pelos providers acima, por
                    <Routes>/autenticação/modo foco — nada disso foi
                    movido. */}
                <AppShell focusMode={focusMode}>
                      {/* SPRINT-PERF-001 (02/08/2026): <Suspense> em torno das rotas —
                          necessário porque toda página abaixo agora é React.lazy() (ver
                          imports no topo do arquivo). O fallback só aparece durante o
                          download do chunk da página (rede lenta/primeira visita àquela
                          rota); reaproveita o `LoadingSpinner` já usado em telas de
                          carregamento existentes no projeto — nenhum componente novo. */}
                      <Suspense fallback={<LoadingSpinner size="lg" text="Carregando..." />}>
                      <Routes>
                        {/* TASK-DASH-002: rota única oficial de Dashboard — o layout exibido
                            (Executivo/Operacional/Minha Empresa Hoje) é escolhido dentro da
                            página por perfil/permissão, nunca por rota/página duplicada. */}
                        <Route path="/dashboard"         element={<G path="/dashboard"><DashboardPage /></G>} />
                        {/* F1-D: /cadastro era legado (tabs Pacientes+Cuidadoras). Redirect permanente. */}
                        <Route path="/cadastro"          element={<Navigate to="/pacientes" replace />} />
                        <Route path="/pacientes"         element={<G path="/pacientes"><PacientesPage /></G>} />
                        {/* Fase B — Workspace do Paciente (ADR-D035, primeiro Workspace do
                            Salutis Care OS). Reusa a permissão de /pacientes — mesmo módulo. */}
                        <Route path="/pacientes/:id"      element={<G path="/pacientes"><PacienteWorkspacePage /></G>} />
                        <Route path="/cuidadoras"        element={<G path="/cuidadoras"><CuidadorasPage /></G>} />
                        <Route path="/escala"            element={<G path="/escala"><EscalaPage /></G>} />
                        <Route path="/adiantamentos"     element={<G path="/adiantamentos"><AdiantamentosPage /></G>} />
                        <Route path="/pagamentos"        element={<G path="/pagamentos"><PagamentosPage /></G>} />
                        <Route path="/recebimentos"      element={<G path="/recebimentos"><RecebimentosPage /></G>} />
                        <Route path="/despesas"          element={<G path="/despesas"><DespesasPage /></G>} />
                        <Route path="/fluxo-caixa"       element={<G path="/fluxo-caixa"><FluxoCaixaPage /></G>} />
                        {/* EPIC-022 Fase 2 — "Modelos" aposentada; links antigos redirecionam para Central de Documentos */}
                        <Route path="/gestao-documentos"  element={<Navigate to="/documentos-central" replace />} />
                        {/* Sprint B1 · B-01 — Central de Documentos (Document Center, SDP-4) */}
                        <Route path="/documentos-central"       element={<G path="/documentos-central"><DocumentCenterPainelPage /></G>} />
                        <Route path="/documentos-central/todos" element={<G path="/documentos-central/todos"><DocumentCenterPage /></G>} />
                        {/* "Publicações" não existe mais como tela/módulo — sua função de
                            leitura vive 100% dentro de "Modelos" (/document-studio, RBAC em
                            lib/roles.js). Link antigo redireciona para lá em vez de manter uma
                            segunda rota duplicada. */}
                        <Route path="/documentos-central/publicacoes" element={<Navigate to="/document-studio" replace />} />
                        <Route path="/documentos-central/anexos" element={<G path="/documentos-central/anexos"><DocumentCenterAnexosPage /></G>} />
                        {/* B13 - Fase 4A - Etapa 2: Document Studio (SDP) — única tela documental
                            do sistema; RBAC em lib/roles.js (ROUTE_ROLES['/document-studio']). */}
                        <Route path="/document-studio"    element={<G path="/document-studio"><DocumentStudioPage /></G>} />
                        <Route path="/biblioteca-componentes" element={<G path="/biblioteca-componentes"><BibliotecaComponentesPage /></G>} />
                        <Route path="/historico"         element={<G path="/historico"><HistoricoPage /></G>} />
                        <Route path="/alertas"           element={<G path="/alertas"><AlertasPage /></G>} />
                        <Route path="/relatorios"        element={<G path="/relatorios"><RelatoriosPage /></G>} />
                        <Route path="/leads"              element={<G path="/leads"><LeadsPage /></G>} />
                        <Route path="/propostas"          element={<G path="/propostas"><PropostasPage /></G>} />
                        <Route path="/contratos"          element={<G path="/contratos"><ContratosPage /></G>} />
                        <Route path="/plano-assistencial" element={<G path="/plano-assistencial"><PlanoAssistencialPage /></G>} />
                        <Route path="/financeiro-config"  element={<G path="/financeiro-config"><ConfigFinanceiraPage /></G>} />
                        {/* EPIC-FIN-004: Conferência Financeira da Competência */}
                        <Route path="/conferencia-competencia" element={<G path="/conferencia-competencia"><ConferenciaCompetenciaPage /></G>} />
                        {/* EPIC-COMP-001: Operação Completa da Competência */}
                        <Route path="/competencias" element={<G path="/competencias"><CompetenciasPage /></G>} />
                        <Route path="/configuracoes"      element={<G path="/configuracoes"><ConfiguracoesPage /></G>} />
                        {/* CONSOLIDAÇÃO-002 (2026-08-03): /usuarios e /backup deixaram de
                            ter tela própria — Usuários e Backup/Restauração vivem
                            exclusivamente dentro de Central de Configurações (abas
                            "usuarios"/"backup", ver ConfiguracoesPage.jsx). Redirect
                            permanente para não quebrar favoritos/links antigos — sem
                            RoleGuard aqui, mesmo padrão dos outros redirects acima
                            (/cadastro, /gestao-documentos, .../publicacoes): o destino
                            (/configuracoes) já impõe seu próprio RBAC
                            (ROUTE_ROLES['/configuracoes'] = ['admin'], lib/roles.js). */}
                        <Route path="/usuarios"       element={<Navigate to="/configuracoes?aba=usuarios" replace />} />
                        <Route path="/backup"         element={<Navigate to="/configuracoes?aba=backup" replace />} />
                        <Route path="/saude-sistema"         element={<G path="/saude-sistema"><SystemHealthPage /></G>} />
                        <Route path="/pendencias"            element={<G path="/pendencias"><PendenciasPage /></G>} />
                        {/* PA-3.2: Eventos Assistenciais — consolidado com Agenda em abas (TASK-HML-007+) */}
                        <Route path="/eventos-assistenciais" element={<G path="/eventos-assistenciais"><EventosAssistenciaisPage /></G>} />
                        {/* ACADEMIA-001 — Academia. `/academia`, `/academia/certificados` e
                            `/academia/admin` têm entrada própria em ROUTE_ROLES (lib/roles.js);
                            as 3 rotas com parâmetro abaixo reusam o RBAC de `/academia`, exatamente
                            como `/pacientes/:id` reusa o de `/pacientes` — `podeAcessar()` faz
                            lookup EXATO por string, então o argumento de <G> é sempre a chave
                            literal da tabela, nunca a URL resolvida. Mesmo público, mesmo módulo:
                            quem entra na Academia abre o curso/aula/avaliação de dentro dela. */}
                        <Route path="/academia"                        element={<G path="/academia"><AcademiaPage /></G>} />
                        <Route path="/academia/certificados"           element={<G path="/academia/certificados"><AcademiaCertificadosPage /></G>} />
                        <Route path="/academia/curso/:cursoId"         element={<G path="/academia"><AcademiaCursoPage /></G>} />
                        <Route path="/academia/aula/:aulaId"           element={<G path="/academia"><AcademiaAulaPage /></G>} />
                        <Route path="/academia/avaliacao/:avaliacaoId" element={<G path="/academia"><AcademiaAvaliacaoPage /></G>} />
                        {/* Área administrativa da Academia — ROUTE_ROLES['/academia/admin'] = ['admin'] */}
                        <Route path="/academia/admin"                  element={<G path="/academia/admin"><AcademiaAdminPage /></G>} />
                        {/* BUGFIX-017 (BUG-E2E-003): rota coringa, sempre por
                            último — sem RoleGuard (mesmo padrão dos redirects
                            permanentes acima: /cadastro, /gestao-documentos,
                            /documentos-central/publicacoes, /usuarios,
                            /backup), pois "caminho não existe" não é uma
                            permissão de módulo. */}
                        <Route path="*" element={<NotFoundPage />} />
                      </Routes>
                      </Suspense>
                </AppShell>
                </PageHeaderProvider>
                </HelpProvider>
                </BadgeProvider>
                </PreferencesProvider>
              </ProtectedRoute>
            }
          />
        </Routes>
      </Router>
    </AuthProvider>
    </HelmetProvider>
  );
}

export default App;
