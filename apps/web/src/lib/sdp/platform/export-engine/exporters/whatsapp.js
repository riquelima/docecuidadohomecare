/**
 * SDP · Export Engine — WhatsappExporter (11_EXPORT_ENGINE.md §3 "WhatsApp", B9) — STUB
 *
 * Mesma justificativa registrada em `exporters/docx.js`: o gate G-AR15
 * (`DDS1_IMPLEMENTATION_PLAN.md` §6) permanece aberto — AR-15 recomenda
 * apenas um processo de decisão, não uma resolução de escopo, e a
 * `DDS0_7A_CONSISTENCY_REVIEW.md` §3 classifica a decisão como de release
 * do PO, deliberadamente não tomada na fase de consistência.
 *
 * O contrato já especificado (11 §3) é: "entrega de arquivo (PDF) +
 * mensagem de acompanhamento via integração externa (Evolution API/n8n —
 * integração futura do Salutis Care OS)"; o Export definiria apenas o CONTRATO de
 * entrega, nunca o transporte (que é externo à SDP por definição). Stub
 * explícito — reconhece o formato, falha nomeada ao ser exportado.
 */
import { ERR, falhar } from '../../../engine/document-api/error-codes.js';

export const ExportadorWhatsapp = Object.freeze({
  formato: 'whatsapp',
  implementado: false,
  suporta: (formato) => formato === 'whatsapp',

  exportar() {
    falhar(
      ERR.EXPORT_NAO_IMPLEMENTADO,
      'exportar "whatsapp": destino reconhecido pela arquitetura (11_EXPORT_ENGINE.md §3 — entrega de PDF + mensagem via integração externa) mas NÃO implementado nesta versão — gate G-AR15 permanece aberto (DDS1_IMPLEMENTATION_PLAN.md §6)',
      { formato: 'whatsapp', gate: 'G-AR15' },
    );
  },
});
