/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const cuidadorasCollection = app.findCollectionByNameOrId("cuidadoras");
  const collection = app.findCollectionByNameOrId("atendimentos");

  if (!collection.fields.getByName("tipo_diurno")) {
    collection.fields.add(new SelectField({
      name: "tipo_diurno",
      required: false,
      maxSelect: 1,
      values: ["titular", "substituicao"]
    }));
  }
  if (!collection.fields.getByName("tipo_noturno")) {
    collection.fields.add(new SelectField({
      name: "tipo_noturno",
      required: false,
      maxSelect: 1,
      values: ["titular", "substituicao"]
    }));
  }
  if (!collection.fields.getByName("cuidadora_diurno_titular_id")) {
    collection.fields.add(new RelationField({
      name: "cuidadora_diurno_titular_id",
      required: false,
      collectionId: cuidadorasCollection.id,
      maxSelect: 1
    }));
  }
  if (!collection.fields.getByName("cuidadora_noturno_titular_id")) {
    collection.fields.add(new RelationField({
      name: "cuidadora_noturno_titular_id",
      required: false,
      collectionId: cuidadorasCollection.id,
      maxSelect: 1
    }));
  }

  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("atendimentos");
  ["tipo_diurno", "tipo_noturno", "cuidadora_diurno_titular_id", "cuidadora_noturno_titular_id"].forEach(f => {
    if (collection.fields.getByName(f)) collection.fields.removeByName(f);
  });
  return app.save(collection);
})
