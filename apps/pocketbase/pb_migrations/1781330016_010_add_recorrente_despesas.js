/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("despesas");
  if (!collection.fields.getByName("recorrente")) {
    collection.fields.add(new BoolField({ name: "recorrente", required: false }));
  }
  if (!collection.fields.getByName("dia_vencimento_recorrente")) {
    collection.fields.add(new NumberField({ name: "dia_vencimento_recorrente", required: false, min: 1, max: 31, onlyInt: true }));
  }
  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("despesas");
  ["recorrente","dia_vencimento_recorrente"].forEach(f => {
    if (collection.fields.getByName(f)) collection.fields.removeByName(f);
  });
  return app.save(collection);
})
