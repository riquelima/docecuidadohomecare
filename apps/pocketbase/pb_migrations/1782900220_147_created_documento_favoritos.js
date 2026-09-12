/// <reference path="../pb_data/types.d.ts" />
// Sprint Técnico 2 · B-10 — Favoritos (Document Center, SDP-4)
//
// Cria `documento_favoritos`: marcação usuário×documento (BPS §4,
// "Favoritos: marcação usuário×documento"). Muitos-para-muitos por
// natureza — não cabe como campo boolean único no documento (esse padrão
// já existe no projeto em `estudos_comerciais_simulacoes.favorito`, mas é
// favorito GLOBAL de um registro, não por usuário; não serve aqui).
//
// Favorito ancorado no Documento Lógico (`documento_logico_id`), não numa
// versão específica de `documentos_gerados` — mesma decisão de modelagem
// já aplicada a Tags (migration 144): sobrevive à supersessão de versões,
// sem precisar re-favoritar a cada nova versão gerada.
//
// Toggle (create/delete) — desfavoritar remove a linha (nunca soft-delete/
// flag), decisão já registrada na especificação de engenharia aprovada.
// Índice único (usuario_id, documento_logico_id) impede duplicidade de
// favorito do mesmo usuário no mesmo documento.
migrate((app) => {
  const usuarios = app.findCollectionByNameOrId("users");
  const documentosLogicos = app.findCollectionByNameOrId("pbc_documentos_logicos");

  const collection = new Collection({
    "name": "documento_favoritos",
    "type": "base",
    "system": false,
    "id": "pbc_documento_favoritos",
    "fields": [
      {
        "autogeneratePattern": "[a-z0-9]{15}",
        "hidden": false,
        "id": "text_df_id",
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
        "id": "rel_df_usuario",
        "name": "usuario_id",
        "type": "relation",
        "required": true,
        "presentable": true,
        "system": false,
        "cascadeDelete": true,
        "collectionId": usuarios.id,
        "maxSelect": 1, "minSelect": 0,
        "displayFields": []
      },
      {
        "hidden": false,
        "id": "rel_df_documento_logico",
        "name": "documento_logico_id",
        "type": "relation",
        "required": true,
        "presentable": true,
        "system": false,
        "cascadeDelete": true,
        "collectionId": documentosLogicos.id,
        "maxSelect": 1, "minSelect": 0,
        "displayFields": []
      },
      {
        "hidden": false,
        "id": "autodate_df_created",
        "name": "created",
        "type": "autodate",
        "onCreate": true, "onUpdate": false,
        "presentable": false, "system": false
      }
    ],
    "indexes": [
      "CREATE UNIQUE INDEX `idx_df_usuario_documento` ON `documento_favoritos` (`usuario_id`, `documento_logico_id`)"
    ],
    // API rules: cada usuário só pode ler/criar/deletar os PRÓPRIOS
    // favoritos — regra mais estrita que a matriz DOC_READ genérica
    // (documento_favoritos é dado pessoal do usuário, não do catálogo).
    // Mesmo princípio de isolamento já implementado em
    // `listarFavoritosDoUsuario` (service, Incremento 3): nunca expor
    // favorito de outro usuário.
    "listRule":   "@request.auth.id != '' && usuario_id = @request.auth.id",
    "viewRule":   "@request.auth.id != '' && usuario_id = @request.auth.id",
    "createRule": "@request.auth.id != '' && @request.auth.id = @request.body.usuario_id",
    "updateRule": "@request.auth.id != '' && usuario_id = @request.auth.id",
    "deleteRule": "@request.auth.id != '' && usuario_id = @request.auth.id"
  });

  try {
    return app.save(collection);
  } catch (e) {
    if (e.message.includes("Collection name must be unique")) {
      console.log("[147] Collection documento_favoritos já existe, ignorando.");
      return;
    }
    throw e;
  }
}, (app) => {
  try {
    return app.delete(app.findCollectionByNameOrId("pbc_documento_favoritos"));
  } catch (e) {
    if (e.message.includes("no rows in result set")) return;
    throw e;
  }
});
