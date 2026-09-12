/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("atendimentos");
  collection.fields.removeByName("cuidadora_id");
  return app.save(collection);
}, (app) => {
  try {

  const pbc_3044827022Collection = app.findCollectionByNameOrId("pbc_3044827022");
  const collection = app.findCollectionByNameOrId("atendimentos");
  collection.fields.add(new RelationField({
    name: "cuidadora_id",
    required: true,
    collectionId: pbc_3044827022Collection.id,
    maxSelect: 1,
    cascadeDelete: false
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
