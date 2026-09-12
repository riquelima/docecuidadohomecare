/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const col = app.findCollectionByNameOrId("pacientes");
  const field = col.fields.getByName("forma_cobranca");
  if (field) {
    field.values = ["diaria","mensal","quinzenal","semanal","diario","por_hora","por_plantao","pacote","personalizada"];
    field.required = false;
  }
  return app.save(col);
}, (app) => {
  const col = app.findCollectionByNameOrId("pacientes");
  const field = col.fields.getByName("forma_cobranca");
  if (field) field.values = ["diaria","mensal"];
  return app.save(col);
})
