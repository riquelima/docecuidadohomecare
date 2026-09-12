/**
 * SDP · Export Engine — PdfExporter (11_EXPORT_ENGINE.md §3 "PDF", B9)
 *
 * PDF é o EMPACOTAMENTO da composição paginada do Print Engine — exceção
 * única e deliberada já declarada em `08_RENDER_ENGINE.md` §2/§4 e
 * SC-PRT-07 ("existe um único compositor paginado na SDP"). Este exporter
 * NUNCA pagina por conta própria: consome `comporImpressao()` (B7) tal como
 * está — mesma paginação, mesmo cabeçalho/rodapé por página, mesmos avisos
 * — e a entrega como o artefato PDF (fidelidade Print×PDF, aceite do B9 no
 * `DDS1_IMPLEMENTATION_PLAN.md` §2).
 *
 * FRONTEIRA DE IMPLEMENTAÇÃO (decisão registrada — ver `B9_HOMOLOGACAO.md`
 * §4): a rasterização byte a byte de HTML/CSS Paged Media em bytes binários
 * de PDF é tecnologia de renderização externa ao Document Engine (motor de
 * impressão do navegador/hospedeiro) — mesma fronteira já aceita para a
 * homologação visual do Print Engine via Chrome (B6/B7) e para o wiring de
 * persistência real do Registry (B8, risco residual §5 item 2). Embuti-la
 * aqui reproduziria o anti-padrão que a SDP substitui (html2canvas+jsPDF —
 * captura de tela sem paginação real, 11 §3 · DDS0_MATRIZ risco 4) OU
 * criaria uma dependência de tecnologia de renderização dentro do Engine,
 * violando SC-ARQ-04/CT-12. Por isso a rasterização binária é uma PORTA
 * INJETÁVEL (`opcoes.rasterizarPdf`), mesmo padrão do store injetável do
 * Registry (B8) e dos ganchos SC-ARQ-07 (B8): se fornecida, recebe
 * `{ html, documentoRenderizavel }` e retorna os bytes reais; se ausente, o
 * artefato entrega a composição paginada fiel (o MESMO html do Print
 * Engine) com aviso explícito — nunca silencioso (SC-ARQ-04) — de que a
 * rasterização binária está pendente de tecnologia de implantação.
 */
import { comporImpressao } from '../../print-engine/index.js';

export const ExportadorPdf = Object.freeze({
  formato: 'pdf',
  implementado: true,
  suporta: (formato) => formato === 'pdf',

  exportar(contexto, opcoes = {}) {
    const documentoRenderizavel = contexto.obterDocumentoRenderizavel();
    const { html, avisos: avisosComposicao } = comporImpressao(documentoRenderizavel);
    const avisos = [...avisosComposicao];

    const rasterizar = opcoes.rasterizarPdf;
    if (typeof rasterizar === 'function') {
      const bytes = rasterizar({ html, documentoRenderizavel });
      return {
        conteudo: bytes,
        tipo: 'application/pdf',
        metadados: {
          versaoDDS: documentoRenderizavel.versaoDDS,
          template: documentoRenderizavel.registro.template,
          origem: 'print-engine',
          rasterizacao: 'externa-injetada',
        },
        avisos,
      };
    }

    avisos.push(
      'PdfExporter.rasterizacaoBinaria pendente — nenhuma porta opcoes.rasterizarPdf informada; ' +
      'artefato entrega a composição paginada fiel (mesmo HTML/CSS do Print Engine) para rasterização ' +
      'em bytes por tecnologia externa na implantação (SC-ARQ-04/CT-12 — 11_EXPORT_ENGINE.md §3)',
    );
    return {
      conteudo: html,
      tipo: 'application/pdf',
      metadados: {
        versaoDDS: documentoRenderizavel.versaoDDS,
        template: documentoRenderizavel.registro.template,
        origem: 'print-engine',
        rasterizacao: 'pendente',
      },
      avisos,
    };
  },
});
