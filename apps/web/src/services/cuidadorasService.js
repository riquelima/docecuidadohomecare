/**
 * cuidadorasService.js — A0.3 Data Access Layer
 * Responsabilidade: coleções `cuidadoras`, `config_pagamento`, `profissional_clientes`.
 * Sem regras de negócio — apenas queries PocketBase tipadas.
 */

import pb from '@/lib/pocketbaseClient';
import { paginado, listaLimitada, primeiro } from '@/lib/pbClient';

const COL_CUID    = 'cuidadoras';
const COL_CONFIG  = 'config_pagamento';
const COL_VINC    = 'profissional_clientes';

// ── Cuidadoras ────────────────────────────────────────────────────────────────

/** Lista cuidadoras ativas (dropdown / lookups). */
export async function listarAtivas(opcoes = {}) {
  return listaLimitada(COL_CUID, 1000, {
    filter: 'status="ativo"',
    sort: 'nome',
    $autoCancel: false,
    ...opcoes,
  });
}

/** Lista todas as cuidadoras sem filtro. */
export async function listar(opcoes = {}) {
  return listaLimitada(COL_CUID, 1000, {
    sort: 'nome',
    $autoCancel: false,
    ...opcoes,
  });
}

/** Lista paginada (tabela admin). */
export async function listarPaginado(page = 1, perPage = 20, opcoes = {}) {
  return paginado(COL_CUID, page, perPage, { $autoCancel: false, ...opcoes });
}

/** Busca cuidadora por ID. */
export async function buscarPorId(id, opcoes = {}) {
  return pb.collection(COL_CUID).getOne(id, { $autoCancel: false, ...opcoes });
}

/** Cria uma cuidadora. */
export async function criar(payload) {
  return pb.collection(COL_CUID).create(payload, { $autoCancel: false });
}

/** Atualiza uma cuidadora. */
export async function atualizar(id, payload) {
  return pb.collection(COL_CUID).update(id, payload, { $autoCancel: false });
}

/** Remove uma cuidadora. */
export async function deletar(id) {
  return pb.collection(COL_CUID).delete(id, { $autoCancel: false });
}

// ── Config Pagamento ──────────────────────────────────────────────────────────

/** Busca a config de pagamento de uma cuidadora (singleton por cuidadora). */
export async function buscarConfigPagamento(cuidadoraId) {
  return primeiro(COL_CONFIG, {
    filter: 'cuidadora_id = {:cuidadoraId}',
    params: { cuidadoraId },
    $autoCancel: false,
  });
}

/** Lista configs de pagamento com filtro. */
export async function listarConfigPagamento(opcoes = {}) {
  return listaLimitada(COL_CONFIG, 1, { $autoCancel: false, ...opcoes });
}

/** Cria config de pagamento. */
export async function criarConfigPagamento(payload) {
  return pb.collection(COL_CONFIG).create(payload, { $autoCancel: false });
}

/** Atualiza config de pagamento. */
export async function atualizarConfigPagamento(id, payload) {
  return pb.collection(COL_CONFIG).update(id, payload, { $autoCancel: false });
}

// ── Profissional Clientes (vínculos) ──────────────────────────────────────────

/** Lista todos os vínculos profissional↔paciente. */
export async function listarVinculos(opcoes = {}) {
  return listaLimitada(COL_VINC, 2000, { $autoCancel: false, ...opcoes });
}

/** Lista vínculos de um paciente específico. */
export async function listarVinculosPorPaciente(pacienteId, opcoes = {}) {
  return listaLimitada(COL_VINC, 500, {
    filter: 'paciente_id = {:pacienteId}',
    params: { pacienteId },
    $autoCancel: false,
    ...opcoes,
  });
}

/** Cria vínculo. */
export async function criarVinculo(payload) {
  return pb.collection(COL_VINC).create(payload, { $autoCancel: false });
}

/** Atualiza vínculo. */
export async function atualizarVinculo(id, payload) {
  return pb.collection(COL_VINC).update(id, payload, { $autoCancel: false });
}

/** Remove vínculo. */
export async function deletarVinculo(id) {
  return pb.collection(COL_VINC).delete(id, { $autoCancel: false });
}
