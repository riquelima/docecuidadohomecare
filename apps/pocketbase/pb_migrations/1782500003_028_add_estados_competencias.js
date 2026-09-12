/// <reference path="../pb_data/types.d.ts" />
// EPIC-FIN-003 (Fase 1) — completa a máquina oficial de estados da entidade
// Competência. O select "status" tinha apenas aberta|em_apuracao|fechada;
// faltam os dois estados excepcionais (reabertura, cancelamento) definidos
// no ciclo de vida oficial. Nenhum registro existente é afetado (apenas
// amplia a lista de valores aceitos).
migrate((app) => {
  const col = app.findCollectionByNameOrId("competencias");
  const field = col.fields.getByName("status");
  if (field) {
    field.values = ["aberta", "em_apuracao", "fechada", "reaberta", "cancelada"];
  }
  return app.save(col);
}, (app) => {
  const col = app.findCollectionByNameOrId("competencias");
  const field = col.fields.getByName("status");
  if (field) {
    field.values = ["aberta", "em_apuracao", "fechada"];
  }
  return app.save(col);
})
