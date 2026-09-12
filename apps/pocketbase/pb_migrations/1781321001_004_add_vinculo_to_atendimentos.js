/// <reference path="../pb_data/types.d.ts" />
// Rastreabilidade: guarda no atendimento qual vínculo (profissional_clientes)
// originou o valor aplicado em cada turno. O VALOR em si continua snapshotado
// em valor_pago_diurno/valor_pago_noturno/custo_total — então o histórico
// permanece correto mesmo que o vínculo seja alterado no futuro.
migrate((app) => {
  const collection = app.findCollectionByNameOrId("atendimentos");
  const vinculoCollection = app.findCollectionByNameOrId("profissional_clientes");

  // Evita duplicar campos caso a migration rode novamente
  if (!collection.fields.getByName("vinculo_diurno_id")) {
    collection.fields.add(new Field({
      "id": "relation_vincd_001",
      "name": "vinculo_diurno_id",
      "type": "relation",
      "required": false,
      "presentable": false,
      "system": false,
      "hidden": false,
      "cascadeDelete": false,
      "collectionId": vinculoCollection.id,
      "maxSelect": 1,
      "minSelect": 0,
      "displayFields": []
    }));
  }

  if (!collection.fields.getByName("vinculo_noturno_id")) {
    collection.fields.add(new Field({
      "id": "relation_vincn_001",
      "name": "vinculo_noturno_id",
      "type": "relation",
      "required": false,
      "presentable": false,
      "system": false,
      "hidden": false,
      "cascadeDelete": false,
      "collectionId": vinculoCollection.id,
      "maxSelect": 1,
      "minSelect": 0,
      "displayFields": []
    }));
  }

  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("atendimentos");
  collection.fields.removeById("relation_vincd_001");
  collection.fields.removeById("relation_vincn_001");
  return app.save(collection);
})
