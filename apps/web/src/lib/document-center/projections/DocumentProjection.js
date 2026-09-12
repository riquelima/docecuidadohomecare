/**
 * DocumentProjection.js — Fachada pública da Document Projection
 * (Fase 4 — Implementação, ADR-018 D-19; Fase 5B — expansão do contrato de
 * leitura da Central de Documentos)
 *
 * Única porta de entrada que os consumidores da Central de Documentos (e os
 * futuros Pesquisa/Filtros/Smart Cards/Timeline) devem usar para ler dados
 * de documentos. Nenhum componente/serviço da Central deve importar
 * `documentosService.js` nem `PocketBaseDocumentProjectionProvider.js`
 * diretamente para leitura — sempre por aqui.
 *
 * Padrão reaproveitado: mesma forma de "interface + implementação padrão
 * trocável" já definida para `DocumentSearchProvider`/`PocketBaseSearchProvider`
 * na arquitetura congelada (ver `FASE_3_DOCUMENT_CENTER_INTELIGENTE.md` §4).
 * `DocumentProjection.js` é a interface estável; `PocketBaseDocumentProjectionProvider.js`
 * é a única implementação hoje — trocar a implementação no futuro (ex.: uma
 * fonte de leitura otimizada/denormalizada) nunca deve exigir alterar este
 * arquivo nem seus consumidores, apenas qual provider é passado em
 * `opcoes.provider`.
 *
 * SOMENTE LEITURA. Nenhuma escrita, nenhuma regra de negócio, nenhuma
 * alteração de write-path/Documento Lógico/Document Engine/migrations.
 *
 * Fase 5B — operações adicionadas (todas somente leitura, mesmo padrão de
 * repasse ao provider padrão/trocável):
 *   - `obterDocumentoProjetadoResumo` — variante leve de `obterDocumentoProjetado`
 *     (1 consulta, sem documento atual/cadeia/favorito/relacionamentos).
 *   - `listarDocumentosProjetados` — listagem paginada (grão de instância).
 *   - `listarVersoesProjetadas` — cadeia de versões de um Documento Lógico.
 *   - `listarFavoritosProjetados` — favoritos de um usuário.
 *   - `listarHistoricoProjetado` — histórico (`doc_historico`) de um documento.
 */

import { PocketBaseDocumentProjectionProvider } from '../providers/PocketBaseDocumentProjectionProvider.js';

const providerPadrao = PocketBaseDocumentProjectionProvider;

/**
 * Obtém a Document Projection completa de um Documento Lógico — consolidação
 * única de `documentos_logicos` + `documentos_gerados` (e relações
 * expandidas: template, paciente, contrato) em um único objeto de leitura.
 *
 * @param {string} documentoLogicoId
 * @param {import('../types/DocumentProjection.types.js').DocumentProjectionOpcoes} [opcoes]
 * @returns {Promise<import('../types/DocumentProjection.types.js').DocumentProjection|null>}
 */
export async function obterDocumentoProjetado(documentoLogicoId, opcoes = {}) {
  const provider = opcoes.provider || providerPadrao;
  return provider.obterProjecao(documentoLogicoId, opcoes);
}

/**
 * Obtém a versão LEVE (resumo) da Document Projection de um Documento
 * Lógico — apenas identidade/título bruto/tags/timestamps, em uma única
 * consulta. Ver `DocumentProjectionResumo` em `../types/DocumentProjection.types.js`.
 *
 * @param {string} documentoLogicoId
 * @param {{provider?: Object}} [opcoes]
 * @returns {Promise<import('../types/DocumentProjection.types.js').DocumentProjectionResumo|null>}
 */
export async function obterDocumentoProjetadoResumo(documentoLogicoId, opcoes = {}) {
  const provider = opcoes.provider || providerPadrao;
  return provider.obterProjecaoResumo(documentoLogicoId, opcoes);
}

/**
 * Lista documentos (grão de instância — `documentos_gerados`) de forma
 * paginada. Ver nota de fronteira arquitetural em
 * `PocketBaseDocumentProjectionProvider.listarProjecoes` — esta operação não
 * constrói filtro/ordenação de negócio nem verifica RBAC, apenas repassa
 * uma consulta já pronta.
 *
 * @param {import('../types/DocumentProjection.types.js').DocumentProjectionListaOpcoes} [opcoes]
 * @returns {Promise<{dados: Object[], paginacao: Object}>}
 */
export async function listarDocumentosProjetados(opcoes = {}) {
  const provider = opcoes.provider || providerPadrao;
  return provider.listarProjecoes(opcoes);
}

/**
 * Lista a cadeia de versões de um Documento Lógico.
 *
 * @param {string} documentoLogicoId
 * @param {{provider?: Object}} [opcoes]
 * @returns {Promise<Object[]>}
 */
export async function listarVersoesProjetadas(documentoLogicoId, opcoes = {}) {
  const provider = opcoes.provider || providerPadrao;
  return provider.listarVersoes(documentoLogicoId);
}

/**
 * Lista os favoritos de um usuário.
 *
 * @param {string} usuarioId
 * @param {{provider?: Object}} [opcoes]
 * @returns {Promise<Object[]>}
 */
export async function listarFavoritosProjetados(usuarioId, opcoes = {}) {
  const provider = opcoes.provider || providerPadrao;
  return provider.listarFavoritos(usuarioId);
}

/**
 * Lista o histórico (`doc_historico`) de um documento.
 *
 * @param {string} documentoId
 * @param {{provider?: Object}} [opcoes]
 * @returns {Promise<Object[]>}
 */
export async function listarHistoricoProjetado(documentoId, opcoes = {}) {
  const provider = opcoes.provider || providerPadrao;
  return provider.listarHistorico(documentoId);
}

export const DocumentProjection = {
  obterDocumentoProjetado,
  obterDocumentoProjetadoResumo,
  listarDocumentosProjetados,
  listarVersoesProjetadas,
  listarFavoritosProjetados,
  listarHistoricoProjetado,
};

export default DocumentProjection;
