/// <reference path="../pb_data/types.d.ts" />
// EPIC-CRM-002 — Consolidação do Fluxo Comercial Oficial.
// Cria a collection `estudos_comerciais_simulacoes` — cenários de atendimento
// com pricing calculado. Substitui o campo JSON `simulacoes` do EC.
// Cada cenário é um registro auditável com status próprio.
// Ver docs/crm/anexos/DOMAIN_MODEL_CRM.md §"Simulações".
migrate((app) => {
  const estudos = app.findCollectionByNameOrId("estudos_comerciais");

  const collection = new Collection({
    "createRule": "@request.auth.id != ''",
    "deleteRule": "@request.auth.id != '' && @request.auth.role = 'admin'",
    "listRule": "@request.auth.id != ''",
    "viewRule": "@request.auth.id != ''",
    "updateRule": "@request.auth.id != ''",
    "name": "estudos_comerciais_simulacoes",
    "type": "base",
    "system": false,
    "id": "pbc_ec_simul",
    "indexes": [
      "CREATE INDEX `idx_ecsim_estudo` ON `estudos_comerciais_simulacoes` (`estudo_comercial_id`)",
      "CREATE INDEX `idx_ecsim_status` ON `estudos_comerciais_simulacoes` (`status`)"
    ],
    "fields": [
      { "autogeneratePattern": "[a-z0-9]{15}", "hidden": false, "id": "text_ecsim_id", "max": 15, "min": 15, "name": "id", "pattern": "^[a-z0-9]+$", "presentable": false, "primaryKey": true, "required": true, "system": true, "type": "text" },
      { "hidden": false, "id": "rel_ecsim_estudo", "name": "estudo_comercial_id", "type": "relation", "required": true, "presentable": false, "system": false, "cascadeDelete": true, "collectionId": estudos.id, "maxSelect": 1, "minSelect": 0, "displayFields": [] },
      { "hidden": false, "id": "num_ecsim_indice", "name": "indice", "type": "number", "required": false, "presentable": false, "system": false, "max": null, "min": 0, "onlyInt": true },
      { "hidden": false, "id": "text_ecsim_titulo", "name": "titulo", "type": "text", "required": true, "presentable": true, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_ecsim_tipo_atend", "name": "tipo_atendimento", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "select_ecsim_tipo_precif", "name": "tipo_precificacao", "type": "select", "required": false, "presentable": false, "system": false, "maxSelect": 1, "values": ["doze_horas_diario", "vinte_quatro_horas", "segunda_a_sexta", "segunda_a_sabado", "finais_de_semana", "dias_personalizados", "quantidade_personalizada"] },
      { "hidden": false, "id": "num_ecsim_valor_plantao", "name": "valor_plantao", "type": "number", "required": false, "presentable": false, "system": false, "max": null, "min": 0, "onlyInt": false },
      { "hidden": false, "id": "select_ecsim_periodicidade", "name": "periodicidade", "type": "select", "required": false, "presentable": false, "system": false, "maxSelect": 1, "values": ["mensal", "quinzenal", "semanal"] },
      { "hidden": false, "id": "json_ecsim_dias_sel", "name": "dias_selecionados", "type": "json", "required": false, "presentable": false, "system": false, "maxSize": 2000000 },
      { "hidden": false, "id": "num_ecsim_qtd_pers", "name": "quantidade_personalizada", "type": "number", "required": false, "presentable": false, "system": false, "max": null, "min": 0, "onlyInt": false },
      { "hidden": false, "id": "date_ecsim_inicio", "name": "data_inicio_periodo", "type": "date", "required": false, "presentable": false, "system": false, "max": "", "min": "" },
      { "hidden": false, "id": "date_ecsim_fim", "name": "data_fim_periodo", "type": "date", "required": false, "presentable": false, "system": false, "max": "", "min": "" },
      { "hidden": false, "id": "json_ecsim_resultado", "name": "resultado_pricing", "type": "json", "required": false, "presentable": false, "system": false, "maxSize": 2000000 },
      { "hidden": false, "id": "json_ecsim_memoria", "name": "memoria_calculo", "type": "json", "required": false, "presentable": false, "system": false, "maxSize": 2000000 },
      { "hidden": false, "id": "select_ecsim_status", "name": "status", "type": "select", "required": false, "presentable": false, "system": false, "maxSelect": 1, "values": ["rascunho", "calculado", "aprovado", "descartado"] },
      { "hidden": false, "id": "text_ecsim_aprovado_por", "name": "aprovado_por", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "date_ecsim_aprovado_em", "name": "aprovado_em", "type": "date", "required": false, "presentable": false, "system": false, "max": "", "min": "" },
      { "hidden": false, "id": "text_ecsim_obs", "name": "observacoes", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_ecsim_criado_por", "name": "criado_por", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "autodate_ecsim_c", "name": "created", "type": "autodate", "onCreate": true, "onUpdate": false, "presentable": false, "system": false },
      { "hidden": false, "id": "autodate_ecsim_u", "name": "updated", "type": "autodate", "onCreate": true, "onUpdate": true, "presentable": false, "system": false }
    ]
  });
  try { return app.save(collection); }
  catch (e) { if (e.message.includes("must be unique")) { console.log("[041] estudos_comerciais_simulacoes já existe"); return; } throw e; }
}, (app) => {
  try { return app.delete(app.findCollectionByNameOrId("pbc_ec_simul")); }
  catch (e) { if (e.message.includes("no rows")) return; throw e; }
});
