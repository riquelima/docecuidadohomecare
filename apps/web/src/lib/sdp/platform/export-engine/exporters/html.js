/**
 * SDP · Export Engine — HtmlExporter (11_EXPORT_ENGINE.md §3 "HTML", B9)
 *
 * Documento HTML autocontido para visualização — estilos derivados de
 * tokens resolvidos (mesma porta contínua do Render Engine, B6). Nunca
 * formato de persistência (CT-07): a fonte da verdade permanece a árvore
 * semântica; esta é uma projeção descartável e regenerável (ADR-011).
 *
 * FRONTEIRA: plugin do Export Engine — nunca renderiza por conta própria
 * (11 §5); reaproveita `renderizarHtml` (B6) em vez de duplicar a tradução
 * de componentes (SC-DS-03).
 */
import { renderizarHtml } from '../../../engine/render/renderers/html.js';

export const ExportadorHtml = Object.freeze({
  formato: 'html',
  implementado: true,
  suporta: (formato) => formato === 'html',

  exportar(contexto) {
    const documentoRenderizavel = contexto.obterDocumentoRenderizavel();
    const { html, avisos } = renderizarHtml(documentoRenderizavel);
    return {
      conteudo: html,
      tipo: 'text/html',
      metadados: {
        versaoDDS: documentoRenderizavel.versaoDDS,
        template: documentoRenderizavel.registro.template,
      },
      avisos,
    };
  },
});
