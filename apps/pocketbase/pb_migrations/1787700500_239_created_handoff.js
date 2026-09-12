/// <reference path="../pb_data/types.d.ts" />
//
// Missao 030 (Operational State Foundation, enunciado secao 9). Espelho
// persistente OPT-IN de `isa/channel/whatsapp/iwaHandoff.js` (Missao 014,
// alerta real adicionado na Missao 029/RT-002) — o Map em memoria
// PERMANECE a fonte de verdade sincrona dentro do processo (zero
// regressao nos testes existentes); esta collection e escrita via um
// hook fire-and-forget (`iwaHandoff.js::definirMirrorPersistente`) quando
// configurado, para que o fluxo AGENT -> HANDOFF -> ALERT -> HUMAN ->
// DECISION/RESOLUTION sobreviva a um restart do processo.
//
// MAPEAMENTO DE STATUS (docs/ai/HANDOFF-PERSISTENCE.md tem a analise
// completa): o enunciado desta missao sugere PENDING/ALERTED/
// ACKNOWLEDGED/RESOLVED/CANCELLED; o modelo REAL ja existente e mais rico
// (`estado_conversa`: ABERTO/EM_ATENDIMENTO/RESOLVIDO/RETORNADO_AO_AGENTE,
// Missao 014 — mais `alerta_status`: NAO_CONFIGURADO/ENVIADO/FALHA,
// Missao 029). Esta collection espelha o modelo REAL (nunca inventa um
// enum paralelo) — `estado_conversa` + `alerta_status` juntos cobrem
// exatamente a mesma informacao que o enunciado pede, projetada
// explicitamente na documentacao.
//
// Least privilege: reusa `agente:isa` (migration 231/232) — o canal
// WhatsApp (`isa/channel/whatsapp/`) e sub-agente de ISA (IWA), mesma
// arvore de infraestrutura.
migrate((app) => {
  const collection = new Collection({
    "id": "pbc_handoff",
    "name": "handoff",
    "type": "base",
    "system": false,
    "listRule": "@request.auth.is_agente_isa = true",
    "viewRule": "@request.auth.is_agente_isa = true",
    "createRule": "@request.auth.is_agente_isa = true",
    "updateRule": "@request.auth.is_agente_isa = true",
    "deleteRule": null,
    "indexes": [
      "CREATE UNIQUE INDEX `idx_ho_handoffid` ON `handoff` (`handoff_id`)",
      "CREATE INDEX `idx_ho_estado` ON `handoff` (`estado_conversa`)"
    ],
    "fields": [
      { "autogeneratePattern": "[a-z0-9]{15}", "hidden": false, "id": "text_ho_id", "max": 15, "min": 15, "name": "id", "pattern": "^[a-z0-9]+$", "presentable": false, "primaryKey": true, "required": true, "system": true, "type": "text" },

      { "hidden": false, "id": "text_ho_handoffid", "name": "handoff_id", "type": "text", "required": true, "presentable": true, "system": false, "autogeneratePattern": "", "max": 150, "min": 1, "pattern": "" },
      { "hidden": false, "id": "text_ho_correlationid", "name": "correlation_id", "type": "text", "required": true, "presentable": true, "system": false, "autogeneratePattern": "", "max": 120, "min": 1, "pattern": "" },
      { "hidden": false, "id": "text_ho_agentid", "name": "agent_id", "type": "text", "required": false, "presentable": true, "system": false, "autogeneratePattern": "", "max": 60, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_ho_motivo", "name": "motivo", "type": "text", "required": true, "presentable": false, "system": false, "autogeneratePattern": "", "max": 300, "min": 1, "pattern": "" },
      { "hidden": false, "id": "select_ho_prioridade", "name": "prioridade", "type": "select", "required": true, "presentable": true, "system": false, "maxSelect": 1, "values": ["BAIXA", "MEDIA", "ALTA", "CRITICA"] },
      { "hidden": false, "id": "select_ho_estadoconversa", "name": "estado_conversa", "type": "select", "required": true, "presentable": true, "system": false, "maxSelect": 1, "values": ["ABERTO", "EM_ATENDIMENTO", "RESOLVIDO", "RETORNADO_AO_AGENTE"] },
      { "hidden": false, "id": "text_ho_agenteresponsavel", "name": "agente_responsavel", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 100, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_ho_resolucao", "name": "resolucao", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 500, "min": 0, "pattern": "" },
      { "hidden": false, "id": "select_ho_alertastatus", "name": "alerta_status", "type": "select", "required": false, "presentable": true, "system": false, "maxSelect": 1, "values": ["NAO_CONFIGURADO", "ENVIADO", "FALHA"] },
      { "hidden": false, "id": "text_ho_alertadetalhe", "name": "alerta_detalhe", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 300, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_ho_canal", "name": "canal", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 40, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_ho_waid", "name": "wa_id", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 100, "min": 0, "pattern": "" },
      { "hidden": false, "id": "date_ho_criadoem", "name": "criado_em", "type": "date", "required": true, "presentable": false, "system": false, "max": "", "min": "" },
      { "hidden": false, "id": "date_ho_atualizadoem", "name": "atualizado_em", "type": "date", "required": true, "presentable": false, "system": false, "max": "", "min": "" },

      { "hidden": false, "id": "autodate_ho_c", "name": "created", "type": "autodate", "onCreate": true, "onUpdate": false, "presentable": false, "system": false },
      { "hidden": false, "id": "autodate_ho_u", "name": "updated", "type": "autodate", "onCreate": true, "onUpdate": true, "presentable": false, "system": false }
    ]
  });

  app.save(collection);
  console.log("[239] Collection 'handoff' criada (espelho persistente opt-in, so 'agente:isa').");
}, (app) => {
  try { return app.delete(app.findCollectionByNameOrId("pbc_handoff")); }
  catch (e) { if (e.message && e.message.includes("no rows")) return; throw e; }
});
