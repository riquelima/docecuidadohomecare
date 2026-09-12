/**
 * timelineEngine/index.js
 * EPIC-CRM-002 — Consolidação do Fluxo Comercial Oficial.
 *
 * Engine PURO — zero IO, zero PocketBase, zero React.
 *
 * Responsabilidade: validação e construção de eventos para a collection
 * `timeline_events` (histórico universal auditável). Reutilizável por
 * qualquer domínio do sistema (Lead, Cliente, EC, Proposta, Paciente,
 * Contrato, Competência, Simulação).
 *
 * Não substitui `timelineShared` (que monta entradas para o campo JSON
 * embutido `timeline` de collections existentes). Ambos coexistem:
 * - timelineShared → campo JSON (cache de leitura rápida, mantido por compatibilidade)
 * - timelineEngine → collection `timeline_events` (fonte oficial de auditoria)
 *
 * Referência: docs/crm/anexos/DOMAIN_MODEL_CRM.md §"Timeline Events"
 *
 * Convenção de retorno: { ok:true, dados } | { ok:false, erro:{codigo,mensagem} }
 */

import {
  TL_ERROR_CODES,
  TL_MESSAGES,
  ENTITY_TYPES,
  resultadoSucesso,
  resultadoErro,
} from './errorCodes.js';

const ENTITY_TYPES_VALIDOS = Object.values(ENTITY_TYPES);

// ─── Validações públicas ──────────────────────────────────────────────────────

/**
 * Valida os campos obrigatórios para criação de um evento de timeline.
 *
 * @param {{ entity_type?: string, entity_id?: string, event_type?: string, actor?: string }} dados
 */
export function validarEvento(dados = {}) {
  const { entity_type, entity_id, event_type, actor } = dados;

  if (!entity_type || !ENTITY_TYPES_VALIDOS.includes(entity_type)) {
    return resultadoErro(TL_ERROR_CODES.TL001);
  }

  if (!entity_id || !String(entity_id).trim()) {
    return resultadoErro(TL_ERROR_CODES.TL002);
  }

  if (!event_type || !String(event_type).trim()) {
    return resultadoErro(TL_ERROR_CODES.TL003);
  }

  if (!actor || !String(actor).trim()) {
    return resultadoErro(TL_ERROR_CODES.TL004);
  }

  return resultadoSucesso(true);
}

/**
 * Constrói o payload pronto para persistência em `timeline_events`.
 * Não persiste — apenas monta o objeto. O Service faz o IO.
 *
 * @param {{ entity_type: string, entity_id: string, event_type: string,
 *           actor: string, payload?: object }} dados
 * @returns {{ entity_type, entity_id, event_type, actor, payload }}
 */
export function montarEvento({ entity_type, entity_id, event_type, actor, payload = {} }) {
  return {
    entity_type,
    entity_id,
    event_type,
    actor: actor || 'Sistema',
    payload: payload || {},
  };
}

/**
 * Valida se um entity_type é válido.
 *
 * @param {string} tipo
 */
export function validarEntityType(tipo) {
  if (!tipo || !ENTITY_TYPES_VALIDOS.includes(tipo)) {
    return resultadoErro(TL_ERROR_CODES.TL001);
  }
  return resultadoSucesso(true);
}

/**
 * Retorna a lista de entity_types válidos.
 * Útil para UI (selects, filtros).
 */
export function listarEntityTypes() {
  return [...ENTITY_TYPES_VALIDOS];
}

// ─── Exports ──────────────────────────────────────────────────────────────────

export { TL_ERROR_CODES, TL_MESSAGES, ENTITY_TYPES, resultadoSucesso, resultadoErro };
