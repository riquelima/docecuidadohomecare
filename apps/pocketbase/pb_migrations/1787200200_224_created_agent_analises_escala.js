/// <reference path="../pb_data/types.d.ts" />
//
// Missao 006 - registro de auditoria estruturada das analises do IESC
// (docs/ai/IESC-SPECIFICATION.md, GATE 4). Write-once por desenho, mesma
// disciplina de `agent_decisoes_cobertura` (migration 220):
// `updateRule`/`deleteRule` = null (nem o proprio agente pode alterar ou
// apagar uma analise ja registrada). `status` fixo em 'analisado_shadow'
// nesta fase - IESC nunca executa nem altera a operacao real.
//
// Indice UNICO em (paciente_id, data_referencia) - mesma funcao do indice
// unico de `event_id` em `agent_fila_analise` (migration 219): impede uma
// segunda analise para o mesmo paciente/dia mesmo que o chamador tente
// duas vezes (defesa em profundidade complementar a checagem de
// idempotencia do lado do consumidor em `iescAgent.js`).
//
// Minimizacao de dado (LGPD, AGENT-SECURITY-GOVERNANCE.md e4): guarda
// apenas IDs e classificacoes de turno, nunca dado clinico.
migrate((app) => {
  const collection = new Collection({
    "id": "pbc_agent_analises_escala",
    "name": "agent_analises_escala",
    "type": "base",
    "system": false,
    "listRule": "@request.auth.is_agente_iesc = true",
    "viewRule": "@request.auth.is_agente_iesc = true",
    "createRule": "@request.auth.is_agente_iesc = true",
    "updateRule": null,
    "deleteRule": null,
    "indexes": [
      "CREATE UNIQUE INDEX `idx_agtanalise_pac_data` ON `agent_analises_escala` (`paciente_id`, `data_referencia`)",
      "CREATE INDEX `idx_agtanalise_correlation` ON `agent_analises_escala` (`correlation_id`)"
    ],
    "fields": [
      { "autogeneratePattern": "[a-z0-9]{15}", "hidden": false, "id": "text_agtanl_id", "max": 15, "min": 15, "name": "id", "pattern": "^[a-z0-9]+$", "presentable": false, "primaryKey": true, "required": true, "system": true, "type": "text" },

      { "hidden": false, "id": "text_agtanl_paciente", "name": "paciente_id", "type": "text", "required": true, "presentable": true, "system": false, "autogeneratePattern": "", "max": 30, "min": 1, "pattern": "" },
      { "hidden": false, "id": "text_agtanl_data", "name": "data_referencia", "type": "text", "required": true, "presentable": true, "system": false, "autogeneratePattern": "", "max": 20, "min": 1, "pattern": "" },
      { "hidden": false, "id": "json_agtanl_achados", "name": "achados", "type": "json", "required": false, "presentable": false, "system": false, "maxSize": 50000 },
      { "hidden": false, "id": "text_agtanl_status", "name": "status", "type": "text", "required": true, "presentable": false, "system": false, "autogeneratePattern": "", "max": 30, "min": 1, "pattern": "" },
      { "hidden": false, "id": "text_agtanl_actorid", "name": "actor_id", "type": "text", "required": true, "presentable": false, "system": false, "autogeneratePattern": "", "max": 100, "min": 1, "pattern": "" },
      { "hidden": false, "id": "text_agtanl_corrid", "name": "correlation_id", "type": "text", "required": true, "presentable": false, "system": false, "autogeneratePattern": "", "max": 100, "min": 1, "pattern": "" },

      { "hidden": false, "id": "autodate_agtanl_c", "name": "created", "type": "autodate", "onCreate": true, "onUpdate": false, "presentable": false, "system": false }
    ]
  });

  app.save(collection);
  console.log("[224] Collection 'agent_analises_escala' criada (write-once).");
}, (app) => {
  try { return app.delete(app.findCollectionByNameOrId("pbc_agent_analises_escala")); }
  catch (e) { if (e.message && e.message.includes("no rows")) return; throw e; }
});
