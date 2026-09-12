/**
 * PAD — Plano de Atendimento Domiciliar v1.0 — porta do consumidor (DDS-1 · B11)
 * Reexporta a construção da árvore, o módulo de contexto e um atalho de
 * registro — tudo sobre a fachada pública da SDP (`@/lib/sdp`). Nenhum
 * import de `lib/sdp/{engine,dds,platform}` aqui (CT-04).
 */
import { registrarTemplate, publicarTemplate } from '@/lib/sdp';
import { construirArvorePad, PAD_CODIGO, PAD_NOME, PAD_CATEGORIA } from './template.js';
import { CATALOGO_PAD } from './contexto.js';

export { construirArvorePad, PAD_CODIGO, PAD_NOME, PAD_CATEGORIA } from './template.js';
export { montarContextoPad, CATALOGO_PAD } from './contexto.js';

/**
 * Registra (rascunho) e publica o PAD v1.0 no Template Registry via fachada
 * (G-AR04, 04 §3.1). Cada chamada usa uma árvore recém-construída — o
 * Registry é quem versiona/snapshotia (CT-09).
 */
export function registrarEPublicarPad(opcoes = {}) {
  const registrado = registrarTemplate({
    codigo: PAD_CODIGO,
    nome: PAD_NOME,
    categoria: PAD_CATEGORIA,
    arvore: construirArvorePad(),
    autor: opcoes.autor ?? 'sdp-b11',
    permissoes: opcoes.permissoes ?? {
      visualizar: [], editar: ['admin', 'enfermagem', 'coordenacao'], gerar: ['admin', 'enfermagem', 'coordenacao'], publicar: ['admin'],
    },
  }, { catalogo: opcoes.catalogo, id: opcoes.id, registry: opcoes.registry });

  return publicarTemplate(registrado.id, { registry: opcoes.registry });
}
