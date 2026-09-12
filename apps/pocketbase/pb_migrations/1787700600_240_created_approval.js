/// <reference path="../pb_data/types.d.ts" />
//
// Missao 030 (Operational State Foundation, enunciado secao 10). Espelho
// persistente OPT-IN de `agent-os-core/approvalLayer.js` (Missao 007) — o
// Map em memoria PERMANECE a fonte de verdade sincrona (zero regressao);
// esta collection e escrita via um hook fire-and-forget
// (`approvalLayer.js::definirMirrorPersistente`) quando configurado.
//
// GARANTIA PRESERVADA (enunciado secao 10 — "approval nunca cria
// autorizacao por si so"): esta collection e PURAMENTE INFORMATIVA — nada
// le desta collection para AUTORIZAR uma acao; `policyLayer.js` continua
// sendo o UNICO ponto de decisao de autonomia, exatamente como antes.
// Persistir uma aprovacao aqui nao muda em nada o que
// `autorizarExecucaoAutomatica` decide.
//
// LGPD: `dados_relevantes` (json) espelha o mesmo campo ja aceito em
// memoria desde a Missao 007 — os CHAMADORES de `solicitarAprovacao` sao
// responsaveis por nunca colocar PII bruta ali (mesma disciplina ja
// implicita no design original); o tamanho maximo (`maxSize`) e um limite
// defensivo adicional, nao uma mudanca de contrato.
//
// Least privilege: reusa `agente:isa` (migration 231/232) — o Human-in-
// -the-loop de aprovacao e infraestrutura do mesmo nivel de orquestracao.
migrate((app) => {
  const collection = new Collection({
    "id": "pbc_approval",
    "name": "approval",
    "type": "base",
    "system": false,
    "listRule": "@request.auth.is_agente_isa = true",
    "viewRule": "@request.auth.is_agente_isa = true",
    "createRule": "@request.auth.is_agente_isa = true",
    "updateRule": "@request.auth.is_agente_isa = true",
    "deleteRule": null,
    "indexes": [
      "CREATE UNIQUE INDEX `idx_ap_approvalid` ON `approval` (`approval_id`)",
      "CREATE INDEX `idx_ap_status` ON `approval` (`status`)"
    ],
    "fields": [
      { "autogeneratePattern": "[a-z0-9]{15}", "hidden": false, "id": "text_ap_id", "max": 15, "min": 15, "name": "id", "pattern": "^[a-z0-9]+$", "presentable": false, "primaryKey": true, "required": true, "system": true, "type": "text" },

      { "hidden": false, "id": "text_ap_approvalid", "name": "approval_id", "type": "text", "required": true, "presentable": true, "system": false, "autogeneratePattern": "", "max": 150, "min": 1, "pattern": "" },
      { "hidden": false, "id": "text_ap_agentid", "name": "agent_id", "type": "text", "required": true, "presentable": true, "system": false, "autogeneratePattern": "", "max": 60, "min": 1, "pattern": "" },
      { "hidden": false, "id": "text_ap_acao", "name": "acao", "type": "text", "required": true, "presentable": false, "system": false, "autogeneratePattern": "", "max": 120, "min": 1, "pattern": "" },
      { "hidden": false, "id": "text_ap_motivo", "name": "motivo", "type": "text", "required": true, "presentable": false, "system": false, "autogeneratePattern": "", "max": 300, "min": 1, "pattern": "" },
      { "hidden": false, "id": "json_ap_dadosrelevantes", "name": "dados_relevantes", "type": "json", "required": false, "presentable": false, "system": false, "maxSize": 2000 },
      { "hidden": false, "id": "select_ap_risco", "name": "risco", "type": "select", "required": true, "presentable": true, "system": false, "maxSelect": 1, "values": ["HIGH", "CRITICAL"] },
      { "hidden": false, "id": "text_ap_correlationid", "name": "correlation_id", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 120, "min": 0, "pattern": "" },
      { "hidden": false, "id": "select_ap_status", "name": "status", "type": "select", "required": true, "presentable": true, "system": false, "maxSelect": 1, "values": ["PENDENTE", "APROVADO", "REJEITADO", "EXPIRADO"] },
      { "hidden": false, "id": "text_ap_aprovadorid", "name": "aprovador_id", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 100, "min": 0, "pattern": "" },
      { "hidden": false, "id": "date_ap_decisaoem", "name": "decisao_em", "type": "date", "required": false, "presentable": false, "system": false, "max": "", "min": "" },
      { "hidden": false, "id": "date_ap_criadoem", "name": "criado_em", "type": "date", "required": true, "presentable": false, "system": false, "max": "", "min": "" },
      { "hidden": false, "id": "date_ap_expiraem", "name": "expira_em", "type": "date", "required": true, "presentable": false, "system": false, "max": "", "min": "" },

      { "hidden": false, "id": "autodate_ap_c", "name": "created", "type": "autodate", "onCreate": true, "onUpdate": false, "presentable": false, "system": false },
      { "hidden": false, "id": "autodate_ap_u", "name": "updated", "type": "autodate", "onCreate": true, "onUpdate": true, "presentable": false, "system": false }
    ]
  });

  app.save(collection);
  console.log("[240] Collection 'approval' criada (espelho persistente opt-in, so 'agente:isa').");
}, (app) => {
  try { return app.delete(app.findCollectionByNameOrId("pbc_approval")); }
  catch (e) { if (e.message && e.message.includes("no rows")) return; throw e; }
});
