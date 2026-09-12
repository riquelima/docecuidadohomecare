/**
 * atividadeEngine/index.js
 * EPIC-CRM-002 — Consolidação do Fluxo Comercial Oficial.
 *
 * Engine PURO — zero IO, zero PocketBase, zero React.
 *
 * Responsabilidade: validações de criação, atualização e transição de
 * status de atividades comerciais (collection `atividades_comerciais`).
 * Substitui `lead_followups` com uma entidade genérica vinculável a
 * Lead, Cliente ou Estudo Comercial.
 *
 * Referência: docs/crm/anexos/DOMAIN_MODEL_CRM.md §"Atividades Comerciais"
 *
 * Convenção de retorno: { ok:true, dados } | { ok:false, erro:{codigo,mensagem} }
 */

import {
  AT_ERROR_CODES,
  AT_MESSAGES,
  TIPOS_ATIVIDADE,
  STATUS_ATIVIDADE,
  ENTITY_TYPES_ATIVIDADE,
  resultadoSucesso,
  resultadoErro,
} from './errorCodes.js';

const TIPOS_VALIDOS = Object.values(TIPOS_ATIVIDADE);
const STATUS_VALIDOS = Object.values(STATUS_ATIVIDADE);
const ENTITY_TYPES_VALIDOS = Object.values(ENTITY_TYPES_ATIVIDADE);

// ─── Validações públicas ──────────────────────────────────────────────────────

/**
 * Valida os campos obrigatórios para criação de uma atividade comercial.
 *
 * @param {{ entity_type?: string, entity_id?: string, tipo?: string, descricao?: string }} dados
 */
export function validarCriacaoAtividade(dados = {}) {
  const { entity_type, entity_id, tipo, descricao } = dados;

  if (!entity_type || !ENTITY_TYPES_VALIDOS.includes(entity_type)) {
    return resultadoErro(AT_ERROR_CODES.AT001);
  }

  if (!entity_id || !String(entity_id).trim()) {
    return resultadoErro(AT_ERROR_CODES.AT002);
  }

  if (!tipo || !TIPOS_VALIDOS.includes(tipo)) {
    return resultadoErro(AT_ERROR_CODES.AT003);
  }

  if (!descricao || !String(descricao).trim()) {
    return resultadoErro(AT_ERROR_CODES.AT004);
  }

  return resultadoSucesso(true);
}

/**
 * Valida se uma atividade existente pode ser editada.
 * Atividades concluídas e canceladas são imutáveis.
 *
 * @param {{ status: string }} atividadeAtual
 */
export function validarEdicaoAtividade(atividadeAtual = {}) {
  if (atividadeAtual.status === STATUS_ATIVIDADE.CONCLUIDO ||
      atividadeAtual.status === STATUS_ATIVIDADE.CANCELADO) {
    return resultadoErro(AT_ERROR_CODES.AT006);
  }
  return resultadoSucesso(true);
}

/**
 * Valida um status para a atividade.
 *
 * @param {string} status
 */
export function validarStatusAtividade(status) {
  if (!status || !STATUS_VALIDOS.includes(status)) {
    return resultadoErro(AT_ERROR_CODES.AT005);
  }
  return resultadoSucesso(true);
}

/**
 * Valida um tipo de atividade.
 *
 * @param {string} tipo
 */
export function validarTipoAtividade(tipo) {
  if (!tipo || !TIPOS_VALIDOS.includes(tipo)) {
    return resultadoErro(AT_ERROR_CODES.AT003);
  }
  return resultadoSucesso(true);
}

/**
 * Retorna o status inicial de uma atividade recém-criada.
 */
export function statusInicial() {
  return STATUS_ATIVIDADE.ABERTO;
}

/**
 * Lista os tipos de atividade válidos (para selects de UI).
 */
export function listarTipos() {
  return [...TIPOS_VALIDOS];
}

/**
 * Lista os entity_types válidos para atividades comerciais.
 */
export function listarEntityTypes() {
  return [...ENTITY_TYPES_VALIDOS];
}

// ─── Exports ──────────────────────────────────────────────────────────────────

export {
  AT_ERROR_CODES, AT_MESSAGES, TIPOS_ATIVIDADE, STATUS_ATIVIDADE,
  ENTITY_TYPES_ATIVIDADE, resultadoSucesso, resultadoErro,
};
