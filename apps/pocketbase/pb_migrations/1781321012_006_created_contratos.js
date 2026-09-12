/// <reference path="../pb_data/types.d.ts" />
// FASE 1 — Contrato (enxuto). Âncora do faturamento: um cliente/paciente pode ter
// vários contratos (histórico, encerramento, futuros aditivos). A regra de cobrança
// (config_faturamento) pendura no contrato. NÃO gera faturamento ainda.
migrate((app) => {
  const pacientes = app.findCollectionByNameOrId("pacientes");
  const centros = app.findCollectionByNameOrId("centros_custo");

  const collection = new Collection({
    "createRule": "@request.auth.id != ''",
    "deleteRule": "@request.auth.id != ''",
    "listRule": "@request.auth.id != ''",
    "viewRule": "@request.auth.id != ''",
    "updateRule": "@request.auth.id != ''",
    "name": "contratos",
    "type": "base",
    "system": false,
    "id": "pbc_contratos",
    "indexes": [
      "CREATE INDEX `idx_contratos_pac` ON `contratos` (`paciente_id`)",
      "CREATE INDEX `idx_contratos_status` ON `contratos` (`status`)"
    ],
    "fields": [
      { "autogeneratePattern": "[a-z0-9]{15}", "hidden": false, "id": "text_ct_id", "max": 15, "min": 15, "name": "id", "pattern": "^[a-z0-9]+$", "presentable": false, "primaryKey": true, "required": true, "system": true, "type": "text" },
      { "hidden": false, "id": "rel_ct_pac", "name": "paciente_id", "type": "relation", "required": true, "presentable": false, "system": false, "cascadeDelete": false, "collectionId": pacientes.id, "maxSelect": 1, "minSelect": 0, "displayFields": [] },
      { "hidden": false, "id": "text_ct_cliente", "name": "cliente_pagador", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_ct_numero", "name": "numero", "type": "text", "required": false, "presentable": true, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "date_ct_vini", "name": "vigencia_inicio", "type": "date", "required": false, "presentable": false, "system": false, "max": "", "min": "" },
      { "hidden": false, "id": "date_ct_vfim", "name": "vigencia_fim", "type": "date", "required": false, "presentable": false, "system": false, "max": "", "min": "" },
      { "hidden": false, "id": "select_ct_status", "name": "status", "type": "select", "required": false, "presentable": false, "system": false, "maxSelect": 1, "values": ["ativo", "suspenso", "encerrado"] },
      { "hidden": false, "id": "rel_ct_centro", "name": "centro_custo_id", "type": "relation", "required": false, "presentable": false, "system": false, "cascadeDelete": false, "collectionId": centros.id, "maxSelect": 1, "minSelect": 0, "displayFields": [] },
      { "hidden": false, "id": "text_ct_origem", "name": "origem", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_ct_criadopor", "name": "criado_por", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_ct_obs", "name": "observacoes", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "autodate_ct_c", "name": "created", "type": "autodate", "onCreate": true, "onUpdate": false, "presentable": false, "system": false },
      { "hidden": false, "id": "autodate_ct_u", "name": "updated", "type": "autodate", "onCreate": true, "onUpdate": true, "presentable": false, "system": false }
    ]
  });
  try { return app.save(collection); }
  catch (e) { if (e.message.includes("must be unique")) { console.log("contratos já existe"); return; } throw e; }
}, (app) => {
  try { return app.delete(app.findCollectionByNameOrId("pbc_contratos")); }
  catch (e) { if (e.message.includes("no rows")) return; throw e; }
})
