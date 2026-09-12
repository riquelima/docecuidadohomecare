/**
 * atividadeEngine/errorCodes.js
 * EPIC-CRM-002 — Consolidação do Fluxo Comercial Oficial.
 *
 * LEAF NODE — zero imports de outros módulos.
 *
 * Códigos de erro do domínio Atividade Comercial (substitui lead_followups).
 * Namespace AT (Atividade).
 */

export const AT_ERROR_CODES = Object.freeze({
  AT001: 'AT001', // entity_type ausente ou inválido
  AT002: 'AT002', // entity_id ausente
  AT003: 'AT003', // tipo de atividade ausente ou inválido
  AT004: 'AT004', // descricao ausente (obrigatória)
  AT005: 'AT005', // status inválido
  AT006: 'AT006', // tentativa de alterar atividade já concluída/cancelada
});

export const AT_MESSAGES = Object.freeze({
  [AT_ERROR_CODES.AT001]: 'Tipo de entidade (entity_type) é obrigatório e deve ser válido.',
  [AT_ERROR_CODES.AT002]: 'Identificador da entidade (entity_id) é obrigatório.',
  [AT_ERROR_CODES.AT003]: 'Tipo de atividade é obrigatório e deve ser um dos tipos válidos.',
  [AT_ERROR_CODES.AT004]: 'Descrição da atividade é obrigatória.',
  [AT_ERROR_CODES.AT005]: 'Status informado não é válido.',
  [AT_ERROR_CODES.AT006]: 'Não é possível alterar uma atividade já concluída ou cancelada.',
});

/** Tipos válidos de atividade comercial. */
export const TIPOS_ATIVIDADE = Object.freeze({
  LIGACAO: 'ligacao',
  WHATSAPP: 'whatsapp',
  EMAIL: 'email',
  VISITA: 'visita',
  REUNIAO: 'reuniao',
  FOLLOWUP: 'followup',
  TAREFA: 'tarefa',
  LEMBRETE: 'lembrete',
});

/** Status válidos de uma atividade. */
export const STATUS_ATIVIDADE = Object.freeze({
  ABERTO: 'aberto',
  CONCLUIDO: 'concluido',
  CANCELADO: 'cancelado',
});

/** Entity types válidos para atividades comerciais. */
export const ENTITY_TYPES_ATIVIDADE = Object.freeze({
  LEAD: 'lead',
  CLIENTE: 'cliente',
  ESTUDO_COMERCIAL: 'estudo_comercial',
  // Bug de Homologação — Versionamento de Propostas: precisa registrar
  // Atividade Comercial ao criar uma nova versão (mig 053 adiciona o mesmo
  // valor ao select `atividades_comerciais.entity_type` no PocketBase).
  PROPOSTA: 'proposta',
});

/** Resultado de sucesso. */
export const resultadoSucesso = (dados) => ({ ok: true, dados });

/** Resultado de erro. */
export const resultadoErro = (codigo, mensagemExtra, detalhes = {}) => ({
  ok: false,
  erro: {
    codigo,
    mensagem: mensagemExtra || AT_MESSAGES[codigo] || 'Erro no domínio Atividade Comercial.',
    ...detalhes,
  },
});
