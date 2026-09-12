/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("alertas");
  const field = collection.fields.find((f) => f.name === "tipo");
  if (!field.values.includes("despesa_recorrente")) {
    field.values = [...field.values, "despesa_recorrente"];
    return app.save(collection);
  }
}, (app) => {
  const collection = app.findCollectionByNameOrId("alertas");
  const field = collection.fields.find((f) => f.name === "tipo");
  field.values = field.values.filter(v => v !== "despesa_recorrente");
  return app.save(collection);
})
