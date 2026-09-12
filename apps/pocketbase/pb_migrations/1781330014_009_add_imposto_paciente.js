/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("pacientes");
  if (!collection.fields.getByName("percentual_imposto")) {
    collection.fields.add(new NumberField({ name: "percentual_imposto", required: false, min: 0, max: 100 }));
  }
  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("pacientes");
  if (collection.fields.getByName("percentual_imposto")) collection.fields.removeByName("percentual_imposto");
  return app.save(collection);
})
