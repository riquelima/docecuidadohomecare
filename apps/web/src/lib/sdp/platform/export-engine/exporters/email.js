/**
 * SDP · Export Engine — EmailExporter (11_EXPORT_ENGINE.md §3 "Email", B9)
 *
 * Corpo HTML de e-mail + anexos opcionais (ex.: artefato PDF de outro
 * exporter); metadados de envio (destinatário, assunto) vêm do CHAMADOR —
 * o Export Engine nunca inventa dados de transporte. Dados de remetente
 * institucional vêm exclusivamente do CompanyTheme resolvido (a mesma
 * marca do documento — SC-FUND-01..03, nunca hardcoded).
 *
 * O Export apenas MONTA o artefato de e-mail (corpo + anexos + metadados);
 * o envio em si (SMTP/API de e-mail) é integração externa, fora da SDP —
 * mesma fronteira de "transporte externo" já declarada para o destino
 * WhatsApp (11 §3).
 */
import { renderizarHtml } from '../../../engine/render/renderers/html.js';

export const ExportadorEmail = Object.freeze({
  formato: 'email',
  implementado: true,
  suporta: (formato) => formato === 'email',

  exportar(contexto, opcoes = {}) {
    const documentoRenderizavel = contexto.obterDocumentoRenderizavel();
    const { html: corpoHtml, avisos } = renderizarHtml(documentoRenderizavel);
    const anexos = opcoes.anexos ?? [];
    const marca = documentoRenderizavel.marca;
    const emailRemetente = (marca?.contacts ?? []).find((c) => c.tipo === 'email')?.valor ?? null;

    return {
      conteudo: { corpoHtml, anexos },
      tipo: 'message/rfc822',
      metadados: {
        destinatario: opcoes.destinatario ?? null,
        assunto: opcoes.assunto ?? null,
        remetente: { nome: marca?.companyName ?? null, email: emailRemetente },
        versaoDDS: documentoRenderizavel.versaoDDS,
        template: documentoRenderizavel.registro.template,
      },
      avisos,
    };
  },
});
