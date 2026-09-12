/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("cuidadoras");

  // Data de nascimento
  if (!collection.fields.getByName("data_nascimento")) {
    collection.fields.add(new DateField({ name: "data_nascimento", required: false }));
  }

  // Sexo
  if (!collection.fields.getByName("sexo")) {
    collection.fields.add(new SelectField({
      name: "sexo", required: false, maxSelect: 1,
      values: ["feminino", "masculino", "outro"]
    }));
  }

  // Adicionar Autônomo (masculino) ao tipo_contrato
  const tipoField = collection.fields.getByName("tipo_contrato");
  if (tipoField && !tipoField.values.includes("Autônomo")) {
    tipoField.values = [...tipoField.values, "Autônomo"];
  }

  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("cuidadoras");
  ["data_nascimento", "sexo"].forEach(f => {
    if (collection.fields.getByName(f)) collection.fields.removeByName(f);
  });
  const tipoField = collection.fields.getByName("tipo_contrato");
  if (tipoField) tipoField.values = tipoField.values.filter(v => v !== "Autônomo");
  return app.save(collection);
})
