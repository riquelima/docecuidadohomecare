/**
 * proposalsService.js — A0.3 Data Access Layer
 * Responsabilidade: coleções de propostas.
 *   - propostas
 *   - proposta_itens
 * Sem regras de negócio — apenas queries PocketBase tipadas.
 */

import pb from '@/lib/pocketbaseClient';
import { paginado, listaLimitada, contar } from '@/lib/pbClient';

// ── Propostas ─────────────────────────────────────────────────────────────────

const COL_PROP = 'propostas';

export const propostas = {
  listar: (opcoes = {}) =>
    listaLimitada(COL_PROP, 500, {
      sort: '-data_emissao,-created',
      $autoCancel: false,
      ...opcoes,
    }),

  /**
   * Lista paginada (Padrão Oficial de Tabelas, 2026-07-12) — usada pela
   * lista em tabela de PropostasPage via useDataTableController. `listar()`
   * continua servindo o Kanban (dataset completo, agrupado por status).
   */
  listarPaginado: (page = 1, perPage = 20, opcoes = {}) =>
    paginado(COL_PROP, page, perPage, { $autoCancel: false, ...opcoes }),

  // Homologação Etapa Proposta Rascunho/Negociação — leitura fresca de um
  // único registro. Usado por `propostaVersioningService` para ler o status
  // PERSISTIDO no momento do Save, nunca o status em cache da tela.
  buscarPorId: (id) =>
    pb.collection(COL_PROP).getOne(id, { $autoCancel: false }),

  contarTotal: () =>
    contar(COL_PROP, { $autoCancel: false }),

  criar: (payload) =>
    pb.collection(COL_PROP).create(payload, { $autoCancel: false }),

  atualizar: (id, payload) =>
    pb.collection(COL_PROP).update(id, payload, { $autoCancel: false }),

  deletar: (id) =>
    pb.collection(COL_PROP).delete(id, { $autoCancel: false }),
};

// ── Proposta Itens ────────────────────────────────────────────────────────────

const COL_ITEM = 'proposta_itens';

export const propostaItens = {
  listarPorProposta: (propostaId) =>
    listaLimitada(COL_ITEM, 100, {
      filter: `proposta_id = "${propostaId}"`,
      sort: 'created',
      $autoCancel: false,
    }),

  criar: (payload) =>
    pb.collection(COL_ITEM).create(payload, { $autoCancel: false }),

  deletar: (id) =>
    pb.collection(COL_ITEM).delete(id, { $autoCancel: false }),
};
