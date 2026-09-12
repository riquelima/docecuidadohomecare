/// <reference path="../pb_data/types.d.ts" />
//
// Missao 033 (Agent Access Preflight). Cria a conta tecnica `agente:ipad`
// em `agentes_tecnicos` — mesmo padrao exato de
// `1787701100_245_seed_agente_tecnico_icrm.js` (ver aquele arquivo para o
// contexto completo do achado D-214). Variaveis EXATAS do catalogo:
// AGENT_IPAD_TECH_EMAIL/AGENT_IPAD_TECH_PASSWORD.
//
// Identidade INDIVIDUAL. Least-privilege: leitura (list+view) de
// pacientes/documento_vinculos apenas (migration 250) — nenhuma escrita,
// nenhum acesso a contratos/atendimentos/cuidadoras/profissional_clientes
// (mesmo escopo ja declarado em `ipadScope.js`).
migrate((app) => {
  const email = $os.getenv("AGENT_IPAD_TECH_EMAIL") || "agente.ipad@salutis.internal";
  const password = $os.getenv("AGENT_IPAD_TECH_PASSWORD");
  if (!password) {
    throw new Error("[247] AGENT_IPAD_TECH_PASSWORD nao definida - migration abortada (nunca cria conta tecnica com senha vazia/default).");
  }

  const collection = app.findCollectionByNameOrId("agentes_tecnicos");

  try {
    app.findFirstRecordByFilter("agentes_tecnicos", `email = {:email}`, { email: email });
    console.log("[247] Conta tecnica IPAD ja existe (idempotente) - nenhuma alteracao.");
    return;
  } catch (e) {
    // nao encontrada - segue para criacao
  }

  const record = new Record(collection);
  record.set("email", email);
  record.set("password", password);
  record.set("verified", true);
  record.set("emailVisibility", false);
  record.set("nome_agente", "agente:ipad");
  record.set("is_agente_ipad", true);
  record.set("ativo", true);
  record.set("papel_rbac", "agente_sistema");
  record.set("agent_id", "IPAD");
  record.set("escopo_descricao",
    "IPAD (Missao 033, D-214) - leitura EXCLUSIVA (list+view) de pacientes, " +
    "documento_vinculos. Nenhuma escrita, nenhum acesso a contratos/ " +
    "atendimentos/cuidadoras/profissional_clientes. Mesmo escopo ja " +
    "declarado em ipadScope.js/IPAD_ESCOPO."
  );
  app.save(record);
  console.log("[247] Conta tecnica 'agente:ipad' criada em agentes_tecnicos.");
}, (app) => {
  try {
    const email = $os.getenv("AGENT_IPAD_TECH_EMAIL") || "agente.ipad@salutis.internal";
    const rec = app.findFirstRecordByFilter("agentes_tecnicos", `email = {:email}`, { email: email });
    return app.delete(rec);
  } catch (e) {
    return;
  }
});
