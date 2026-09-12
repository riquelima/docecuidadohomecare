/// <reference path="../pb_data/types.d.ts" />
// Sprint 8.1 — Consolidação do Motor Documental
// Alteração: documentos_gerados.status
//   De: rascunho | gerado | aprovado | cancelado (Sprint 8)
//   Para: 8 estados completos do workflow documental
//
// Novos estados:
//   em_revisao  — aguardando revisão humana
//   pdf_gerado  — PDF já foi gerado (Sprint 9+)
//   assinado    — documento com assinatura eletrônica (Sprint 10+)
//   arquivado   — documento encerrado e arquivado
//
// A alteração é aditiva — registros existentes com valores antigos
// continuam válidos pois os valores anteriores estão incluídos.
migrate((app) => {
  const collection = app.findCollectionByNameOrId("pbc_doc_gerados");

  const statusField = collection.fields.getByName("status");
  if (!statusField) {
    throw new Error("[021] Campo 'status' não encontrado em documentos_gerados.");
  }

  // Substituir a lista de valores do select pelo conjunto completo de 8 estados
  statusField.values = [
    "rascunho",
    "gerado",
    "em_revisao",
    "aprovado",
    "pdf_gerado",
    "assinado",
    "arquivado",
    "cancelado",
  ];

  try {
    return app.save(collection);
  } catch (e) {
    console.error("[021] Erro ao atualizar workflow de documentos_gerados:", e);
    throw e;
  }
}, (app) => {
  // Rollback: restaurar os 4 estados originais da Sprint 8
  const collection = app.findCollectionByNameOrId("pbc_doc_gerados");
  const statusField = collection.fields.getByName("status");
  if (!statusField) return;
  statusField.values = ["rascunho", "gerado", "aprovado", "cancelado"];
  return app.save(collection);
});
