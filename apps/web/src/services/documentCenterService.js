/**
 * documentCenterService.js — Camada de serviço da Central de Documentos
 * (Sprint B1 · B-02, Plano Técnico de Implementação · Document Center)
 *
 * Responsabilidade: única interface usada por `useDocumentCenter.js` para
 * acesso aos documentos exibidos na Central de Documentos. A partir da Fase
 * 5B, TODA leitura deste arquivo passa exclusivamente pela Document
 * Projection (`@/lib/document-center/projections/DocumentProjection.js`) —
 * nenhuma leitura acessa `documentosService.js`/PocketBase diretamente. As
 * únicas chamadas diretas a `documentosService.js` que restam neste arquivo
 * são de ESCRITA (`atualizarTagsDocumento`/`marcarFavorito`/
 * `desmarcarFavorito`), que continuam pertencendo ao Write Path e não foram
 * alteradas nesta fase. `roles.js` (RBAC, Sprint 3/4 — fonte única de
 * verdade de autorização) continua sendo usado para o escopo por papel.
 * Nenhuma query própria ao PocketBase é feita aqui; nenhuma regra de
 * permissão é redefinida aqui.
 *
 * Fora de escopo desta entrega (implementado em artefatos futuros da
 * Sprint B1, não aqui):
 *   - geração de documentos (B-04 · DocumentGenerationService)
 *   - preview/renderização de conteúdo (B-03)
 *   - exportação/impressão (B-03)
 *   - qualquer lógica de apresentação (React, componentes, hooks)
 *
 * Não contém estado próprio. Não importa React. Cada função é pura em
 * relação aos seus parâmetros — toda dependência externa (página, filtros,
 * ordenação, contexto do usuário) entra explicitamente como argumento.
 *
 * AUD-001 — correções aplicadas nesta revisão:
 *   D-001 (filtro por Origem): mantido como TODO — limitação técnica
 *     objetiva documentada abaixo em `montarFiltro`, sem solução provisória.
 *   D-002 (escopo por papel — ADR-014 D-10): implementado, reutilizando
 *     exclusivamente `ROUTE_ROLES['/documentos']` de `@/lib/roles.js` — ver
 *     `possuiAcessoAoCatalogo` abaixo.
 *
 * FASE 5A (SDP — Integrar a Document Projection à Central de Documentos):
 *   `obterDocumentoLogico` passou a ler através da Document Projection em
 *   vez de `docsLogicos.buscarPorId` diretamente.
 *
 * FASE 5B (SDP — Completar a migração da Central de Documentos para
 * Document Projection):
 *   - `listarDocumentosCentro` passou a usar `listarDocumentosProjetados`
 *     em vez de `docsGerados.listarPaginado` direto. RBAC (`possuiAcessoAoCatalogo`)
 *     e montagem de filtro/ordenação (`montarFiltro`/`resolverOrdenacao`)
 *     permanecem aqui, inalterados — são regra de negócio/autorização, não
 *     leitura de dados, e não são responsabilidade da Document Projection
 *     (fronteira já estabelecida na Fase 3/ADR-018).
 *   - `listarHistoricoDocumento` passou a usar `listarHistoricoProjetado`
 *     em vez de `docHistorico.listarPorDocumento` direto.
 *   - `obterDocumentoLogico` passou a usar `obterDocumentoProjetadoResumo`
 *     (variante leve, 1 consulta) em vez da projeção completa (~3
 *     consultas) — otimização obrigatória desta fase; único consumidor
 *     (`useDocumentTags.js`) só precisa de `.tags`.
 *   - `obterCadeiaVersoes` e `listarFavoritosDoUsuario` passaram a usar,
 *     respectivamente, `listarVersoesProjetadas`/`listarFavoritosProjetados`
 *     em vez de `docsLogicos.listarCadeia`/`docFavoritos.listarPorUsuario`
 *     diretos — MAS o unwrap `resultado?.items || []` logo abaixo, em
 *     ambas, foi mantido INTENCIONALMENTE inalterado. Esse unwrap é um bug
 *     pré-existente (não introduzido nesta fase, nem pela Fase 4/5A):
 *     `listarVersoesProjetadas`/`listarFavoritosProjetados` já devolvem um
 *     array puro (nunca tiveram propriedade `.items`), então
 *     `resultado?.items` é sempre `undefined` e a função sempre retorna
 *     `[]`. Por decisão explícita do usuário (Fase 5B), esse bug NÃO foi
 *     corrigido nesta entrega — apenas a origem do dado foi trocada, com o
 *     comportamento (defeituoso) 100% preservado, para não misturar
 *     refatoração arquitetural com correção funcional no mesmo commit. Ver
 *     relatório de entrega da Fase 5B, seção "Pendências", para o registro
 *     formal e o encaminhamento para uma sprint de correção dedicada.
 *   - Nenhuma outra função foi alterada. Escritas (`atualizarTagsDocumento`/
 *     `marcarFavorito`/`desmarcarFavorito`) permanecem exatamente como
 *     estavam, usando `docsLogicos`/`docFavoritos` diretamente (Write Path,
 *     fora do escopo desta fase).
 *
 * FASE 5B.1 (SDP — Homologação Final da Document Projection): fase
 * exclusivamente documental/de auditoria — nenhuma linha de lógica foi
 * alterada aqui. Apenas os comentários de `obterCadeiaVersoes`,
 * `listarFavoritosDoUsuario` e `marcarFavorito` foram expandidos para
 * documentar explicitamente, em cada um, que a preservação do
 * comportamento atual é intencional, que não representa o comportamento
 * correto da Document Projection, o motivo de ter sido preservada
 * separadamente de uma correção funcional, e a referência para correção
 * futura. Ver ADR-019 ("Document Projection como Única Fonte de Leitura")
 * para o princípio arquitetural que esta fase ratifica, e o relatório de
 * entrega da Fase 5B.1 para a auditoria completa (imports/PocketBase/DAL/
 * Write Path).
 */

import { docsLogicos, docFavoritos } from './documentosService.js';
import { ROUTE_ROLES } from '@/lib/roles.js';
// CORREÇÃO (2026-07-24, pós-entrega — ver `excluirDocumento` abaixo): a
// primeira versão desta função importava `docsGerados` para chamar
// `docsGerados.deletar()` (DELETE FÍSICO). `lib/document-workflow/index.js`
// (camada real de ciclo de vida do documento, existente desde a "SDP
// CUTOVER FINAL — Etapa 3.3", 2026-07-22 — ANTES desta sessão, não vista
// na primeira leitura que embasou esta entrega) documenta EXPLICITAMENTE
// (`EXCECAO_DELETE_FISICO`) que `docsGerados.deletar()` é uma via de
// ESCAPE de administração/limpeza de dado de teste, e que NENHUMA tela de
// negócio (Gestão de Documentos, Document Center) deve chamá-la — o ADR-014
// D-08 ("sem exclusão física pela UI") já era, e continua sendo, respeitado
// pelo projeto: o que mudou desde a versão anterior deste arquivo foi a
// introdução de `excluir()` (SOFT DELETE, `status: 'excluido'`) como a via
// correta. `excluirDocumento` foi corrigida para usar essa função.
import { excluir as workflowExcluirDocumento } from '@/lib/document-workflow/index.js';
import {
  obterDocumentoProjetadoResumo,
  listarDocumentosProjetados,
  listarVersoesProjetadas,
  listarFavoritosProjetados,
  listarHistoricoProjetado,
} from '@/lib/document-center/projections/DocumentProjection.js';

// ── Ordenação ──────────────────────────────────────────────────────────────

/**
 * Chaves de ordenação suportadas pela Central de Documentos, mapeadas para a
 * sintaxe de `sort` do PocketBase. Mantido como allowlist explícita para
 * nunca repassar ao PocketBase uma string de ordenação arbitrária vinda da
 * UI sem validação.
 *
 * EXTENSÃO (2026-07-24, pós-entrega — pedido explícito do usuário: "incluir
 * classificar nas outras colunas pertinentes"): a allowlist cobria apenas
 * Título e Criado em (limitação documentada em `useDocumentCenter.js`,
 * `mapearOrdenacao`). Estendida para as demais colunas de dado real da
 * tabela (Modelo, Autor, Status, Versão, Atualizado em) — mesma técnica já
 * usada para Título, nenhuma ordenação em memória/client-side, sempre via
 * `sort` do PocketBase (server-side, preserva paginação). "Favorito" fica
 * de fora deliberadamente — não é uma coluna de `documentos_gerados`, é uma
 * junção por usuário (`documento_favoritos`), não ordenável nativamente
 * pelo `sort` do PocketBase sem uma consulta adicional; o filtro
 * "Favoritos" (já existente) cobre o caso de uso equivalente.
 */
const CAMPOS_ORDENACAO_PERMITIDOS = Object.freeze({
  recentes: '-created',
  antigos: 'created',
  titulo: 'titulo',
  tituloDesc: '-titulo',
  modelo: 'template_nome_snapshot',
  modeloDesc: '-template_nome_snapshot',
  autor: 'gerado_por',
  autorDesc: '-gerado_por',
  status: 'status',
  statusDesc: '-status',
  versao: 'versao',
  versaoDesc: '-versao',
  atualizado: '-updated',
  atualizadoAsc: 'updated',
});

const ORDENACAO_PADRAO = CAMPOS_ORDENACAO_PERMITIDOS.recentes;

function resolverOrdenacao(ordenacao) {
  return CAMPOS_ORDENACAO_PERMITIDOS[ordenacao] || ORDENACAO_PADRAO;
}

// ── Escopo por papel (RBAC) ──────────────────────────────────────────────
//
// D-002 (AUD-001): não existe, em `@/lib/permissions.js`, um módulo
// (`MODULES.*`) dedicado à Central de Documentos, nem nenhum outro service
// deste projeto aplica RBAC internamente (verificado por busca em
// `apps/web/src/services/*.js` — o único arquivo que referencia
// `permissions.js`/`roles.js` é `permissionsService.js` em si). O padrão
// oficial já existente e consistente para TODAS as telas de gestão
// documental do projeto — `/documentos`, `/gestao-documentos`,
// `/biblioteca-componentes`, `/document-studio` — não é um módulo
// funcional, é uma entrada em `ROUTE_ROLES` (`@/lib/roles.js`).
//
// CORREÇÃO (bug de inconsistência RBAC rota↔serviço, detectado em auditoria
// read-only): esta constante referenciava `ROUTE_ROLES['/documentos']`
// (lista congelada de `/documentos`, tela irmã em Administração —
// `['admin', 'financeiro', 'coordenacao', 'rh']`, SEM comercial/enfermagem)
// em vez de `ROUTE_ROLES['/documentos-central']` (rota própria da Central
// de Documentos, existente desde B-01 e estendida a comercial/enfermagem
// pelo B-11 — Sprint Técnico 1). Resultado: o guard de ROTA (`App.jsx`, via
// `roles.js`) já liberava comercial/enfermagem para abrir a página, mas o
// guard de SERVIÇO aqui negava a leitura do catálogo para esses dois
// papéis — nenhuma decisão de RBAC nova, apenas a referência corrigida
// para a entrada já aprovada e existente em `roles.js`.
//
// Reaproveitada aqui por referência direta ao objeto de `roles.js` (não
// copiada/reescrita — nenhuma lista nova é criada, nenhuma regra é
// duplicada).
const PAPEIS_COM_ACESSO_AO_CATALOGO = ROUTE_ROLES['/documentos-central'];

/**
 * Verifica se um papel pode ler o catálogo de documentos gerados.
 * Mesma semântica de `podeAcessar` (`@/lib/roles.js`): `admin` tem acesso
 * irrestrito; papel vazio/ausente é negado (princípio do menor privilégio,
 * mesmo critério já usado em `roles.js`).
 *
 * @param {string} [role]
 * @returns {boolean}
 */
function possuiAcessoAoCatalogo(role) {
  if (role === 'admin') return true;
  if (!role) return false;
  return (PAPEIS_COM_ACESSO_AO_CATALOGO || []).includes(role);
}

// ── Filtros ────────────────────────────────────────────────────────────────

/** Escapa aspas duplas para uso seguro dentro de uma expressão de filtro do
 * PocketBase (mesmo padrão informal de interpolação já usado em
 * `documentosService.js`/`geracao-consumidor`, ex.: `filter: 'nome = "${x}"'`). */
function escaparValorFiltro(valor) {
  return String(valor).replace(/"/g, '\\"');
}

/**
 * Monta a expressão de filtro (sintaxe PocketBase) a partir dos critérios
 * suportados nesta entrega. Só participam campos confirmados como
 * existentes em `documentos_gerados` (ver `documentosService.js` e o
 * shape criado em `geracao-consumidor/index.js`).
 *
 * @param {Object} [criterios]
 * @param {string} [criterios.busca]          - texto livre, aplicado sobre `titulo`
 * @param {string} [criterios.pacienteId]
 * @param {string} [criterios.profissionalId]
 * @param {string} [criterios.contratoId]
 * @param {string} [criterios.status]         - também usado como filtro "Tipo" na Central (REDESIGN 2026-07-24, ver nota abaixo)
 * @param {string} [criterios.categoria]      - REDESIGN 2026-07-24 — casamento parcial sobre `categoria_documento`
 * @param {string} [criterios.modelo]         - REDESIGN 2026-07-24 — casamento parcial sobre `template_nome_snapshot`
 * @param {string} [criterios.autor]          - REDESIGN 2026-07-24 — casamento parcial sobre `gerado_por`
 * @param {string} [criterios.tag]            - REDESIGN 2026-07-24 — casamento parcial sobre as tags do Documento Lógico relacionado
 * @param {string} [criterios.periodoInicio]  - REDESIGN 2026-07-24 — 'YYYY-MM-DD', filtra `created >=`
 * @param {string} [criterios.periodoFim]     - REDESIGN 2026-07-24 — 'YYYY-MM-DD', filtra `created <=` (fim do dia)
 * @param {string[]} [criterios.documentoLogicoIdsFavoritos] - REDESIGN 2026-07-24 — quando informado (mesmo lista vazia), restringe aos ids de Documento Lógico nesta lista; ver `listarDocumentosCentro` (filtro "Favoritos")
 * @returns {string} expressão de filtro pronta para `opcoes.filter` do PocketBase; string vazia se nenhum critério for informado
 */
function montarFiltro(criterios = {}) {
  const clausulas = [];

  if (criterios.id) {
    // REDESIGN 2026-07-24 — suporte ao link profundo gerado por "Compartilhar"
    // (`DocumentCenterToolbar.jsx`): busca direta por id, independente de
    // paginação/busca/ordenação atuais — usado só para resolver o `?doc=`
    // da URL ao abrir o link, nunca pela UI de filtros normal.
    clausulas.push(`id = "${escaparValorFiltro(criterios.id)}"`);
  }
  if (criterios.busca) {
    clausulas.push(`titulo ~ "${escaparValorFiltro(criterios.busca)}"`);
  }
  if (criterios.pacienteId) {
    clausulas.push(`paciente_id = "${escaparValorFiltro(criterios.pacienteId)}"`);
  }
  if (criterios.profissionalId) {
    clausulas.push(`profissional_id = "${escaparValorFiltro(criterios.profissionalId)}"`);
  }
  if (criterios.contratoId) {
    clausulas.push(`contrato_id = "${escaparValorFiltro(criterios.contratoId)}"`);
  }
  // REDESIGN Central de Documentos (2026-07-24, filtro "Tipo" pedido
  // explicitamente pelo usuário): campo real mais próximo, já existente e
  // já indexado em `documentos_gerados`, é `status` (o estado do ciclo de
  // vida do documento — `ESTADOS_METADATA`, `@/lib/document-workflow`).
  // `criterios.status` já cobre exatamente esse caso — nenhuma coluna nova
  // foi inventada; a UI (`DocumentCenterFilters.jsx`) chama este mesmo
  // critério sob o rótulo "Tipo", reaproveitando o dicionário de rótulos já
  // existente (mesma decisão de reuso já tomada para `ACOES_HISTORICO` em
  // `DocumentCenterHistoricoPanel.jsx`).
  if (criterios.status) {
    clausulas.push(`status = "${escaparValorFiltro(criterios.status)}"`);
  } else {
    // CORREÇÃO (2026-07-24, pós-entrega — ver nota completa em
    // `excluirDocumento`): sem esse `else`, um documento recém-excluído
    // (soft delete, `status: 'excluido'`) continuaria aparecendo na
    // listagem padrão, deixando o botão "Excluir" da toolbar com efeito
    // aparentemente nulo. Mesma exceção já aplicada em
    // `useDocGerados.fetchDocGerados` (Etapa 3.3) — some da lista PADRÃO,
    // mas continua acessível se o usuário escolher "Tipo = Excluído"
    // explicitamente no filtro (então `criterios.status === 'excluido'`
    // cai no `if` acima, não aqui).
    clausulas.push('status != "excluido"');
  }
  if (criterios.categoria) {
    clausulas.push(`categoria_documento ~ "${escaparValorFiltro(criterios.categoria)}"`);
  }
  if (criterios.modelo) {
    clausulas.push(`template_nome_snapshot ~ "${escaparValorFiltro(criterios.modelo)}"`);
  }
  if (criterios.autor) {
    clausulas.push(`gerado_por ~ "${escaparValorFiltro(criterios.autor)}"`);
  }
  if (criterios.tag) {
    // Travessia de relação no próprio filtro do PocketBase (suportado
    // nativamente pela sintaxe de filtro — `relacao.campo`) — pesquisa por
    // tag SEM precisar carregar todos os documentos no cliente para
    // filtrar em memória (o que quebraria a paginação de servidor).
    clausulas.push(`documento_logico_id.tags ~ "${escaparValorFiltro(criterios.tag)}"`);
  }
  if (criterios.periodoInicio) {
    clausulas.push(`created >= "${escaparValorFiltro(criterios.periodoInicio)} 00:00:00"`);
  }
  if (criterios.periodoFim) {
    clausulas.push(`created <= "${escaparValorFiltro(criterios.periodoFim)} 23:59:59"`);
  }
  if (Array.isArray(criterios.documentoLogicoIdsFavoritos)) {
    // Filtro "Favoritos" (REDESIGN 2026-07-24): `documento_favoritos`
    // referencia `documento_logico_id`, não `documentos_gerados.id` — não
    // existe relação direta filtrável por travessia (como em `tag` acima).
    // `listarDocumentosCentro` resolve antes os ids de Documento Lógico
    // favoritados pelo usuário (já corrigido nesta entrega — ver
    // `listarFavoritosDoUsuario`) e repassa a lista aqui; monta-se uma
    // cláusula OR fechada sobre esses ids — nunca um filtro de substring
    // aproximado. Lista vazia (usuário sem nenhum favorito) produz uma
    // cláusula deliberadamente impossível de casar, para nunca "vazar"
    // como "sem filtro" — resultado sempre 0 documentos, nunca todos.
    const ids = criterios.documentoLogicoIdsFavoritos;
    if (ids.length === 0) {
      clausulas.push('id = "__nenhum_favorito__"');
    } else {
      clausulas.push('(' + ids.map((id) => `documento_logico_id = "${escaparValorFiltro(id)}"`).join(' || ') + ')');
    }
  }

  // TODO(B-02 · D-001, AUD-001 · filtro por Origem — SDP × legado): mantido
  // como TODO — limitação técnica objetiva confirmada, não ausência de
  // esforço. Evidência: em `geracao-consumidor/index.js` (linha do
  // `pb.collection('documentos_gerados').create(...)`), o campo
  // `dados_snapshot` é gravado como `JSON.stringify(contextoComMeta)` — ou
  // seja, é persistido como TEXTO serializado, não como um campo estruturado
  // do tipo `json` da collection. A Origem (`_meta.motor`, 'sdp' ou
  // indefinido/legado) só existe dentro desse texto serializado. Não existe
  // nenhuma coluna própria/indexada para Origem em `documentos_gerados`.
  // Consequência objetiva: qualquer filtro sobre esse dado exigiria (a) uma
  // busca de substring sobre o texto serializado (ex.: `dados_snapshot ~
  // "sdp"`), que é uma correspondência textual incidental — sujeita a falso
  // positivo/negativo (ex.: a substring pode aparecer por acaso em outro
  // trecho do snapshot) e não é um mecanismo oficial/estrutural do modelo
  // de dados; ou (b) carregar todos os registros e filtrar no cliente após
  // desserializar o JSON, o que quebra a paginação no servidor (contradiz a
  // responsabilidade de "centralizar paginação" desta própria camada). As
  // duas alternativas são soluções provisórias e foram descartadas por
  // instrução explícita. Pré-requisito real para resolver: um campo
  // indexado dedicado na collection (ex.: `origem`) — dependeria de
  // alteração na DAL/migration, fora do escopo desta entrega (que não
  // altera `documentosService.js` nem a collection).

  return clausulas.join(' && ');
}

// ── Paginação ──────────────────────────────────────────────────────────────

const PAGINA_PADRAO = 1;
const ITENS_POR_PAGINA_PADRAO = 20;

function sanitizarPaginacao(page, perPage) {
  const pagina = Number.isInteger(page) && page > 0 ? page : PAGINA_PADRAO;
  const itensPorPagina = Number.isInteger(perPage) && perPage > 0 ? perPage : ITENS_POR_PAGINA_PADRAO;
  return { pagina, itensPorPagina };
}

// ── API pública do serviço ───────────────────────────────────────────────

/**
 * Lista os documentos exibidos na Central de Documentos — única função de
 * consulta usada por `useDocumentCenter.js` para popular a listagem (B-02).
 *
 * FASE 5B: a consulta em si (paginação/filtro/ordenação já resolvidos) é
 * delegada a `DocumentProjection.listarDocumentosProjetados` — RBAC e a
 * montagem do filtro/ordenação continuam aqui, inalterados.
 *
 * @param {Object} [opcoes]
 * @param {number} [opcoes.page]
 * @param {number} [opcoes.perPage]
 * @param {string} [opcoes.busca]
 * @param {Object} [opcoes.filtros]          - ver `montarFiltro` (pacienteId, profissionalId, contratoId, status)
 * @param {string} [opcoes.ordenacao]        - chave de `CAMPOS_ORDENACAO_PERMITIDOS` ('recentes' | 'antigos' | 'titulo' | 'tituloDesc')
 * @param {Object} [opcoes.contextoUsuario]  - contexto do usuário solicitante
 * @param {string} [opcoes.contextoUsuario.role] - papel do usuário; verificado contra `possuiAcessoAoCatalogo` (ADR-014 D-10)
 * @param {string} [opcoes.contextoUsuario.id]   - REDESIGN 2026-07-24 — id do usuário; necessário SOMENTE quando `filtros.favoritos` é `true` (resolve os favoritos do usuário antes de filtrar — ver abaixo)
 * @returns {Promise<Object>} resultado paginado no mesmo shape de `docsGerados.listarPaginado` (`{ dados, paginacao }`)
 * @throws {Error} se `contextoUsuario.role` não tiver permissão de leitura do catálogo (D-002)
 */
export async function listarDocumentosCentro(opcoes = {}) {
  const { page, perPage, busca, filtros, ordenacao, contextoUsuario } = opcoes;

  const role = contextoUsuario?.role;
  if (!possuiAcessoAoCatalogo(role)) {
    throw new Error(
      `Acesso negado: o papel "${role || '(nenhum)'}" não tem permissão para visualizar o catálogo de documentos gerados.`
    );
  }

  const { pagina, itensPorPagina } = sanitizarPaginacao(page, perPage);

  // REDESIGN Central de Documentos (2026-07-24) — filtro "Favoritos": resolve
  // ANTES da consulta paginada, só quando pedido (`filtros.favoritos ===
  // true`), os ids de Documento Lógico favoritados pelo usuário atual —
  // reaproveita `listarFavoritosDoUsuario` (já corrigido nesta mesma
  // entrega, ver comentário da função) — nunca uma segunda fonte de dados.
  // Sem `usuarioId` (contexto ausente), trata como "nenhum favorito" —
  // fail-closed, nunca mostra tudo por engano.
  let filtrosResolvidos = filtros;
  if (filtros?.favoritos) {
    const usuarioId = contextoUsuario?.id;
    const favoritos = usuarioId ? await listarFavoritosDoUsuario(usuarioId) : [];
    filtrosResolvidos = {
      ...filtros,
      documentoLogicoIdsFavoritos: favoritos.map((f) => f.documento_logico_id).filter(Boolean),
    };
  }

  const filtro = montarFiltro({ busca, ...filtrosResolvidos });

  try {
    return await listarDocumentosProjetados({
      page: pagina,
      perPage: itensPorPagina,
      filter: filtro,
      sort: resolverOrdenacao(ordenacao),
    });
  } catch (erro) {
    throw new Error(`Falha ao listar documentos da Central de Documentos: ${erro?.message || erro}`);
  }
}

/**
 * Conta o TOTAL de documentos do catálogo, SEM nenhum filtro/busca aplicado
 * (RBAC ainda se aplica) — REDESIGN Central de Documentos (2026-07-24),
 * suporte ao indicador "Total de documentos" (distinto de "Documentos
 * filtrados", que é `paginacao.totalItems` do resultado já filtrado de
 * `listarDocumentosCentro`). Consulta leve (`perPage: 1`) — o PocketBase
 * calcula `totalItems` mesmo com uma página de tamanho 1, sem transportar o
 * catálogo inteiro.
 *
 * @param {Object} [opcoes]
 * @param {Object} [opcoes.contextoUsuario]
 * @returns {Promise<number>}
 */
export async function contarTotalDocumentosCentro(opcoes = {}) {
  const role = opcoes?.contextoUsuario?.role;
  if (!possuiAcessoAoCatalogo(role)) return 0;
  try {
    // `montarFiltro({})` (CORREÇÃO 2026-07-24) já aplica `status != "excluido"`
    // por padrão — mantém "Total de documentos" consistente com o que a
    // listagem/paginação realmente mostra (documentos excluídos via soft
    // delete não contam nem aqui).
    const resultado = await listarDocumentosProjetados({ page: 1, perPage: 1, filter: montarFiltro({}), sort: ORDENACAO_PADRAO });
    return resultado?.paginacao?.totalItems ?? 0;
  } catch (erro) {
    throw new Error(`Falha ao contar o total de documentos da Central de Documentos: ${erro?.message || erro}`);
  }
}

/**
 * Lista o histórico (trilha de eventos, projeção de leitura) de um
 * documento específico da Central de Documentos (Fase 2 · B-05, ordem
 * oficial do `DOCUMENT_CENTER_BPS.md §11`).
 *
 * FASE 5B: passou a delegar a `DocumentProjection.listarHistoricoProjetado`,
 * em vez de `docHistorico.listarPorDocumento` diretamente — mesmo
 * comportamento (a collection `doc_historico` já era, e continua sendo,
 * populada pelo fluxo real de geração/transição, sem nenhuma escrita nova
 * introduzida aqui).
 *
 * Nota de escopo (ADR-014 D-11, risco relatado na AUD-011): o "catálogo
 * único" do Document Center é estritamente `documentos_gerados` —
 * `doc_historico` NÃO se torna um catálogo próprio aqui, nem é listado como
 * documento independente. É consumido apenas como metadado/projeção de
 * leitura de UM documento já catalogado (mesmo vocabulário de ações que o
 * BPS §7 usa para descrever "Histórico (da instância)" — "gerado", etc.),
 * nunca como fonte de novos itens de catálogo.
 *
 * A cadeia de versões-doc (também prevista em B-05, implementada
 * estruturalmente em B-10 — Sprint Técnico 2) agora é resolvida por
 * `obterCadeiaVersoes` abaixo, não por esta função.
 *
 * @param {string} documentoId
 * @returns {Promise<Array>} registros de `doc_historico` (mais recente primeiro); array vazio se `documentoId` não for informado
 */
export async function listarHistoricoDocumento(documentoId) {
  if (!documentoId) return [];
  try {
    return await listarHistoricoProjetado(documentoId);
  } catch (erro) {
    throw new Error(`Falha ao carregar o histórico do documento: ${erro?.message || erro}`);
  }
}

// ── Documento Lógico / Cadeia de versões / Tags (Sprint Técnico 2 · B-10) ──

/**
 * Obtém o Documento Lógico (identidade estável — ponteiro de versão atual +
 * Tags) por id. Adicionado nesta camada como companheiro indispensável da
 * camada de Hooks (Incremento 4): sem esta função de leitura, nenhum hook
 * conseguiria obter as Tags atuais de um documento antes de editá-las —
 * `documentCenterService` é a única interface que os hooks devem consumir
 * (ver cabeçalho do arquivo), então a leitura precisa existir aqui, não
 * diretamente via DAL a partir do hook.
 *
 * FASE 5A/5B (SDP — Integração da Document Projection, ADR-018 D-19): esta
 * função obtém os dados através de `DocumentProjection.obterDocumentoProjetadoResumo`
 * (Fase 5B — variante leve, 1 consulta; a Fase 5A usava a projeção
 * completa, ~3 consultas — ver "Otimização obrigatória" no relatório de
 * entrega da Fase 5B). Único call site real hoje: `useDocumentTags.js` (lê
 * apenas `.tags`).
 *
 * Contrato externo preservado integralmente:
 *   - id falsy → `null` (sem consultar nada), como antes;
 *   - Documento Lógico inexistente → lança `Error` (a Document Projection
 *     retorna `null` graciosamente nesse caso — ver
 *     `PocketBaseDocumentProjectionProvider.js` — por isso este adaptador
 *     relança explicitamente, para preservar o Alert vermelho hoje visível
 *     em `DocumentCenterTagsEditor.jsx` quando o Documento Lógico não é
 *     encontrado);
 *   - qualquer outra falha de leitura → lança `Error`, como antes.
 *
 * Nuances de formato conhecidas e deliberadamente aceitas (nenhuma afeta o
 * único consumidor real hoje, que só lê `.tags`):
 *   - `versao_atual_id`: normalizado para `null` quando vazio (documento
 *     órfão); o valor bruto de `documentos_logicos.versao_atual_id` era
 *     `''` por este caminho antes da Fase 5A, agora chega como `null`;
 *   - `titulo`: a partir da Fase 5B, este campo volta a refletir o campo
 *     BRUTO `documentos_logicos.titulo` (a variante "resumo" nunca resolve
 *     o título "efetivo" do documento atual) — na prática, isso RESTAURA o
 *     comportamento original (pré-Fase 4), eliminando a divergência que a
 *     Fase 5A havia introduzido (quando a projeção completa preferia o
 *     título do documento atual);
 *   - `tags`: `null`/não-array é normalizado para `[]` pela Document
 *     Projection; o hook consumidor já fazia `logico?.tags || []`, então
 *     não há mudança de comportamento observável.
 *
 * @param {string} documentoLogicoId
 * @returns {Promise<Object|null>} registro de `documentos_logicos` (via Document Projection), ou `null` se não informado
 */
export async function obterDocumentoLogico(documentoLogicoId) {
  if (!documentoLogicoId) return null;
  try {
    const projecao = await obterDocumentoProjetadoResumo(documentoLogicoId);
    if (!projecao) {
      throw new Error('Documento Lógico não encontrado.');
    }
    return {
      id: projecao.documentoLogicoId,
      titulo: projecao.titulo,
      versao_atual_id: projecao.versaoAtualId,
      tags: projecao.tags,
      created: projecao.criadoEm,
      updated: projecao.atualizadoEm,
    };
  } catch (erro) {
    throw new Error(`Falha ao carregar o Documento Lógico: ${erro?.message || erro}`);
  }
}

/**
 * Obtém a cadeia de versões de um documento — todas as linhas de
 * `documentos_gerados` que compartilham o mesmo Documento Lógico
 * (`documento_logico_id`), ordenadas por `versao` (mais antiga primeiro).
 *
 * FASE 5B: a origem do dado passou a ser `DocumentProjection.listarVersoesProjetadas`
 * (que por sua vez delega a `docsLogicos.listarCadeia` dentro do Provider).
 *
 * HISTÓRICO: entre as Fases 5B/5B.1 e o REDESIGN de 2026-07-24, esta função
 * fazia `resultado?.items || []` sobre um array puro (`listarVersoesProjetadas`
 * nunca devolveu `{ items: [...] }`), então sempre retornava `[]` — bug
 * preservado de propósito naquelas fases (decisão explícita do usuário, para
 * não misturar migração arquitetural com correção funcional). CORRIGIDO no
 * REDESIGN de 2026-07-24 (a pedido explícito do usuário): o unwrap indevido
 * foi removido — o painel "Cadeia de versões" volta a listar as versões
 * reais.
 *
 * @param {string} documentoLogicoId
 * @returns {Promise<Array>} lista de `documentos_gerados` da cadeia (ordenada por `versao`); array vazio se `documentoLogicoId` não for informado
 */
export async function obterCadeiaVersoes(documentoLogicoId) {
  if (!documentoLogicoId) return [];
  try {
    const resultado = await listarVersoesProjetadas(documentoLogicoId);
    return resultado || [];
  } catch (erro) {
    throw new Error(`Falha ao carregar a cadeia de versões do documento: ${erro?.message || erro}`);
  }
}

/**
 * Atualiza as Tags (rótulos livres do usuário) de um Documento Lógico —
 * mesmo padrão já usado no projeto para rótulos livres (`leads.tags`,
 * `componentes_documentais.tags`): campo `json`, sem taxonomia própria.
 *
 * Write Path — inalterado nesta fase (Fase 5B só migra leitura).
 *
 * @param {string} documentoLogicoId
 * @param {string[]} tags - substitui integralmente o array anterior (não faz merge — a UI é responsável por enviar o array completo já editado)
 * @returns {Promise<Object>} registro atualizado de `documentos_logicos`
 * @throws {Error} se `documentoLogicoId` não for informado
 */
export async function atualizarTagsDocumento(documentoLogicoId, tags) {
  if (!documentoLogicoId) {
    throw new Error('Não é possível atualizar tags: documento ainda não possui Documento Lógico vinculado.');
  }
  const listaTags = Array.isArray(tags) ? tags.filter((t) => typeof t === 'string' && t.trim() !== '') : [];
  try {
    return await docsLogicos.atualizar(documentoLogicoId, { tags: listaTags });
  } catch (erro) {
    throw new Error(`Falha ao atualizar as tags do documento: ${erro?.message || erro}`);
  }
}

// ── Favoritos (Sprint Técnico 2 · B-10) ────────────────────────────────────

/**
 * Marca um documento como favorito para um usuário — BPS §4, "Marcação
 * usuário×documento". Idempotente do ponto de vista do chamador: se já
 * existir um favorito deste usuário para este documento, devolve o
 * registro existente em vez de tentar criar um duplicado (o índice único
 * `(usuario_id, documento_logico_id)`, migration 147, garante isso também
 * no banco, como rede de segurança).
 *
 * HISTÓRICO: entre as Fases 5B/5B.1 e o REDESIGN de 2026-07-24, a checagem
 * de duplicidade usava `existente?.items?.length` sobre um array puro
 * (`docFavoritos.buscarPorUsuarioEDocumento`, via `listaLimitada`, nunca
 * devolveu `{ items: [...] }`) — sempre `false`, então esta função nunca
 * detectava um favorito já existente e sempre tentava criar um novo,
 * dependendo do índice único do banco para rejeitar a duplicata (mascarando
 * o bug como um erro de "falha ao marcar"). Mesma causa raiz dos bugs de
 * leitura documentados em `obterCadeiaVersoes`/`listarFavoritosDoUsuario`,
 * preservada de propósito naquelas fases. CORRIGIDO no REDESIGN de
 * 2026-07-24 (a pedido explícito do usuário): `existente?.length`/
 * `existente[0]`, já que `existente` já é o array.
 *
 * @param {string} usuarioId
 * @param {string} documentoLogicoId
 * @returns {Promise<Object|null>} registro criado, ou o já existente se já estava marcado
 */
export async function marcarFavorito(usuarioId, documentoLogicoId) {
  if (!usuarioId || !documentoLogicoId) {
    throw new Error('Não é possível marcar favorito: usuário e documento são obrigatórios.');
  }
  try {
    const existente = await docFavoritos.buscarPorUsuarioEDocumento(usuarioId, documentoLogicoId);
    if (existente?.length > 0) return existente[0];
    return await docFavoritos.criar(usuarioId, documentoLogicoId);
  } catch (erro) {
    throw new Error(`Falha ao marcar documento como favorito: ${erro?.message || erro}`);
  }
}

/**
 * Remove a marcação de favorito (exclusão real da linha — nunca
 * soft-delete/flag, decisão já registrada na especificação de engenharia
 * aprovada de B-10).
 *
 * Write Path — inalterado nesta fase (Fase 5B só migra leitura).
 *
 * @param {string} favoritoId - id do registro em `documento_favoritos` (não o id do documento)
 */
export async function desmarcarFavorito(favoritoId) {
  if (!favoritoId) return;
  try {
    await docFavoritos.deletar(favoritoId);
  } catch (erro) {
    throw new Error(`Falha ao remover o favorito: ${erro?.message || erro}`);
  }
}

/**
 * Lista os favoritos ATIVOS de um usuário — nunca de outro usuário
 * (isolamento garantido pelo filtro `usuario_id` já aplicado na DAL).
 *
 * FASE 5B: a origem do dado passou a ser `DocumentProjection.listarFavoritosProjetados`.
 *
 * HISTÓRICO: entre as Fases 5B/5B.1 e o REDESIGN de 2026-07-24, esta função
 * fazia `resultado?.items || []` sobre um array puro (mesma causa raiz de
 * `obterCadeiaVersoes`) e sempre devolvia `[]` — bug preservado de propósito
 * naquelas fases. CORRIGIDO no REDESIGN de 2026-07-24 (a pedido explícito do
 * usuário): o unwrap indevido foi removido.
 *
 * CORREÇÃO (2026-07-24, pós-entrega — reportado pelo usuário: contador
 * "Favoritos" mostrava 1 favorito, mas nenhuma linha da lista aparecia com
 * a estrela marcada): causa raiz é distinta da correção acima — um
 * favorito (`documento_favoritos`) referencia um Documento Lógico
 * (`documento_logico_id`), não uma linha específica de `documentos_gerados`,
 * e o soft delete (`excluir()`, `lib/document-workflow`) NÃO remove o
 * favorito associado (correto — soft delete é reversível, e desfavoritar um
 * documento só porque ele foi excluído destruiria essa marcação sem o
 * usuário pedir). O efeito colateral é que um documento favoritado e depois
 * excluído (status `excluido`, oculto da listagem padrão por
 * `montarFiltro`) continua sendo contado em "Favoritos", mesmo sem nenhuma
 * linha visível para mostrar a estrela — o contador e a UI ficam
 * inconsistentes. Corrigido filtrando aqui os favoritos cujo Documento
 * Lógico não tem mais NENHUMA versão ativa (todas as linhas da cadeia estão
 * `excluido`) — esses favoritos "órfãos" deixam de contar/aparecer até o
 * documento ser restaurado (`restaurar()`, ainda sem botão nesta tela — ver
 * nota em `DocumentCenterToolbar.jsx`). A marcação em si NÃO é apagada do
 * banco por este filtro — é só omitida desta leitura; restaurar o
 * documento faz o favorito "reaparecer" automaticamente, sem nenhuma ação
 * adicional do usuário.
 *
 * @param {string} usuarioId
 * @returns {Promise<Array>} registros de `documento_favoritos` do usuário cujo documento tem ao menos uma versão não excluída
 */
export async function listarFavoritosDoUsuario(usuarioId) {
  if (!usuarioId) return [];
  try {
    const resultado = await listarFavoritosProjetados(usuarioId);
    const favoritos = resultado || [];
    if (favoritos.length === 0) return favoritos;
    const verificados = await Promise.all(
      favoritos.map(async (favorito) => {
        try {
          const versoes = await listarVersoesProjetadas(favorito.documento_logico_id);
          const ativo = (versoes || []).some((v) => v.status !== 'excluido');
          return ativo ? favorito : null;
        } catch {
          // Documento Lógico não encontrado/erro ao verificar — trata como
          // órfão (não conta), nunca deixa um erro pontual derrubar a lista
          // inteira de favoritos.
          return null;
        }
      })
    );
    return verificados.filter(Boolean);
  } catch (erro) {
    throw new Error(`Falha ao carregar os favoritos do usuário: ${erro?.message || erro}`);
  }
}

// ── Exclusão (REDESIGN Central de Documentos, 2026-07-24) ─────────────────
//
// A especificação do usuário para este redesign pede explicitamente um
// botão "Excluir" na toolbar unificada — ausente até então na Central de
// Documentos (ADR-014 D-08 original: "sem exclusão pela UI").
//
// CORREÇÃO (2026-07-24, pós-entrega, achado ao investigar o erro reportado
// pelo usuário — "Failed to resolve import documentEngineService" — que
// revelou que o motor legado `DocumentEngine` já havia sido removido do
// projeto antes desta sessão): a PRIMEIRA versão desta função chamava
// `docsGerados.deletar()` (DELETE FÍSICO da linha em `documentos_gerados`).
// Isso estava ERRADO — não porque reabrir D-08 fosse errado (o pedido do
// usuário continua válido e é o que autoriza a existência deste botão),
// mas porque a forma de "excluir" já tinha sido decidida e implementada
// pelo projeto ANTES desta sessão (`lib/document-workflow/index.js`,
// "Etapa 3.3", 2026-07-22): SOFT DELETE via `excluir()`, que muda `status`
// para `'excluido'` e preserva o registro/histórico intactos — o próprio
// módulo documenta a exceção do DELETE físico
// (`EXCECAO_DELETE_FISICO`) como "via de administração/limpeza de dado de
// teste... nunca a partir de UI de negócio". Corrigido para usar essa
// função — mantém a intenção do usuário (um botão Excluir funcional na
// Central de Documentos) sem reintroduzir o DELETE físico que o projeto já
// havia deliberadamente abandonado.
//
// Efeito colateral necessário: documentos com `status = 'excluido'` agora
// precisam desaparecer da listagem PADRÃO da Central (senão o botão
// "Excluir" pareceria não fazer nada) — ver a exclusão default em
// `montarFiltro` abaixo, com a mesma exceção já usada em
// `useDocGerados.fetchDocGerados` (Etapa 3.3): some da lista padrão, mas
// continua visível se o usuário filtrar "Tipo = Excluído" explicitamente.
//
// Reversível: `lib/document-workflow` também expõe `restaurar()` — sem
// botão próprio na Central de Documentos nesta entrega (não pedido
// explicitamente), mas o documento não é perdido — outras telas do
// projeto (ex.: Gestão de Documentos) já sabem restaurar a partir do
// estado `excluido`.

/**
 * Exclui (soft delete) um documento gerado (grão de instância) do catálogo
 * da Central de Documentos — via `lib/document-workflow.excluir()`, nunca
 * DELETE físico. Idempotente (excluir um já-excluído não lança).
 *
 * @param {string} documentoId - id de `documentos_gerados`
 * @throws {Error} se `documentoId` não for informado ou a exclusão falhar
 */
export async function excluirDocumento(documentoId) {
  if (!documentoId) {
    throw new Error('Não é possível excluir: documento não informado.');
  }
  try {
    await workflowExcluirDocumento(documentoId);
  } catch (erro) {
    throw new Error(`Falha ao excluir o documento: ${erro?.message || erro}`);
  }
}

export const documentCenterService = {
  listarDocumentosCentro,
  contarTotalDocumentosCentro,
  listarHistoricoDocumento,
  obterDocumentoLogico,
  obterCadeiaVersoes,
  atualizarTagsDocumento,
  marcarFavorito,
  desmarcarFavorito,
  listarFavoritosDoUsuario,
  excluirDocumento,
};
