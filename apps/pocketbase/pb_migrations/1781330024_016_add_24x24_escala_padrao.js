/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const col = app.findCollectionByNameOrId("escalas_padrao");
  ["diurno_modo", "noturno_modo"].forEach(fieldName => {
    const field = col.fields.getByName(fieldName);
    if (field && !field.values.includes("24x24")) {
      field.values = [...field.values, "24x24"];
    }
  });
  return app.save(col);
}, (app) => {
  const col = app.findCollectionByNameOrId("escalas_padrao");
  ["diurno_modo", "noturno_modo"].forEach(fieldName => {
    const field = col.fields.getByName(fieldName);
    if (field) field.values = field.values.filter(v => v !== "24x24");
  });
  return app.save(col);
})
