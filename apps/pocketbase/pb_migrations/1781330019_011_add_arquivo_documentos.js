/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("documentos_cuidadoras");
  if (!collection.fields.getByName("arquivo")) {
    collection.fields.add(new FileField({
      name: "arquivo",
      required: false,
      maxSelect: 5,
      maxSize: 10485760, // 10MB por arquivo
      mimeTypes: [
        "application/pdf",
        "image/jpeg", "image/png", "image/webp",
        "application/msword",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
      ]
    }));
  }
  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("documentos_cuidadoras");
  if (collection.fields.getByName("arquivo")) collection.fields.removeByName("arquivo");
  return app.save(collection);
})
