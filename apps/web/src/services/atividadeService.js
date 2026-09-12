/**
 * atividadeService.js — EPIC-CRM-002 (Consolidação do Fluxo Comercial Oficial)
 *
 * Service do domínio Atividade Comercial — CRUD genérico para a collection
 * `atividades_comerciais` (substitui `lead_followups`). Registra qualquer
 * interação comercial: ligação, WhatsApp, visita, reunião, tarefa, etc.
 *
 * REGRAS:
 * - Validações delegadas 100% ao atividadeEngine.
 * - Atividades concluídas/canceladas são imutáveis.
 * - Retorno sempre { ok:true, dados } | { ok:false, erro:{codigo,mensagem} }.
 *
 * Referência: docs/crm/anexos/DOMAIN_MODEL_CRM.md §"Atividades Comerciais"
 *
 * Dependências:
 *   ✓ atividadeEngine (validações)
 *   ✓ timelineService (registrar evento na timeline universal)
 *   ✓ pb / pbClient (IO)
 *   ✓ getPbErrorMessage
 *   ✗ leadEngine (nunca)
 *   ✗ clienteEngine (nunca)
 *   ✗ pricingEngine (nunca)
 *   ✗ workflowEngine (nunca)
 */

import pb from '@/lib/pocketbaseClient';
import { listaLimitada, paginado } from '@/lib/pbClient';
import {
  validarCriacaoAtividade,
  validarEdicaoAtividade,
  validarStatusAtividade,
  statusInicial,
  STATUS_ATIVIDADE,
  TIPOS_ATIVIDADE,
  AT_ERROR_CODES,
} from '@/lib/atividadeEngine';
import { registrarEvento } from '@/services/timelineService';
import { getPbErrorMessage } from '@/lib/pbErrorMessage';

const COL = 'atividades_comerciais';

// ─── Tratamento de erro ───────────────────────────────────────────────────────

async function comTratamentoDeErro(operacao, fn) {
  try {
    return await fn();
  } catch (err) {
    const status = err?.status ?? err?.response?.status ?? null;
    const pbResponse = err?.response ?? err?.data ?? null;
    console.error(`[atividadeService] Falha em "${operacao}" — status:${status ?? 'n/d'}`, {
      status, pocketbaseResponse: pbResponse, message: err?.message, stack: err?.stack,
    });
    return {
      ok: false,
      erro: {
        codigo: 'AT_IO',
        mensagem: getPbErrorMessage(err, 'Erro ao salvar atividade comercial.'),
        status,
        original: pbResponse ?? err?.message ?? String(err),
      },
    };
  }
}

// ─── DAL — leitura ────────────────────────────────────────────────────────────

/**
 * Lista atividades de uma entidade específica (Lead, Cliente ou EC).
 *
 * @param {string} entityType — 'lead' | 'cliente' | 'estudo_comercial'
 * @param {string} entityId
 * @param {{ limite?: number }} opcoes
 */
export async function listarPorEntidade(entityType, entityId, opcoes = {}) {
  const limite = opcoes.limite || 200;
  return listaLimitada(COL, limite, {
    filter: 'entity_type = {:entityType} && entity_id = {:entityId}',
    params: { entityType, entityId },
    sort: '-data',
    $autoCancel: false,
  });
}

/** Busca atividade por ID. */
export async function buscarPorId(id) {
  return pb.collection(COL).getOne(id, { $autoCancel: false });
}

/** Lista paginada (admin/relatórios). */
export async function listarPaginado(page = 1, perPage = 20, opcoes = {}) {
  return paginado(COL, page, perPage, { sort: '-data', $autoCancel: false, ...opcoes });
}

// ─── Criação ──────────────────────────────────────────────────────────────────

/**
 * Registra uma nova atividade comercial.
 *
 * @param {{ entity_type: string, entity_id: string, tipo: string,
 *           descricao: string, data?: string, responsavel?: string,
 *           resultado?: string, proxima_acao?: string }} dados
 * @param {string} operadorId
 */
export async function criarAtividade(dados = {}, operadorId) {
  const validacao = validarCriacaoAtividade(dados);
  if (!validacao.ok) return validacao;

  return comTratamentoDeErro('criarAtividade', async () => {
    const payload = {
      entity_type: dados.entity_type,
      entity_id: dados.entity_id,
      tipo: dados.tipo,
      descricao: dados.descricao,
      data: dados.data || new Date().toISOString().slice(0, 10),
      responsavel: dados.responsavel || operadorId || '',
      resultado: dados.resultado || '',
      proxima_acao: dados.proxima_acao || '',
      status: statusInicial(),
    };

    const registro = await pb.collection(COL).create(payload, { $autoCancel: false });

    // Registrar na timeline universal (fire-and-forget — falha não bloqueia)
    registrarEvento({
      entity_type: dados.entity_type,
      entity_id: dados.entity_id,
      event_type: 'atividade_registrada',
      actor: operadorId || 'Sistema',
      payload: { atividadeId: registro.id, tipo: dados.tipo, descricao: dados.descricao },
    }).catch(() => {});

    return { ok: true, dados: registro };
  });
}

// ─── Atualização ──────────────────────────────────────────────────────────────

/**
 * Atualiza campos de uma atividade existente (apenas status 'aberto').
 *
 * @param {string} id
 * @param {object} patch
 */
export async function atualizarAtividade(id, patch = {}) {
  return comTratamentoDeErro('atualizarAtividade', async () => {
    const atual = await buscarPorId(id);

    const podeEditar = validarEdicaoAtividade(atual);
    if (!podeEditar.ok) return podeEditar;

    // Validar status se estiver no patch
    if (patch.status) {
      const statusValido = validarStatusAtividade(patch.status);
      if (!statusValido.ok) return statusValido;
    }

    const registro = await pb.collection(COL).update(id, patch, { $autoCancel: false });
    return { ok: true, dados: registro };
  });
}

/**
 * Marca uma atividade como concluída.
 *
 * @param {string} id
 * @param {{ resultado?: string }} dados — resultado final, se houver
 */
export async function concluirAtividade(id, dados = {}) {
  return atualizarAtividade(id, {
    status: STATUS_ATIVIDADE.CONCLUIDO,
    resultado: dados.resultado || undefined,
  });
}

/**
 * Cancela uma atividade.
 *
 * @param {string} id
 */
export async function cancelarAtividade(id) {
  return atualizarAtividade(id, { status: STATUS_ATIVIDADE.CANCELADO });
}

// ─── Exports ──────────────────────────────────────────────────────────────────

export { STATUS_ATIVIDADE, TIPOS_ATIVIDADE, AT_ERROR_CODES };
