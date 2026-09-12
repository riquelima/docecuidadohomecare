/**
 * Document Studio · Preview Paginado (B12)
 * Especificação: DDS1_IMPLEMENTATION_PLAN.md §2-B12 ("preview paginado
 * consumindo a composição do Print Engine") · ADR-008 (Print First: "a
 * composição paginada é homologada antes do Studio; o preview do Studio
 * consome a composição do Print Engine, nunca o contrário").
 *
 * Este módulo NÃO RENDERIZA — delega integralmente à fachada pública
 * (`imprimir`, que por sua vez delega ao Print Engine/B7). Zero renderer
 * próprio (SC-ARQ-04), zero caminho de saída paralelo (SC-PRT-07 · CT-04).
 */
import { imprimir } from '@/lib/sdp';

/**
 * Preview paginado — mesma saída que o PDF final consome (11/12): o Studio
 * nunca vê uma composição diferente da que será impressa/exportada.
 * Aceita árvore semântica (resolvida ou não — mesma entrada de `imprimir`)
 * ou um `DocumentoRenderizavel` já projetado.
 */
export function previsualizarDocumento(arvoreOuDocumentoRenderizavel, opcoes = {}) {
  const { html, avisos } = imprimir(arvoreOuDocumentoRenderizavel, opcoes);
  return Object.freeze({ html, avisos, paginado: true });
}
