/// <reference path="../pb_data/types.d.ts" />
//
// Missao 025 (ISA Conversational Runtime + Session Real), enunciado
// secao 1: "Nunca usar apenas memoria do processo como fonte unica de
// verdade para sessao real". Collection de bookkeeping PROPRIA da ISA —
// mesmo padrao de least privilege ja usado por `agent_fila_analise`
// (IOPS, migration 219)/`agent_analises_escala` (IESC, migration 224):
// apenas a conta tecnica `agente:isa` (`is_agente_isa = true`, migration
// 231/232) pode ler/escrever; NENHUM papel humano tem acesso (nem
// list/view) — esta collection nunca e exibida em nenhuma tela de
// aplicacao, e puramente infraestrutura interna da ISA.
//
// Separacao critica (docs/ai/SESSION-MODEL.md, docs/ai/DECISIONS.md
// Missao 025): o campo `context` (json) armazena SOMENTE um array
// LIMITADO (max 5 itens, ver `isaConversationContext.js::MAX_REFERENCIAS`)
// de REFERENCIAS OPACAS `{tipo, id, agentId, turno, resolvidoEm}` — NUNCA
// o conteudo de negocio em si (nunca nome de paciente, nunca texto de
// proposta, nunca a mensagem do usuario). `tipo` e um dos
// `isaEntity.js::ENTIDADES` (ex.: 'PROPOSTA', 'CONTRATO', 'PACIENTE');
// `id` e o identificador tecnico opaco (ex.: 'lead_abc123') JA
// AUTORIZADO por uma chamada de tool anterior NESTA MESMA sessao — nunca
// um dado inventado ou extraido de texto livre do usuario (ver
// `isaConversationContext.js`, secao "SEGURANCA — context poisoning").
// Reusar esse id em um turno futuro NUNCA pula a autorizacao — toda tool
// de dominio (`buscarEAutorizar` em cada `*Agent.js`) reautoriza do zero
// a cada chamada, exatamente como se o id tivesse sido informado
// explicitamente pelo usuario naquele turno.
//
// `id` do proprio registro PocketBase (autogerado, 15 chars) É o
// `sessionId` publico (nenhum campo separado — simplificacao deliberada,
// ver docs/ai/SESSION-MODEL.md).
migrate((app) => {
  const collection = new Collection({
    "id": "pbc_agent_isa_sessoes",
    "name": "agent_isa_sessoes",
    "type": "base",
    "system": false,
    "listRule": "@request.auth.is_agente_isa = true",
    "viewRule": "@request.auth.is_agente_isa = true",
    "createRule": "@request.auth.is_agente_isa = true",
    "updateRule": "@request.auth.is_agente_isa = true",
    "deleteRule": null,
    "indexes": [
      "CREATE INDEX `idx_agtisa_busca_ativa` ON `agent_isa_sessoes` (`channel`, `external_conversation_id`, `actor_id`, `status`)"
    ],
    "fields": [
      { "autogeneratePattern": "[a-z0-9]{15}", "hidden": false, "id": "text_agtisa_id", "max": 15, "min": 15, "name": "id", "pattern": "^[a-z0-9]+$", "presentable": false, "primaryKey": true, "required": true, "system": true, "type": "text" },

      { "hidden": false, "id": "text_agtisa_channel", "name": "channel", "type": "text", "required": true, "presentable": true, "system": false, "autogeneratePattern": "", "max": 40, "min": 1, "pattern": "" },
      { "hidden": false, "id": "text_agtisa_extconv", "name": "external_conversation_id", "type": "text", "required": false, "presentable": true, "system": false, "autogeneratePattern": "", "max": 200, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_agtisa_actortipo", "name": "actor_tipo", "type": "text", "required": false, "presentable": true, "system": false, "autogeneratePattern": "", "max": 40, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_agtisa_actorid", "name": "actor_id", "type": "text", "required": false, "presentable": true, "system": false, "autogeneratePattern": "", "max": 100, "min": 0, "pattern": "" },
      { "hidden": false, "id": "select_agtisa_actorstatus", "name": "actor_status", "type": "select", "required": true, "presentable": false, "system": false, "maxSelect": 1, "values": ["CONFIRMADO", "PENDENTE"] },
      { "hidden": false, "id": "select_agtisa_status", "name": "status", "type": "select", "required": true, "presentable": true, "system": false, "maxSelect": 1, "values": ["ATIVA", "ENCERRADA", "EXPIRADA"] },
      { "hidden": false, "id": "num_agtisa_turncount", "name": "turn_count", "type": "number", "required": false, "presentable": true, "system": false, "max": null, "min": 0, "onlyInt": true },
      { "hidden": false, "id": "date_agtisa_started", "name": "started_at", "type": "date", "required": true, "presentable": false, "system": false, "max": "", "min": "" },
      { "hidden": false, "id": "date_agtisa_lastact", "name": "last_activity_at", "type": "date", "required": true, "presentable": false, "system": false, "max": "", "min": "" },
      { "hidden": false, "id": "json_agtisa_context", "name": "context", "type": "json", "required": false, "presentable": false, "system": false, "maxSize": 4000 },
      { "hidden": false, "id": "text_agtisa_endedreason", "name": "ended_reason", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 200, "min": 0, "pattern": "" },

      { "hidden": false, "id": "autodate_agtisa_c", "name": "created", "type": "autodate", "onCreate": true, "onUpdate": false, "presentable": false, "system": false },
      { "hidden": false, "id": "autodate_agtisa_u", "name": "updated", "type": "autodate", "onCreate": true, "onUpdate": true, "presentable": false, "system": false }
    ]
  });

  app.save(collection);
  console.log("[233] Collection 'agent_isa_sessoes' criada (least-privilege, so 'agente:isa').");
}, (app) => {
  try { return app.delete(app.findCollectionByNameOrId("pbc_agent_isa_sessoes")); }
  catch (e) { if (e.message && e.message.includes("no rows")) return; throw e; }
});
