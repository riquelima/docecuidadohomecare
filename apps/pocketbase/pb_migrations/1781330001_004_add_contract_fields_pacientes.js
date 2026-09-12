/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("pacientes");

  if (!collection.fields.getByName("data_entrada")) {
    collection.fields.add(new DateField({ name: "data_entrada", required: false }));
  }
  if (!collection.fields.getByName("data_saida")) {
    collection.fields.add(new DateField({ name: "data_saida", required: false }));
  }
  if (!collection.fields.getByName("data_inicio_contrato")) {
    collection.fields.add(new DateField({ name: "data_inicio_contrato", required: false }));
  }
  if (!collection.fields.getByName("data_fim_contrato")) {
    collection.fields.add(new DateField({ name: "data_fim_contrato", required: false }));
  }
  if (!collection.fields.getByName("forma_cobranca")) {
    collection.fields.add(new SelectField({
      name: "forma_cobranca",
      required: false,
      maxSelect: 1,
      values: ["diaria", "mensal"]
    }));
  }
  if (!collection.fields.getByName("valor_contrato_mensal")) {
    collection.fields.add(new NumberField({ name: "valor_contrato_mensal", required: false }));
  }

  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("pacientes");
  ["data_entrada", "data_saida", "data_inicio_contrato", "data_fim_contrato", "forma_cobranca", "valor_contrato_mensal"].forEach(f => {
    if (collection.fields.getByName(f)) collection.fields.removeByName(f);
  });
  return app.save(collection);
})
