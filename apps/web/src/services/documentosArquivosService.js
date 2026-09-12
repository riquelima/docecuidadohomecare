/**
 * documentosArquivosService.js — A0.3 Data Access Layer
 * Responsabilidade: coleção `documentos_arquivos` (DMS — anexos enviados por upload).
 * Sem regras de negócio — apenas queries PocketBase tipadas.
 *
 * Modelo híbrido de vínculo (decisão registrada em DECISOES_PENDENTES.md item 23):
 *   - Paciente / Profissional / Contrato → relation fixa nesta própria collection
 *     (paciente_id / profissional_id / contrato_id).
 *   - Qualquer outra entidade (PAD, Empresa, Colaborador, Cliente) → registro em
 *     `documento_vinculos` (ver documentoVinculosService.js). Esta camada NÃO decide
 *     qual caminho usar — isso é responsabilidade do hook/orquestrador.
 */

import pb from '@/lib/pocketbaseClient';
import { paginado, listaLimitada } from '@/lib/pbClient';

const COL = 'documentos_arquivos';

/** Lista paginada (tabela admin / módulo Anexos). */
export async function listarPaginado(page = 1, perPage = 20, opcoes = {}) {
  return paginado(COL, page, perPage, { $autoCancel: false, ...opcoes });
}

/** Lista todos os anexos vinculados a um paciente (bounded — uso em ficha do paciente). */
export async function listarPorPaciente(pacienteId, opcoes = {}) {
  return listaLimitada(COL, 200, {
    filter: `paciente_id = "${pacienteId}"`,
    sort: '-created',
    $autoCancel: false,
    ...opcoes,
  });
}

/** Lista todos os anexos vinculados a um profissional. */
export async function listarPorProfissional(profissionalId, opcoes = {}) {
  return listaLimitada(COL, 200, {
    filter: `profissional_id = "${profissionalId}"`,
    sort: '-created',
    $autoCancel: false,
    ...opcoes,
  });
}

/** Lista todos os anexos vinculados a um contrato. */
export async function listarPorContrato(contratoId, opcoes = {}) {
  return listaLimitada(COL, 200, {
    filter: `contrato_id = "${contratoId}"`,
    sort: '-created',
    $autoCancel: false,
    ...opcoes,
  });
}

/** Busca todas as versões de um documento (cadeia via documento_anterior_id), mais recente primeiro. */
export async function listarCadeiaVersoes(documentoId) {
  // Sobe a cadeia a partir do documento atual seguindo documento_anterior_id.
  const cadeia = [];
  let atualId = documentoId;
  let guard = 0;
  while (atualId && guard < 50) {
    const rec = await pb.collection(COL).getOne(atualId, { $autoCancel: false });
    cadeia.push(rec);
    atualId = rec.documento_anterior_id || null;
    guard += 1;
  }
  return cadeia;
}

/** Busca anexo por ID. */
export async function buscarPorId(id, opcoes = {}) {
  return pb.collection(COL).getOne(id, { $autoCancel: false, ...opcoes });
}

/** Cria anexo (payload pode conter File em `arquivo` — SDK converte para multipart automaticamente). */
export async function criar(payload) {
  return pb.collection(COL).create(payload, { $autoCancel: false });
}

/** Atualiza anexo (metadados e/ou novo arquivo). */
export async function atualizar(id, payload) {
  return pb.collection(COL).update(id, payload, { $autoCancel: false });
}

/** Remove anexo. */
export async function deletar(id) {
  return pb.collection(COL).delete(id, { $autoCancel: false });
}
