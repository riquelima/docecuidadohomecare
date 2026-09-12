/**
 * PocketBaseDocumentProjectionProvider.js — Implementação concreta (PocketBase)
 * da Document Projection (Fase 4 — Implementação, ADR-018 D-19; Fase 5B —
 * expansão do contrato de leitura)
 *
 * Responsabilidade única: ler `documentos_logicos` + `documentos_gerados`
 * (+ `documento_favoritos`/`doc_historico`, a partir da Fase 5B) via a DAL
 * já existente, `documentosService.js` — nenhuma query própria ao
 * PocketBase é feita aqui fora do que a DAL já expõe — e consolidar em
 * objetos de leitura (`DocumentProjection`/`DocumentProjectionResumo`, ver
 * `../types/DocumentProjection.types.js`) ou repassar arrays/páginas já no
 * formato que a Central de Documentos consome.
 *
 * SOMENTE LEITURA. Nenhuma função aqui cria, atualiza ou apaga registro —
 * confirmação: os únicos métodos importados de `documentosService.js` são
 * `buscarPorId`/`listarCadeia` (docsLogicos), `buscarPorId`/`listarPaginado`
 * (docsGerados), `buscarPorUsuarioEDocumento`/`listarPorUsuario`
 * (docFavoritos) e `listarPorDocumento` (docHistorico) — todos de leitura.
 * Nenhuma regra de negócio, RBAC ou write-path é replicada ou alterada aqui.
 *
 * FASE 5B — nota sobre operações novas (`listarProjecoes`, `listarVersoes`,
 * `listarFavoritos`, `listarHistorico`, `obterProjecaoResumo`): cada uma é
 * um repasse fino (thin pass-through) da DAL, SEM reproduzir o bug de
 * unwrap `.items` sobre array puro que existe hoje em
 * `documentCenterService.js` (`obterCadeiaVersoes`/`listarFavoritosDoUsuario`
 * fazem `resultado?.items || []` sobre um array já puro de `listaLimitada` —
 * ver `pbClient.js` — e por isso sempre retornam `[]`; bug pré-existente,
 * não corrigido nesta fase por decisão explícita do usuário — documentado
 * no relatório de entrega da Fase 5B). Estas funções aqui devolvem o dado
 * REAL e correto — a decisão de preservar o bug (por ora) foi implementada
 * deliberadamente em `documentCenterService.js`, não aqui: este provider é
 * a camada que deve estar correta, para que uma correção futura do bug seja
 * só uma mudança em `documentCenterService.js` (remover o unwrap indevido),
 * sem tocar neste arquivo.
 *
 * Nota de compatibilidade com o B-10: os dois casos já conhecidos de
 * Documento Lógico órfão (`versao_atual_id` vazio, achado na Homologação
 * B-10) são tratados de forma graciosa abaixo — nunca lançam exceção,
 * resolvem `documentoAtual: null` (ou o último item da cadeia, se houver
 * mais de um registro nela) em vez de falhar.
 */

import { docsLogicos, docsGerados, docFavoritos, docHistorico } from '@/services/documentosService.js';

/**
 * Resolve o "documento atual" de um Documento Lógico: o registro de
 * `documentos_gerados` apontado por `versao_atual_id`, com fallback para o
 * último item da cadeia (por `versao`) quando o ponteiro estiver vazio ou
 * quebrado (Documento Lógico órfão). Nunca lança — retorna `null` quando
 * não há nenhum documento resolvível.
 *
 * @param {Object} documentoLogico - registro de `documentos_logicos`
 * @param {Array<Object>} cadeia - retorno de `docsLogicos.listarCadeia` (array puro, ordenado por `versao`)
 * @returns {Promise<Object|null>}
 */
async function resolverDocumentoAtual(documentoLogico, cadeia) {
  const versaoAtualId = documentoLogico?.versao_atual_id || '';

  if (versaoAtualId) {
    try {
      return await docsGerados.buscarPorId(versaoAtualId);
    } catch (erro) {
      // Ponteiro presente mas quebrado (registro referenciado não existe
      // mais) — cai para o fallback da cadeia abaixo, nunca propaga.
    }
  }

  if (Array.isArray(cadeia) && cadeia.length > 0) {
    const ultimo = cadeia[cadeia.length - 1];
    try {
      // Rebusca com expand (a `cadeia` vem sem `expand`, ver `docsLogicos.listarCadeia`).
      return await docsGerados.buscarPorId(ultimo.id);
    } catch (erro) {
      return null;
    }
  }

  return null;
}

/**
 * Resolve o favorito de um usuário para um Documento Lógico. Só é chamado
 * quando `usuarioId` é informado — quando não é, o chamador (`obterProjecao`)
 * já retorna `{ favorito: null, favoritoId: null }` sem consultar o banco.
 *
 * @param {string} usuarioId
 * @param {string} documentoLogicoId
 * @returns {Promise<{favorito: boolean, favoritoId: string|null}>}
 */
async function resolverFavorito(usuarioId, documentoLogicoId) {
  try {
    const encontrados = await docFavoritos.buscarPorUsuarioEDocumento(usuarioId, documentoLogicoId);
    const registro = Array.isArray(encontrados) ? encontrados[0] : null;
    if (registro) return { favorito: true, favoritoId: registro.id };
    return { favorito: false, favoritoId: null };
  } catch (erro) {
    // Falha ao consultar favoritos não deve derrubar a projeção inteira —
    // resolve como "não determinado", nunca como `false` simulado.
    return { favorito: null, favoritoId: null };
  }
}

/**
 * Monta a Document Projection completa de um Documento Lógico.
 *
 * @param {string} documentoLogicoId
 * @param {import('../types/DocumentProjection.types.js').DocumentProjectionOpcoes} [opcoes]
 * @returns {Promise<import('../types/DocumentProjection.types.js').DocumentProjection|null>} `null` se `documentoLogicoId` não for informado ou o Documento Lógico não existir
 * @throws {Error} apenas para falhas de leitura que não sejam "não encontrado" (ex.: rede, permissão) — mesma convenção de erro já usada em `documentCenterService.js`
 */
export async function obterProjecao(documentoLogicoId, opcoes = {}) {
  if (!documentoLogicoId) return null;
  const { usuarioId } = opcoes;

  let documentoLogico;
  try {
    documentoLogico = await docsLogicos.buscarPorId(documentoLogicoId);
  } catch (erro) {
    if (erro?.status === 404) return null;
    throw new Error(`Falha ao carregar o Documento Lógico para projeção: ${erro?.message || erro}`);
  }
  if (!documentoLogico) return null;

  let cadeia;
  try {
    cadeia = await docsLogicos.listarCadeia(documentoLogicoId);
  } catch (erro) {
    throw new Error(`Falha ao carregar a cadeia de versões para projeção: ${erro?.message || erro}`);
  }

  const documentoAtual = await resolverDocumentoAtual(documentoLogico, cadeia);
  const { favorito, favoritoId } = usuarioId
    ? await resolverFavorito(usuarioId, documentoLogicoId)
    : { favorito: null, favoritoId: null };

  const contratoExpandido = documentoAtual?.expand?.contrato_id ?? null;
  const pacienteExpandido = documentoAtual?.expand?.paciente_id ?? null;
  // SDP CUTOVER FINAL — Etapa 3 (2026-07-22): `docsGerados.buscarPorId` não
  // expande mais `template_id` (a DAL removeu esse expand — nenhum
  // consumidor funcional o lia; ver `documentosService.js`). `templateExpandido`
  // passa a ser sempre `null`, tanto para documentos novos (que nem gravam
  // mais `template_id`) quanto para históricos (o relation ainda existe no
  // registro, só não é mais expandido). Isso é INERTE, não uma regressão:
  // `.template` (abaixo) nunca teve consumidor real na UI — mesmo status
  // "reservado, nunca lido" que `.categoria` já tinha (ver comentário
  // abaixo, ADR-016 §3.1). Se um consumidor real precisar dessa informação
  // no futuro, a fonte correta passa a ser `documentoAtual.categoria_documento`
  // / `.template_nome_snapshot` / `.codigo_template_sdp` (migration 155),
  // nunca reintroduzir o expand para `templates` (collection legada).
  const templateExpandido = documentoAtual?.expand?.template_id ?? null;

  return {
    documentoLogicoId: documentoLogico.id,
    versaoAtualId: documentoLogico.versao_atual_id || null,
    documentoAtual: documentoAtual || null,
    versao: documentoAtual?.versao ?? null,
    titulo: documentoAtual?.titulo || documentoLogico.titulo || '',
    templateId: documentoAtual?.template_id || null,
    template: templateExpandido,
    // RESERVADO — ver DocumentProjection.types.js. Sem campo próprio em
    // `documentos_logicos` ainda (ADR-016 §3.1); nunca simulado.
    categoria: null,
    paciente: pacienteExpandido ? { id: pacienteExpandido.id, dados: pacienteExpandido } : null,
    cliente: contratoExpandido?.cliente_id || pacienteExpandido?.cliente_id || null,
    contrato: contratoExpandido ? { id: contratoExpandido.id, dados: contratoExpandido } : null,
    criadoEm: documentoLogico.created,
    atualizadoEm: documentoLogico.updated,
    favorito,
    favoritoId,
    tags: Array.isArray(documentoLogico.tags) ? documentoLogico.tags : [],
    quantidadeVersoes: Array.isArray(cadeia) ? cadeia.length : 0,
  };
}

/**
 * Monta a versão LEVE (resumo) da projeção — apenas identidade, título
 * bruto, tags e timestamps do Documento Lógico. Uma única consulta
 * (`docsLogicos.buscarPorId`) — não resolve `documentoAtual`, cadeia,
 * favorito nem relacionamentos. Ver `DocumentProjectionResumo` em
 * `../types/DocumentProjection.types.js`.
 *
 * Fase 5B (otimização obrigatória): criada porque `obterProjecao` (completa)
 * custa ~3 consultas mesmo quando o consumidor só precisa de um subconjunto
 * (achado da Fase 5A — `documentCenterService.obterDocumentoLogico`, cujo
 * único uso real, `useDocumentTags.js`, só lê `.tags`).
 *
 * @param {string} documentoLogicoId
 * @returns {Promise<import('../types/DocumentProjection.types.js').DocumentProjectionResumo|null>}
 * @throws {Error} apenas para falhas de leitura que não sejam "não encontrado"
 */
export async function obterProjecaoResumo(documentoLogicoId) {
  if (!documentoLogicoId) return null;

  let documentoLogico;
  try {
    documentoLogico = await docsLogicos.buscarPorId(documentoLogicoId);
  } catch (erro) {
    if (erro?.status === 404) return null;
    throw new Error(`Falha ao carregar o Documento Lógico para projeção (resumo): ${erro?.message || erro}`);
  }
  if (!documentoLogico) return null;

  return {
    documentoLogicoId: documentoLogico.id,
    versaoAtualId: documentoLogico.versao_atual_id || null,
    titulo: documentoLogico.titulo || '',
    criadoEm: documentoLogico.created,
    atualizadoEm: documentoLogico.updated,
    tags: Array.isArray(documentoLogico.tags) ? documentoLogico.tags : [],
  };
}

/**
 * Lista documentos (grão de INSTÂNCIA — `documentos_gerados`, não de
 * Documento Lógico) de forma paginada. Fase 5B — operação oficial que
 * substitui, arquiteturalmente, a chamada direta
 * `docsGerados.listarPaginado(...)` que `documentCenterService.
 * listarDocumentosCentro` fazia até esta fase.
 *
 * Nota de transparência arquitetural: a Central de Documentos (lista,
 * preview, exportação) opera sobre o registro de INSTÂNCIA
 * (`documentos_gerados` — `titulo`, `status`, `conteudo_gerado`,
 * `gerado_por`, `documento_logico_id`, ...), não sobre a Document
 * Projection consolidada (que representa a identidade do Documento
 * Lógico + sua versão atual). Por isso esta operação não "consolida" nada
 * além do que a listagem paginada já fornece — é um repasse fino
 * (thin pass-through) da DAL, e não uma composição Documento
 * Lógico+Gerado como `obterProjecao`. Ela existe para que TODA leitura da
 * Central passe formalmente pela Document Projection (arquitetura
 * congelada, Fase 3/ADR-018) e para servir de único ponto de extensão caso
 * uma composição mais rica (ex.: enriquecer cada linha com tags/favorito do
 * Documento Lógico) seja aprovada no futuro — sem precisar tocar
 * novamente a UI ou `documentCenterService.js`.
 *
 * Não constrói filtro/ordenação de negócio nem verifica RBAC — isso
 * continua em `documentCenterService.js` (`montarFiltro`/
 * `possuiAcessoAoCatalogo`/`resolverOrdenacao`), por ser regra de negócio/
 * autorização, não leitura de dados (mesma fronteira já estabelecida para
 * a Document Projection desde a Fase 3).
 *
 * @param {import('../types/DocumentProjection.types.js').DocumentProjectionListaOpcoes} [opcoes]
 * @returns {Promise<{dados: Object[], paginacao: {page:number, perPage:number, totalItems:number, totalPages:number}}>}
 *
 * REDESIGN Central de Documentos (2026-07-24): `expand` passou a incluir
 * `documento_logico_id`, além dos dois já existentes (`paciente_id,
 * profissional_id`) — SOMENTE LEITURA, sem novo campo/coluna/migration.
 * Motivo: a nova coluna "Tags" da listagem (pedido explícito do usuário)
 * precisa das tags do Documento Lógico (`documentos_logicos.tags`) por
 * LINHA da tabela, sem 1 consulta extra por linha — o relacionamento já
 * existe em `documentos_gerados.documento_logico_id` (migration 144/146),
 * só nunca havia sido expandido aqui porque nenhum consumidor anterior
 * precisava disso. `docsGerados.listarPaginado` aceita `expand` como
 * qualquer outra opção repassada (`...opcoes`), então isto apenas AMPLIA a
 * mesma consulta já feita — nenhuma consulta nova, nenhum N+1.
 */
export async function listarProjecoes(opcoes = {}) {
  const { page, perPage, filter, sort } = opcoes;
  const opcoesConsulta = { expand: 'paciente_id,profissional_id,documento_logico_id' };
  if (filter) opcoesConsulta.filter = filter;
  if (sort) opcoesConsulta.sort = sort;
  return docsGerados.listarPaginado(page, perPage, opcoesConsulta);
}

/**
 * Lista a cadeia de versões de um Documento Lógico — operação oficial de
 * leitura para "Cadeia de versões" (Fase 5B). Repasse fino de
 * `docsLogicos.listarCadeia` — mesmos campos de `documentos_gerados` já
 * consumidos pela UI (`id`, `versao`, `titulo`, `created`, ...), ordenados
 * por `versao`, sem reformatação.
 *
 * Devolve o array REAL — ver nota no cabeçalho do arquivo sobre o bug de
 * unwrap pré-existente em `documentCenterService.obterCadeiaVersoes`
 * (preservado deliberadamente ali, não aqui).
 *
 * @param {string} documentoLogicoId
 * @returns {Promise<Object[]>} array de `documentos_gerados` da cadeia; `[]` se `documentoLogicoId` não for informado
 * @throws {Error} em falha de leitura
 */
export async function listarVersoes(documentoLogicoId) {
  if (!documentoLogicoId) return [];
  try {
    return await docsLogicos.listarCadeia(documentoLogicoId);
  } catch (erro) {
    throw new Error(`Falha ao carregar a cadeia de versões para projeção: ${erro?.message || erro}`);
  }
}

/**
 * Lista os favoritos de um usuário — operação oficial de leitura para
 * "Favoritos" (Fase 5B). Repasse fino de `docFavoritos.listarPorUsuario`.
 *
 * Devolve o array REAL — ver nota no cabeçalho do arquivo sobre o bug de
 * unwrap pré-existente em `documentCenterService.listarFavoritosDoUsuario`
 * (preservado deliberadamente ali, não aqui).
 *
 * @param {string} usuarioId
 * @returns {Promise<Object[]>} registros de `documento_favoritos` do usuário; `[]` se `usuarioId` não for informado
 * @throws {Error} em falha de leitura
 */
export async function listarFavoritos(usuarioId) {
  if (!usuarioId) return [];
  try {
    return await docFavoritos.listarPorUsuario(usuarioId);
  } catch (erro) {
    throw new Error(`Falha ao carregar os favoritos do usuário para projeção: ${erro?.message || erro}`);
  }
}

/**
 * Lista o histórico (trilha de eventos) de um documento — operação oficial
 * de leitura para "Histórico" (Fase 5B). Repasse fino de
 * `docHistorico.listarPorDocumento`. A collection `doc_historico` nunca é
 * conhecida fora desta camada (e da DAL) — a UI e `documentCenterService.js`
 * passam a conhecer apenas esta operação da Document Projection.
 *
 * @param {string} documentoId
 * @returns {Promise<Object[]>} registros de `doc_historico` (mais recente primeiro); `[]` se `documentoId` não for informado
 * @throws {Error} em falha de leitura
 */
export async function listarHistorico(documentoId) {
  if (!documentoId) return [];
  try {
    return await docHistorico.listarPorDocumento(documentoId);
  } catch (erro) {
    throw new Error(`Falha ao carregar o histórico do documento para projeção: ${erro?.message || erro}`);
  }
}

export const PocketBaseDocumentProjectionProvider = {
  obterProjecao,
  obterProjecaoResumo,
  listarProjecoes,
  listarVersoes,
  listarFavoritos,
  listarHistorico,
};

export default PocketBaseDocumentProjectionProvider;
