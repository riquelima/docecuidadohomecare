/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("alertas");
  const field = collection.fields.find((f) => f.name === "tipo");
  field.values = [
    "pagamento_cuidadora", "recebimento_cliente", "adiantamento", "margem_baixa",
    "documento_vencido", "documento_a_vencer",
    "escala_sem_cobertura", "escala_conflito_cuidadora"
  ];
  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("alertas");
  const field = collection.fields.find((f) => f.name === "tipo");
  field.values = [
    "pagamento_cuidadora", "recebimento_cliente", "adiantamento", "margem_baixa",
    "documento_vencido", "documento_a_vencer"
  ];
  return app.save(collection);
})
