/**
 * alertasService.js — A0.3 Data Access Layer
 * Responsabilidade: coleção `alertas`.
 * Sem regras de negócio — apenas queries PocketBase tipadas.
 */

import pb from '@/lib/pocketbaseClient';
import { paginado, listaLimitada } from '@/lib/pbClient';

const COL = 'alertas';

/** Lista paginada (tabela de alertas). */
export async function listarPaginado(page = 1, perPage = 20, opcoes = {}) {
  return paginado(COL, page, perPage, { $autoCancel: false, ...opcoes });
}

/** Lista alertas ativos (badges / cards resumo). */
export async function listarAtivos(opcoes = {}) {
  return listaLimitada(COL, 500, {
    filter: 'status = "ativo"',
    $autoCancel: false,
    ...opcoes,
  });
}

/** Lista alertas com filtro de período (relatórios). */
export async function listarPorPeriodo(start, end, opcoes = {}) {
  return listaLimitada(COL, 500, {
    filter: `created >= "${start} 00:00:00" && created <= "${end} 23:59:59"`,
    sort: '-created',
    $autoCancel: false,
    ...opcoes,
  });
}

/**
 * GL-002-R1 (GL002-ALT-004) — contagem PRECISA de alertas ativos por tipo,
 * via `totalItems` de uma consulta count-only (perPage=1) por tipo — NUNCA
 * contando em memória uma lista truncada em 500. Escala para qualquer volume
 * (4 mil, 40 mil alertas) sem subcontagem silenciosa.
 *
 * @param {string[]} tipos — tipos a contar (ex.: valores do select `alertas.tipo`)
 * @returns {Promise<Record<string, number>>} mapa tipo -> total de ativos
 */
export async function contarAtivosPorTipo(tipos = []) {
  const entradas = await Promise.all(
    (tipos || []).map(async (tipo) => {
      try {
        const r = await pb.collection(COL).getList(1, 1, {
          filter: `status = "ativo" && tipo = "${tipo}"`,
          fields: 'id',
          $autoCancel: false,
        });
        return [tipo, r.totalItems];
      } catch {
        return [tipo, 0];
      }
    })
  );
  return Object.fromEntries(entradas);
}

/** Total de alertas ativos (todos os tipos) — count-only, sem truncamento. */
export async function contarAtivos() {
  const r = await pb.collection(COL).getList(1, 1, { filter: 'status = "ativo"', fields: 'id', $autoCancel: false });
  return r.totalItems;
}

/** Atualiza status de um alerta. */
export async function atualizarStatus(id, status) {
  return pb.collection(COL).update(id, { status }, { $autoCancel: false });
}

/** Remove um alerta. */
export async function deletar(id) {
  return pb.collection(COL).delete(id, { $autoCancel: false });
}
