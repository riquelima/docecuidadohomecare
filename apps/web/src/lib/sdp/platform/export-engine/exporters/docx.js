/**
 * SDP · Export Engine — DocxExporter (11_EXPORT_ENGINE.md §3 "DOCX")
 *
 * IMPLEMENTADO em 2026-07-24 (decisão do usuário — "Opção A": Word nativo
 * OOXML real, substituindo o ".doc" HTML-como-Word legado). O gate G-AR15,
 * aberto desde o B9 por ser "decisão de escopo de release do PO", foi
 * FECHADO por essa decisão explícita — ver SDP_CHANGELOG.md (entrada
 * 2026-07-24) e o histórico do stub anterior neste mesmo arquivo (git).
 *
 * FRONTEIRA (11 §5): plugin do Export Engine — nunca traduz componentes por
 * conta própria; delega integralmente à porta DOCX do Render Engine
 * (`renderizarDocx`, engine/render/renderers/docx.js — irmã da porta HTML),
 * mesma fonte única de tradução (SC-DS-03).
 *
 * Serialização binária: `Packer` (biblioteca `docx`) é assíncrono, e o
 * contrato de `exportar()` é síncrono — mesmo padrão já resolvido pelo
 * ExportadorPdf (rasterização externa): o artefato entrega o `Document`
 * pronto MAIS as funções `paraBlob()`/`paraBuffer()` para o chamador
 * materializar os bytes (UI usa `paraBlob()` + download; testes usam
 * `paraBuffer()`).
 */
import { Packer } from 'docx';
import { renderizarDocx } from '../../../engine/render/renderers/docx.js';

export const MIME_DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

export const ExportadorDocx = Object.freeze({
  formato: 'docx',
  implementado: true,
  suporta: (formato) => formato === 'docx',

  exportar(contexto, opcoes = {}) {
    const documentoRenderizavel = contexto.obterDocumentoRenderizavel();
    // `opcoes.logo` = { dados, tipo, largura, altura } — bytes do logotipo já
    // buscados pelo chamador (a porta DOCX é pura/síncrona, nunca faz I/O).
    // `opcoes.imagens` (SDP-PO-012 — assinaturas premium): mapa
    // referencia → { dados, tipo, largura, altura } com os bytes das imagens
    // de assinatura, buscados pelo chamador (mesmo contrato de opcoes.logo).
    const { documento, avisos } = renderizarDocx(documentoRenderizavel, { logo: opcoes.logo, imagens: opcoes.imagens });
    return {
      conteudo: {
        documentoDocx: documento,
        paraBlob: () => Packer.toBlob(documento),
        paraBuffer: () => Packer.toBuffer(documento),
      },
      tipo: MIME_DOCX,
      metadados: {
        versaoDDS: documentoRenderizavel.versaoDDS,
        template: documentoRenderizavel.registro.template,
        ooxmlReal: true,
      },
      avisos,
    };
  },
});
