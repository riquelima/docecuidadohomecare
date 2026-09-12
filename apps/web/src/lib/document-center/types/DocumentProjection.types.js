/**
 * DocumentProjection.types.js — Tipos conceituais da Document Projection
 * (Fase 4 — Implementação da Document Projection, ADR-018 D-19;
 *  Fase 5B — expansão do contrato de leitura, ver cabeçalho de
 *  `PocketBaseDocumentProjectionProvider.js` para o detalhamento de cada
 *  operação nova)
 *
 * Arquivo apenas de documentação (JSDoc typedefs) — nenhum código executável
 * além do `export {}` que marca o arquivo como módulo ES (mesmo padrão de
 * documentação inline já usado em todo o projeto — JSDoc, sem TypeScript;
 * não há precedente de arquivo `*.types.js` neste repositório, então esta
 * estrutura segue exatamente o que foi pedido nesta entrega).
 *
 * Escopo desta fase (ver `SDP — Implementação da Fase 4`, prompt de
 * implementação): apenas os campos explicitamente solicitados. Dimensões da
 * Identidade Permanente/Visão Composta ainda não migradas (Tipo, Origem,
 * Estado Operacional — ADR-016 §3.1/§3.2, ADR-017 D-10, ADR-018 D-16) NÃO
 * são incluídas nesta versão do tipo — apenas `categoria`, que foi
 * explicitamente pedida e que, por não ter campo próprio ainda em
 * `documentos_logicos`, é sempre `null` (reservada, nunca simulada).
 */

/**
 * @typedef {Object} DocumentProjectionRelacionamento
 * @property {string} id - id do registro relacionado
 * @property {Object} dados - registro expandido tal como devolvido pelo PocketBase (`expand`), sem reformatação
 */

/**
 * @typedef {Object} DocumentProjection
 * @property {string} documentoLogicoId - id de `documentos_logicos`
 * @property {string|null} versaoAtualId - `documentos_logicos.versao_atual_id`; pode ser vazio (Documento Lógico órfão — achado da Homologação B-10)
 * @property {Object|null} documentoAtual - registro completo de `documentos_gerados` apontado por `versaoAtualId` (com `expand` de template/paciente/contrato) ou, na ausência de ponteiro válido, o último item da cadeia por `versao`; `null` se a cadeia estiver vazia ou o ponteiro estiver quebrado
 * @property {number|null} versao - `documentoAtual.versao`, ou `null` se `documentoAtual` for `null`
 * @property {string} titulo - título efetivo (preferência: `documentoAtual.titulo`; fallback: `documentos_logicos.titulo`)
 * @property {string|null} templateId - `documentoAtual.template_id`
 * @property {Object|null} template - registro expandido do template (`expand.template_id`), tal como a collection de templates define — não reformatado aqui
 * @property {null} categoria - RESERVADO. `documentos_logicos` ainda não possui campo de categoria (ADR-016 §3.1 — migration futura, não aprovada nesta fase). Sempre `null` nesta versão; nunca um valor inventado.
 * @property {DocumentProjectionRelacionamento|null} paciente - expandido de `documentoAtual.expand.paciente_id`
 * @property {string|null} cliente - `cliente_id` (campo texto, migration 046) lido do contrato ou do paciente expandidos — nunca um campo próprio de `documentos_gerados`/`documentos_logicos`
 * @property {DocumentProjectionRelacionamento|null} contrato - expandido de `documentoAtual.expand.contrato_id`
 * @property {string} criadoEm - `documentos_logicos.created`
 * @property {string} atualizadoEm - `documentos_logicos.updated`
 * @property {boolean|null} favorito - `null` quando `usuarioId` não foi informado à consulta (não resolvido — nunca `false` por omissão, para não simular um dado não checado)
 * @property {string|null} favoritoId - id do registro em `documento_favoritos`, presente apenas quando `favorito === true`; necessário para desmarcar (mesmo parâmetro de `documentCenterService.desmarcarFavorito`)
 * @property {string[]} tags - `documentos_logicos.tags`
 * @property {number} quantidadeVersoes - contagem real da cadeia (`documentos_gerados` com o mesmo `documento_logico_id`); hoje sempre `1` (Versionamento N+1 fora de escopo, ADR-014 D-04) — nunca hardcoded, sempre calculada
 */

/**
 * @typedef {Object} DocumentProjectionOpcoes
 * @property {string} [usuarioId] - quando informado, resolve `favorito`/`favoritoId` para este usuário; quando omitido, ambos vêm como `null`
 * @property {Object} [provider] - substitui o provider padrão (`PocketBaseDocumentProjectionProvider`) — ponto de extensão para um provider futuro, sem alterar `DocumentProjection.js`
 */

/**
 * DocumentProjectionResumo (Fase 5B — otimização obrigatória) — variante
 * leve de `DocumentProjection`, para consumidores que só precisam da
 * identidade/tags/timestamps do Documento Lógico (ex.:
 * `documentCenterService.obterDocumentoLogico`, único consumidor real hoje,
 * usado por `useDocumentTags.js`, que só lê `.tags`). Resolve em UMA única
 * consulta (`docsLogicos.buscarPorId`) — não resolve `documentoAtual`,
 * `cadeia`, `favorito` nem relacionamentos (`paciente`/`contrato`/
 * `template`), ao contrário de `DocumentProjection` completa (~3 consultas).
 *
 * @typedef {Object} DocumentProjectionResumo
 * @property {string} documentoLogicoId - id de `documentos_logicos`
 * @property {string|null} versaoAtualId - `documentos_logicos.versao_atual_id`; `null` se vazio (Documento Lógico órfão)
 * @property {string} titulo - `documentos_logicos.titulo` (campo bruto — ao contrário da `DocumentProjection` completa, esta variante NUNCA resolve o título "efetivo" do documento atual, pois isso exigiria uma consulta adicional)
 * @property {string} criadoEm - `documentos_logicos.created`
 * @property {string} atualizadoEm - `documentos_logicos.updated`
 * @property {string[]} tags - `documentos_logicos.tags`
 */

/**
 * Opções aceitas por `listarDocumentosProjetados` (Fase 5B) — operação
 * oficial de listagem paginada, substituta arquitetural de
 * `docsGerados.listarPaginado` chamado diretamente por
 * `documentCenterService.listarDocumentosCentro`.
 *
 * IMPORTANTE (fronteira declarada): esta operação NÃO recebe critérios de
 * negócio brutos (`busca`, `pacienteId`, RBAC, etc.) — quem monta a
 * expressão de filtro final (`montarFiltro`) e valida o papel do usuário
 * (`possuiAcessoAoCatalogo`) continua sendo `documentCenterService.js`,
 * porque isso é regra de negócio/autorização, não leitura/consolidação de
 * dados (fronteira já estabelecida desde a Fase 3/ADR-018 — a Document
 * Projection nunca é dona de regra de negócio). Esta operação apenas
 * encaminha uma expressão de filtro/ordenação já pronta para a DAL.
 *
 * @typedef {Object} DocumentProjectionListaOpcoes
 * @property {number} [page]
 * @property {number} [perPage]
 * @property {string} [filter] - expressão de filtro PocketBase já pronta (montada pelo chamador)
 * @property {string} [sort] - já resolvida pelo chamador (ex.: `-created`)
 * @property {Object} [provider]
 */

export {};
