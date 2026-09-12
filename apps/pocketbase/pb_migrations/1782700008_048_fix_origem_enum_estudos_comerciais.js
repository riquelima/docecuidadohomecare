/// <reference path="../pb_data/types.d.ts" />
// TASK-HML-004 — Corrige o campo `origem` do EC para aceitar todos os
// valores do catálogo de leads (leads_catalogos tipo=origem).
// Causa raiz: "facebook" existe no catálogo mas não no enum select do EC.
// Solução: converter de select para text (mesmo padrão já usado em leads).
migrate((app) => {
  const c = app.findCollectionByNameOrId("estudos_comerciais");
  const origemField = c.fields.getByName("origem");
  if (origemField && origemField.type === "select") {
    c.fields.removeById(origemField.id);
    c.fields.add(new Field({
      "id": "text_ec_origem_v2", "name": "origem", "type": "text",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "autogeneratePattern": "", "max": 0, "min": 0, "pattern": ""
    }));
    app.save(c);
    console.log("[048] EC.origem convertido de select para text (aceita qualquer valor do catálogo).");
  }
}, (app) => {
  // DOWN: reverter para select (não implementado — sistema sem dados em produção)
  console.log("[048] DOWN: não reverte — campo origem permanece como text.");
});
