/// <reference path="../pb_data/types.d.ts" />
//
// Missao 006 - GATE 2. Cria a UNICA conta tecnica do agente IESC (shadow)
// em `agentes_tecnicos` (migration 217/222) - mesmo padrao exato de
// `1787100100_218_seed_agente_tecnico_iops.js`. Senha lida de variavel de
// ambiente via $os.getenv - NUNCA um segredo hardcoded. Falha alto (throw)
// se a variavel nao estiver definida.
//
// `is_agente_iesc=true` e `ativo=true` sao os campos referenciados pelas
// rules adicionadas na migration 225 (`@request.auth.is_agente_iesc = true`).
migrate((app) => {
  const email = $os.getenv("AGENT_IESC_TECH_EMAIL") || "agente.iesc@salutis.internal";
  const password = $os.getenv("AGENT_IESC_TECH_PASSWORD");
  if (!password) {
    throw new Error("[223] AGENT_IESC_TECH_PASSWORD nao definida - migration abortada (nunca cria conta tecnica com senha vazia/default).");
  }

  const collection = app.findCollectionByNameOrId("agentes_tecnicos");

  try {
    app.findFirstRecordByFilter("agentes_tecnicos", `email = {:email}`, { email: email });
    console.log("[223] Conta tecnica IESC ja existe (idempotente) - nenhuma alteracao.");
    return;
  } catch (e) {
    // nao encontrada - segue para criacao
  }

  const record = new Record(collection);
  record.set("email", email);
  record.set("password", password);
  record.set("verified", true);
  record.set("emailVisibility", false);
  record.set("nome_agente", "agente:iesc");
  record.set("is_agente_iesc", true);
  record.set("ativo", true);
  record.set("escopo_descricao",
    "IESC shadow (Missao 006) - leitura: atendimentos, pacientes, cuidadoras, " +
    "profissional_clientes, turnos, tipos_atendimento, tipos_escala, regras_escala. " +
    "Escrita: apenas agent_analises_escala (insert), timeline_events (insert). " +
    "Nunca escreve em agent_fila_analise/agent_decisoes_cobertura (exclusivas do IOPS) " +
    "nem em collections financeiras/contratuais/de mensageria."
  );
  app.save(record);
  console.log("[223] Conta tecnica 'agente:iesc' criada em agentes_tecnicos.");
}, (app) => {
  try {
    const email = $os.getenv("AGENT_IESC_TECH_EMAIL") || "agente.iesc@salutis.internal";
    const rec = app.findFirstRecordByFilter("agentes_tecnicos", `email = {:email}`, { email: email });
    return app.delete(rec);
  } catch (e) {
    return;
  }
});
