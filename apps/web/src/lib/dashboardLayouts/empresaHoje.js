/**
 * dashboardLayouts/empresaHoje.js — TASK-DASH-002
 * Layout "Minha Empresa Hoje". Configuração PURA de apresentação — recorte
 * condensado do mesmo dashboardEngine, para leitura rápida por qualquer
 * usuário autorizado do sistema (visão de estado atual, sem gráficos
 * detalhados).
 *
 * Público: todos os perfis autenticados/autorizados (enunciado da
 * TASK-DASH-002: "todos os usuários autorizados"). Lista alinhada com a
 * mesma abrangência que `roles.js` já usava para a rota `/dashboard`
 * legada (leitura ampla, exceto nenhum perfil sem sessão).
 */
export const empresaHoje = {
  id: 'empresaHoje',
  nome: 'Minha Empresa Hoje',
  descricao: 'Resumo rápido do estado atual da operação — contratos, competências e alertas em destaque.',
  icone: 'Home',
  ordem: 3,
  permissoes: ['admin', 'financeiro', 'coordenacao', 'enfermagem', 'comercial', 'rh', 'visualizacao', 'cuidador'],
  componentes: {
    resumoExecutivo: true,
    alertas: true,
    kpis: ['contratos', 'competencias'],
    graficos: [],
    tabelas: [],
  },
};

export default empresaHoje;
