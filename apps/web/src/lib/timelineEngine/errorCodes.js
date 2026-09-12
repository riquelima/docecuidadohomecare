/**
 * timelineEngine/errorCodes.js
 * EPIC-CRM-002 — Consolidação do Fluxo Comercial Oficial.
 *
 * LEAF NODE — zero imports de outros módulos.
 *
 * Códigos de erro do domínio Timeline Events (collection universal).
 * Namespace TL (Timeline).
 */

export const TL_ERROR_CODES = Object.freeze({
  TL001: 'TL001', // entity_type ausente ou inválido
  TL002: 'TL002', // entity_id ausente
  TL003: 'TL003', // event_type ausente
  TL004: 'TL004', // actor ausente
});

export const TL_MESSAGES = Object.freeze({
  [TL_ERROR_CODES.TL001]: 'Tipo de entidade (entity_type) é obrigatório e deve ser um dos tipos válidos.',
  [TL_ERROR_CODES.TL002]: 'Identificador da entidade (entity_id) é obrigatório.',
  [TL_ERROR_CODES.TL003]: 'Tipo de evento (event_type) é obrigatório.',
  [TL_ERROR_CODES.TL004]: 'Ator (actor) é obrigatório.',
});

/**
 * Tipos de entidade válidos para timeline_events.
 * Reutilizável por qualquer domínio do sistema.
 */
export const ENTITY_TYPES = Object.freeze({
  LEAD: 'lead',
  CLIENTE: 'cliente',
  ESTUDO_COMERCIAL: 'estudo_comercial',
  PROPOSTA: 'proposta',
  PACIENTE: 'paciente',
  CONTRATO: 'contrato',
  COMPETENCIA: 'competencia',
  SIMULACAO: 'simulacao',
  // BUGFIX-003 (07/08/2026) — Processo Operacional (Substituições) precisava
  // registrar timeline para `atendimentos` e não havia nenhum entity_type
  // para o domínio Operacional. `entity_type` é campo `text` livre no schema
  // de `timeline_events` (sem enum no banco) — esta é a única mudança
  // necessária para habilitar o domínio, sem migration.
  ATENDIMENTO: 'atendimento',
});

/** Resultado de sucesso. */
export const resultadoSucesso = (dados) => ({ ok: true, dados });

/** Resultado de erro. */
export const resultadoErro = (codigo, mensagemExtra, detalhes = {}) => ({
  ok: false,
  erro: {
    codigo,
    mensagem: mensagemExtra || TL_MESSAGES[codigo] || 'Erro no domínio Timeline.',
    ...detalhes,
  },
});
