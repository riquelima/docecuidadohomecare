/**
 * Ata de Reunião v1.0 — porta do consumidor (DDS-1 · B10)
 * Reexporta a construção da árvore, o módulo de contexto e um atalho de
 * registro — tudo sobre a fachada pública da SDP (`@/lib/sdp`). Nenhum
 * import de `lib/sdp/{engine,dds,platform}` aqui (CT-04).
 */
import { registrarTemplate, publicarTemplate } from '@/lib/sdp';
import { construirArvoreAtaReuniao, ATA_REUNIAO_CODIGO, ATA_REUNIAO_NOME, ATA_REUNIAO_CATEGORIA } from './template.js';
import { CATALOGO_ATA } from './contexto.js';

export { construirArvoreAtaReuniao, ATA_REUNIAO_CODIGO, ATA_REUNIAO_NOME, ATA_REUNIAO_CATEGORIA } from './template.js';
export { montarContextoAta, CATALOGO_ATA } from './contexto.js';

/**
 * Registra (rascunho) e publica a Ata v1.0 no Template Registry via fachada
 * (G-AR04, 04 §3.1). Cada chamada usa uma árvore recém-construída — o
 * Registry é quem versiona/snapshotia (CT-09).
 */
export function registrarEPublicarAtaReuniao(opcoes = {}) {
  const registrado = registrarTemplate({
    codigo: ATA_REUNIAO_CODIGO,
    nome: ATA_REUNIAO_NOME,
    categoria: ATA_REUNIAO_CATEGORIA,
    arvore: construirArvoreAtaReuniao(),
    autor: opcoes.autor ?? 'sdp-b10',
    permissoes: opcoes.permissoes ?? {
      visualizar: [], editar: ['admin', 'coordenacao'], gerar: ['admin', 'coordenacao'], publicar: ['admin'],
    },
  }, { catalogo: opcoes.catalogo, id: opcoes.id, registry: opcoes.registry });

  return publicarTemplate(registrado.id, { registry: opcoes.registry });
}
