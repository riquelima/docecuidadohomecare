/// <reference path="../pb_data/types.d.ts" />
// ═══════════════════════════════════════════════════════════════════════════════
// Migration 052 — Status "Histórica" para Propostas (Bug de Homologação —
// Versionamento de Propostas)
// ═══════════════════════════════════════════════════════════════════════════════
//
// CONTEXTO: ao editar uma Proposta já em Negociação (ou posterior), o sistema
// sobrescrevia diretamente a versão vigente (V1) — perdendo o histórico do
// que foi de fato negociado/enviado ao cliente. Correção: editar uma proposta
// nesses status passa a CRIAR UMA NOVA VERSÃO (mesmo numero_proposta, versao+1,
// status "rascunho"), marcando a versão anterior como "historica" (imutável,
// preservada para consulta/auditoria).
//
// Diferente do Estudo Comercial (que usa um booleano `vigente` — ver
// estudoComercialEngine), `propostas` não tem esse campo; o próprio `status`
// já é o mecanismo de controle de versão vigente, então "historica" é o
// valor mais correto e consistente com o schema existente (sem introduzir
// um segundo mecanismo paralelo).
//
// Aditivo — apenas acrescenta um valor ao select existente; não remove nem
// renomeia nenhum valor already em uso.
// ═══════════════════════════════════════════════════════════════════════════════
migrate((app) => {
  const c = app.findCollectionByNameOrId("propostas");
  const f = c.fields.getByName("status");

  if (f && !f.values.includes("historica")) {
    f.values = [...f.values, "historica"];
    app.save(c);
    console.log("[052] Propostas: status 'historica' adicionado ao select.");
  } else {
    console.log("[052] Propostas: status 'historica' já existe — idempotente.");
  }
}, (app) => {
  const c = app.findCollectionByNameOrId("propostas");
  const f = c.fields.getByName("status");
  if (f) {
    f.values = f.values.filter((v) => v !== "historica");
    app.save(c);
  }
});
