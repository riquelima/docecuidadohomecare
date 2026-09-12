/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("pacientes");

  const newFields = [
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
        max: f.max || undefined,
      }));
    }
  });

  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("pacientes");
  ["cep", "numero", "complemento", "cidade", "uf"].forEach(name => {
    const field = collection.fields.getByName(name);
    if (field) collection.fields.removeById(field.id);
  });
  return app.save(collection);
});
