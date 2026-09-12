/// <reference path="../pb_data/types.d.ts" />
// EPIC-FIN-003 (Fase 1) — trilha de auditoria de transições de estado da
// Competência. Cada mudança de estado (criar/abrir/fechar/reabrir/cancelar)
// grava uma entrada {data, usuario, acao, estado_anterior, estado_novo,
// motivo} neste array — nunca sobrescrita, apenas anexada (append-only pelo
// competenciaService). Embutido na própria collection competencias (não cria
// collection nova) por ser Fase 1: sem volume de escrita real ainda, já que
// nenhuma apuração/geração automática existe nesta Sprint.
migrate((app) => {
  const collection = app.findCollectionByNameOrId("competencias");

  if (!collection.fields.getByName("historico_estados")) {
    collection.fields.add(new Field({
      "id": "json_comp_historico",
      "name": "historico_estados",
      "type": "json",
      "required": false,
      "presentable": false,
      "system": false,
      "hidden": false,
      "maxSize": 20000
    }));
  }

  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("competencias");
  collection.fields.removeById("json_comp_historico");
  return app.save(collection);
})
