/// <reference path="../pb_data/types.d.ts" />
// FASE 0 — Saneamento. Remove as colunas legadas DUPLICADAS de recebimentos_clientes
// (valor_faturado / valor_recebido), que ficaram sempre 0 e foram substituídas por
// valor_receber / total_recebido. Confirmado: nenhum código de produção lê esses
// campos legados. Reversível (a rollback recria os campos vazios).
migrate((app) => {
  const collection = app.findCollectionByNameOrId("recebimentos_clientes");
  ["valor_faturado", "valor_recebido"].forEach((nome) => {
    const f = collection.fields.getByName(nome);
    if (f) collection.fields.removeById(f.id);
  });
  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("recebimentos_clientes");
  if (!collection.fields.getByName("valor_faturado")) {
    collection.fields.add(new Field({
      "id": "number_legacy_vf", "name": "valor_faturado", "type": "number",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "max": null, "min": null, "onlyInt": false
    }));
  }
  if (!collection.fields.getByName("valor_recebido")) {
    collection.fields.add(new Field({
      "id": "number_legacy_vr", "name": "valor_recebido", "type": "number",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "max": null, "min": null, "onlyInt": false
    }));
  }
  return app.save(collection);
})
