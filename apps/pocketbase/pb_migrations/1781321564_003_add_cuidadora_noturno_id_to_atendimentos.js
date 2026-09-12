/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const cuidadorasCollection = app.findCollectionByNameOrId("cuidadoras");
  const collection = app.findCollectionByNameOrId("atendimentos");

  const existing = collection.fields.getByName("cuidadora_noturno_id");
  if (existing) {
    if (existing.type === "relation") {
      return; // field already exists with correct type, skip
    }
    collection.fields.removeByName("cuidadora_noturno_id"); // exists with wrong type, remove first
  }

  collection.fields.add(new RelationField({
    name: "cuidadora_noturno_id",
    required: false,
    collectionId: cuidadorasCollection.id,
    maxSelect: 1
  }));

  return app.save(collection);
}, (app) => {
  try {
    const collection = app.findCollectionByNameOrId("atendimentos");
    collection.fields.removeByName("cuidadora_noturno_id");
    return app.save(collection);
  } catch (e) {
    if (e.message.includes("no rows in result set")) {
      console.log("Collection not found, skipping revert");
      return;
    }
    throw e;
  }
})
