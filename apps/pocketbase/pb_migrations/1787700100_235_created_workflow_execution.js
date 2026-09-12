/// <reference path="../pb_data/types.d.ts" />
//
// Missao 030 (Operational State Foundation, RT-001). Persiste o CICLO DE
// VIDA de uma execucao de workflow (`isaWorkflowEngine.js::executarWorkflow`)
// — nunca os steps individuais (isso e `workflow_steps`, migration 236).
// Um registro por `workflow_id` (unico), criado no INICIO da execucao
// (status RUNNING) e atualizado no FIM (status terminal: COMPLETED/FAILED/
// PARTIAL/CANCELLED) — ver docs/ai/WORKFLOW-PERSISTENCE.md.
//
// RECOVERY (docs/ai/RUNTIME-RECOVERY.md): um registro que fica preso em
// RUNNING (processo morreu no meio da execucao) e o sinal que a rotina de
// recuperacao de startup usa para decidir re-invocar
// `executarWorkflow(missionId, inputInicial, {workflowId, correlationId})`
// com OS MESMOS ids — o motor em si NAO MUDA (nenhuma alteracao alem do
// necessario, enunciado secao 19): a seguranca de nao re-executar um step
// ja concluido vem inteiramente da chave de idempotencia
// `${workflowId}::${stepId}::${correlationId}` (ja existente desde a
// Missao 021), agora tambem persistivel (`idempotency_keys`, migration
// 237).
//
// SEPARACAO BUSINESS DATA x OPERATIONAL STATE (enunciado secao 2):
// `input_inicial` armazena APENAS o que o workflow precisa para retomar —
// tipicamente REFERENCIAS OPACAS (ids ja autorizados), nunca uma copia de
// registro de negocio completo (mesma disciplina ja aplicada ao `context`
// de `agent_isa_sessoes`, migration 233). Nenhuma regra de negocio, valor
// financeiro ou dado de paciente/contrato e armazenado aqui.
//
// Least privilege: reusa `agente:isa` (migration 231/232) — nenhuma conta
// tecnica nova. Update permitido (unico entre as collections desta missao
// que precisa, pois o MESMO registro e atualizado repetidas vezes ao
// longo da execucao) — nunca delete (historico de execucao preservado).
migrate((app) => {
  const collection = new Collection({
    "id": "pbc_workflow_execution",
    "name": "workflow_execution",
    "type": "base",
    "system": false,
    "listRule": "@request.auth.is_agente_isa = true",
    "viewRule": "@request.auth.is_agente_isa = true",
    "createRule": "@request.auth.is_agente_isa = true",
    "updateRule": "@request.auth.is_agente_isa = true",
    "deleteRule": null,
    "indexes": [
      "CREATE UNIQUE INDEX `idx_we_workflowid` ON `workflow_execution` (`workflow_id`)",
      "CREATE INDEX `idx_we_status` ON `workflow_execution` (`status`)"
    ],
    "fields": [
      { "autogeneratePattern": "[a-z0-9]{15}", "hidden": false, "id": "text_we_id", "max": 15, "min": 15, "name": "id", "pattern": "^[a-z0-9]+$", "presentable": false, "primaryKey": true, "required": true, "system": true, "type": "text" },

      { "hidden": false, "id": "text_we_workflowid", "name": "workflow_id", "type": "text", "required": true, "presentable": true, "system": false, "autogeneratePattern": "", "max": 120, "min": 1, "pattern": "" },
      { "hidden": false, "id": "text_we_missionid", "name": "mission_id", "type": "text", "required": true, "presentable": true, "system": false, "autogeneratePattern": "", "max": 80, "min": 1, "pattern": "" },
      { "hidden": false, "id": "text_we_correlationid", "name": "correlation_id", "type": "text", "required": true, "presentable": true, "system": false, "autogeneratePattern": "", "max": 120, "min": 1, "pattern": "" },
      { "hidden": false, "id": "select_we_status", "name": "status", "type": "select", "required": true, "presentable": true, "system": false, "maxSelect": 1, "values": ["PENDING", "RUNNING", "WAITING", "COMPLETED", "FAILED", "PARTIAL", "CANCELLED"] },
      { "hidden": false, "id": "text_we_businessoutcome", "name": "business_outcome", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 40, "min": 0, "pattern": "" },
      { "hidden": false, "id": "json_we_inputinicial", "name": "input_inicial", "type": "json", "required": false, "presentable": false, "system": false, "maxSize": 4000 },
      { "hidden": false, "id": "text_we_actorid", "name": "actor_id", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 100, "min": 0, "pattern": "" },
      { "hidden": false, "id": "bool_we_cancelsolicitado", "name": "cancelamento_solicitado", "type": "bool", "required": false, "presentable": false, "system": false },
      { "hidden": false, "id": "date_we_startedat", "name": "started_at", "type": "date", "required": true, "presentable": false, "system": false, "max": "", "min": "" },
      { "hidden": false, "id": "date_we_updatedat", "name": "updated_at", "type": "date", "required": true, "presentable": false, "system": false, "max": "", "min": "" },
      { "hidden": false, "id": "date_we_finishedat", "name": "finished_at", "type": "date", "required": false, "presentable": false, "system": false, "max": "", "min": "" },
      { "hidden": false, "id": "json_we_error", "name": "error", "type": "json", "required": false, "presentable": false, "system": false, "maxSize": 2000 },

      { "hidden": false, "id": "autodate_we_c", "name": "created", "type": "autodate", "onCreate": true, "onUpdate": false, "presentable": false, "system": false },
      { "hidden": false, "id": "autodate_we_u", "name": "updated", "type": "autodate", "onCreate": true, "onUpdate": true, "presentable": false, "system": false }
    ]
  });

  app.save(collection);
  console.log("[235] Collection 'workflow_execution' criada (ciclo de vida persistente de workflow, so 'agente:isa').");
}, (app) => {
  try { return app.delete(app.findCollectionByNameOrId("pbc_workflow_execution")); }
  catch (e) { if (e.message && e.message.includes("no rows")) return; throw e; }
});
