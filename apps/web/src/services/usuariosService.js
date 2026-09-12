/**
 * usuariosService.js — A0.3 Data Access Layer
 * Responsabilidade: coleção `users` (usuários do sistema).
 * Sem regras de negócio — apenas queries PocketBase tipadas.
 */

import pb from '@/lib/pocketbaseClient';
import { paginado, listaLimitada } from '@/lib/pbClient';

const COL = 'users';

/** Lista paginada de usuários. */
export async function listarPaginado(page = 1, perPage = 20, opcoes = {}) {
  return paginado(COL, page, perPage, { sort: 'name', $autoCancel: false, ...opcoes });
}

/** Lista todos os usuários. */
export async function listar(opcoes = {}) {
  return listaLimitada(COL, 500, { sort: 'name', $autoCancel: false, ...opcoes });
}

/** Cria usuário. */
export async function criar(payload) {
  return pb.collection(COL).create(payload, { $autoCancel: false });
}

/** Atualiza usuário. */
export async function atualizar(id, payload) {
  return pb.collection(COL).update(id, payload, { $autoCancel: false });
}

/** Remove usuário. */
export async function deletar(id) {
  return pb.collection(COL).delete(id, { $autoCancel: false });
}
