/// <reference path="../pb_data/types.d.ts" />
// ═══════════════════════════════════════════════════════════════════════════════
// Migration 109 — decision_id na Proposta (E2.2, ajuste da homologação)
// ═══════════════════════════════════════════════════════════════════════════════
//
// Homologação de 2026-07-13: `decision_id` (a DECISÃO COMERCIAL tomada —
// "o cliente escolheu o cenário X") é um conceito distinto de `workflow_id`
// (execução de workflow, mig 093) e por isso ganha campo PRÓPRIO — o uso
// temporário de workflow_id foi revertido antes de virar dívida invisível.
//
// Semântica: IMUTÁVEL após o aceite; formato `dec_<timestamp>_<rand>`;
// referenciável no futuro por Contrato, Faturamento e Documento (trilha de
// auditoria/regulatória). Gravado exclusivamente pelo ponto único de escrita
// (`propostaVersioningService`) na transição de aceite-com-vencedor; o mesmo
// valor viaja nos payloads de timeline dos cenários (aprovado/arquivados).
// Aditivo e idempotente.
// ═══════════════════════════════════════════════════════════════════════════════
migrate((app) => {
  const c = app.findCollectionByNameOrId("propostas");
  if (!c.fields.getByName("decision_id")) {
    c.fields.add(new Field({
      "id": "text_pr_decision_id", "name": "decision_id", "type": "text",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "autogeneratePattern": "", "max": 60, "min": 0, "pattern": "",
    }));
    app.save(c);
    console.log("[109] propostas.decision_id criado (identificador imutável da decisão comercial).");
  } else {
    console.log("[109] propostas.decision_id já existe — idempotente.");
  }
}, (app) => {
  const c = app.findCollectionByNameOrId("propostas");
  try { c.fields.removeById("text_pr_decision_id"); } catch (e) { /* idempotente */ }
  app.save(c);
});
