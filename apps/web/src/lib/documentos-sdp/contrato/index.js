/**
 * Contrato de Prestação de Serviços v1.0 — porta do consumidor (DDS-1 · B11)
 * Reexporta a construção da árvore, o módulo de contexto e um atalho de
 * registro — tudo sobre a fachada pública da SDP (`@/lib/sdp`). Nenhum
 * import de `lib/sdp/{engine,dds,platform}` aqui (CT-04).
 */
import { registrarTemplate, publicarTemplate } from '@/lib/sdp';
import { construirArvoreContrato, CONTRATO_CODIGO, CONTRATO_NOME, CONTRATO_CATEGORIA } from './template.js';
import { CATALOGO_CONTRATO } from './contexto.js';

export { construirArvoreContrato, CONTRATO_CODIGO, CONTRATO_NOME, CONTRATO_CATEGORIA } from './template.js';
export { montarContextoContrato, CATALOGO_CONTRATO } from './contexto.js';

/**
 * Registra (rascunho) e publica o Contrato v1.0 no Template Registry via
 * fachada (G-AR04, 04 §3.1). Cada chamada usa uma árvore recém-construída —
 * o Registry é quem versiona/snapshotia (CT-09).
 */
export function registrarEPublicarContrato(opcoes = {}) {
  const registrado = registrarTemplate({
    codigo: CONTRATO_CODIGO,
    nome: CONTRATO_NOME,
    categoria: CONTRATO_CATEGORIA,
    arvore: construirArvoreContrato(),
    autor: opcoes.autor ?? 'sdp-b11',
    permissoes: opcoes.permissoes ?? {
      visualizar: [], editar: ['admin', 'juridico'], gerar: ['admin', 'juridico', 'coordenacao'], publicar: ['admin'],
    },
  }, { catalogo: opcoes.catalogo, id: opcoes.id, registry: opcoes.registry });

  return publicarTemplate(registrado.id, { registry: opcoes.registry });
}
