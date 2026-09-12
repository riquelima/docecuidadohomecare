/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("atendimentos");

  const existing = collection.fields.getByName("observacoes_noturno");
  if (existing) {
    if (existing.type === "text") {
      return; // field already exists with correct type, skip
    }
    collection.fields.removeByName("observacoes_noturno"); // exists with wrong type, remove first
  }

  collection.fields.add(new TextField({
    name: "observacoes_noturno",
    required: false
  }));

  return app.save(collection);
}, (app) => {
  try {
    const collection = app.findCollectionByNameOrId("atendimentos");
    collection.fields.removeByName("observacoes_noturno");
    return app.save(collection);
  } catch (e) {
    if (e.message.includes("no rows in result set")) {
      console.log("Collection not found, skipping revert");
      return;
    }
    throw e;
  }
})
