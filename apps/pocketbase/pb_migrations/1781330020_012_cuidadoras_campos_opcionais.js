/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("cuidadoras");
  ["tipo_contrato", "valor_diario"].forEach(fieldName => {
    const field = collection.fields.getByName(fieldName);
    if (field) field.required = false;
  });
  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("cuidadoras");
  ["tipo_contrato", "valor_diario"].forEach(fieldName => {
    const field = collection.fields.getByName(fieldName);
    if (field) field.required = true;
  });
  return app.save(collection);
})
