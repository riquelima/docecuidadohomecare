/// <reference path="../pb_data/types.d.ts" />
// PA-2 — rastreabilidade proposta → plano assistencial. Aditivo.
migrate((app) => {
  const c = app.findCollectionByNameOrId("propostas");
  const planos = app.findCollectionByNameOrId("planos_assistenciais");
  if (!c.fields.getByName("plano_assistencial_id")) {
    c.fields.add(new Field({
      "id": "rel_pr_plano", "name": "plano_assistencial_id", "type": "relation",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "cascadeDelete": false, "collectionId": planos.id, "maxSelect": 1, "minSelect": 0, "displayFields": []
    }));
  }
  return app.save(c);
}, (app) => {
  const c = app.findCollectionByNameOrId("propostas");
  try { c.fields.removeById("rel_pr_plano"); } catch (e) {}
  return app.save(c);
})
