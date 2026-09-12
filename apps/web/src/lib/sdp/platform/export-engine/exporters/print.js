/**
 * SDP · Export Engine — PrintExporter (11_EXPORT_ENGINE.md §3 "Print", B9)
 *
 * Delegação INTEGRAL ao Print Engine (`12_PRINT_ENGINE.md`) — o Export
 * apenas roteia; os contratos SC-PRT-01..06 aplicam-se exclusivamente lá
 * (SC-PRT-07: existe um único compositor paginado na SDP). Este exporter
 * nunca compõe nem ajusta a saída — repassa `comporImpressao()` sem
 * alteração, mesma composição usada pelo empacotamento de PDF
 * (`exporters/pdf.js`) e pela impressão direta (`imprimir()`, B7/B8).
 */
export const ExportadorPrint = Object.freeze({
  formato: 'print',
  implementado: true,
  suporta: (formato) => formato === 'print',

  exportar(contexto) {
    const documentoRenderizavel = contexto.obterDocumentoRenderizavel();
    const { html, avisos } = contexto.obterComposicaoPaginada();
    return {
      conteudo: html,
      tipo: 'text/html',
      metadados: {
        versaoDDS: documentoRenderizavel.versaoDDS,
        template: documentoRenderizavel.registro.template,
        composicao: 'print-engine',
      },
      avisos,
    };
  },
});
