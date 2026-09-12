/// <reference path="../pb_data/types.d.ts" />
//
// Missao 033 (Agent Access Preflight). Cria a conta tecnica `agente:icon`
// em `agentes_tecnicos` — mesmo padrao exato de
// `1787701100_245_seed_agente_tecnico_icrm.js` (ver aquele arquivo para o
// contexto completo do achado D-214). Variaveis EXATAS do catalogo:
// AGENT_ICON_TECH_EMAIL/AGENT_ICON_TECH_PASSWORD.
//
// Identidade INDIVIDUAL. Least-privilege: leitura (list+view) de
// contratos/contrato_aditivos/reajustes_contratos/planos_assistenciais/
// contratos_documento/contratos_documento_versoes apenas (migration 249) —
// nenhuma escrita, nenhum acesso a pacientes/clientes (mesmo escopo ja
// declarado em `iconScope.js`).
migrate((app) => {
  const email = $os.getenv("AGENT_ICON_TECH_EMAIL") || "agente.icon@salutis.internal";
  const password = $os.getenv("AGENT_ICON_TECH_PASSWORD");
  if (!password) {
    throw new Error("[246] AGENT_ICON_TECH_PASSWORD nao definida - migration abortada (nunca cria conta tecnica com senha vazia/default).");
  }

  const collection = app.findCollectionByNameOrId("agentes_tecnicos");

  try {
    app.findFirstRecordByFilter("agentes_tecnicos", `email = {:email}`, { email: email });
    console.log("[246] Conta tecnica ICON ja existe (idempotente) - nenhuma alteracao.");
    return;
  } catch (e) {
    // nao encontrada - segue para criacao
  }

  const record = new Record(collection);
  record.set("email", email);
  record.set("password", password);
  record.set("verified", true);
  record.set("emailVisibility", false);
  record.set("nome_agente", "agente:icon");
  record.set("is_agente_icon", true);
  record.set("ativo", true);
  record.set("papel_rbac", "agente_sistema");
  record.set("agent_id", "ICON");
  record.set("escopo_descricao",
    "ICON (Missao 033, D-214) - leitura EXCLUSIVA (list+view) de contratos, " +
    "contrato_aditivos, reajustes_contratos, planos_assistenciais, " +
    "contratos_documento, contratos_documento_versoes. Nenhuma escrita, " +
    "nenhum acesso a pacientes/clientes. Mesmo escopo ja declarado em " +
    "iconScope.js/ICON_ESCOPO."
  );
  app.save(record);
  console.log("[246] Conta tecnica 'agente:icon' criada em agentes_tecnicos.");
}, (app) => {
  try {
    const email = $os.getenv("AGENT_ICON_TECH_EMAIL") || "agente.icon@salutis.internal";
    const rec = app.findFirstRecordByFilter("agentes_tecnicos", `email = {:email}`, { email: email });
    return app.delete(rec);
  } catch (e) {
    return;
  }
});
