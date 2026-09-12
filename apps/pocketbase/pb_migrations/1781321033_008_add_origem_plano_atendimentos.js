/// <reference path="../pb_data/types.d.ts" />
// PA-3.1 — rastreabilidade da origem do atendimento e vínculo com o Plano.
// Aditivo: não altera registros existentes (origem fica vazia neles).
migrate((app) => {
  const c = app.findCollectionByNameOrId("atendimentos");
  const planos = app.findCollectionByNameOrId("planos_assistenciais");
  const planoItens = app.findCollectionByNameOrId("plano_itens");

  if (!c.fields.getByName("origem")) {
    c.fields.add(new Field({
      "id": "select_at_origem", "name": "origem", "type": "select", "required": false,
      "presentable": false, "system": false, "hidden": false, "maxSelect": 1,
      "values": ["manual", "escala", "plano_assistencial", "ia"]
    }));
  }
  if (!c.fields.getByName("plano_assistencial_id")) {
    c.fields.add(new Field({
      "id": "rel_at_plano", "name": "plano_assistencial_id", "type": "relation", "required": false,
      "presentable": false, "system": false, "hidden": false, "cascadeDelete": false,
      "collectionId": planos.id, "maxSelect": 1, "minSelect": 0, "displayFields": []
    }));
  }
  if (!c.fields.getByName("plano_item_id")) {
    c.fields.add(new Field({
      "id": "rel_at_planoitem", "name": "plano_item_id", "type": "relation", "required": false,
      "presentable": false, "system": false, "hidden": false, "cascadeDelete": false,
      "collectionId": planoItens.id, "maxSelect": 1, "minSelect": 0, "displayFields": []
    }));
  }
  return app.save(c);
}, (app) => {
  const c = app.findCollectionByNameOrId("atendimentos");
  ["select_at_origem", "rel_at_plano", "rel_at_planoitem"].forEach(id => { try { c.fields.removeById(id); } catch (e) {} });
  return app.save(c);
})
