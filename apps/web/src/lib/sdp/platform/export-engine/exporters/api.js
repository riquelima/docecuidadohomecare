/**
 * SDP · Export Engine — ApiExporter (11_EXPORT_ENGINE.md §3 "API", B9)
 *
 * Entrega programática: a árvore semântica CANÔNICA (`serializarArvore`,
 * B1 — mesma fonte da verdade, SC-ARQ-03/ADR-011) quando disponível na
 * entrada, ou a projeção (`DocumentoRenderizavel`) quando só esta existir —
 * sempre acompanhada de metadados de versão (DDS/template/marca). Porta
 * para consumidores externos e automações (agentes de IA) — 11 §3.
 *
 * `opcoes.projecao` ('arvore' | 'renderizavel') permite ao chamador exigir
 * explicitamente qual forma quer; por padrão prefere a árvore canônica
 * quando ela está disponível na entrada (nunca deriva uma árvore de uma
 * projeção — isso inventaria uma "fonte da verdade" que o Export não tem
 * autoridade para criar, CT-07).
 */
import { serializarArvore } from '../../../engine/document-api/tree.js';
import { ERR, falhar } from '../../../engine/document-api/error-codes.js';

export const ExportadorApi = Object.freeze({
  formato: 'api',
  implementado: true,
  suporta: (formato) => formato === 'api',

  exportar(contexto, opcoes = {}) {
    const projecaoPedida = opcoes.projecao ?? (contexto.arvore ? 'arvore' : 'renderizavel');

    if (projecaoPedida === 'arvore') {
      if (!contexto.arvore) {
        falhar(
          ERR.EXPORT_ENTRADA_INVALIDA,
          'exportar "api" com opcoes.projecao="arvore" exige a árvore semântica canônica — a entrada fornecida só possui uma projeção (DocumentoRenderizavel)',
          { formato: 'api', projecao: 'arvore' },
        );
      }
      return {
        conteudo: serializarArvore(contexto.arvore),
        tipo: 'application/json',
        metadados: {
          projecao: 'arvore',
          versaoDDS: contexto.arvore.meta?.versaoDDS ?? null,
          template: contexto.template,
          categoria: contexto.categoria,
        },
        avisos: [],
      };
    }

    const documentoRenderizavel = contexto.obterDocumentoRenderizavel();
    return {
      conteudo: JSON.stringify(documentoRenderizavel, null, 2),
      tipo: 'application/json',
      metadados: {
        projecao: 'renderizavel',
        versaoDDS: documentoRenderizavel.versaoDDS,
        template: documentoRenderizavel.registro.template,
      },
      avisos: [],
    };
  },
});
