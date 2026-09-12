/// <reference path="../pb_data/types.d.ts" />
// DDS-1 · B13 — Migração do Legado + Cutover
// Collection: sdp_templates — persistência real do Template Registry da SDP
// (09_TEMPLATE_REGISTRY.md · SC-ARQ-01). Prefixo `sdp_` conforme regra de
// fronteira do README do esqueleto (apps/web/src/lib/sdp/README.md §"Regras
// de fronteira", item 2): "toda collection da SDP usa o prefixo sdp_ e nasce
// em migration própria, separada das legadas — zero migration destrutiva".
//
// Esta collection é tocada EXCLUSIVAMENTE pelo adaptador de wiring
// `apps/web/src/lib/documentos-sdp/registry-persistencia/store-pocketbase.js`
// (fora de `sdp/` — nenhum módulo interno da SDP conhece PocketBase,
// SC-ARQ-04). O núcleo do Registry (`sdp/platform/template-registry/`)
// permanece com a porta em memória intocada; esta collection é o backing
// real de uma porta equivalente, injetada via `opcoes.store`/`opcoes.registry`
// já previstos desde o B8.
//
// `registry_id` é o identificador ESTÁVEL gerado pelo núcleo síncrono da SDP
// (`tpl_<codigo>_<uuid>`) — a chave de correlação entre o registro em memória
// (hidratado no boot) e a linha persistida aqui. `arvore`/`componentes`/
// `placeholders`/`permissoes` são cópias JSON fiéis da árvore semântica e dos
// manifestos já validados pelo Registry antes da escrita (CT-01..03/07 já
// aplicados no núcleo — esta collection nunca recebe HTML/CSS, apenas o que
// o Registry em memória já validou).
migrate((app) => {
  const collection = new Collection({
    "createRule": "@request.auth.id != ''",
    "deleteRule": "@request.auth.id != ''",
    "listRule":   "@request.auth.id != ''",
    "viewRule":   "@request.auth.id != ''",
    "updateRule": "@request.auth.id != ''",
    "name": "sdp_templates",
    "type": "base",
    "system": false,
    "id": "pbc_sdp_templates",
    "indexes": [
      "CREATE UNIQUE INDEX `idx_sdp_templates_registry_id` ON `sdp_templates` (`registry_id`)",
      "CREATE INDEX `idx_sdp_templates_categoria` ON `sdp_templates` (`categoria`)",
      "CREATE INDEX `idx_sdp_templates_estado` ON `sdp_templates` (`estado`)",
      "CREATE INDEX `idx_sdp_templates_codigo` ON `sdp_templates` (`codigo`)"
    ],
    "fields": [
      {
        "autogeneratePattern": "[a-z0-9]{15}",
        "hidden": false,
        "id": "text_sdptpl_id",
        "max": 15, "min": 15,
        "name": "id",
        "pattern": "^[a-z0-9]+$",
        "presentable": false,
        "primaryKey": true,
        "required": true,
        "system": true,
        "type": "text"
      },
      {
        // Id estável do Registry em memória (núcleo SDP) — correlação de hidratação.
        "hidden": false,
        "id": "text_sdptpl_registry_id",
        "name": "registry_id",
        "type": "text",
        "required": true,
        "presentable": true,
        "system": false,
        "autogeneratePattern": "",
        "max": 0, "min": 0,
        "pattern": ""
      },
      {
        "hidden": false,
        "id": "text_sdptpl_codigo",
        "name": "codigo",
        "type": "text",
        "required": true,
        "presentable": true,
        "system": false,
        "autogeneratePattern": "",
        "max": 0, "min": 0,
        "pattern": ""
      },
      {
        "hidden": false,
        "id": "text_sdptpl_nome",
        "name": "nome",
        "type": "text",
        "required": true,
        "presentable": true,
        "system": false,
        "autogeneratePattern": "",
        "max": 0, "min": 0,
        "pattern": ""
      },
      {
        // Texto livre (não select): taxonomia do Registry x categorias_documento
        // é dúvida em aberto (G-10.3, DDS-0 §10.3) — nenhum domínio fechado
        // imposto aqui por decisão desta migration.
        "hidden": false,
        "id": "text_sdptpl_categoria",
        "name": "categoria",
        "type": "text",
        "required": true,
        "presentable": true,
        "system": false,
        "autogeneratePattern": "",
        "max": 0, "min": 0,
        "pattern": ""
      },
      {
        "hidden": false,
        "id": "select_sdptpl_estado",
        "name": "estado",
        "type": "select",
        "required": true,
        "presentable": true,
        "system": false,
        "maxSelect": 1,
        "values": ["rascunho", "publicado", "arquivado"]
      },
      {
        "hidden": false,
        "id": "number_sdptpl_versao_atual",
        "name": "versao_atual",
        "type": "number",
        "required": true,
        "presentable": false,
        "system": false,
        "max": null, "min": 1, "onlyInt": true
      },
      {
        "hidden": false,
        "id": "text_sdptpl_versao_dds",
        "name": "versao_dds",
        "type": "text",
        "required": true,
        "presentable": false,
        "system": false,
        "autogeneratePattern": "",
        "max": 0, "min": 0,
        "pattern": ""
      },
      {
        // Árvore semântica canônica (ADR-011/CT-07) — nunca HTML/CSS (CT-01).
        "hidden": false,
        "id": "json_sdptpl_arvore",
        "name": "arvore",
        "type": "json",
        "required": true,
        "presentable": false,
        "system": false,
        "maxSize": 5000000
      },
      {
        // Manifesto de componentes (SC-CMP-06) — nome + versão de cada tipo de nó usado.
        "hidden": false,
        "id": "json_sdptpl_componentes",
        "name": "componentes",
        "type": "json",
        "required": false,
        "presentable": false,
        "system": false,
        "maxSize": 200000
      },
      {
        // Manifesto de placeholders (10 §2) — namespace/campo/chave referenciados.
        "hidden": false,
        "id": "json_sdptpl_placeholders",
        "name": "placeholders",
        "type": "json",
        "required": false,
        "presentable": false,
        "system": false,
        "maxSize": 200000
      },
      {
        // Permissões por papel/ação (visualizar/editar/gerar/publicar — 09 §2).
        "hidden": false,
        "id": "json_sdptpl_permissoes",
        "name": "permissoes",
        "type": "json",
        "required": false,
        "presentable": false,
        "system": false,
        "maxSize": 50000
      },
      {
        "hidden": false,
        "id": "text_sdptpl_autor",
        "name": "autor",
        "type": "text",
        "required": false,
        "presentable": false,
        "system": false,
        "autogeneratePattern": "",
        "max": 0, "min": 0,
        "pattern": ""
      },
      {
        // Timestamp ISO gerado pelo núcleo síncrono do Registry no momento do
        // registro/atualização (fidelidade ao registro em memória — distinto
        // do `created`/`updated` autodate do PocketBase, que registra o
        // momento da PERSISTÊNCIA, não o da operação lógica).
        "hidden": false,
        "id": "text_sdptpl_criado_em",
        "name": "criado_em",
        "type": "text",
        "required": true,
        "presentable": false,
        "system": false,
        "autogeneratePattern": "",
        "max": 0, "min": 0,
        "pattern": ""
      },
      {
        "hidden": false,
        "id": "text_sdptpl_atualizado_em",
        "name": "atualizado_em",
        "type": "text",
        "required": true,
        "presentable": false,
        "system": false,
        "autogeneratePattern": "",
        "max": 0, "min": 0,
        "pattern": ""
      },
      {
        "hidden": false,
        "id": "autodate_sdptpl_created",
        "name": "created",
        "type": "autodate",
        "onCreate": true, "onUpdate": false,
        "presentable": false, "system": false
      },
      {
        "hidden": false,
        "id": "autodate_sdptpl_updated",
        "name": "updated",
        "type": "autodate",
        "onCreate": true, "onUpdate": true,
        "presentable": false, "system": false
      }
    ]
  });

  try {
    return app.save(collection);
  } catch (e) {
    if (e.message.includes("Collection name must be unique")) {
      console.log("Collection sdp_templates já existe, ignorando.");
      return;
    }
    throw e;
  }
}, (app) => {
  try {
    return app.delete(app.findCollectionByNameOrId("pbc_sdp_templates"));
  } catch (e) {
    if (e.message.includes("no rows in result set")) return;
    throw e;
  }
});
