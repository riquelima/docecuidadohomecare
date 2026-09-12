/// <reference path="../pb_data/types.d.ts" />
//
// Missao 033 (Agent Access Preflight). Cria a conta tecnica `agente:icrm`
// em `agentes_tecnicos` — mesmo padrao exato de
// `1787100100_218_seed_agente_tecnico_iops.js`/
// `1787600100_232_seed_agente_tecnico_isa.js`: senha lida de variavel de
// ambiente via $os.getenv, NUNCA hardcoded; falha alto (throw) se ausente
// — nunca cria conta com senha vazia/default. Nomes de variavel EXATOS do
// catalogo (`apps/agent-runtime/src/agentCredentialsCatalog.js`):
// AGENT_ICRM_TECH_EMAIL/AGENT_ICRM_TECH_PASSWORD.
//
// Identidade INDIVIDUAL (nunca compartilhada com ICON/IPAD/outro agente) —
// `is_agente_icrm=true` (migration 242) e o unico flag desta conta.
// Least-privilege: leitura (list+view) de leads/lead_followups/
// estudos_comerciais/propostas/timeline_events apenas (migration 248) —
// nenhuma escrita, nenhum acesso a clientes/contratos/leads_catalogos/
// proposta_itens (mesmo escopo ja declarado em `icrmScope.js`, agora com
// a API Rule real correspondente).
migrate((app) => {
  const email = $os.getenv("AGENT_ICRM_TECH_EMAIL") || "agente.icrm@salutis.internal";
  const password = $os.getenv("AGENT_ICRM_TECH_PASSWORD");
  if (!password) {
    throw new Error("[245] AGENT_ICRM_TECH_PASSWORD nao definida - migration abortada (nunca cria conta tecnica com senha vazia/default).");
  }

  const collection = app.findCollectionByNameOrId("agentes_tecnicos");

  try {
    app.findFirstRecordByFilter("agentes_tecnicos", `email = {:email}`, { email: email });
    console.log("[245] Conta tecnica ICRM ja existe (idempotente) - nenhuma alteracao.");
    return;
  } catch (e) {
    // nao encontrada - segue para criacao
  }

  const record = new Record(collection);
  record.set("email", email);
  record.set("password", password);
  record.set("verified", true);
  record.set("emailVisibility", false);
  record.set("nome_agente", "agente:icrm");
  record.set("is_agente_icrm", true);
  record.set("ativo", true);
  record.set("papel_rbac", "agente_sistema");
  record.set("agent_id", "ICRM");
  record.set("escopo_descricao",
    "ICRM (Missao 033, D-214) - leitura EXCLUSIVA (list+view) de leads, " +
    "lead_followups, estudos_comerciais, propostas, timeline_events. " +
    "Nenhuma escrita, nenhum acesso a clientes/contratos/leads_catalogos/ " +
    "proposta_itens. Mesmo escopo ja declarado em icrmScope.js/ICRM_ESCOPO."
  );
  app.save(record);
  console.log("[245] Conta tecnica 'agente:icrm' criada em agentes_tecnicos.");
}, (app) => {
  try {
    const email = $os.getenv("AGENT_ICRM_TECH_EMAIL") || "agente.icrm@salutis.internal";
    const rec = app.findFirstRecordByFilter("agentes_tecnicos", `email = {:email}`, { email: email });
    return app.delete(rec);
  } catch (e) {
    return;
  }
});
