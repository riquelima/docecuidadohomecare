/// <reference path="../pb_data/types.d.ts" />
// Sprint 8.1 — Consolidação do Motor Documental
// Adição de campos de versionamento em documentos_gerados:
//
//   versao_template         (number) — número da versão do template usada na geração
//   data_versao_template    (date)   — data em que essa versão do template foi criada
//   template_nome_snapshot  (text)   — nome do template no momento da geração
//   template_content_snapshot (text) — conteúdo HTML exato do template usado (redundância intencional)
//
// O campo template_content_snapshot é redundante com template_versoes.conteudo,
// mas garante que o documento pode ser reaberto e reimpresso mesmo que
// a collection template_versoes seja limpa ou o template seja deletado.
migrate((app) => {
  const collection = app.findCollectionByNameOrId("pbc_doc_gerados");

  // Idempotência: verificar se os campos já existem
  const camposExistentes = new Set(collection.fields.map(f => f.name));

  const novoCampo = (def) => {
    if (camposExistentes.has(def.name)) {
      console.log(`[021-versioning] Campo '${def.name}' já existe, ignorando.`);
      return null;
    }
    return def;
  };

  const campos = [
    novoCampo({
      "hidden": false,
      "id": "number_dg_versao_tpl",
      "name": "versao_template",
      "type": "number",
      "required": false,
      "presentable": false,
      "system": false,
      "max": null, "min": 1, "onlyInt": true
    }),
    novoCampo({
      "hidden": false,
      "id": "date_dg_data_versao_tpl",
      "name": "data_versao_template",
      "type": "date",
      "required": false,
      "presentable": false,
      "system": false,
      "max": "", "min": ""
    }),
    novoCampo({
      "hidden": false,
      "id": "text_dg_tpl_nome_snap",
      "name": "template_nome_snapshot",
      "type": "text",
      "required": false,
      "presentable": false,
      "system": false,
      "autogeneratePattern": "",
      "max": 0, "min": 0, "pattern": ""
    }),
    novoCampo({
      "hidden": false,
      "id": "text_dg_tpl_content_snap",
      "name": "template_content_snapshot",
      "type": "text",
      "required": false,
      "presentable": false,
      "system": false,
      "autogeneratePattern": "",
      "max": 0, "min": 0, "pattern": ""
    }),
  ].filter(Boolean);

  if (campos.length === 0) {
    console.log("[021-versioning] Todos os campos já existem. Nenhuma alteração necessária.");
    return;
  }

  campos.forEach(campo => collection.fields.add(new Field(campo)));

  try {
    return app.save(collection);
  } catch (e) {
    console.error("[021-versioning] Erro ao adicionar campos de versionamento:", e);
    throw e;
  }
}, (app) => {
  // Rollback: remover os 4 campos adicionados
  const collection = app.findCollectionByNameOrId("pbc_doc_gerados");
  const paraRemover = ["versao_template", "data_versao_template", "template_nome_snapshot", "template_content_snapshot"];
  // API JSVM: FieldsList não possui remove(). Usar removeByName() — não faz nada se não existir.
  paraRemover.forEach(nome => {
    collection.fields.removeByName(nome);
  });
  return app.save(collection);
});
