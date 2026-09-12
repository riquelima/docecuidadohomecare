/// <reference path="../pb_data/types.d.ts" />
//
// Missao 004 - registro de auditoria estruturada das recomendacoes do IOPS
// (docs/ai/IOPS-SHADOW-DESIGN.md e3, GATE 4). Write-once por desenho:
// `updateRule`/`deleteRule` = null (nem o proprio agente pode alterar ou
// apagar uma decisao ja registrada) - mesma disciplina de imutabilidade ja
// aplicada a `timeline_events` (migration 176/212). `status` fixo em
// 'sugerido_shadow' nesta fase - nunca 'aplicado'/'confirmado' (o agente
// nunca executa a substituicao).
//
// Minimizacao de dado (LGPD, AGENT-SECURITY-GOVERNANCE.md e4): guarda
// APENAS o ID do atendimento/paciente/profissional, nunca dado clinico -
// a explicacao textual (`ce.explicar`) descreve disponibilidade/
// compatibilidade/custo, nao prontuario.
migrate((app) => {
  const collection = new Collection({
    "id": "pbc_agent_decisoes_cobertura",
    "name": "agent_decisoes_cobertura",
    "type": "base",
    "system": false,
    "listRule": "@request.auth.is_agente_iops = true",
    "viewRule": "@request.auth.is_agente_iops = true",
    "createRule": "@request.auth.is_agente_iops = true",
    "updateRule": null,
    "deleteRule": null,
    "indexes": [
      "CREATE INDEX `idx_agtdec_atendimento` ON `agent_decisoes_cobertura` (`atendimento_id`)",
      "CREATE INDEX `idx_agtdec_correlation` ON `agent_decisoes_cobertura` (`correlation_id`)"
    ],
    "fields": [
      { "autogeneratePattern": "[a-z0-9]{15}", "hidden": false, "id": "text_agtdec_id", "max": 15, "min": 15, "name": "id", "pattern": "^[a-z0-9]+$", "presentable": false, "primaryKey": true, "required": true, "system": true, "type": "text" },

      { "hidden": false, "id": "text_agtdec_atend", "name": "atendimento_id", "type": "text", "required": true, "presentable": true, "system": false, "autogeneratePattern": "", "max": 30, "min": 1, "pattern": "" },
      { "hidden": false, "id": "select_agtdec_turno", "name": "turno", "type": "select", "required": true, "presentable": true, "system": false, "maxSelect": 1, "values": ["diurno", "noturno"] },
      { "hidden": false, "id": "text_agtdec_data", "name": "data_referencia", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 20, "min": 0, "pattern": "" },

      { "hidden": false, "id": "select_agtdec_resultado", "name": "resultado", "type": "select", "required": true, "presentable": true, "system": false, "maxSelect": 1, "values": ["sugerido_shadow", "sem_candidato", "sem_lacuna", "erro_engine"] },
      { "hidden": false, "id": "text_agtdec_melhorid", "name": "melhor_candidato_id", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 30, "min": 0, "pattern": "" },
      { "hidden": false, "id": "num_agtdec_score", "name": "melhor_candidato_score", "type": "number", "required": false, "presentable": false, "system": false, "max": 100, "min": 0, "onlyInt": false },
      { "hidden": false, "id": "select_agtdec_nivel", "name": "melhor_candidato_nivel", "type": "select", "required": false, "presentable": true, "system": false, "maxSelect": 1, "values": ["excelente", "bom", "adequado", "baixo", "inadequado"] },
      { "hidden": false, "id": "json_agtdec_ranking", "name": "candidatos_ranking", "type": "json", "required": false, "presentable": false, "system": false, "maxSize": 50000 },
      { "hidden": false, "id": "text_agtdec_explicacao", "name": "explicacao", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 4000, "min": 0, "pattern": "" },

      { "hidden": false, "id": "text_agtdec_status", "name": "status", "type": "text", "required": true, "presentable": false, "system": false, "autogeneratePattern": "", "max": 30, "min": 1, "pattern": "" },
      { "hidden": false, "id": "text_agtdec_actorid", "name": "actor_id", "type": "text", "required": true, "presentable": false, "system": false, "autogeneratePattern": "", "max": 100, "min": 1, "pattern": "" },
      { "hidden": false, "id": "text_agtdec_corrid", "name": "correlation_id", "type": "text", "required": true, "presentable": false, "system": false, "autogeneratePattern": "", "max": 100, "min": 1, "pattern": "" },

      { "hidden": false, "id": "autodate_agtdec_c", "name": "created", "type": "autodate", "onCreate": true, "onUpdate": false, "presentable": false, "system": false }
    ]
  });

  app.save(collection);
  console.log("[220] Collection 'agent_decisoes_cobertura' criada (write-once).");
}, (app) => {
  try { return app.delete(app.findCollectionByNameOrId("pbc_agent_decisoes_cobertura")); }
  catch (e) { if (e.message && e.message.includes("no rows")) return; throw e; }
});
