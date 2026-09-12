/**
 * documentoVinculosService.js — A0.3 Data Access Layer
 * Responsabilidade: coleção `documento_vinculos` (DMS — vínculo genérico
 * entityType/entityId entre um documento — gerado ou anexado — e QUALQUER
 * uma das 12 entidades suportadas pela consolidação Documentos/Anexos).
 * Sem regras de negócio — apenas queries PocketBase tipadas.
 *
 * PocketBase não possui relação polimórfica nativa — a integridade referencial
 * (documento_colecao/entidade_colecao pertencem a um conjunto fechado de valores)
 * é garantida pelo `select` da migration 060 e reforçada aqui via validação leve
 * antes de gravar.
 *
 * Consolidação Documentos/Anexos — Fase 1 (Fundação), 2026-07-23 (migration
 * 166): ENTIDADE_COLECOES ampliado de 4 valores parciais (2 dos quais —
 * "empresa"/"colaboradores" — nunca correspondiam a uma collection real) para
 * as 12 entidades oficiais do módulo. Ver `services/anexosService.js` para o
 * registro completo (rótulo, busca, montagem de label) de cada entidade — este
 * arquivo permanece apenas a camada de acesso a dados de `documento_vinculos`.
 */

import pb from '@/lib/pocketbaseClient';
import { listaLimitada } from '@/lib/pbClient';

const COL = 'documento_vinculos';

export const DOCUMENTO_COLECOES = Object.freeze(['documentos_gerados', 'documentos_arquivos']);
export const ENTIDADE_COLECOES  = Object.freeze([
  'cuidadoras', 'pacientes', 'leads', 'propostas', 'contratos', 'clientes',
  'atendimentos', 'planos_assistenciais', 'documentos_gerados',
  'recebimentos_clientes', 'pagamentos_cuidadoras', 'users',
]);

function validarColecoes(documentoColecao, entidadeColecao) {
  if (!DOCUMENTO_COLECOES.includes(documentoColecao)) {
    throw new Error(`documento_colecao inválida: "${documentoColecao}". Valores aceitos: ${DOCUMENTO_COLECOES.join(', ')}`);
  }
  if (!ENTIDADE_COLECOES.includes(entidadeColecao)) {
    throw new Error(`entidade_colecao inválida: "${entidadeColecao}". Valores aceitos: ${ENTIDADE_COLECOES.join(', ')}`);
  }
}

/** Lista vínculos de um documento específico (gerado ou anexado). */
export async function listarPorDocumento(documentoColecao, documentoId, opcoes = {}) {
  return listaLimitada(COL, 200, {
    filter: `documento_colecao = "${documentoColecao}" && documento_id = "${documentoId}"`,
    sort: '-created',
    $autoCancel: false,
    ...opcoes,
  });
}

/** Lista vínculos de uma entidade específica (ex.: todos os documentos de um Colaborador). */
export async function listarPorEntidade(entidadeColecao, entidadeId, opcoes = {}) {
  return listaLimitada(COL, 200, {
    filter: `entidade_colecao = "${entidadeColecao}" && entidade_id = "${entidadeId}"`,
    sort: '-created',
    $autoCancel: false,
    ...opcoes,
  });
}

/** Cria um vínculo. Valida as collections antes de gravar (defesa em profundidade além do select do schema). */
export async function criar({ documento_colecao, documento_id, entidade_colecao, entidade_id }) {
  validarColecoes(documento_colecao, entidade_colecao);
  return pb.collection(COL).create(
    { documento_colecao, documento_id, entidade_colecao, entidade_id },
    { $autoCancel: false }
  );
}

/** Remove um vínculo pelo ID do registro de vínculo. */
export async function deletar(id) {
  return pb.collection(COL).delete(id, { $autoCancel: false });
}

/** Remove todos os vínculos de um documento (usado ao excluir o documento em si). */
export async function deletarPorDocumento(documentoColecao, documentoId) {
  const vinculos = await listarPorDocumento(documentoColecao, documentoId);
  await Promise.all(vinculos.map(v => deletar(v.id)));
  return vinculos.length;
}
