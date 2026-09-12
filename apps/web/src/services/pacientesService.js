/**
 * pacientesService.js — A0.3 Data Access Layer
 * Responsabilidade: acesso exclusivo à coleção `pacientes`.
 * Sem regras de negócio — apenas queries PocketBase tipadas.
 */

import pb from '@/lib/pocketbaseClient';
import { paginado, listaLimitada, primeiro } from '@/lib/pbClient';

const COL = 'pacientes';

/** Lista todos os pacientes ativos (dropdown / lookups). */
export async function listarAtivos(opcoes = {}) {
  return listaLimitada(COL, 1500, {
    filter: 'status="ativo"',
    sort: 'nome',
    $autoCancel: false,
    ...opcoes,
  });
}

/** Lista todos os pacientes sem filtro de status. */
export async function listar(opcoes = {}) {
  return listaLimitada(COL, 1500, {
    sort: 'nome',
    $autoCancel: false,
    ...opcoes,
  });
}

/** Lista paginada (tabela admin). */
export async function listarPaginado(page = 1, perPage = 20, opcoes = {}) {
  return paginado(COL, page, perPage, { $autoCancel: false, ...opcoes });
}

/** Busca um paciente por ID. */
export async function buscarPorId(id, opcoes = {}) {
  return pb.collection(COL).getOne(id, { $autoCancel: false, ...opcoes });
}

/** Busca pacientes cujo nome contenha o termo (autocomplete). */
export async function buscarPorNome(termo, limite = 50) {
  return listaLimitada(COL, limite, {
    filter: 'nome ~ {:termo}',
    params: { termo },
    sort: 'nome',
    $autoCancel: false,
  });
}

/** Cria um novo paciente. */
export async function criar(payload) {
  return pb.collection(COL).create(payload, { $autoCancel: false });
}

/** Atualiza um paciente. */
export async function atualizar(id, payload) {
  return pb.collection(COL).update(id, payload, { $autoCancel: false });
}

/** Inativa um paciente (soft delete). */
export async function inativar(id) {
  return pb.collection(COL).update(id, { status: 'inativo' }, { $autoCancel: false });
}

/** Remove permanentemente (apenas admin). */
export async function deletar(id) {
  return pb.collection(COL).delete(id, { $autoCancel: false });
}
