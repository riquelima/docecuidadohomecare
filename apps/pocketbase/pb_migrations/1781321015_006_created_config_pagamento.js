/// <reference path="../pb_data/types.d.ts" />
// FASE 1 — Regra de PAGAMENTO do profissional (define quando/como paga). O VALOR
// por paciente/turno continua na alocação (profissional_clientes). NÃO gera pagamento.
migrate((app) => {
  const cuidadoras = app.findCollectionByNameOrId("cuidadoras");
  const centros = app.findCollectionByNameOrId("centros_custo");
  const collection = new Collection({
    "createRule": "@request.auth.id != ''",
    "deleteRule": "@request.auth.id != ''",
    "listRule": "@request.auth.id != ''",
    "viewRule": "@request.auth.id != ''",
    "updateRule": "@request.auth.id != ''",
    "name": "config_pagamento",
    "type": "base",
    "system": false,
    "id": "pbc_config_pag",
    "indexes": [ "CREATE INDEX `idx_cfgpag_prof` ON `config_pagamento` (`profissional_id`)" ],
    "fields": [
      { "autogeneratePattern": "[a-z0-9]{15}", "hidden": false, "id": "text_cpg_id", "max": 15, "min": 15, "name": "id", "pattern": "^[a-z0-9]+$", "presentable": false, "primaryKey": true, "required": true, "system": true, "type": "text" },
      { "hidden": false, "id": "rel_cpg_prof", "name": "profissional_id", "type": "relation", "required": true, "presentable": false, "system": false, "cascadeDelete": true, "collectionId": cuidadoras.id, "maxSelect": 1, "minSelect": 0, "displayFields": [] },
      { "hidden": false, "id": "select_cpg_base", "name": "base_calculo", "type": "select", "required": false, "presentable": false, "system": false, "maxSelect": 1, "values": ["valor_fixo", "por_plantao", "por_hora", "por_diaria"] },
      { "hidden": false, "id": "select_cpg_ciclo", "name": "ciclo", "type": "select", "required": false, "presentable": false, "system": false, "maxSelect": 1, "values": ["mensal", "quinzenal", "semanal", "por_plantao", "personalizado"] },
      { "hidden": false, "id": "select_cpg_gatilho", "name": "gatilho_data", "type": "select", "required": false, "presentable": false, "system": false, "maxSelect": 1, "values": ["dia_do_mes", "dia_da_semana", "nesimo_dia_util", "na_realizacao"] },
      { "hidden": false, "id": "num_cpg_diames", "name": "dia_do_mes", "type": "number", "required": false, "presentable": false, "system": false, "max": null, "min": null, "onlyInt": true },
      { "hidden": false, "id": "select_cpg_diasem", "name": "dia_da_semana", "type": "select", "required": false, "presentable": false, "system": false, "maxSelect": 1, "values": ["seg", "ter", "qua", "qui", "sex", "sab", "dom"] },
      { "hidden": false, "id": "num_cpg_diautil", "name": "nesimo_dia_util", "type": "number", "required": false, "presentable": false, "system": false, "max": null, "min": null, "onlyInt": true },
      { "hidden": false, "id": "select_cpg_forma", "name": "forma_calculo", "type": "select", "required": false, "presentable": false, "system": false, "maxSelect": 1, "values": ["valor_fixo", "por_plantao_realizado"] },
      { "hidden": false, "id": "num_cpg_valorfixo", "name": "valor_fixo", "type": "number", "required": false, "presentable": false, "system": false, "max": null, "min": null, "onlyInt": false },
      { "hidden": false, "id": "bool_cpg_feriado", "name": "considera_feriado", "type": "bool", "required": false, "presentable": false, "system": false },
      { "hidden": false, "id": "date_cpg_vini", "name": "vigencia_inicio", "type": "date", "required": false, "presentable": false, "system": false, "max": "", "min": "" },
      { "hidden": false, "id": "date_cpg_vfim", "name": "vigencia_fim", "type": "date", "required": false, "presentable": false, "system": false, "max": "", "min": "" },
      { "hidden": false, "id": "bool_cpg_ativo", "name": "ativo", "type": "bool", "required": false, "presentable": false, "system": false },
      { "hidden": false, "id": "rel_cpg_centro", "name": "centro_custo_id", "type": "relation", "required": false, "presentable": false, "system": false, "cascadeDelete": false, "collectionId": centros.id, "maxSelect": 1, "minSelect": 0, "displayFields": [] },
      { "hidden": false, "id": "text_cpg_origem", "name": "origem", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_cpg_criadopor", "name": "criado_por", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_cpg_obs", "name": "observacoes", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "autodate_cpg_c", "name": "created", "type": "autodate", "onCreate": true, "onUpdate": false, "presentable": false, "system": false },
      { "hidden": false, "id": "autodate_cpg_u", "name": "updated", "type": "autodate", "onCreate": true, "onUpdate": true, "presentable": false, "system": false }
    ]
  });
  try { return app.save(collection); }
  catch (e) { if (e.message.includes("must be unique")) { console.log("config_pagamento já existe"); return; } throw e; }
}, (app) => {
  try { return app.delete(app.findCollectionByNameOrId("pbc_config_pag")); }
  catch (e) { if (e.message.includes("no rows")) return; throw e; }
})
