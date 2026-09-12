// ── F2: Estrutura de grupos para navegação accordion ──────────────────────────
// Ícones como strings — resolvidos em Sidebar.jsx via ICON_MAP.
// Para adicionar um módulo: inserir um item no grupo correto e mapear em ROUTE_ROLES.
// Reorganização do menu lateral (2026-07-23, pedido explícito do usuário):
// ordem dos grupos alterada para Comercial, Documentos, Assistência,
// Financeiro, Gerencial, Administração, com separador visual entre
// Assistência/Financeiro e entre Gerencial/Administração (ver
// `separatorBefore` nos grupos `financeiro` e `administracao`, consumido
// por Sidebar.jsx). Nenhum id, path, ícone, submenu, RBAC (ROUTE_ROLES em
// roles.js) ou lógica de abertura/fechamento de grupo foi alterado — só a
// posição dos grupos neste array e a flag visual de separador.
export const MENU_GROUPS = [
  {
    id: 'comercial',
    label: 'Comercial',
    icon: 'Briefcase',
    items: [
      { label: 'Leads',      path: '/leads',      icon: 'Users2' },
      { label: 'Propostas',  path: '/propostas',  icon: 'ClipboardList' },
      { label: 'Contratos',  path: '/contratos',  icon: 'FileSignature' },
    ],
  },
  {
    // Grupo de topo "Documentos" (Document Center, SDP-4). Distinto do item
    // "Documentos" de RH/cuidadoras (`/documentos`, grupo Administração) —
    // este é o ecossistema documental (modelos, geração, anexos).
    //
    // Fluxo oficial único, sem módulo/tela paralela: Novo → Modelos →
    // Gerados → Anexos. "Modelos" (Document Studio, `/document-studio`) é a
    // única tela de gestão/consulta de modelos — não existe mais "Painel",
    // "Biblioteca" ou "Publicações" como entradas de menu (as rotas
    // `/documentos-central` e `/biblioteca-componentes` continuam
    // acessíveis por link direto/botão de cabeçalho, só sem entrada própria
    // aqui). "Publicações" foi eliminada em definitivo (rota, tela e
    // componente removidos) — todos os 6 perfis com acesso documental
    // (admin/coordenacao/rh/financeiro/comercial/enfermagem) usam "Modelos";
    // a diferença entre perfis é só a capacidade visível dentro da tela
    // (`capacidadesModelos()`, `lib/roles.js`), nunca uma tela separada.
    //
    // Consolidação e homologação de RBAC/navegação documental encerradas
    // (CONSOLIDATION-003, 2026-08-02) — este grupo está estável; mudanças
    // futuras são evolução funcional, não migração.
    id: 'documentos-central',
    label: 'Documentos',
    icon: 'FileText',
    items: [
      { label: 'Novo',        path: '/documentos-central?gerar=1',     icon: 'Sparkles' },
      { label: 'Modelos',     path: '/document-studio',                icon: 'Layers' },
      { label: 'Gerados',     path: '/documentos-central/todos',       icon: 'Files' },
      { label: 'Anexos',      path: '/documentos-central/anexos',      icon: 'Paperclip' },
    ],
  },
  {
    id: 'operacional',
    label: 'Assistência',
    icon: 'Activity',
    items: [
      { label: 'Pacientes',             path: '/pacientes',             icon: 'UserCheck' },
      { label: 'Profissionais',         path: '/cuidadoras',            icon: 'Users' },
      { label: 'PAD',                   path: '/plano-assistencial',    icon: 'ClipboardPlus' },
      { label: 'Reabilitação',          path: '/eventos-assistenciais', icon: 'Stethoscope' },
      { label: 'Escala',                path: '/escala',                icon: 'Calendar' },
      // "Agenda" pedida na sprint ainda não existe como página/rota própria —
      // não incluída aqui para não linkar para uma tela inexistente. Ver
      // observação enviada ao usuário sobre este item.
    ],
  },
  {
    // separatorBefore: renderiza um divisor visual acima deste grupo na
    // Sidebar (reorganização de menu, 2026-07-23, pedido explícito do
    // usuário) — não afeta id/path/ícone/RBAC/comportamento, só visual.
    separatorBefore: true,
    id: 'financeiro',
    label: 'Financeiro',
    icon: 'DollarSign',
    items: [
      { label: 'Recebimentos',           path: '/recebimentos',           icon: 'TrendingUp' },
      { label: 'Pagamentos',             path: '/pagamentos',             icon: 'CreditCard' },
      { label: 'Adiantamentos',          path: '/adiantamentos',          icon: 'Wallet' },
      { label: 'Despesas',               path: '/despesas',               icon: 'Receipt' },
      { label: 'Fluxo de Caixa',         path: '/fluxo-caixa',            icon: 'BarChart3' },
      { label: 'Competências',           path: '/competencias',           icon: 'Layers' },
      { label: 'Conferência',            path: '/conferencia-competencia', icon: 'ClipboardCheck' },
      // Renomeado a pedido do usuário em 2026-07-09. Fica sem ambiguidade
      // por estar aninhado no grupo "Financeiro" (não colide com a página
      // "Configurações" de Administração, que é um grupo separado).
      { label: 'Configuração', path: '/financeiro-config',      icon: 'Landmark' },
    ],
  },
  {
    id: 'gerencial',
    label: 'Gerencial',
    icon: 'BarChart2',
    items: [
      { label: 'Dashboard',  path: '/dashboard',  icon: 'LayoutDashboard' },
      { label: 'Relatórios', path: '/relatorios', icon: 'FileText' },
      { label: 'Histórico',  path: '/historico',  icon: 'History' },
      { label: 'Alertas',    path: '/alertas',    icon: 'Bell' },
      // ── Academia (ACADEMIA-001) ────────────────────────────────────────
      // ITEM DE GRUPO EXISTENTE, não grupo próprio. A leitura inicial pedia
      // um grupo "Academia" (o módulo tem três destinos e é transversal a
      // todos os domínios), mas a estrutura de 6 grupos desta Sidebar é
      // CONTRATO VERIFICADO, não convenção: `Sidebar.documentStudio.test.jsx`
      // afirma a lista exata e a ordem dos 6 rótulos, e
      // `ux002.consolidation.test.jsx` afirma os 5 separadores da Sidebar
      // colapsada, um por grupo. Um 7º grupo quebraria os dois — e trocar o
      // contrato de navegação de toda a plataforma para acomodar um módulo
      // novo é decisão de PO, não efeito colateral de uma integração.
      //
      // Entre os 6 grupos, "Gerencial" é o único hospedeiro sem efeito
      // colateral de RBAC: já contém `/dashboard`, a única rota liberada aos
      // 8 perfis, então o grupo JÁ aparece para todo mundo — inclusive
      // `cuidador` e `visualizacao`. Pendurar a Academia aqui não torna
      // nenhum grupo visível para quem não o via antes, que é exatamente o
      // que aconteceria em "Administração" (hoje só admin/coordenação).
      //
      // "Gestão da Academia" não se chama só "Administração" de propósito:
      // já existe um GRUPO com esse rótulo, e dois nós homônimos na mesma
      // árvore de navegação são ambíguos para quem lê a tela (e para quem
      // busca por texto). O item só aparece para admin, por RBAC.
      { label: 'Academia',           path: '/academia',              icon: 'GraduationCap' },
      { label: 'Certificados',       path: '/academia/certificados', icon: 'Award' },
      { label: 'Gestão da Academia', path: '/academia/admin',        icon: 'Settings' },
    ],
  },
  {
    // separatorBefore: ver comentário no grupo `financeiro` acima — mesma
    // reorganização (2026-07-23), mesmo motivo, só visual.
    separatorBefore: true,
    id: 'administracao',
    label: 'Administração',
    icon: 'Settings',
    items: [
      {
        label: 'Configurações',
        path: '/configuracoes',
        icon: 'Settings',
        // roleVariants: label/ícone diferente por role sem duplicar o path
        roleVariants: { gerencial: { label: 'Personalizar', icon: 'Palette' } },
      },
      // EPIC-022 Fase 2 (Reorganização da Central de Documentos) — "Modelos"
      // (/gestao-documentos) aposentado: sua aba "Templates" apontava para a
      // collection legada `templates`, zerada e sem reposição desde a Base
      // Zero (EPIC-022 Fase 1) + SDP Cutover Final — Document Studio é o
      // único caminho de criação de template desde então. Suas outras 2 abas
      // ("Gerar Documento"/"Documentos Gerados") já têm equivalente completo
      // em Central de Documentos: GerarDocumentoWizard (DocumentCenterPainelPage)
      // e "Todos os Documentos" (DocumentCenterPage), ambos já SDP-based.
      // Rota preservada como redirect (App.jsx) para não quebrar links antigos.
      // "Biblioteca" (movida para o grupo "Documentos" nesta mesma Fase 2 —
      // ver acima) foi removida daqui para não duplicar a entrada de menu
      // para a mesma rota/RBAC.
      //
      // Consolidação Documentos/Anexos — correção de escopo (2026-07-23,
      // pedido explícito do usuário): item "Documentos" (RH/cuidadoras,
      // /documentos, DocumentosPage.jsx — sistema de documentos com
      // vencimento distinto do DMS de Anexos) REMOVIDO deste array. Rota,
      // import e RBAC removidos de App.jsx/roles.js (não preservados como
      // redirect desta vez — pedido explícito do usuário de remover
      // referências órfãs, não só ocultar do menu). A gestão documental de
      // Profissionais passa a viver exclusivamente no módulo Documentos
      // (/documentos-central/anexos, entidade `cuidadoras` já suportada por
      // `anexosService`). Arquivo `DocumentosPage.jsx` e seus componentes
      // exclusivos (`DocumentoFormModal.jsx`, `DocumentoAlertCard.jsx`,
      // `hooks/useDocumentos.js`) foram removidos do repositório.
      { label: 'Saúde do Sistema',    path: '/saude-sistema', icon: 'ShieldCheck' },
      { label: 'Pendências',          path: '/pendencias',    icon: 'ClipboardCheck' },
    ],
  },
];

export const DEFAULT_MENU_PATHS = [
  '/dashboard',
  '/cuidadoras',
  '/pacientes',
  '/propostas',
  '/contratos',
  '/plano-assistencial',
  '/escala',
  '/adiantamentos',
  '/pagamentos',
  '/recebimentos',
  '/despesas',
  '/fluxo-caixa',
  '/historico',
  '/alertas',
  '/relatorios',
  '/financeiro-config',
  '/conferencia-competencia',
  '/competencias',
];

// BUGFIX-001 (CLEAN-002, achado #1) — "Fase 3" mencionada no comentário
// original: getMenuOrder()/saveMenuOrder()/resetMenuOrder() (localStorage
// `dc_menu_order`) foram removidas. A ordem personalizada do menu agora vive
// exclusivamente em `preferences.menu.order` (PREFERENCE_DEFAULTS.menu.order,
// configurationEngine.js) — o mecanismo real já usado por ConfiguracoesPage.jsx
// (updatePreference) e agora também lido por Sidebar.jsx. A leitura de
// migração de dados antigos em `dc_menu_order` (para instalações com valor
// salvo antes desta correção) continua em configurationEngine.js —
// migrateFromLocalStorage — intocada; não é código morto, é migração de
// dados de usuário, fora do escopo desta correção.
