/**
 * atendimentosService.js — A0.3 Data Access Layer
 * Responsabilidade: coleção `atendimentos`.
 * Sem regras de negócio — apenas queries PocketBase tipadas.
 */

import pb from '@/lib/pocketbaseClient';
import { paginado, listaLimitada, primeiro } from '@/lib/pbClient';

const COL = 'atendimentos';

/** Lista paginada (tabela operacional com expand). */
export async function listarPaginado(page = 1, perPage = 20, opcoes = {}) {
  return paginado(COL, page, perPage, {
    expand: 'paciente_id,cuidadora_diurno_id,cuidadora_noturno_id',
    $autoCancel: false,
    ...opcoes,
  });
}

/** Lista limitada com filtro e expand (relatórios, análises). */
export async function listar(limite = 5000, opcoes = {}) {
  return listaLimitada(COL, limite, {
    $autoCancel: false,
    ...opcoes,
  });
}

/** Busca um atendimento por id. TASK-FIN-021: usado por competenciaResolverService. */
export async function buscarPorId(id, opcoes = {}) {
  return pb.collection(COL).getOne(id, { $autoCancel: false, ...opcoes });
}

/**
 * Verifica se já existe atendimento para paciente na data.
 * Retorna o registro se existir, null caso contrário.
 */
export async function buscarPorDataEPaciente(dataStr, pacienteId) {
  return primeiro(COL, {
    filter: 'data >= {:inicio} && data <= {:fim} && paciente_id = {:pacienteId}',
    params: { inicio: dataStr + ' 00:00:00', fim: dataStr + ' 23:59:59', pacienteId },
    $autoCancel: false,
  });
}

/** Cria atendimento. */
export async function criar(payload) {
  return pb.collection(COL).create(payload, { $autoCancel: false });
}

/** Atualiza atendimento. */
export async function atualizar(id, payload) {
  return pb.collection(COL).update(id, payload, { $autoCancel: false });
}

/** Remove atendimento. */
export async function deletar(id) {
  return pb.collection(COL).delete(id, { $autoCancel: false });
}
