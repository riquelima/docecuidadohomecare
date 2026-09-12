/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("users");

  if (!collection.fields.getByName("role")) {
    collection.fields.add(new SelectField({
      name: "role",
      required: false,
      maxSelect: 1,
      values: ["admin", "financeiro", "operacional"]
    }));
  }

  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("users");
  if (collection.fields.getByName("role")) collection.fields.removeByName("role");
  return app.save(collection);
})
