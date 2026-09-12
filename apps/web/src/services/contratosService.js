/**
 * contratosService.js — A0.3 Data Access Layer
 * Responsabilidade: coleções de contratos e planos.
 *   - contratos
 *   - planos_assistenciais
 *   - plano_itens
 *   - reajustes_contratos
 *   - contrato_aditivos (TASK-CRM-003)
 * Sem regras de negócio — apenas queries PocketBase tipadas.
 */

import pb from '@/lib/pocketbaseClient';
import { paginado, listaLimitada, primeiro } from '@/lib/pbClient';

// ── Contratos ─────────────────────────────────────────────────────────────────

const COL_CONT = 'contratos';

export const contratos = {
  listar: (opcoes = {}) =>
    listaLimitada(COL_CONT, 1000, { sort: '-created', $autoCancel: false, ...opcoes }),

  /**
   * Lista paginada (Padrão Oficial de Tabelas, 2026-07-12) — usada pela
   * lista em tabela de ContratosPage via useDataTableController. `listar()`
   * continua servindo o Kanban (dataset completo, agrupado por status).
   */
  listarPaginado: (page = 1, perPage = 20, opcoes = {}) =>
    paginado(COL_CONT, page, perPage, { $autoCancel: false, ...opcoes }),

  buscarPorId: (id, opcoes = {}) =>
    pb.collection(COL_CONT).getOne(id, { $autoCancel: false, ...opcoes }),

  criar: (payload) =>
    pb.collection(COL_CONT).create(payload, { $autoCancel: false }),

  atualizar: (id, payload) =>
    pb.collection(COL_CONT).update(id, payload, { $autoCancel: false }),

  deletar: (id) =>
    pb.collection(COL_CONT).delete(id, { $autoCancel: false }),
};

// ── Planos Assistenciais ──────────────────────────────────────────────────────

const COL_PLANO = 'planos_assistenciais';

export const planos = {
  listar: (opcoes = {}) =>
    listaLimitada(COL_PLANO, 500, {
      expand: 'contrato_id,paciente_id',
      sort: '-created',
      $autoCancel: false,
      ...opcoes,
    }),

  buscarPorId: (id, opcoes = {}) =>
    pb.collection(COL_PLANO).getOne(id, { $autoCancel: false, ...opcoes }),

  /** Busca a versão mais recente de um contrato (maior versão). */
  buscarUltimaVersao: (contratoId) =>
    primeiro(COL_PLANO, {
      filter: `contrato_id = "${contratoId}"`,
      sort: '-versao',
      $autoCancel: false,
    }),

  /** Lista planos vigentes de um contrato (para garantir unicidade). */
  listarVigentesPorContrato: (contratoId, excluirId) =>
    listaLimitada(COL_PLANO, 20, {
      filter: `contrato_id = "${contratoId}" && status = "vigente"${excluirId ? ` && id != "${excluirId}"` : ''}`,
      $autoCancel: false,
    }),

  criar: (payload) =>
    pb.collection(COL_PLANO).create(payload, { $autoCancel: false }),

  atualizar: (id, payload) =>
    pb.collection(COL_PLANO).update(id, payload, { $autoCancel: false }),

  deletar: (id) =>
    pb.collection(COL_PLANO).delete(id, { $autoCancel: false }),
};

// ── Plano Itens ───────────────────────────────────────────────────────────────

const COL_ITEM = 'plano_itens';

export const planoItens = {
  listarPorPlano: (planoId) =>
    listaLimitada(COL_ITEM, 200, {
      filter: `plano_assistencial_id = "${planoId}"`,
      sort: 'created',
      $autoCancel: false,
    }),

  criar: (payload) =>
    pb.collection(COL_ITEM).create(payload, { $autoCancel: false }),

  deletar: (id) =>
    pb.collection(COL_ITEM).delete(id, { $autoCancel: false }),
};

// ── Reajustes Contratos ───────────────────────────────────────────────────────

const COL_REAJ = 'reajustes_contratos';

export const reajustes = {
  listarPaginado: (page = 1, perPage = 15, opcoes = {}) =>
    paginado(COL_REAJ, page, perPage, { expand: 'paciente_id', $autoCancel: false, ...opcoes }),

  criar: (payload) =>
    pb.collection(COL_REAJ).create(payload, { $autoCancel: false }),

  atualizar: (id, payload) =>
    pb.collection(COL_REAJ).update(id, payload, { $autoCancel: false }),

  deletar: (id) =>
    pb.collection(COL_REAJ).delete(id, { $autoCancel: false }),
};

// ── Aditivos Contratuais (TASK-CRM-003) ──────────────────────────────────────
// Distinto de `reajustes_contratos` acima — vinculado a `contrato_id` (não a
// `paciente_id`), com numeração/status próprios. Ver migration 083.

const COL_ADIT = 'contrato_aditivos';

export const aditivos = {
  listarPorContrato: (contratoId) =>
    listaLimitada(COL_ADIT, 200, { filter: `contrato_id = "${contratoId}"`, sort: '-created', $autoCancel: false }),

  buscarPorId: (id, opcoes = {}) =>
    pb.collection(COL_ADIT).getOne(id, { $autoCancel: false, ...opcoes }),

  /** Maior número do dia (para gerar o próximo sequencial — mesmo padrão de Proposta/Contrato). */
  listarPorPrefixoNumero: (prefixo) =>
    listaLimitada(COL_ADIT, 5, { filter: `numero ~ "${prefixo}"`, sort: '-numero', $autoCancel: false }),

  /**
   * Numeração própria do Aditivo (ADR-D030, mesmo padrão de Proposta/
   * Contrato): AD-DDMMAAAA-NNN, sequencial diário. GO-LIVE-BLOCKER-CRM-001:
   * movida de `useAditivos.js` (hook) para cá — fonte única, reaproveitada
   * pelo fluxo manual (`useAditivos.criarAditivo`) e pelo gatilho automático
   * de CRM-001/G13 (`usePlanoAssistencial.garantirUmaVigente`). Leitura e
   * escrita não são atômicas (mesmo risco de colisão sob concorrência já
   * aceito hoje para numeração de Proposta/Contrato — não é um mecanismo
   * novo nem faz parte do escopo de CRM-001/G13).
   */
  proximoNumero: async () => {
    const d = new Date();
    const prefixo = `AD-${String(d.getDate()).padStart(2, '0')}${String(d.getMonth() + 1).padStart(2, '0')}${d.getFullYear()}-`;
    try {
      const existentes = await listaLimitada(COL_ADIT, 5, { filter: `numero ~ "${prefixo}"`, sort: '-numero', $autoCancel: false });
      if (existentes?.length) {
        const seq = parseInt(existentes[0].numero.split('-').pop(), 10) || 0;
        return `${prefixo}${String(seq + 1).padStart(3, '0')}`;
      }
    } catch { /* fallback abaixo */ }
    return `${prefixo}001`;
  },

  criar: (payload) =>
    pb.collection(COL_ADIT).create(payload, { $autoCancel: false }),

  atualizar: (id, payload) =>
    pb.collection(COL_ADIT).update(id, payload, { $autoCancel: false }),

  deletar: (id) =>
    pb.collection(COL_ADIT).delete(id, { $autoCancel: false }),
};
