/**
 * dashboardLayouts/executivo.js — TASK-DASH-002
 * Layout "Dashboard Executivo". Configuração PURA de apresentação — declara
 * apenas quais seções (KPIs/Gráficos/Tabelas/Alertas) aparecem e em que
 * ordem. Nenhum cálculo, nenhuma consulta, nenhuma regra de negócio vive
 * aqui — todos os valores exibidos vêm prontos de `dashboardEngine` via
 * `dashboardService`.
 *
 * Público: admin, financeiro — visão completa para decisão estratégica.
 *
 * GL-004 (2026-08-24) — REDESENHO DE ESCOPO. Achado da auditoria de vídeo de
 * 23/08 ("Executivo e Operacional são ~90% os mesmos widgets"): antes deste
 * ajuste, este layout incluía TODOS os grupos/gráficos que o Operacional já
 * mostra (leads, pipeline comercial, conversão de propostas, competências por
 * status, tabelas de detalhamento) MAIS os 4 gráficos financeiros — ou seja,
 * era literalmente "Operacional + Financeiro", não uma visão estratégica
 * própria. Pergunta que este dashboard responde agora (missão GL-004, §3.1):
 * "como está a saúde do negócio e para onde ele está indo?" — não "o que
 * precisa de ação hoje?" (essa é a pergunta do Operacional).
 *
 * Removido daqui (passa a viver SÓ no Operacional, que é quem usa esses dados
 * para agir): grupo de KPI `leads` (funil operacional lead-a-lead), grupo
 * `competencias` (a quebra por status é rotina operacional; o risco
 * financeiro de competência em apuração já aparece agregado dentro de
 * `financeiro`), gráficos `conversaoPropostas` (pizza) e `competenciasPorStatus`
 * (pizza) — detalhamento operacional, não decisório —, `leadsPorOrigem`/
 * `leadsPorResponsavel`/`leadsPipeline` — granularidade de lead individual —,
 * e as tabelas `competenciasEmAlerta`/`contratosVencendo` — filas de ação do
 * dia a dia, não indicador de tendência. Mantido/priorizado: os 4 gráficos
 * financeiros (receita, pagamento, fluxo de caixa, margem — únicos exclusivos
 * deste layout), `contratos` (estoque + fluxo + proxy de crescimento/churn) e
 * `comercial` no nível consolidado (Nº Propostas/Taxa de Conversão/Valor
 * Total/Valor Médio — "conversão comercial consolidada" pedida pela missão,
 * sem a lista de propostas individuais). Nenhum dado novo foi calculado — só
 * qual recorte do MESMO `dashboardEngine` este layout expõe.
 */
export const executivo = {
  id: 'executivo',
  nome: 'Dashboard Executivo',
  descricao: 'Saúde financeira e comercial consolidada — receita, margem, fluxo de caixa, contratos e conversão. Indicadores oficiais para decisão estratégica.',
  icone: 'BarChart2',
  ordem: 1,
  permissoes: ['admin', 'financeiro'],
  componentes: {
    resumoExecutivo: true,
    alertas: true,
    // Grupos de KPI — cada chave corresponde a uma seção já existente no
    // payload de `dashboardEngine` (dados.comercial/contratos/competencias,
    // e "financeiro" agrega receita+pagamento+margem).
    kpis: ['financeiro', 'contratos', 'comercial'],
    // Chaves de dados.graficos.* — só tendência/evolução, sem detalhamento
    // operacional (esse vive no layout `operacional`).
    graficos: ['fluxoCaixa', 'margemPorMes', 'receitaPorMes', 'pagamentoPorMes', 'novosContratosPorMes'],
    // Sem tabelas de fila de ação neste layout (ver nota acima) — quem
    // precisa agir sobre competências em alerta/contratos vencendo usa o
    // Dashboard Operacional, onde essas tabelas continuam existindo.
    tabelas: [],
  },
};

export default executivo;
