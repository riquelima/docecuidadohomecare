/**
 * dashboardLayouts/operacional.js — TASK-DASH-002
 * Layout "Dashboard Operacional". Configuração PURA de apresentação —
 * mesmo dashboardEngine do layout Executivo, apenas um subconjunto de
 * seções voltado ao acompanhamento diário da coordenação (Comercial,
 * Contratos, Competências e seus alertas/tabelas — sem os indicadores
 * financeiros de Receita/Pagamento/Margem/Fluxo de Caixa, que pertencem
 * à visão Executiva).
 *
 * Público: "coordenação, administrativo" (enunciado da TASK-DASH-002).
 * Nota de mapeamento: `roles.js` (ROLES) não define um perfil distinto
 * chamado "administrativo" — os 8 perfis oficiais são admin, financeiro,
 * coordenacao, enfermagem, comercial, rh, cuidador, visualizacao. Mapeado
 * "administrativo" → 'admin' (que já tem acesso irrestrito via
 * `podeAcessar`), preservando a intenção do enunciado sem criar um novo
 * perfil fora do RBAC existente.
 *
 * EPIC-CRM-001: `coordenacao` é também o perfil mapeado para "Supervisor" do
 * Pipeline Comercial (ver `permissions.js`) — por isso este layout (o
 * acompanhamento diário da coordenação) ganha o KPI `leads` e o gráfico
 * `leadsPipeline`, além dos já existentes de Comercial/Contratos/
 * Competências. Nenhum dashboard novo foi criado — apenas mais uma seção do
 * mesmo `dashboardEngine`/`dashboardService` já oficiais.
 */
// AJUSTE 2026-08-03 (a pedido do usuário — "incluir o executive briefing em
// operacional e suprimir a descrição do dashboard operacional"): antes,
// este era o único dos 3 layouts com `resumoExecutivo:false`, e por isso o
// único que ainda dependia do subtítulo estático (`descricao`, acima) como
// texto de contexto — Executivo e Minha Empresa Hoje já tinham migrado para
// o Executive Brief dinâmico (`brief`/`frasesPorGrupo`, em
// `DashboardPage.jsx`, FASE 1 WAVE DASHBOARD IMPLEMENTATION 2026-08-03),
// que resume "como estamos" com dados reais em vez de uma frase fixa.
// `resumoExecutivo:true` liga esse mesmo mecanismo aqui: nenhum código novo
// foi necessário — `KPI_PRINCIPAL_POR_LAYOUT.operacional: 'competencias'`
// (o grupo mais urgente para a coordenação: o que está "em apuração" exige
// ação hoje) já existia em `DashboardPage.jsx`, assim como a lógica que
// suprime `descricao` como subtítulo quando o Brief está ativo
// (`subtitlePagina = c.resumoExecutivo ? undefined : layout.descricao`) —
// exatamente o "suprimir a descrição" pedido. `descricao` (acima) não
// alimenta mais nenhum texto visível na tela — o `<title>` da aba usa
// `layout.nome`, não `layout.descricao` (conferido em `DashboardPage.jsx`)
// — mas fica mantida no objeto como documentação do propósito do layout,
// caso volte a ser útil no futuro (ex.: tooltip, meta description).
// GL-004 (2026-08-24) — este layout ganha `leadsPorOrigem`/`leadsPorResponsavel`
// (antes só no Executivo, ver `executivo.js`): achado da auditoria de vídeo de
// 23/08 — os dois gráficos já existiam duplicados em ambos os dashboards; como
// "de onde vêm os leads"/"quem está atendendo" são perguntas de coordenação
// operacional do dia a dia (não de tendência financeira), ficam só aqui agora,
// ao lado do `leadsPipeline` que já vivia neste layout. Nenhum gráfico novo
// foi criado — só removida a duplicação com o Executivo.
export const operacional = {
  id: 'operacional',
  nome: 'Dashboard Operacional',
  descricao: 'Indicadores de Leads, Comercial, Contratos e Competências — acompanhamento diário da coordenação.',
  icone: 'ClipboardList',
  ordem: 2,
  permissoes: ['admin', 'coordenacao'],
  componentes: {
    resumoExecutivo: true,
    alertas: true,
    kpis: ['leads', 'comercial', 'contratos', 'competencias'],
    // DASHBOARD EXPERIENCE REFINEMENT (2026-08-24) — `competenciasPorStatus`
    // removido: contava exatamente os mesmos 5 estados (aberta/em_apuracao/
    // fechada/reaberta/cancelada), sobre o mesmo `competenciasEscopo`, que os
    // 5 KPI cards da seção "Competências" desta mesma tela já mostram —
    // duplicação confirmada por leitura de `indicators.js`
    // (`indicadoresCompetencias`/`serieCompetenciasPorStatus`, mesma fonte,
    // mesma agregação). `leadsPipeline` virou funil real (`funilComercial`,
    // `DashboardPage.jsx`) — mesma chave de layout, só a forma visual mudou.
    graficos: ['leadsPipeline', 'leadsPorOrigem', 'leadsPorResponsavel', 'novosContratosPorMes', 'conversaoPropostas'],
    tabelas: ['competenciasEmAlerta', 'contratosVencendo'],
  },
};

export default operacional;
