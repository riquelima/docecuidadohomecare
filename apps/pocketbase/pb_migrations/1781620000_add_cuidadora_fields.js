/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("cuidadoras");

  const newFields = [
    { name: "sexo", type: "select", values: ["feminino", "masculino", "outro"], maxSelect: 1 },
    { name: "escolaridade", type: "select", values: ["fundamental", "medio", "tecnico", "superior", "pos"], maxSelect: 1 },
    { name: "profissao", type: "select", values: ["cuidador", "auxiliar_enfermagem", "tecnico_enfermagem", "enfermeiro", "medico"], maxSelect: 1 },
    { name: "numero_conselho", type: "text" },
    { name: "cep", type: "text" },
    { name: "numero", type: "text" },
    { name: "complemento", type: "text" },
    { name: "cidade", type: "text" },
    { name: "uf", type: "text", max: 2 },
  ];

  newFields.forEach(f => {
    if (!collection.fields.getByName(f.name)) {
      collection.fields.add(new Field({
        name: f.name,
        type: f.type,
        required: false,
        values: f.values || undefined,
        maxSelect: f.maxSelect || undefined,
        max: f.max || undefined,
      }));
    }
  });

  // Remove campos antigos de data_entrada/data_saida se existirem (não usados mais no form,
  // mas mantemos no banco por segurança de dados históricos — comentar linha abaixo para manter)
  // const dataEntrada = collection.fields.getByName("data_entrada");
  // if (dataEntrada) collection.fields.removeById(dataEntrada.id);

  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("cuidadoras");
  ["sexo", "escolaridade", "profissao", "numero_conselho", "cep", "numero", "complemento", "cidade", "uf"].forEach(name => {
    const field = collection.fields.getByName(name);
    if (field) collection.fields.removeById(field.id);
  });
  return app.save(collection);
});
