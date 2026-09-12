/// <reference path="../pb_data/types.d.ts" />
//
// Missao 004 - GATE 2. Cria a UNICA conta tecnica do piloto IOPS shadow em
// `agentes_tecnicos` (migration 217). Senha lida de variavel de ambiente
// via $os.getenv (mesmo idioma ja usado pelo proprio bootstrap do
// PocketBase em `1764579159_create_superuser.js` para o superuser) -
// NUNCA um segredo hardcoded no codigo-fonte. Falha alto (throw) se a
// variavel nao estiver definida, em vez de criar a conta com senha vazia
// ou previsivel.
//
// `is_agente_iops=true` e `ativo=true` sao os campos referenciados pelas
// rules adicionadas na migration 220 (`@request.auth.is_agente_iops = true`).
// Escopo documentado (informativo - o escopo REAL e imposto pelas rules e
// pelo Tool Registry do Agent Runtime, nunca por este texto).
migrate((app) => {
  const email = $os.getenv("AGENT_IOPS_TECH_EMAIL") || "agente.iops@salutis.internal";
  const password = $os.getenv("AGENT_IOPS_TECH_PASSWORD");
  if (!password) {
    throw new Error("[218] AGENT_IOPS_TECH_PASSWORD nao definida - migration abortada (nunca cria conta tecnica com senha vazia/default).");
  }

  const collection = app.findCollectionByNameOrId("agentes_tecnicos");

  try {
    app.findFirstRecordByFilter("agentes_tecnicos", `email = {:email}`, { email: email });
    console.log("[218] Conta tecnica IOPS ja existe (idempotente) - nenhuma alteracao.");
    return;
  } catch (e) {
    // nao encontrada - segue para criacao
  }

  const record = new Record(collection);
  record.set("email", email);
  record.set("password", password);
  record.set("verified", true);
  record.set("emailVisibility", false);
  record.set("nome_agente", "agente:iops");
  record.set("is_agente_iops", true);
  record.set("ativo", true);
  record.set("escopo_descricao",
    "IOPS shadow (Missao 004) - leitura: atendimentos, pacientes, cuidadoras, " +
    "profissional_clientes, turnos, tipos_atendimento, tipos_escala, regras_escala. " +
    "Escrita: apenas agent_fila_analise (insert/update de status), " +
    "agent_decisoes_cobertura (insert), timeline_events (insert). " +
    "Nenhum acesso a collections financeiras, contratuais ou de escrita operacional."
  );
  app.save(record);
  console.log("[218] Conta tecnica 'agente:iops' criada em agentes_tecnicos.");
}, (app) => {
  try {
    const email = $os.getenv("AGENT_IOPS_TECH_EMAIL") || "agente.iops@salutis.internal";
    const rec = app.findFirstRecordByFilter("agentes_tecnicos", `email = {:email}`, { email: email });
    return app.delete(rec);
  } catch (e) {
    return;
  }
});
