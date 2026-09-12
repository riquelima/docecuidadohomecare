/// <reference path="../pb_data/types.d.ts" />
// Sprint Técnico 2 · B-10 — Habilitador estrutural do Document Center
// (Documento Lógico, Ponteiro de versão atual, Tags)
//
// Cria `documentos_logicos`: identidade estável do documento, "thin" por
// design (especificação de engenharia aprovada) — existe exclusivamente
// para ancorar o que sobrevive à supersessão de versões: o ponteiro de
// versão atual e as Tags. Nunca duplica dado já existente em
// `documentos_gerados` (conteúdo, status, autoria etc. continuam
// exclusivamente lá).
//
// `versao_atual_id` nasce opcional nesta migration — só é preenchido pela
// migration de backfill seguinte (145), quando os `documentos_gerados`
// existentes ganham seu Documento Lógico correspondente. Relação para
// `documentos_gerados` só pode ser criada aqui porque essa collection já
// existe (migration 020).
//
// `tags` (json, array de strings) segue o mesmo padrão já estabelecido no
// projeto para rótulos livres — `leads.tags` (migration 036) e
// `componentes_documentais.tags` (migration 103), ambos json, sem
// collection de taxonomia própria ("decisão do usuário", comentário da
// migration 103). Nenhum padrão novo introduzido.
migrate((app) => {
  const documentosGerados = app.findCollectionByNameOrId("pbc_doc_gerados");

  const collection = new Collection({
    "name": "documentos_logicos",
    "type": "base",
    "system": false,
    "id": "pbc_documentos_logicos",
    "fields": [
      {
        "autogeneratePattern": "[a-z0-9]{15}",
        "hidden": false,
        "id": "text_dl_id",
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
        "hidden": false,
        "id": "text_dl_titulo",
        "name": "titulo",
        "type": "text",
        "required": false,
        "presentable": true,
        "system": false,
        "autogeneratePattern": "",
        "max": 0, "min": 0, "pattern": ""
      },
      {
        // Ponteiro de versão atual — opcional nesta migration; preenchido
        // pelo backfill (145) e, no futuro, pela lógica de negócio de
        // supersessão (fora do escopo estrutural de B-10, ADR-014 D-03).
        "hidden": false,
        "id": "rel_dl_versao_atual",
        "name": "versao_atual_id",
        "type": "relation",
        "required": false,
        "presentable": false,
        "system": false,
        "cascadeDelete": false,
        "collectionId": documentosGerados.id,
        "maxSelect": 1, "minSelect": 0,
        "displayFields": []
      },
      {
        "hidden": false,
        "id": "json_dl_tags",
        "name": "tags",
        "type": "json",
        "required": false,
        "presentable": false,
        "system": false,
        "maxSize": 20000
      },
      {
        "hidden": false,
        "id": "autodate_dl_created",
        "name": "created",
        "type": "autodate",
        "onCreate": true, "onUpdate": false,
        "presentable": false, "system": false
      },
      {
        "hidden": false,
        "id": "autodate_dl_updated",
        "name": "updated",
        "type": "autodate",
        "onCreate": true, "onUpdate": true,
        "presentable": false, "system": false
      }
    ],
    "indexes": [
      "CREATE INDEX `idx_dl_versao_atual` ON `documentos_logicos` (`versao_atual_id`)"
    ],
    // API rules: mesma matriz DOC_READ/DOC_WRITE/DOC_DEL já usada em
    // `documentos_gerados`/`doc_historico` (migrations 039/059/143) — o
    // Documento Lógico é metadado do mesmo catálogo, mesmo controle de
    // acesso, já incluindo comercial/enfermagem (migration 143).
    "listRule":   "@request.auth.id != '' && (@request.auth.role = 'admin' || @request.auth.role = 'coordenacao' || @request.auth.role = 'rh' || @request.auth.role = 'financeiro' || @request.auth.role = 'comercial' || @request.auth.role = 'enfermagem')",
    "viewRule":   "@request.auth.id != '' && (@request.auth.role = 'admin' || @request.auth.role = 'coordenacao' || @request.auth.role = 'rh' || @request.auth.role = 'financeiro' || @request.auth.role = 'comercial' || @request.auth.role = 'enfermagem')",
    "createRule": "@request.auth.id != '' && (@request.auth.role = 'admin' || @request.auth.role = 'coordenacao' || @request.auth.role = 'rh')",
    "updateRule": "@request.auth.id != '' && (@request.auth.role = 'admin' || @request.auth.role = 'coordenacao' || @request.auth.role = 'rh')",
    "deleteRule": "@request.auth.role = 'admin'"
  });

  try {
    return app.save(collection);
  } catch (e) {
    if (e.message.includes("Collection name must be unique")) {
      console.log("[144] Collection documentos_logicos já existe, ignorando.");
      return;
    }
    throw e;
  }
}, (app) => {
  try {
    return app.delete(app.findCollectionByNameOrId("pbc_documentos_logicos"));
  } catch (e) {
    if (e.message.includes("no rows in result set")) return;
    throw e;
  }
});
