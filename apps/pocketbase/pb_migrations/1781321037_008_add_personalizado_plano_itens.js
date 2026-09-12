/// <reference path="../pb_data/types.d.ts" />
// C-3 — adiciona 'personalizado' ao select plano_itens.modalidade para
// suportar conversão de propostas do tipo "Personalizado" sem gerar modalidade
// vazia (string '') que é rejeitada pelo PocketBase.
migrate((app) => {
  const collection = app.findCollectionByNameOrId("plano_itens");
  const field = collection.fields.getByName("modalidade");
  if (!field) {
    console.log("[C-3] campo modalidade não encontrado em plano_itens, pulando.");
    return;
  }
  if (field.values.includes("personalizado")) {
    console.log("[C-3] valor 'personalizado' já existe, nada a fazer.");
    return;
  }
  field.values.push("personalizado");
  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("plano_itens");
  const field = collection.fields.getByName("modalidade");
  if (field) {
    field.values = field.values.filter(v => v !== "personalizado");
    return app.save(collection);
  }
});
