/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const col = app.findCollectionByNameOrId("pacientes");
  const f = col.fields.getByName("valor_diario");
  if (f) f.required = false;
  return app.save(col);
}, (app) => {
  const col = app.findCollectionByNameOrId("pacientes");
  const f = col.fields.getByName("valor_diario");
  if (f) f.required = true;
  return app.save(col);
})
