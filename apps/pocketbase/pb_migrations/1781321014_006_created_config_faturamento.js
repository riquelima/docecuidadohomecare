/// <reference path="../pb_data/types.d.ts" />
// FASE 1 — Regra de faturamento do CLIENTE, ancorada no CONTRATO (não no paciente).
// Versionada por vigência (reajustes/aditivos = nova versão no V2). NÃO gera fatura.
migrate((app) => {
  const contratos = app.findCollectionByNameOrId("contratos");
  const centros = app.findCollectionByNameOrId("centros_custo");
  const collection = new Collection({
    "createRule": "@request.auth.id != ''",
    "deleteRule": "@request.auth.id != ''",
    "listRule": "@request.auth.id != ''",
    "viewRule": "@request.auth.id != ''",
    "updateRule": "@request.auth.id != ''",
    "name": "config_faturamento",
    "type": "base",
    "system": false,
    "id": "pbc_config_fat",
    "indexes": [ "CREATE INDEX `idx_cfgfat_contrato` ON `config_faturamento` (`contrato_id`)" ],
    "fields": [
      { "autogeneratePattern": "[a-z0-9]{15}", "hidden": false, "id": "text_cf_id", "max": 15, "min": 15, "name": "id", "pattern": "^[a-z0-9]+$", "presentable": false, "primaryKey": true, "required": true, "system": true, "type": "text" },
      { "hidden": false, "id": "rel_cf_contrato", "name": "contrato_id", "type": "relation", "required": true, "presentable": false, "system": false, "cascadeDelete": true, "collectionId": contratos.id, "maxSelect": 1, "minSelect": 0, "displayFields": [] },
      { "hidden": false, "id": "select_cf_base", "name": "base_calculo", "type": "select", "required": false, "presentable": false, "system": false, "maxSelect": 1, "values": ["valor_fixo", "por_plantao", "por_hora", "por_diaria", "por_pacote_fechado"] },
      { "hidden": false, "id": "select_cf_ciclo", "name": "ciclo", "type": "select", "required": false, "presentable": false, "system": false, "maxSelect": 1, "values": ["mensal", "quinzenal", "semanal", "por_plantao", "personalizado", "anual"] },
      { "hidden": false, "id": "select_cf_gatilho", "name": "gatilho_data", "type": "select", "required": false, "presentable": false, "system": false, "maxSelect": 1, "values": ["dia_do_mes", "dia_da_semana", "nesimo_dia_util", "fim_ciclo_mais_offset", "na_realizacao"] },
      { "hidden": false, "id": "num_cf_diames", "name": "dia_do_mes", "type": "number", "required": false, "presentable": false, "system": false, "max": null, "min": null, "onlyInt": true },
      { "hidden": false, "id": "select_cf_diasem", "name": "dia_da_semana", "type": "select", "required": false, "presentable": false, "system": false, "maxSelect": 1, "values": ["seg", "ter", "qua", "qui", "sex", "sab", "dom"] },
      { "hidden": false, "id": "num_cf_diautil", "name": "nesimo_dia_util", "type": "number", "required": false, "presentable": false, "system": false, "max": null, "min": null, "onlyInt": true },
      { "hidden": false, "id": "num_cf_diaemissao", "name": "dia_emissao", "type": "number", "required": false, "presentable": false, "system": false, "max": null, "min": null, "onlyInt": true },
      { "hidden": false, "id": "num_cf_diavenc", "name": "dia_vencimento", "type": "number", "required": false, "presentable": false, "system": false, "max": null, "min": null, "onlyInt": true },
      { "hidden": false, "id": "select_cf_compvenc", "name": "competencia_vencimento", "type": "select", "required": false, "presentable": false, "system": false, "maxSelect": 1, "values": ["mesmo_ciclo", "mes_subsequente", "offset_dias", "data_fixa"] },
      { "hidden": false, "id": "select_cf_regime", "name": "regime", "type": "select", "required": false, "presentable": false, "system": false, "maxSelect": 1, "values": ["antecipado", "vencido"] },
      { "hidden": false, "id": "num_cf_valorfixo", "name": "valor_fixo", "type": "number", "required": false, "presentable": false, "system": false, "max": null, "min": null, "onlyInt": false },
      { "hidden": false, "id": "num_cf_entrada", "name": "entrada_percentual", "type": "number", "required": false, "presentable": false, "system": false, "max": null, "min": null, "onlyInt": false },
      { "hidden": false, "id": "bool_cf_prorata", "name": "pro_rata_inicio", "type": "bool", "required": false, "presentable": false, "system": false },
      { "hidden": false, "id": "num_cf_numciclos", "name": "num_ciclos", "type": "number", "required": false, "presentable": false, "system": false, "max": null, "min": null, "onlyInt": true },
      { "hidden": false, "id": "bool_cf_feriado", "name": "considera_feriado", "type": "bool", "required": false, "presentable": false, "system": false },
      { "hidden": false, "id": "date_cf_vini", "name": "vigencia_inicio", "type": "date", "required": false, "presentable": false, "system": false, "max": "", "min": "" },
      { "hidden": false, "id": "date_cf_vfim", "name": "vigencia_fim", "type": "date", "required": false, "presentable": false, "system": false, "max": "", "min": "" },
      { "hidden": false, "id": "bool_cf_ativo", "name": "ativo", "type": "bool", "required": false, "presentable": false, "system": false },
      { "hidden": false, "id": "rel_cf_centro", "name": "centro_custo_id", "type": "relation", "required": false, "presentable": false, "system": false, "cascadeDelete": false, "collectionId": centros.id, "maxSelect": 1, "minSelect": 0, "displayFields": [] },
      { "hidden": false, "id": "text_cf_origem", "name": "origem", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_cf_criadopor", "name": "criado_por", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_cf_obs", "name": "observacoes", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "autodate_cf_c", "name": "created", "type": "autodate", "onCreate": true, "onUpdate": false, "presentable": false, "system": false },
      { "hidden": false, "id": "autodate_cf_u", "name": "updated", "type": "autodate", "onCreate": true, "onUpdate": true, "presentable": false, "system": false }
    ]
  });
  try { return app.save(collection); }
  catch (e) { if (e.message.includes("must be unique")) { console.log("config_faturamento já existe"); return; } throw e; }
}, (app) => {
  try { return app.delete(app.findCollectionByNameOrId("pbc_config_fat")); }
  catch (e) { if (e.message.includes("no rows")) return; throw e; }
})
