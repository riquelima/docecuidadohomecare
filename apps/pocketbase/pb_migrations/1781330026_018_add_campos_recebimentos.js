/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const col = app.findCollectionByNameOrId("recebimentos_clientes");
  const addIf = (f) => { if (!col.fields.getByName(f.name)) col.fields.add(f); };
  addIf(new NumberField({ name: "total_plantoes",  required: false, min: 0 }));
  addIf(new NumberField({ name: "valor_receber",   required: false, min: 0 }));
  addIf(new NumberField({ name: "total_recebido",  required: false, min: 0 }));
  addIf(new TextField({   name: "descricao",       required: false }));
  addIf(new TextField({   name: "tipo_cobranca",   required: false }));
  return app.save(col);
}, (app) => {
  const col = app.findCollectionByNameOrId("recebimentos_clientes");
  ["total_plantoes","valor_receber","total_recebido","descricao","tipo_cobranca"]
    .forEach(f => { try { col.fields.removeByName(f); } catch(e) {} });
  return app.save(col);
})
