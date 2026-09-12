/**
 * placeholderCatalogService.js — DAL para placeholder_catalog
 * Sprint Document Studio — Catálogo Central de Variáveis
 */
import pb from '@/lib/pocketbaseClient';

const COLLECTION = 'placeholder_catalog';

/** Lista todos os placeholders ativos */
export async function listarAtivos(filtros = {}) {
  const parts = ['ativo = true'];
  if (filtros.namespace)  parts.push(`namespace = "${filtros.namespace}"`);
  if (filtros.categoria)  parts.push(`categorias_aplicaveis ~ "${filtros.categoria}" || categorias_aplicaveis = "[]"`);
  if (filtros.busca)      parts.push(`(chave ~ "${filtros.busca}" || nome ~ "${filtros.busca}")`);

  return pb.collection(COLLECTION).getFullList({
    filter: parts.join(' && '),
    sort:   'namespace,chave',
  });
}

/** Lista todos os namespaces únicos disponíveis */
export async function listarNamespaces() {
  const records = await pb.collection(COLLECTION).getFullList({
    filter: 'ativo = true',
    fields: 'namespace',
  });
  return [...new Set(records.map(r => r.namespace))].sort();
}

/** Busca placeholder pela chave exata */
export async function buscarPorChave(chave) {
  try {
    return await pb.collection(COLLECTION).getFirstListItem(`chave = "${chave}"`);
  } catch {
    return null;
  }
}

/** Cria novo placeholder */
export async function criar(dados) {
  return pb.collection(COLLECTION).create(dados);
}

/** Atualiza placeholder */
export async function atualizar(id, dados) {
  return pb.collection(COLLECTION).update(id, dados);
}
