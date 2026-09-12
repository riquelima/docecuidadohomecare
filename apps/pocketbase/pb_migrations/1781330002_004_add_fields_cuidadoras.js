/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("cuidadoras");

  if (!collection.fields.getByName("data_entrada")) {
    collection.fields.add(new DateField({ name: "data_entrada", required: false }));
  }
  if (!collection.fields.getByName("data_saida")) {
    collection.fields.add(new DateField({ name: "data_saida", required: false }));
  }
  if (!collection.fields.getByName("percentual_encargos")) {
    collection.fields.add(new NumberField({ name: "percentual_encargos", required: false, min: 0, max: 200 }));
  }

  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("cuidadoras");
  ["data_entrada", "data_saida", "percentual_encargos"].forEach(f => {
    if (collection.fields.getByName(f)) collection.fields.removeByName(f);
  });
  return app.save(collection);
})
