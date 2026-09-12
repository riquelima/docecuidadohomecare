/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("cuidadoras");

  // Remove valor_hora: campo criado anteriormente mas sem uso real no sistema,
  // decidido remover do cadastro de profissionais para simplificar o formulário.
  const valorHoraField = collection.fields.getByName("valor_hora");
  if (valorHoraField) {
    collection.fields.removeById(valorHoraField.id);
  }

  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("cuidadoras");

  if (!collection.fields.getByName("valor_hora")) {
    collection.fields.add(new Field({
      name: "valor_hora",
      type: "number",
      required: false,
    }));
  }

  return app.save(collection);
});
