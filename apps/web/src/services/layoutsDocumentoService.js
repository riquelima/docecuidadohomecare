/**
 * layoutsDocumentoService.js — DAL para layouts_documento
 * Sprint Document Studio — Layouts de identidade visual desacoplados
 */
import pb from '@/lib/pocketbaseClient';

const COLLECTION = 'layouts_documento';

/** Lista todos os layouts ativos */
export async function listarAtivos() {
  return pb.collection(COLLECTION).getFullList({
    filter: 'ativo = true',
    sort:   '-padrao,nome',
  });
}

/** Busca o layout padrão */
export async function buscarPadrao() {
  try {
    return await pb.collection(COLLECTION).getFirstListItem('padrao = true && ativo = true');
  } catch {
    return null;
  }
}

/** Busca layout por ID */
export async function buscarPorId(id) {
  return pb.collection(COLLECTION).getOne(id);
}

/**
 * Busca layout por ID sem auto-cancelamento de requisições concorrentes —
 * usado pelo DocumentEngine durante a geração de documentos, onde múltiplas
 * chamadas a `pb.collection()` podem estar em voo ao mesmo tempo (ex.:
 * template + layout + histórico) e uma não pode cancelar a outra.
 */
export async function buscarPorIdSemAutoCancel(id) {
  return pb.collection(COLLECTION).getOne(id, { $autoCancel: false });
}

/**
 * Busca o primeiro layout marcado como padrão (`padrao = true`), SEM exigir
 * `ativo = true` — diferente de `buscarPadrao()` acima. Usado como fallback
 * de geração de documento quando o template não tem `layout_id` próprio;
 * mantém o comportamento histórico do DocumentEngine (que nunca filtrou por
 * `ativo` nesse fallback específico).
 */
export async function buscarPrimeiroPadrao() {
  const { items } = await pb.collection(COLLECTION).getList(1, 1, {
    filter: 'padrao = true',
    $autoCancel: false,
  });
  return items[0] || null;
}

/** Cria novo layout */
export async function criar(dados) {
  return pb.collection(COLLECTION).create(dados);
}

/** Atualiza layout */
export async function atualizar(id, dados) {
  return pb.collection(COLLECTION).update(id, dados);
}
