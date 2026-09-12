/// <reference path="../pb_data/types.d.ts" />
// ═══════════════════════════════════════════════════════════════════════════════
// Migration 110 — decision_id no Contrato (E2.4, fase Proposta→Contrato)
// ═══════════════════════════════════════════════════════════════════════════════
//
// Propaga ao Contrato a referência IMUTÁVEL da decisão comercial que o
// originou (`propostas.decision_id`, mig 109) — primeira materialização da
// promessa da trilha de auditoria: "contrato, faturamento e documento
// poderão referenciar a decisão". Preenchido exclusivamente por
// `criarContratoRascunhoWF` via `espelharPropostaNoContrato()`
// (CommercialProjectionEngine). Aditivo e idempotente.
// ═══════════════════════════════════════════════════════════════════════════════
migrate((app) => {
  const c = app.findCollectionByNameOrId("pbc_contratos");
  if (!c.fields.getByName("decision_id")) {
    c.fields.add(new Field({
      "id": "text_ct_decision_id", "name": "decision_id", "type": "text",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "autogeneratePattern": "", "max": 60, "min": 0, "pattern": "",
    }));
    app.save(c);
    console.log("[110] contratos.decision_id criado (referência à decisão comercial de origem).");
  } else {
    console.log("[110] contratos.decision_id já existe — idempotente.");
  }
}, (app) => {
  const c = app.findCollectionByNameOrId("pbc_contratos");
  try { c.fields.removeById("text_ct_decision_id"); } catch (e) { /* idempotente */ }
  app.save(c);
});
