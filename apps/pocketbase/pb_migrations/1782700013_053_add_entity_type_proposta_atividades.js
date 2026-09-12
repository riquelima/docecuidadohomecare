/// <reference path="../pb_data/types.d.ts" />
// ═══════════════════════════════════════════════════════════════════════════════
// Migration 053 — entity_type "proposta" em Atividades Comerciais (Bug de
// Homologação — Versionamento de Propostas)
// ═══════════════════════════════════════════════════════════════════════════════
//
// CONTEXTO: o requisito "Registrar Timeline e Atividade Comercial informando a
// criação da nova versão" exige gravar uma Atividade Comercial vinculada à
// Proposta. `atividades_comerciais.entity_type` só aceitava lead/cliente/
// estudo_comercial (ver mig 042) — "proposta" nunca foi um entity_type válido.
// `timeline_events.entity_type` já é texto livre (mig 043), não precisa migração.
//
// Aditivo — apenas acrescenta um valor ao select existente.
// ═══════════════════════════════════════════════════════════════════════════════
migrate((app) => {
  const c = app.findCollectionByNameOrId("atividades_comerciais");
  const f = c.fields.getByName("entity_type");

  if (f && !f.values.includes("proposta")) {
    f.values = [...f.values, "proposta"];
    app.save(c);
    console.log("[053] Atividades Comerciais: entity_type 'proposta' adicionado.");
  } else {
    console.log("[053] Atividades Comerciais: entity_type 'proposta' já existe — idempotente.");
  }
}, (app) => {
  const c = app.findCollectionByNameOrId("atividades_comerciais");
  const f = c.fields.getByName("entity_type");
  if (f) {
    f.values = f.values.filter((v) => v !== "proposta");
    app.save(c);
  }
});
