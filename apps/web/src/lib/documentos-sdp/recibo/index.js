/**
 * Recibo v1.0 — porta do consumidor (DDS-1 · B11)
 * Reexporta a construção da árvore, o módulo de contexto e um atalho de
 * registro — tudo sobre a fachada pública da SDP (`@/lib/sdp`). Nenhum
 * import de `lib/sdp/{engine,dds,platform}` aqui (CT-04).
 */
import { registrarTemplate, publicarTemplate } from '@/lib/sdp';
import { construirArvoreRecibo, RECIBO_CODIGO, RECIBO_NOME, RECIBO_CATEGORIA } from './template.js';
import { CATALOGO_RECIBO } from './contexto.js';

export { construirArvoreRecibo, RECIBO_CODIGO, RECIBO_NOME, RECIBO_CATEGORIA } from './template.js';
export { montarContextoRecibo, CATALOGO_RECIBO } from './contexto.js';

/**
 * Registra (rascunho) e publica o Recibo v1.0 no Template Registry via
 * fachada (G-AR04, 04 §3.1). Cada chamada usa uma árvore recém-construída —
 * o Registry é quem versiona/snapshotia (CT-09).
 */
export function registrarEPublicarRecibo(opcoes = {}) {
  const registrado = registrarTemplate({
    codigo: RECIBO_CODIGO,
    nome: RECIBO_NOME,
    categoria: RECIBO_CATEGORIA,
    arvore: construirArvoreRecibo(),
    autor: opcoes.autor ?? 'sdp-b11',
    permissoes: opcoes.permissoes ?? {
      visualizar: [], editar: ['admin', 'financeiro'], gerar: ['admin', 'financeiro', 'coordenacao'], publicar: ['admin'],
    },
  }, { catalogo: opcoes.catalogo, id: opcoes.id, registry: opcoes.registry });

  return publicarTemplate(registrado.id, { registry: opcoes.registry });
}
