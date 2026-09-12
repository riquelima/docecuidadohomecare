// Rótulos, cores e helpers do módulo Propostas/Orçamentos — fonte única.
import { PROPOSTA_STATUS_COLORS } from '@/lib/statusColors';

export const STATUS_PROPOSTA = {
  rascunho: 'Rascunho',
  enviada: 'Enviada',
  em_negociacao: 'Em Negociação',
  aprovada: 'Aprovada',
  rejeitada: 'Rejeitada',
  expirada: 'Expirada',
  convertida: 'Convertida',
  // Versão anterior de uma proposta que já estava comunicada/negociada
  // quando uma nova versão foi criada. Imutável — preservada apenas para
  // consulta/auditoria (ver propostaVersioningService.js).
  historica: 'Histórica',
  // TASK-HML-007 (DEC-005/ADR-D033 — Workflow por Estados): estado
  // intermediário de uma V2 cujo workflow de versionamento ainda não
  // terminou (falhou em alguma etapa, ou está em andamento). Nunca gerado
  // manualmente — só pelo propostaVersioningService. Precisa de recuperação
  // explícita (Continuar/Cancelar) antes de virar uma proposta normal.
  processando_versionamento: 'Processando Versionamento',
};

// TASK-CRM-004: régua de avanço simples do card do Kanban (mesmo padrão de
// PROXIMA_TRANSICAO_MANUAL em contratosShared.js/PROXIMA_TRANSICAO_ADITIVO em
// aditivosShared.js) — rascunho→enviada→em_negociação→aprovada. Some quando
// não há próximo passo sequencial (aprovada em diante sai daqui: vira
// "Converter em Contrato", uma ação diferente, já existente no card).
// NUNCA aplicado como update direto — sempre via usePropostas.salvarProposta()
// (respeita o motor de versionamento, DEC-005/ADR-D033).
export const PROXIMA_TRANSICAO_PROPOSTA = {
  rascunho: { status: 'enviada', label: 'Marcar como Enviada' },
  enviada: { status: 'em_negociacao', label: 'Marcar como Em Negociação' },
  em_negociacao: { status: 'aprovada', label: 'Marcar como Aprovada' },
};

// Sprint "Padronização Global de Cores" (2026-07-09): fonte real agora é
// @/lib/statusColors.js (mapeada a partir da paleta oficial do funil
// comercial) — mantido o nome/export `STATUS_COLORS` para não quebrar os
// consumidores existentes.
export const STATUS_COLORS = PROPOSTA_STATUS_COLORS;

// Tom do Badge (design-system) por status — PLATFORM-CONSOLIDATION-001:
// unificado a partir de 2 cópias idênticas em PropostasPage.jsx e
// PropostaViewModal.jsx (mesmos valores, nenhuma divergência) — fonte única
// agora, mesmo padrão de STATUS_COLORS acima.
export const TOM_STATUS_PROPOSTA = {
  rascunho: 'attention',
  enviada: 'attention',
  em_negociacao: 'attention',
  aprovada: 'positive',
  rejeitada: 'critical',
  expirada: 'neutral',
  convertida: 'positive',
  historica: 'neutral',
  processando_versionamento: 'attention',
};

export const TIPOS_ITEM = {
  cuidador: 'Profissional',
  enfermagem: 'Enfermagem',
  fisioterapia: 'Fisioterapia',
  nutricao: 'Nutrição',
  fonoaudiologia: 'Fonoaudiologia',
  equipamento: 'Equipamento',
  insumo: 'Insumo',
  supervisao_enfermagem: 'Supervisão de Enfermagem',
  outros: 'Outros',
};

export const TIPO_ATENDIMENTO_PROPOSTA = {
  diurno_todos_dias: 'Diurno Todos os Dias',
  noturno_todos_dias: 'Noturno Todos os Dias',
  '24_horas': '24 Horas',
  seg_sex: 'Segunda a Sexta',
  fins_semana: 'Finais de Semana',
  '12x36_diurno': '12x36 Diurno',
  '12x36_noturno': '12x36 Noturno',
  '3_dias': '3 Dias por Semana',
  '4_dias': '4 Dias por Semana',
  '5_dias': '5 Dias por Semana',
  avulsos: 'Plantões Avulsos',
  personalizado: 'Personalizado',
};

// Mapeia o tipo de atendimento (catálogo unificado mig 049) para a modalidade do paciente.
// Usado na conversão Proposta → Paciente. Modalidades do plano assistencial
// são um vocabulário distinto (planoAssistencialShared.js).
export const MAP_TIPO_PARA_MODALIDADE = {
  diurno_todos_dias: 'diurno_todos_dias',
  noturno_todos_dias: 'noturno_todos_dias',
  '24_horas': '24_horas',
  seg_sex: 'seg_sex',
  fins_semana: 'fins_semana',
  '12x36_diurno': '12x36_diurno',
  '12x36_noturno': '12x36_noturno',
  '3_dias': '3_dias',
  '4_dias': '4_dias',
  '5_dias': '5_dias',
  avulsos: 'avulsos',
  personalizado: 'personalizado',
};

// TASK-CRM-006 — "Configuração Comercial": mapeamento 1:1 padrão de
// tipo_atendimento (operacional, Necessidade do Lead) → tipo_precificacao
// (comercial, Pricing Engine), exatamente o que a ADR-D018 já previa como
// "arquitetura evolutiva, não implementada nesta TASK" (ver ADR_INDEX.md).
//
// IMPORTANTE — não revoga a ADR-D018: os dois vocabulários continuam
// independentes; isto é só uma SUGESTÃO opcional (pré-preenche o formulário
// de "Gerar Proposta", nunca decide sozinho e nunca é gravado como se fosse
// dado confiável — o operador sempre pode trocar). Casos ambíguos (não dá
// pra saber quais dias sem perguntar) ficam de fora do mapa de propósito —
// `undefined` significa "sem sugestão, operador escolhe do zero".
export const SUGESTAO_TIPO_PRECIFICACAO = {
  diurno_todos_dias: 'doze_horas_diario',
  noturno_todos_dias: 'doze_horas_diario',
  '24_horas': 'vinte_quatro_horas',
  seg_sex: 'segunda_a_sexta',
  fins_semana: 'finais_de_semana',
  '12x36_diurno': 'doze_horas_diario',
  '12x36_noturno': 'doze_horas_diario',
  avulsos: 'quantidade_personalizada',
  // 3_dias/4_dias/5_dias/personalizado: nenhum código de tipo_precificacao
  // corresponde sem antes perguntar QUAIS dias — fica sem sugestão
  // (dias_personalizados é o mais próximo, mas exige a seleção manual dos
  // dias de qualquer forma, então não ganha nada pré-selecionar o tipo).
};

// TASK-COM-003 — rótulos do campo `tipo_precificacao` (vocabulário oficial do
// Pricing Engine, `apps/web/src/lib/pricingEngine`). Campo DISTINTO de
// `tipo_atendimento` acima: este descreve o atendimento operacional/
// assistencial (Escala), `tipo_precificacao` descreve exclusivamente a regra
// de cálculo comercial usada pelo motor. Apenas rótulos de exibição — nenhuma
// regra de cálculo vive aqui (a única fonte de cálculo é `pricingService`).
export const TIPO_PRECIFICACAO_PROPOSTA = {
  doze_horas_diario: '12 horas diário',
  vinte_quatro_horas: '24 horas',
  segunda_a_sexta: 'Segunda a sexta',
  segunda_a_sabado: 'Segunda a sábado',
  finais_de_semana: 'Somente finais de semana',
  dias_personalizados: 'Dias personalizados',
  quantidade_personalizada: 'Quantidade personalizada de plantões',
};

// Tipos de precificação cujo cálculo depende do período (dataInicio/dataFim)
// informado — usado apenas para decidir quais campos exibir no formulário
// (nunca para calcular quantidade/valor, que é sempre feito pelo motor).
export const TIPOS_PRECIFICACAO_COM_PERIODO = new Set(['finais_de_semana', 'dias_personalizados']);

export const PERIODICIDADE_PROPOSTA = { mensal: 'Mensal', quinzenal: 'Quinzenal', semanal: 'Semanal' };

export const DIAS_SEMANA_PROPOSTA = [
  { valor: 0, label: 'Dom' }, { valor: 1, label: 'Seg' }, { valor: 2, label: 'Ter' },
  { valor: 3, label: 'Qua' }, { valor: 4, label: 'Qui' }, { valor: 5, label: 'Sex' }, { valor: 6, label: 'Sáb' },
];

export { formatCurrency as formatBRL } from '@/lib/formatters'; // P4 alias

// subtotal de um item = quantidade × valor_unitario
export const subtotalItem = (it) => (Number(it?.quantidade) || 0) * (Number(it?.valor_unitario) || 0);

// total geral de uma lista de itens
export const totalProposta = (itens) => (itens || []).reduce((s, it) => s + subtotalItem(it), 0);

// ─── Auditoria de Envio/Aceite (Consolidação Comercial — achado C3) ──────────
// As migrations 093 (propostas) e 094 (contratos) criaram os campos de
// auditoria de envio/aceite, mas nenhum fluxo os preenchia — perda permanente
// de rastro comercial. A regra "que carimbo uma transição de status gera" é
// PURA e mora aqui (fonte única); quem aplica é o caminho já sancionado de
// escrita (`propostaVersioningService.processarEdicaoProposta`) — nunca as
// telas, nunca update paralelo.
//
// Vocabulários abaixo espelham EXATAMENTE os selects da migration 093 —
// nunca acrescentar valor aqui sem migration correspondente.
export const CANAIS_ENVIO_PROPOSTA = {
  whatsapp: 'WhatsApp', email: 'E-mail', telefone: 'Telefone',
  presencial: 'Presencial', outro: 'Outro',
};
export const FORMAS_ACEITE_PROPOSTA = {
  whatsapp: 'WhatsApp', email: 'E-mail', assinatura_digital: 'Assinatura digital',
  presencial: 'Presencial', telefone: 'Telefone', outro: 'Outro',
};

/**
 * Monta o carimbo de auditoria de uma transição de status da Proposta.
 * PURA — zero IO. Idempotente: nunca sobrescreve envio/aceite já registrado
 * (reprocessar a mesma transição não altera o rastro original).
 *
 * Campos de contexto opcionais (canal_envio/forma_aceite/aceite_por) viajam
 * dentro de `dadosEditados` — são colunas reais da collection, preenchidas
 * pelo diálogo de transição (TransicaoComercialDialog) quando o operador
 * informa; na ausência deles o carimbo automático (data/quem/origem) é
 * gravado mesmo assim, para nunca perder a auditoria mínima.
 *
 * `origem` preparado para a ISA (mig 093: manual|sistema|isa).
 *
 * @returns {object} patch a mesclar no payload (ou {} se não há transição auditável)
 */
export function montarAuditoriaTransicaoProposta(propostaAtual, dadosEditados, operadorId, origem = 'manual') {
  const patch = {};
  const statusAnterior = propostaAtual?.status || '';
  const statusNovo = dadosEditados?.status || statusAnterior;
  const agoraISO = new Date().toISOString();

  // Envio — primeira vez que a proposta chega a "enviada".
  if (statusNovo === 'enviada' && statusAnterior !== 'enviada' && !propostaAtual?.data_envio) {
    patch.data_envio = agoraISO;
    patch.enviado_por = dadosEditados?.enviado_por || operadorId || 'sistema';
    if (dadosEditados?.canal_envio) patch.canal_envio = dadosEditados.canal_envio;
    patch.origem_execucao = dadosEditados?.origem_execucao || origem;
  }

  // Aceite — primeira vez que a proposta chega a "aprovada".
  if (statusNovo === 'aprovada' && statusAnterior !== 'aprovada' && !propostaAtual?.data_aceite) {
    patch.data_aceite = agoraISO;
    patch.aceite_por = dadosEditados?.aceite_por || operadorId || 'sistema';
    if (dadosEditados?.forma_aceite) patch.forma_aceite = dadosEditados.forma_aceite;
    patch.origem_execucao = dadosEditados?.origem_execucao || origem;
  }

  return patch;
}
