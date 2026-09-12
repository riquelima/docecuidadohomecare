/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("atendimentos");

  if (!collection.fields.getByName("valor_pago_diurno")) {
    collection.fields.add(new NumberField({ name: "valor_pago_diurno", required: false, min: 0 }));
  }
  if (!collection.fields.getByName("valor_pago_noturno")) {
    collection.fields.add(new NumberField({ name: "valor_pago_noturno", required: false, min: 0 }));
  }

  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("atendimentos");
  ["valor_pago_diurno", "valor_pago_noturno"].forEach(f => {
    if (collection.fields.getByName(f)) collection.fields.removeByName(f);
  });
  return app.save(collection);
})
