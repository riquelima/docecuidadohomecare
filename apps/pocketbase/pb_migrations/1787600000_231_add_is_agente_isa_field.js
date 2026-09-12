/// <reference path="../pb_data/types.d.ts" />
//
// Missao 025 (ISA Conversational Runtime + Session Real). Adiciona o
// campo booleano `is_agente_isa` a collection `agentes_tecnicos` ja
// existente (migration 217, Missao 004) — MESMO padrao ja usado para
// IOPS (`is_agente_iops`, migration 218) e IESC (`is_agente_iesc`,
// migration 222): cada agente de dominio/camada tem seu proprio campo
// booleano dedicado, nunca um campo generico "tipo_agente" — preserva a
// mesma semantica simples de API Rule (`@request.auth.is_agente_isa =
// true`) ja usada e testada.
//
// Por que a ISA passa a ter conta tecnica PROPRIA nesta missao: ate a
// Missao 024, a ISA era pura fundacao em memoria de processo (Agent
// Registry + Policy Layer, `isaFoundation.js`) sem NENHUM acesso a
// PocketBase — "a ISA nao tem escopo de collection proprio" (comentario
// original de `isaFoundation.js`). A Missao 025 pede sessao conversacional
// REAL, persistida ("nunca usar apenas memoria do processo como fonte
// unica de verdade para sessao real") — isso exige uma identidade tecnica
// propria para a ISA gravar/ler SEU PROPRIO bookkeeping de sessao
// (`agent_isa_sessoes`, migration 233), no MESMO padrao de least privilege
// ja usado por IOPS (`agent_fila_analise`)/IESC (`agent_analises_escala`):
// a conta so pode tocar sua PROPRIA collection de bookkeeping, nunca
// nenhuma collection de dominio (pacientes/contratos/propostas/...) —
// ver docs/ai/SESSION-MODEL.md e docs/ai/DECISIONS.md (Missao 025) para a
// analise completa de por que isso NAO viola TD-002/ISA-SPECIFICATION-V2
// §7 (a sessao conversacional nunca guarda nem repete uma ACAO DE
// ESCRITA — a ISA continua LOW/READ-ONLY; o unico "estado" persistido e
// um ponteiro de conversa + referencias de entidade ja autorizadas,
// sempre reautorizadas do zero a cada uso).
migrate((app) => {
  const collection = app.findCollectionByNameOrId("agentes_tecnicos");

  const jaExiste = collection.fields.getByName("is_agente_isa");
  if (jaExiste) {
    console.log("[231] Campo 'is_agente_isa' ja existe, ignorando.");
    return;
  }

  collection.fields.add(new Field({
    "hidden": false,
    "id": "bool_agtec_is_isa",
    "name": "is_agente_isa",
    "type": "bool",
    "required": false,
    "presentable": true,
    "system": false,
  }));
  app.save(collection);
  console.log("[231] Campo 'is_agente_isa' adicionado a 'agentes_tecnicos'.");
}, (app) => {
  try {
    const collection = app.findCollectionByNameOrId("agentes_tecnicos");
    collection.fields.removeByName("is_agente_isa");
    app.save(collection);
  } catch (e) { console.warn("[231:down] " + e.message); }
});
