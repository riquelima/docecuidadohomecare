/// <reference path="../pb_data/types.d.ts" />
// V2 — auditoria da conversão. Registra a data em que a proposta foi convertida
// em contrato/paciente. Aditivo.
migrate((app) => {
  const c = app.findCollectionByNameOrId("propostas");
  if (!c.fields.getByName("data_conversao")) {
    c.fields.add(new Field({ "id": "date_pr_conv", "name": "data_conversao", "type": "date", "required": false, "presentable": false, "system": false, "hidden": false, "max": "", "min": "" }));
  }
  return app.save(c);
}, (app) => {
  const c = app.findCollectionByNameOrId("propostas");
  try { c.fields.removeById("date_pr_conv"); } catch (e) {}
  return app.save(c);
})
