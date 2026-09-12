/**
 * documentosService.js — A0.3 Data Access Layer
 * Responsabilidade: coleções de documentos.
 *   - documentos_gerados
 *   - doc_historico
 *   - documentos_logicos  (Sprint Técnico 2 · B-10 — Documento Lógico/Tags/ponteiro)
 *   - documento_favoritos (Sprint Técnico 2 · B-10 — Favoritos usuário×documento)
 * Sem regras de negócio — apenas queries PocketBase tipadas.
 *
 * Consolidação Documentos/Anexos — correção de escopo (2026-07-23): DAL
 * `docsCuidadoras` (collection `documentos_cuidadoras`, RH/cuidadoras)
 * removida — único consumidor era `hooks/useDocumentos.js`, retirado junto
 * com `pages/DocumentosPage.jsx`. A collection em si não foi alterada
 * (nenhuma migration nesta correção) — só a DAL/UI de acesso a ela.
 */

import pb from '@/lib/pocketbaseClient';
import { paginado, listaLimitada } from '@/lib/pbClient';

// ── Documentos Gerados ────────────────────────────────────────────────────────

const COL_DOC_GER = 'documentos_gerados';

export const docsGerados = {
  // SDP CUTOVER FINAL — Etapa 3 (2026-07-22): `expand: 'template_id'`
  // removido dos 3 métodos abaixo. Era a última via, nesta DAL, de acesso à
  // collection legada `templates` — nenhum consumidor funcional lê mais
  // `expand.template_id.*` (categoria/nome agora são snapshots próprios:
  // `categoria_documento`, `template_nome_snapshot`, `codigo_template_sdp` —
  // ver `useContratoDocumentos.js`, `GestaoDocumentosPage.jsx`,
  // `documentGenerationService.js`). `template_id` (a relation em si)
  // permanece no schema só para preservar o histórico de documentos gerados
  // antes deste cutover — nunca mais escrita nem expandida em runtime.
  listarPaginado: (page = 1, perPage = 20, opcoes = {}) =>
    paginado(COL_DOC_GER, page, perPage, {
      expand: 'paciente_id,profissional_id',
      $autoCancel: false,
      ...opcoes,
    }),

  listarPorPaciente: (pacienteId, opcoes = {}) =>
    listaLimitada(COL_DOC_GER, 200, {
      filter: `paciente_id = "${pacienteId}"`,
      sort: '-created',
      $autoCancel: false,
      ...opcoes,
    }),

  buscarPorId: (id, opcoes = {}) =>
    pb.collection(COL_DOC_GER).getOne(id, {
      expand: 'paciente_id,profissional_id,contrato_id',
      $autoCancel: false,
      ...opcoes,
    }),

  criar: (payload) =>
    pb.collection(COL_DOC_GER).create(payload, { $autoCancel: false }),

  atualizar: (id, payload) =>
    pb.collection(COL_DOC_GER).update(id, payload, { $autoCancel: false }),

  deletar: (id) =>
    pb.collection(COL_DOC_GER).delete(id, { $autoCancel: false }),
};

// ── Histórico de Documentos ───────────────────────────────────────────────────

const COL_HIST = 'doc_historico';

export const docHistorico = {
  listarPorDocumento: (documentoId) =>
    listaLimitada(COL_HIST, 200, {
      filter: `documento_id = "${documentoId}"`,
      sort: '-created',
      $autoCancel: false,
    }),

  criar: (payload) =>
    pb.collection(COL_HIST).create(payload, { $autoCancel: false }),
};

// ── Documentos Lógicos (Sprint Técnico 2 · B-10) ───────────────────────────────
// Identidade estável do documento — ponteiro de versão atual + Tags.
// Nunca duplica dado de `documentos_gerados` (ver migration 144).

const COL_DOC_LOGICO = 'documentos_logicos';

export const docsLogicos = {
  buscarPorId: (id, opcoes = {}) =>
    pb.collection(COL_DOC_LOGICO).getOne(id, { $autoCancel: false, ...opcoes }),

  /** Atualiza campos do Documento Lógico — tipicamente `tags` ou `versao_atual_id`. */
  atualizar: (id, payload) =>
    pb.collection(COL_DOC_LOGICO).update(id, payload, { $autoCancel: false }),

  /**
   * Lista a cadeia de versões de um Documento Lógico — todas as linhas de
   * `documentos_gerados` que compartilham o mesmo `documento_logico_id`,
   * ordenadas por `versao` (ordem cronológica da cadeia, campo já existente
   * desde a migration 020). Hoje sempre retorna 1 item (nenhum documento
   * tem mais de uma versão real ainda — a lógica de negócio que criaria a
   * versão N+1 de um mesmo Documento Lógico é fora do escopo estrutural de
   * B-10, ADR-014 D-03), mas a função já suporta o caso geral sem alteração
   * futura de schema.
   */
  listarCadeia: (documentoLogicoId, opcoes = {}) =>
    listaLimitada(COL_DOC_GER, 200, {
      filter: `documento_logico_id = "${documentoLogicoId}"`,
      sort: 'versao',
      $autoCancel: false,
      ...opcoes,
    }),
};

// ── Favoritos (Sprint Técnico 2 · B-10) ────────────────────────────────────────
// Marcação usuário×documento — BPS §4. Toggle (create/delete), não log
// append-only: desfavoritar remove a linha (nunca soft-delete/flag).

const COL_FAVORITOS = 'documento_favoritos';

export const docFavoritos = {
  criar: (usuarioId, documentoLogicoId) =>
    pb.collection(COL_FAVORITOS).create({
      usuario_id: usuarioId,
      documento_logico_id: documentoLogicoId,
    }, { $autoCancel: false }),

  deletar: (id) =>
    pb.collection(COL_FAVORITOS).delete(id, { $autoCancel: false }),

  listarPorUsuario: (usuarioId, opcoes = {}) =>
    listaLimitada(COL_FAVORITOS, 500, {
      filter: `usuario_id = "${usuarioId}"`,
      sort: '-created',
      $autoCancel: false,
      ...opcoes,
    }),

  /** Usado para checar se já existe favorito (antes de criar/desfazer duplicidade além do índice único). */
  buscarPorUsuarioEDocumento: (usuarioId, documentoLogicoId) =>
    listaLimitada(COL_FAVORITOS, 1, {
      filter: `usuario_id = "${usuarioId}" && documento_logico_id = "${documentoLogicoId}"`,
      $autoCancel: false,
    }),
};
