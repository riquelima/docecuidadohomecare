/**
 * Proposta Comercial v1.0 — porta do consumidor (DDS-1 · B11)
 * Reexporta a construção da árvore, o módulo de contexto e um atalho de
 * registro — tudo sobre a fachada pública da SDP (`@/lib/sdp`). Nenhum
 * import de `lib/sdp/{engine,dds,platform}` aqui (CT-04).
 */
import { registrarTemplate, publicarTemplate } from '@/lib/sdp';
import { construirArvoreProposta, PROPOSTA_CODIGO, PROPOSTA_NOME, PROPOSTA_CATEGORIA } from './template.js';
import { CATALOGO_PROPOSTA } from './contexto.js';

export { construirArvoreProposta, PROPOSTA_CODIGO, PROPOSTA_NOME, PROPOSTA_CATEGORIA } from './template.js';
export { montarContextoProposta, CATALOGO_PROPOSTA } from './contexto.js';

/**
 * Registra (rascunho) e publica a Proposta Comercial v1.0 no Template
 * Registry via fachada (G-AR04, 04 §3.1). Cada chamada usa uma árvore
 * recém-construída — o Registry é quem versiona/snapshotia (CT-09).
 */
export function registrarEPublicarProposta(opcoes = {}) {
  const registrado = registrarTemplate({
    codigo: PROPOSTA_CODIGO,
    nome: PROPOSTA_NOME,
    categoria: PROPOSTA_CATEGORIA,
    arvore: construirArvoreProposta(),
    autor: opcoes.autor ?? 'sdp-b11',
    permissoes: opcoes.permissoes ?? {
      visualizar: [], editar: ['admin', 'comercial'], gerar: ['admin', 'comercial', 'coordenacao'], publicar: ['admin'],
    },
  }, { catalogo: opcoes.catalogo, id: opcoes.id, registry: opcoes.registry });

  return publicarTemplate(registrado.id, { registry: opcoes.registry });
}
