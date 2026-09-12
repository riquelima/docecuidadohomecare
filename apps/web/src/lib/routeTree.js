/**
 * routeTree.js — Árvore Oficial de Rotas do Salutis Care OS (BUSCA GLOBAL —
 * FASE 2).
 *
 * CONTEXTO / CAUSA RAIZ (ver relatório da sprint): até aqui, `PagesProvider`
 * (Busca Global, categoria "Páginas") usava `MENU_GROUPS` (`lib/menuConfig.js`)
 * como fonte de dados — mas `MENU_GROUPS` é uma seleção curada para a Sidebar,
 * não a lista completa de rotas do sistema. Resultado: pesquisar "Sistema"
 * (aba dentro de `/configuracoes`) ou abrir qualquer rota real que não tem
 * entrada no menu (`/usuarios`, `/backup`, `/biblioteca-componentes`) não
 * aparecia na busca — mesmo a página existindo e sendo acessível.
 *
 * NOVA FONTE DE VERDADE: este arquivo. Cada entrada espelha um `<Route>` real
 * de `App.jsx` (a única definição de rotas do sistema — não existe uma
 * segunda tabela de rotas em lugar nenhum do projeto; `ROUTE_ROLES`, em
 * `lib/roles.js`, é RBAC por rota, não uma lista de rotas em si). Exclui
 * apenas:
 *   - rotas puramente de redirecionamento (`/`, `/cadastro`,
 *     `/gestao-documentos`, `/documentos-central/publicacoes`, e desde
 *     CONSOLIDAÇÃO-002 (2026-08-03) também `/usuarios` e `/backup` — ver nota
 *     mais abaixo, junto ao nó `/configuracoes`) — não são destino
 *     navegável, não fazem sentido como resultado de busca;
 *   - `/pacientes/:id` (rota dinâmica por registro) — não é uma "página do
 *     sistema" no sentido pedido pela sprint (título/rota fixos); já é
 *     coberta pela busca de registros (`PatientsProvider`);
 *   - `/login` — pública, fora da árvore autenticada que a Busca Global
 *     indexa (Header/Ctrl+K só existe pós-login).
 *
 * `MENU_GROUPS` (`lib/menuConfig.js`) e `Sidebar.jsx` NÃO foram alterados
 * nem passaram a importar deste arquivo — ver "alternativa descartada" no
 * relatório da sprint (Etapa de decisão): tornar o Menu um consumidor
 * estrutural desta árvore tocaria `menuConfig.js`/`Sidebar.jsx`, o que a
 * seção RESTRIÇÕES da sprint proíbe explicitamente ("NÃO alterar
 * navegação"). Em vez disso, cada nó aqui carrega `emMenu` (derivado por
 * inspeção manual de `MENU_GROUPS` nesta entrega, não por importação em
 * runtime) só para rastreabilidade/teste de consistência — nunca para
 * decidir o que aparece no menu.
 *
 * RBAC: nenhuma role é hardcoded aqui. Cada consumidor (Provider) filtra
 * chamando `podeAcessar(role, node.path)` — o MESMO guard usado por
 * `RoleGuard`/`App.jsx` e por `ROUTE_ROLES` (`lib/roles.js`), preservando
 * 100% a implementação de RBAC existente (requisito explícito da sprint:
 * "NÃO alterar RBAC").
 *
 * SUB-ROTAS SEM URL PRÓPRIA: `/configuracoes` é hoje a única página do
 * sistema cuja navegação interna (8 abas — `ABAS_ADMIN` em
 * `ConfiguracoesPage.jsx`) não tinha nenhum endereço navegável — o estado
 * `aba` vivia só em `useState`, nunca no URL. Esta sprint adiciona suporte
 * ADITIVO a `?aba=` em `ConfiguracoesPage.jsx` (ver relatório, Etapa de
 * Implementação) exatamente para permitir que cada aba tenha uma rota real
 * e "destino" clicável a partir de um resultado de busca — sem alterar o
 * comportamento de quem já usa `/configuracoes` sem esse parâmetro. As
 * outras 32 páginas do sistema foram inspecionadas (amostra representativa:
 * Usuários, Document Studio, Dashboard, Relatórios, Backup, Saúde do
 * Sistema, Biblioteca de Componentes) e nenhuma reproduz esse padrão — não
 * há outra "aba sem URL" a resolver nesta entrega. Páginas não amostradas
 * individualmente que também não usam abas internas (confirmado por Grep
 * negativo em toda a pasta `pages/`) não precisam de `subRotas`.
 *
 * CONSOLIDAÇÃO-002 (2026-08-03): "Usuários" e "Backup / Restauração" eram,
 * até esta sprint, o único caso do sistema com DOIS nós reais na árvore
 * para a mesma responsabilidade — um nó de topo próprio (`/usuarios`,
 * `/backup`) e uma sub-rota homônima dentro de `/configuracoes`. Decisão do
 * PO: Central de Configurações passa a ser o único ponto oficial de
 * administração — os dois nós de topo foram removidos (ver histórico logo
 * abaixo do nó `/configuracoes`); `/usuarios` e `/backup` continuam
 * existindo como URL (redirect em App.jsx), mas não mais como página nem
 * como resultado de busca próprio.
 */

/**
 * @typedef {object} RouteNode
 * @property {string} path — rota exata (chave de `ROUTE_ROLES`, `lib/roles.js`)
 * @property {string} title — título exibido (resultado de busca / cabeçalho)
 * @property {string} modulo — módulo funcional (ver `lib/permissions.js` MODULES, quando aplicável)
 * @property {string} grupoLabel — rótulo do grupo (mesmo agrupamento conceitual da Sidebar)
 * @property {string[]} breadcrumb — trilha oficial completa, da raiz até esta página
 * @property {1|2|3|4} nivel — profundidade na navegação (1 = topo)
 * @property {string} icon — nome do ícone lucide-react
 * @property {boolean} emMenu — true se também existe como item em `MENU_GROUPS` (rastreabilidade)
 * @property {string[]} aliases — sinônimos/nomes alternativos pesquisáveis
 * @property {string[]} keywords — palavras-chave adicionais pesquisáveis
 * @property {string} [descricao] — descrição curta (quando existir)
 * @property {RouteNode[]} [subRotas] — seções internas sem URL própria antes desta sprint
 */

/**
 * @typedef {object} SubSecaoNode — 3º nível (BUSCA GLOBAL — FASE FINAL, 2026-08-03):
 *   seção interna de uma sub-rota (`RouteNode.subRotas[].subSecoes`).
 * @property {string} id
 * @property {string} title
 * @property {string} icon
 * @property {string[]} aliases
 * @property {string[]} keywords
 */

/** @type {RouteNode[]} */
export const ROUTE_TREE = [
  {
    path: '/dashboard', title: 'Dashboard', modulo: 'Gerencial', grupoLabel: 'Gerencial',
    breadcrumb: ['Gerencial', 'Dashboard'], nivel: 1, icon: 'LayoutDashboard', emMenu: true,
    aliases: ['Início', 'Home', 'Visão Geral'], keywords: ['painel', 'resumo', 'indicadores', 'kpi'],
    descricao: 'Painel executivo/operacional da empresa.',
    // BUSCA GLOBAL — FASE FINAL (2026-08-03): 3 layouts (DASHBOARD_LAYOUTS,
    // lib/dashboardLayouts/) que o usuário escolhe manualmente por clique
    // quando o role dá acesso a mais de um — não eram navegáveis por URL
    // antes desta sprint. Suporte aditivo a `?aba=<id>` adicionado a
    // DashboardPage.jsx (mesmo padrão de /configuracoes).
    subRotas: [
      { id: 'executivo', title: 'Dashboard Executivo', breadcrumb: ['Gerencial', 'Dashboard', 'Dashboard Executivo'], icon: 'LayoutDashboard', aliases: [], keywords: ['executivo', 'painel'] },
      { id: 'operacional', title: 'Dashboard Operacional', breadcrumb: ['Gerencial', 'Dashboard', 'Dashboard Operacional'], icon: 'LayoutDashboard', aliases: [], keywords: ['operacional', 'painel'] },
      { id: 'empresaHoje', title: 'Minha Empresa Hoje', breadcrumb: ['Gerencial', 'Dashboard', 'Minha Empresa Hoje'], icon: 'LayoutDashboard', aliases: [], keywords: ['empresa', 'hoje', 'resumo diário'] },
    ],
  },
  {
    path: '/pacientes', title: 'Pacientes', modulo: 'Assistência', grupoLabel: 'Assistência',
    breadcrumb: ['Assistência', 'Pacientes'], nivel: 1, icon: 'UserCheck', emMenu: true,
    aliases: ['Clientes'], keywords: ['paciente', 'assistido', 'cadastro'],
  },
  {
    path: '/cuidadoras', title: 'Profissionais', modulo: 'Assistência', grupoLabel: 'Assistência',
    breadcrumb: ['Assistência', 'Profissionais'], nivel: 1, icon: 'Users', emMenu: true,
    aliases: ['Cuidadoras', 'Funcionárias', 'Funcionários', 'Equipe'], keywords: ['profissional', 'cuidadora', 'enfermagem', 'rh'],
  },
  {
    path: '/plano-assistencial', title: 'PAD', modulo: 'Assistência', grupoLabel: 'Assistência',
    breadcrumb: ['Assistência', 'PAD'], nivel: 1, icon: 'ClipboardPlus', emMenu: true,
    aliases: ['Plano Assistencial', 'Plano de Cuidado'], keywords: ['pad', 'assistencial', 'cuidado'],
  },
  {
    path: '/eventos-assistenciais', title: 'Reabilitação', modulo: 'Assistência', grupoLabel: 'Assistência',
    breadcrumb: ['Assistência', 'Reabilitação'], nivel: 1, icon: 'Stethoscope', emMenu: true,
    aliases: ['Eventos Assistenciais', 'Agenda'], keywords: ['reabilitação', 'evento', 'clínico'],
    // BUSCA GLOBAL — FASE FINAL (2026-08-03): já navegável por URL antes
    // desta sprint (EventosAssistenciaisPage.jsx já lia/escrevia `?aba=` —
    // ver `irParaPrescricoes`/`irParaAgenda`), só faltava o índice — nenhuma
    // mudança de código nesta página, só as 2 entradas abaixo.
    subRotas: [
      { id: 'prescricoes', title: 'Prescrições', breadcrumb: ['Assistência', 'Reabilitação', 'Prescrições'], icon: 'Stethoscope', aliases: [], keywords: ['prescrição', 'reabilitação'] },
      { id: 'agenda', title: 'Agenda', breadcrumb: ['Assistência', 'Reabilitação', 'Agenda'], icon: 'Calendar', aliases: ['Agenda de Reabilitação'], keywords: ['agenda', 'reabilitação', 'evento'] },
    ],
  },
  {
    path: '/escala', title: 'Escala', modulo: 'Assistência', grupoLabel: 'Assistência',
    breadcrumb: ['Assistência', 'Escala'], nivel: 1, icon: 'Calendar', emMenu: true,
    aliases: ['Plantões', 'Agenda de Escala'], keywords: ['escala', 'plantão', 'turno'],
    // BUSCA GLOBAL — FASE FINAL (2026-08-03): 4 views (VIEW_MODE_LABELS,
    // EscalaPage.jsx) trocadas por segmented control (viewToggleNode) — não
    // eram navegáveis por URL antes desta sprint. Suporte aditivo a `?aba=`
    // adicionado a EscalaPage.jsx (mesmo padrão de /configuracoes). O
    // sub-toggle "Mês/Semana" dentro da view "Calendário" NÃO foi indexado
    // (granularidade de exibição, não uma seção distinta).
    subRotas: [
      { id: 'tabela', title: 'Lista', breadcrumb: ['Assistência', 'Escala', 'Lista'], icon: 'List', aliases: ['Tabela'], keywords: ['escala', 'lista'] },
      { id: 'mensal', title: 'Calendário', breadcrumb: ['Assistência', 'Escala', 'Calendário'], icon: 'LayoutGrid', aliases: ['Mensal'], keywords: ['escala', 'calendário', 'mês'] },
      { id: 'cobertura', title: 'Cobertura', breadcrumb: ['Assistência', 'Escala', 'Cobertura'], icon: 'ShieldCheck', aliases: [], keywords: ['escala', 'cobertura'] },
      { id: 'profissional', title: 'Por Profissional', breadcrumb: ['Assistência', 'Escala', 'Por Profissional'], icon: 'Users2', aliases: [], keywords: ['escala', 'profissional', 'cuidadora'] },
    ],
  },
  {
    path: '/recebimentos', title: 'Recebimentos', modulo: 'Financeiro', grupoLabel: 'Financeiro',
    breadcrumb: ['Financeiro', 'Recebimentos'], nivel: 1, icon: 'TrendingUp', emMenu: true,
    aliases: [], keywords: ['recebimento', 'financeiro', 'entrada'],
  },
  {
    path: '/pagamentos', title: 'Pagamentos', modulo: 'Financeiro', grupoLabel: 'Financeiro',
    breadcrumb: ['Financeiro', 'Pagamentos'], nivel: 1, icon: 'CreditCard', emMenu: true,
    aliases: [], keywords: ['pagamento', 'financeiro', 'saída'],
  },
  {
    path: '/adiantamentos', title: 'Adiantamentos', modulo: 'Financeiro', grupoLabel: 'Financeiro',
    breadcrumb: ['Financeiro', 'Adiantamentos'], nivel: 1, icon: 'Wallet', emMenu: true,
    aliases: [], keywords: ['adiantamento', 'financeiro'],
  },
  {
    path: '/despesas', title: 'Despesas', modulo: 'Financeiro', grupoLabel: 'Financeiro',
    breadcrumb: ['Financeiro', 'Despesas'], nivel: 1, icon: 'Receipt', emMenu: true,
    aliases: [], keywords: ['despesa', 'custo', 'financeiro'],
  },
  {
    path: '/fluxo-caixa', title: 'Fluxo de Caixa', modulo: 'Financeiro', grupoLabel: 'Financeiro',
    breadcrumb: ['Financeiro', 'Fluxo de Caixa'], nivel: 1, icon: 'BarChart3', emMenu: true,
    aliases: ['Caixa'], keywords: ['fluxo', 'caixa', 'financeiro'],
  },
  {
    path: '/competencias', title: 'Competências', modulo: 'Financeiro', grupoLabel: 'Financeiro',
    breadcrumb: ['Financeiro', 'Competências'], nivel: 1, icon: 'Layers', emMenu: true,
    aliases: [], keywords: ['competência', 'fechamento', 'financeiro'],
  },
  {
    path: '/conferencia-competencia', title: 'Conferência', modulo: 'Financeiro', grupoLabel: 'Financeiro',
    breadcrumb: ['Financeiro', 'Conferência'], nivel: 1, icon: 'ClipboardCheck', emMenu: true,
    aliases: ['Conferência de Competência'], keywords: ['conferência', 'competência', 'financeiro'],
  },
  {
    path: '/financeiro-config', title: 'Configuração', modulo: 'Financeiro', grupoLabel: 'Financeiro',
    breadcrumb: ['Financeiro', 'Configuração'], nivel: 1, icon: 'Landmark', emMenu: true,
    aliases: ['Configuração Financeira'], keywords: ['configuração', 'financeiro', 'parâmetro'],
    // BUSCA GLOBAL — FASE FINAL (2026-08-03): lacuna apontada pelo PO
    // (Financeiro › Configuração Financeira › Contratos & Faturamento /
    // Competências / Centros de Custo). 3 seções (`tabs`, ConfigFinanceiraPage.jsx)
    // não eram navegáveis por URL antes desta sprint. Suporte aditivo a
    // `?aba=` adicionado à página (mesmo padrão de /configuracoes).
    subRotas: [
      { id: 'contratos', title: 'Contratos & Faturamento', breadcrumb: ['Financeiro', 'Configuração', 'Contratos & Faturamento'], icon: 'FileSignature', aliases: [], keywords: ['contrato', 'faturamento', 'financeiro'] },
      { id: 'competencias', title: 'Competências', breadcrumb: ['Financeiro', 'Configuração', 'Competências'], icon: 'Layers', aliases: [], keywords: ['competência', 'configuração', 'financeiro'] },
      { id: 'centros', title: 'Centros de Custo', breadcrumb: ['Financeiro', 'Configuração', 'Centros de Custo'], icon: 'Landmark', aliases: ['Centro de Custo'], keywords: ['centro', 'custo', 'financeiro'] },
    ],
  },
  {
    path: '/leads', title: 'Leads', modulo: 'Comercial', grupoLabel: 'Comercial',
    breadcrumb: ['Comercial', 'Leads'], nivel: 1, icon: 'Users2', emMenu: true,
    aliases: ['CRM', 'Funil'], keywords: ['lead', 'crm', 'comercial', 'funil'],
  },
  {
    path: '/propostas', title: 'Propostas', modulo: 'Comercial', grupoLabel: 'Comercial',
    breadcrumb: ['Comercial', 'Propostas'], nivel: 1, icon: 'ClipboardList', emMenu: true,
    aliases: [], keywords: ['proposta', 'comercial', 'orçamento'],
  },
  {
    path: '/contratos', title: 'Contratos', modulo: 'Comercial', grupoLabel: 'Comercial',
    breadcrumb: ['Comercial', 'Contratos'], nivel: 1, icon: 'FileSignature', emMenu: true,
    aliases: [], keywords: ['contrato', 'comercial'],
  },
  {
    path: '/documentos-central', title: 'Central de Documentos', modulo: 'Documentos', grupoLabel: 'Documentos',
    breadcrumb: ['Documentos', 'Central de Documentos'], nivel: 1, icon: 'Sparkles', emMenu: true,
    aliases: ['Novo Documento', 'Gerar Documento', 'Painel de Documentos'], keywords: ['documento', 'gerar', 'wizard'],
    descricao: 'Painel de geração de documentos a partir de modelos (inclui o wizard "Novo", antes indexado como página separada — consolidado aqui, ver relatório).',
  },
  {
    path: '/documentos-central/todos', title: 'Gerados', modulo: 'Documentos', grupoLabel: 'Documentos',
    breadcrumb: ['Documentos', 'Gerados'], nivel: 2, icon: 'Files', emMenu: true,
    aliases: ['Documentos Gerados'], keywords: ['documento', 'gerado'],
  },
  {
    path: '/documentos-central/anexos', title: 'Anexos', modulo: 'Documentos', grupoLabel: 'Documentos',
    breadcrumb: ['Documentos', 'Anexos'], nivel: 2, icon: 'Paperclip', emMenu: true,
    aliases: [], keywords: ['anexo', 'arquivo', 'documento'],
  },
  {
    path: '/document-studio', title: 'Modelos', modulo: 'Documentos', grupoLabel: 'Documentos',
    breadcrumb: ['Documentos', 'Modelos'], nivel: 1, icon: 'Layers', emMenu: true,
    aliases: ['Document Studio', 'Templates'], keywords: ['modelo', 'template', 'documento'],
  },
  {
    path: '/biblioteca-componentes', title: 'Biblioteca de Componentes', modulo: 'Documentos', grupoLabel: 'Documentos',
    breadcrumb: ['Documentos', 'Biblioteca de Componentes'], nivel: 2, icon: 'Layers', emMenu: false,
    aliases: ['Biblioteca'], keywords: ['componente', 'documento', 'biblioteca'],
    descricao: 'Acessível hoje só por link direto — sem entrada própria em MENU_GROUPS (ver menuConfig.js).',
  },
  // ── Academia (ACADEMIA-001) ───────────────────────────────────────────────
  // Os 3 nós abaixo são exatamente as 3 rotas da Academia com entrada própria
  // em ROUTE_ROLES e item em MENU_GROUPS — os dois testes de consistência de
  // `routeTree.test.js` exigem esse espelhamento nos dois sentidos.
  // As 3 rotas com parâmetro do módulo (`/academia/curso/:cursoId`,
  // `/academia/aula/:aulaId`, `/academia/avaliacao/:avaliacaoId`) NÃO entram
  // aqui, pelo mesmo motivo que `/pacientes/:id` nunca entrou: esta árvore
  // alimenta a Busca Global, e um resultado cuja rota é um molde com `:param`
  // navegaria para uma URL literal inexistente. Elas continuam protegidas
  // pelo RBAC de `/academia` (ver App.jsx e lib/roles.js).
  {
    path: '/academia', title: 'Academia', modulo: 'Gerencial', grupoLabel: 'Gerencial',
    breadcrumb: ['Gerencial', 'Academia'], nivel: 1, icon: 'GraduationCap', emMenu: true,
    aliases: ['Treinamento', 'Cursos', 'Trilhas', 'Capacitação'],
    keywords: ['academia', 'treinamento', 'curso', 'aula', 'trilha', 'onboarding', 'aprender'],
    descricao: 'Trilhas, cursos e aulas de treinamento no produto.',
  },
  {
    path: '/academia/certificados', title: 'Certificados', modulo: 'Gerencial', grupoLabel: 'Gerencial',
    breadcrumb: ['Gerencial', 'Academia', 'Certificados'], nivel: 2, icon: 'Award', emMenu: true,
    aliases: ['Certificação'], keywords: ['certificado', 'certificação', 'academia', 'treinamento'],
  },
  {
    path: '/academia/admin', title: 'Gestão da Academia', modulo: 'Gerencial', grupoLabel: 'Gerencial',
    breadcrumb: ['Gerencial', 'Academia', 'Gestão da Academia'], nivel: 2, icon: 'Settings', emMenu: true,
    aliases: ['Administração da Academia', 'Curadoria'],
    keywords: ['academia', 'administração', 'catálogo', 'curadoria', 'progresso'],
  },
  {
    path: '/historico', title: 'Histórico', modulo: 'Gerencial', grupoLabel: 'Gerencial',
    breadcrumb: ['Gerencial', 'Histórico'], nivel: 1, icon: 'History', emMenu: true,
    aliases: [], keywords: ['histórico', 'log'],
    // BUSCA GLOBAL — FASE FINAL (2026-08-03): 2 abas (Radix Tabs controladas,
    // `abaHistorico`, HistoricoPage.jsx) não eram navegáveis por URL antes
    // desta sprint. Um hook que alimentava um 4º nível de Breadcrumb a
    // partir dessa mesma aba foi removido em DS-022 (2026-08-03, por falta
    // de consumidor visual) — não tinha relação com URL/`useSearchParams`,
    // então não há conflito em adicionar suporte a `?aba=` agora. Mesmo
    // padrão de /configuracoes.
    subRotas: [
      { id: 'pacientes', title: 'Histórico de Pacientes', breadcrumb: ['Gerencial', 'Histórico', 'Pacientes'], icon: 'UserCheck', aliases: [], keywords: ['histórico', 'paciente', 'log'] },
      { id: 'cuidadoras', title: 'Histórico de Profissionais', breadcrumb: ['Gerencial', 'Histórico', 'Profissionais'], icon: 'Users', aliases: ['Cuidadoras'], keywords: ['histórico', 'profissional', 'cuidadora', 'log'] },
    ],
  },
  {
    path: '/alertas', title: 'Alertas', modulo: 'Gerencial', grupoLabel: 'Gerencial',
    breadcrumb: ['Gerencial', 'Alertas'], nivel: 1, icon: 'Bell', emMenu: true,
    aliases: [], keywords: ['alerta', 'notificação', 'pendência'],
  },
  {
    path: '/relatorios', title: 'Relatórios', modulo: 'Gerencial', grupoLabel: 'Gerencial',
    breadcrumb: ['Gerencial', 'Relatórios'], nivel: 1, icon: 'FileText', emMenu: true,
    aliases: [], keywords: ['relatório', 'report'],
  },
  {
    path: '/configuracoes', title: 'Configurações', modulo: 'Administração', grupoLabel: 'Administração',
    breadcrumb: ['Administração', 'Configurações'], nivel: 1, icon: 'Settings', emMenu: true,
    aliases: ['Ajustes', 'Painel Administrativo'], keywords: ['configuração', 'administração', 'sistema'],
    // BUSCA GLOBAL — FASE 2: as 8 abas abaixo (ABAS_ADMIN, ConfiguracoesPage.jsx)
    // não tinham URL própria até esta sprint. Cada uma agora navega para
    // `/configuracoes?aba=<id>` (suporte aditivo, ver ConfiguracoesPage.jsx e
    // relatório da sprint) — a MESMA rota/RBAC de `/configuracoes`
    // (`ROUTE_ROLES['/configuracoes'] = ['admin']`), sem nenhuma permissão nova.
    subRotas: [
      {
        id: 'usuarios', title: 'Usuários', breadcrumb: ['Administração', 'Configurações', 'Usuários'],
        icon: 'UserCog', aliases: ['Acessos'], keywords: ['login', 'permissão', 'conta', 'usuário'],
      },
      {
        id: 'config_sistema', title: 'Sistema', breadcrumb: ['Administração', 'Configurações', 'Sistema'],
        icon: 'Building2',
        aliases: ['Configuração', 'Configurações', 'Parâmetros', 'Preferências', 'Settings', 'System'],
        keywords: ['empresa', 'configuração', 'administração', 'ambiente'],
        // BUSCA GLOBAL — FASE FINAL (2026-08-03): a aba "Sistema" renderiza
        // <ThemeEditorShell> (components/theme-editor/ThemeEditorShell.jsx),
        // que tem sua própria navegação lateral de 12 seções
        // (NAV_SECTIONS) — um 3º nível de navegação, sem URL própria antes
        // desta sprint. `secao` é aditivo a `?aba=config_sistema` (mesma
        // rota/RBAC de sempre). Suporte de leitura inicial adicionado a
        // ThemeEditorShell.jsx (prop `initialSectionId`) e propagado por
        // ConfiguracoesPage.jsx/AbaConfigSistema.
        // SDP-PO-013 rodada 20 (decisão do PO, 13/08/2026): as 5 seções de
        // chrome (Barra Lateral — Fundo/Cabeçalho/Rodapé/Menu e Cabeçalho
        // do Sistema) saíram do ThemeEditorShell — o chrome é SEMPRE o tema
        // institucional (modo Legado eliminado, ver AppShell.jsx). Removidas
        // daqui também para a Busca Global não oferecer telas que não
        // existem mais (um ?secao= inválido cai na 1ª seção — funcionaria,
        // mas seria um resultado fantasma). 12 → 7 seções.
        subSecoes: [
          { id: 'branding', title: 'Identidade da Empresa', icon: 'Building2', aliases: [], keywords: ['logo', 'marca', 'identidade'] },
          { id: 'buttons', title: 'Botões', icon: 'Settings', aliases: [], keywords: ['botão', 'cor', 'tema'] },
          { id: 'inputs', title: 'Campos de Formulário', icon: 'Settings', aliases: [], keywords: ['input', 'formulário', 'campo'] },
          { id: 'tables', title: 'Tabelas', icon: 'Settings', aliases: [], keywords: ['tabela', 'tema'] },
          { id: 'badges', title: 'Badges', icon: 'Settings', aliases: [], keywords: ['badge', 'tag', 'tema'] },
          { id: 'smartHeader', title: 'Smart Header', icon: 'Settings', aliases: [], keywords: ['smart header', 'ticker', 'tema'] },
          { id: 'advanced', title: 'Avançado', icon: 'Settings', aliases: [], keywords: ['avançado', 'tema'] },
        ],
      },
      {
        id: 'config_perfis', title: 'Perfis', breadcrumb: ['Administração', 'Configurações', 'Perfis'],
        icon: 'Users2', aliases: ['Roles', 'Permissões'], keywords: ['rbac', 'acesso', 'permissão', 'perfil'],
      },
      {
        id: 'config_modulos', title: 'Módulos', breadcrumb: ['Administração', 'Configurações', 'Módulos'],
        icon: 'Layers', aliases: ['Feature Flags', 'Recursos'], keywords: ['módulo', 'habilitar', 'recurso'],
      },
      {
        id: 'auditoria', title: 'Auditoria', breadcrumb: ['Administração', 'Configurações', 'Auditoria'],
        icon: 'History', aliases: ['Log de Alterações'], keywords: ['log', 'auditoria', 'rastreabilidade'],
      },
      {
        id: 'backup', title: 'Backup / Restauração', breadcrumb: ['Administração', 'Configurações', 'Backup / Restauração'],
        icon: 'DatabaseBackup', aliases: ['Backup', 'Restaurar', 'Formatar Sistema', 'Zerar Sistema'],
        keywords: ['backup', 'restauração', 'dados'],
      },
      {
        id: 'motor_escalas', title: 'Motor de Escalas', breadcrumb: ['Administração', 'Configurações', 'Motor de Escalas'],
        icon: 'SlidersHorizontal', aliases: ['Configuração de Escala'], keywords: ['plantão', 'escala', 'motor'],
        // BUSCA GLOBAL — FASE FINAL (2026-08-03): a aba "Motor de Escalas"
        // renderiza <AbaMotorEscalas> (components/MotorEscalasAdmin.jsx),
        // que tem 4 tabs internas (ABAS_MOTOR) — 3º nível de navegação, sem
        // URL própria antes desta sprint. Suporte de leitura inicial
        // adicionado a MotorEscalasAdmin.jsx (prop `initialAba`).
        subSecoes: [
          { id: 'tipos_atendimento', title: 'Tipos de Atendimento', icon: 'ClipboardList', aliases: [], keywords: ['escala', 'tipo', 'atendimento'] },
          { id: 'turnos', title: 'Turnos', icon: 'Calendar', aliases: [], keywords: ['escala', 'turno'] },
          { id: 'tipos_escala', title: 'Tipos de Escala', icon: 'SlidersHorizontal', aliases: [], keywords: ['escala', 'tipo'] },
          { id: 'regras', title: 'Regras', icon: 'ClipboardCheck', aliases: [], keywords: ['escala', 'regra'] },
        ],
      },
      {
        id: 'personalizar', title: 'Personalizar', breadcrumb: ['Administração', 'Configurações', 'Personalizar'],
        icon: 'Settings', aliases: ['Tema', 'Aparência', 'Cores'], keywords: ['tema', 'personalização', 'visual'],
      },
    ],
  },
  // CONSOLIDAÇÃO-002 (2026-08-03): os nós de topo '/usuarios' e '/backup'
  // (categoria "Páginas") foram removidos daqui — as rotas próprias que
  // representavam deixaram de existir (App.jsx: agora redirecionam para
  // /configuracoes?aba=...). Cada um continua indexado UMA única vez na
  // Busca Global, como sub-rota de Configurações (`subRotas` do nó
  // '/configuracoes' acima, via `getSubRoutes()`/SettingsProvider.js) — é
  // exatamente essa dupla indexação (nó de topo + subRota) que causava a
  // duplicidade de resultados na Busca Global que esta sprint elimina. Não
  // remover novamente estes dois nós de dentro de `subRotas` acima.
  {
    path: '/saude-sistema', title: 'Saúde do Sistema', modulo: 'Administração', grupoLabel: 'Administração',
    breadcrumb: ['Administração', 'Saúde do Sistema'], nivel: 1, icon: 'ShieldCheck', emMenu: true,
    aliases: ['System Health'], keywords: ['saúde', 'sistema', 'diagnóstico'],
  },
  {
    path: '/pendencias', title: 'Pendências', modulo: 'Administração', grupoLabel: 'Administração',
    breadcrumb: ['Administração', 'Pendências'], nivel: 1, icon: 'ClipboardCheck', emMenu: true,
    aliases: [], keywords: ['pendência', 'tarefa'],
  },
];

/**
 * @returns {RouteNode[]} nós de nível superior (sem `subRotas`), uma entrada por rota real.
 */
export function getTopLevelRoutes() {
  return ROUTE_TREE.map(({ subRotas, ...node }) => node);
}

/**
 * @typedef {object} SubRouteNode
 * @property {string} id
 * @property {string} title
 * @property {string[]} breadcrumb
 * @property {string} icon
 * @property {string[]} aliases
 * @property {string[]} keywords
 * @property {string} route — `${parentPath}?aba=${id}`
 * @property {string} parentPath — rota (RBAC) do nó pai
 * @property {string} parentTitle
 */

/**
 * @returns {SubRouteNode[]} todas as sub-rotas (seções internas sem URL própria) da árvore.
 *
 * BUSCA GLOBAL — FASE FINAL (2026-08-03): passou a também achatar um 3º
 * nível opcional (`subSecoes`, hoje só em `config_sistema` e
 * `motor_escalas`, dentro de `/configuracoes`) — seções internas de UMA
 * sub-rota, sem URL própria antes desta sprint. Rota resultante ganha um
 * parâmetro extra (`&secao=<id>`), aditivo ao `?aba=<id>` já existente,
 * mesma rota/RBAC do nó de topo. Uma sub-rota com `subSecoes` continua
 * aparecendo ELA MESMA como resultado (ex.: "Sistema") — as seções
 * aparecem COMO RESULTADOS ADICIONAIS, não em substituição.
 */
export function getSubRoutes() {
  return ROUTE_TREE.flatMap((node) => (node.subRotas || []).flatMap((sub) => {
    const { subSecoes, ...subSemSecoes } = sub;
    const base = {
      ...subSemSecoes,
      route: `${node.path}?aba=${sub.id}`,
      parentPath: node.path,
      parentTitle: node.title,
    };
    const secoes = (subSecoes || []).map((secao) => ({
      ...secao,
      breadcrumb: [...sub.breadcrumb, secao.title],
      route: `${node.path}?aba=${sub.id}&secao=${secao.id}`,
      parentPath: node.path,
      parentTitle: sub.title,
    }));
    return [base, ...secoes];
  }));
}

export default ROUTE_TREE;
