/**
 * categoriasService.js — DAL para categorias_documento
 * Sprint Document Studio — A0.3 compliant (sem chamadas diretas ao PocketBase nas páginas)
 */
import pb from '@/lib/pocketbaseClient';

const COLLECTION = 'categorias_documento';

/** Lista todas as categorias ativas, ordenadas */
export async function listarAtivas() {
  const records = await pb.collection(COLLECTION).getFullList({
    filter: 'ativa = true',
    sort:   'ordem,nome',
  });
  return records;
}

/** Lista todas as categorias (inclusive inativas) — uso admin */
export async function listarTodas() {
  return pb.collection(COLLECTION).getFullList({ sort: 'ordem,nome' });
}

/** Busca uma categoria pelo slug */
export async function buscarPorSlug(slug) {
  try {
    return await pb.collection(COLLECTION).getFirstListItem(`slug = "${slug}"`);
  } catch {
    return null;
  }
}

/** Busca categoria por ID */
export async function buscarPorId(id) {
  return pb.collection(COLLECTION).getOne(id);
}

/** Cria nova categoria */
export async function criar(dados) {
  return pb.collection(COLLECTION).create(dados);
}

/** Atualiza categoria */
export async function atualizar(id, dados) {
  return pb.collection(COLLECTION).update(id, dados);
}

/** Ativa / Desativa categoria */
export async function toggleAtiva(id, ativa) {
  return pb.collection(COLLECTION).update(id, { ativa });
}
