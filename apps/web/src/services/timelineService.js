/**
 * timelineService.js — EPIC-CRM-002 (Consolidação do Fluxo Comercial Oficial)
 *
 * Service do domínio Timeline Events — CRUD genérico para a collection
 * `timeline_events` (histórico universal auditável). Reutilizável por
 * qualquer domínio do sistema.
 *
 * REGRAS:
 * - Validações delegadas 100% ao timelineEngine.
 * - Cada evento é imutável após criação (append-only — nunca editar/deletar).
 * - Retorno sempre { ok:true, dados } | { ok:false, erro:{codigo,mensagem} }.
 *
 * Referência: docs/crm/anexos/DOMAIN_MODEL_CRM.md §"Timeline Events"
 *
 * Dependências:
 *   ✓ timelineEngine (validações + montagem de evento)
 *   ✓ pb / pbClient (IO)
 *   ✓ getPbErrorMessage
 *   ✗ leadEngine (nunca)
 *   ✗ clienteEngine (nunca)
 *   ✗ pricingEngine (nunca)
 *   ✗ workflowEngine (nunca)
 */

import pb from '@/lib/pocketbaseClient';
import { listaLimitada } from '@/lib/pbClient';
import {
  validarEvento,
  montarEvento,
  ENTITY_TYPES,
  TL_ERROR_CODES,
} from '@/lib/timelineEngine';
import { getPbErrorMessage } from '@/lib/pbErrorMessage';

const COL = 'timeline_events';

// ─── Tratamento de erro ───────────────────────────────────────────────────────

async function comTratamentoDeErro(operacao, fn) {
  try {
    return await fn();
  } catch (err) {
    const status = err?.status ?? err?.response?.status ?? null;
    const pbResponse = err?.response ?? err?.data ?? null;
    console.error(`[timelineService] Falha em "${operacao}" — status:${status ?? 'n/d'}`, {
      status, pocketbaseResponse: pbResponse, message: err?.message, stack: err?.stack,
    });
    return {
      ok: false,
      erro: {
        codigo: 'TL_IO',
        mensagem: getPbErrorMessage(err, 'Erro ao registrar evento na timeline.'),
        status,
        original: pbResponse ?? err?.message ?? String(err),
      },
    };
  }
}

// ─── Registro de evento ───────────────────────────────────────────────────────

/**
 * Registra um evento na timeline universal.
 * Append-only — eventos nunca são editados após criação.
 *
 * @param {{ entity_type: string, entity_id: string, event_type: string,
 *           actor: string, payload?: object }} dados
 */
export async function registrarEvento(dados = {}) {
  const validacao = validarEvento(dados);
  if (!validacao.ok) return validacao;

  return comTratamentoDeErro('registrarEvento', async () => {
    const evento = montarEvento(dados);
    const registro = await pb.collection(COL).create(evento, { $autoCancel: false });
    return { ok: true, dados: registro };
  });
}

// ─── Leitura ──────────────────────────────────────────────────────────────────

/**
 * Lista eventos de uma entidade específica, ordenados do mais recente ao
 * mais antigo.
 *
 * @param {string} entityType — ex: 'lead', 'cliente', 'estudo_comercial'
 * @param {string} entityId — ID da entidade
 * @param {{ limite?: number }} opcoes
 */
export async function listarPorEntidade(entityType, entityId, opcoes = {}) {
  const limite = opcoes.limite || 200;
  return listaLimitada(COL, limite, {
    filter: 'entity_type = {:entityType} && entity_id = {:entityId}',
    params: { entityType, entityId },
    sort: '-created',
    $autoCancel: false,
  });
}

/**
 * Lista eventos de uma entidade filtrados por tipo de evento.
 *
 * @param {string} entityType
 * @param {string} entityId
 * @param {string} eventType — ex: 'status_alterado', 'proposta_gerada'
 */
export async function listarPorTipoEvento(entityType, entityId, eventType) {
  return listaLimitada(COL, 100, {
    filter: 'entity_type = {:entityType} && entity_id = {:entityId} && event_type = {:eventType}',
    params: { entityType, entityId, eventType },
    sort: '-created',
    $autoCancel: false,
  });
}

/**
 * Lista todos os eventos recentes do sistema (cross-entity).
 * Útil para um feed global de atividade.
 *
 * @param {{ limite?: number }} opcoes
 */
export async function listarRecentes(opcoes = {}) {
  const limite = opcoes.limite || 50;
  return listaLimitada(COL, limite, {
    sort: '-created',
    $autoCancel: false,
  });
}

// ─── Exports ──────────────────────────────────────────────────────────────────

export { ENTITY_TYPES, TL_ERROR_CODES };
