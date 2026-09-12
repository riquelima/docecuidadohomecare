/// <reference path="../pb_data/types.d.ts" />
// C-2 — integridade referencial: garante que deletar um Contrato apaga
// os Planos Assistenciais vinculados (antes ficavam órfãos, quebrando a UI
// ao tentar expandir contrato_id → null). Rollback restaura cascadeDelete:false.
migrate((app) => {
  const collection = app.findCollectionByNameOrId("planos_assistenciais");
  const field = collection.fields.getByName("contrato_id");
  if (!field) {
    console.log("[C-2] campo contrato_id não encontrado, pulando.");
    return;
  }
  if (field.cascadeDelete) {
    console.log("[C-2] cascadeDelete já está true, nada a fazer.");
    return;
  }
  field.cascadeDelete = true;
  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId("planos_assistenciais");
  const field = collection.fields.getByName("contrato_id");
  if (field) {
    field.cascadeDelete = false;
    return app.save(collection);
  }
});
