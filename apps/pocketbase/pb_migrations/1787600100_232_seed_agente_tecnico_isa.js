/// <reference path="../pb_data/types.d.ts" />
//
// Missao 025 (ISA Conversational Runtime + Session Real). Cria a conta
// tecnica `agente:isa` em `agentes_tecnicos` — mesmo padrao exato de
// `1787100100_218_seed_agente_tecnico_iops.js`/
// `1787200100_223_seed_agente_tecnico_iesc.js`: senha lida de variavel de
// ambiente via $os.getenv, NUNCA hardcoded; falha alto se ausente.
// `papel_rbac`/`agent_id` (campos ja existentes desde a migration 226) sao
// preenchidos diretamente na criacao (nao precisam de backfill separado,
// ao contrario de IOPS/IESC, que existiam antes da migration 226).
migrate((app) => {
  const email = $os.getenv("AGENT_ISA_TECH_EMAIL") || "agente.isa@salutis.internal";
  const password = $os.getenv("AGENT_ISA_TECH_PASSWORD");
  if (!password) {
    throw new Error("[232] AGENT_ISA_TECH_PASSWORD nao definida - migration abortada (nunca cria conta tecnica com senha vazia/default).");
  }

  const collection = app.findCollectionByNameOrId("agentes_tecnicos");

  try {
    app.findFirstRecordByFilter("agentes_tecnicos", `email = {:email}`, { email: email });
    console.log("[232] Conta tecnica ISA ja existe (idempotente) - nenhuma alteracao.");
    return;
  } catch (e) {
    // nao encontrada - segue para criacao
  }

  const record = new Record(collection);
  record.set("email", email);
  record.set("password", password);
  record.set("verified", true);
  record.set("emailVisibility", false);
  record.set("nome_agente", "agente:isa");
  record.set("is_agente_isa", true);
  record.set("ativo", true);
  record.set("papel_rbac", "agente_sistema");
  record.set("agent_id", "ISA");
  record.set("escopo_descricao",
    "ISA Conversational Runtime (Missao 025) - leitura/escrita EXCLUSIVA da " +
    "propria collection de bookkeeping 'agent_isa_sessoes' (sessao/turno/ " +
    "referencias de entidade opacas). Nenhum acesso a collections de dominio " +
    "(pacientes/contratos/propostas/leads/...) - a ISA nunca le/escreve dado " +
    "de negocio diretamente, apenas roteia para os agentes de dominio, que " +
    "usam suas PROPRIAS contas tecnicas (IOPS/IESC/...)."
  );
  app.save(record);
  console.log("[232] Conta tecnica 'agente:isa' criada em agentes_tecnicos.");
}, (app) => {
  try {
    const email = $os.getenv("AGENT_ISA_TECH_EMAIL") || "agente.isa@salutis.internal";
    const rec = app.findFirstRecordByFilter("agentes_tecnicos", `email = {:email}`, { email: email });
    return app.delete(rec);
  } catch (e) {
    return;
  }
});
