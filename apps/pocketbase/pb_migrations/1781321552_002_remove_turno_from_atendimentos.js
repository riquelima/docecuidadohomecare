/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("atendimentos");
  collection.fields.removeByName("turno");
  return app.save(collection);
}, (app) => {
  try {

  const collection = app.findCollectionByNameOrId("atendimentos");
  collection.fields.add(new SelectField({
    name: "turno",
    required: true,
    values: ["diurno", "noturno"],
    maxSelect: 1
  }));
  return app.save(collection);
  } catch (e) {
    if (e.message.includes("no rows in result set")) {
      console.log("Collection not found, skipping revert");
      return;
    }
    throw e;
  }
})
