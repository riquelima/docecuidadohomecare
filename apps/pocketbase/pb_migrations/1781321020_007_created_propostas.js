/// <reference path="../pb_data/types.d.ts" />
// MÓDULO PROPOSTAS/ORÇAMENTOS — V1.
// Fluxo comercial: Lead → Proposta → Negociação → Aprovação → Contrato → Paciente.
// V1 cria apenas a estrutura; conversão em contrato/paciente NÃO é implementada
// (campos paciente_id/contrato_id ficam preparados para a evolução).
migrate((app) => {
  const pacientes = app.findCollectionByNameOrId("pacientes");
  let contratosId = null;
  try { contratosId = app.findCollectionByNameOrId("contratos").id; } catch (e) { contratosId = null; }

  const fields = [
    { "autogeneratePattern": "[a-z0-9]{15}", "hidden": false, "id": "text_pr_id", "max": 15, "min": 15, "name": "id", "pattern": "^[a-z0-9]+$", "presentable": false, "primaryKey": true, "required": true, "system": true, "type": "text" },
    { "hidden": false, "id": "text_pr_numero", "name": "numero_proposta", "type": "text", "required": false, "presentable": true, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
    { "hidden": false, "id": "date_pr_emissao", "name": "data_emissao", "type": "date", "required": false, "presentable": false, "system": false, "max": "", "min": "" },
    { "hidden": false, "id": "date_pr_validade", "name": "validade", "type": "date", "required": false, "presentable": false, "system": false, "max": "", "min": "" },
    { "hidden": false, "id": "text_pr_cliente", "name": "cliente", "type": "text", "required": false, "presentable": true, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
    { "hidden": false, "id": "text_pr_paciente", "name": "paciente", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
    { "hidden": false, "id": "rel_pr_pacid", "name": "paciente_id", "type": "relation", "required": false, "presentable": false, "system": false, "cascadeDelete": false, "collectionId": pacientes.id, "maxSelect": 1, "minSelect": 0, "displayFields": [] },
    { "hidden": false, "id": "select_pr_status", "name": "status", "type": "select", "required": false, "presentable": false, "system": false, "maxSelect": 1, "values": ["rascunho", "enviada", "em_negociacao", "aprovada", "rejeitada", "expirada", "convertida"] },
    { "hidden": false, "id": "num_pr_valortotal", "name": "valor_total", "type": "number", "required": false, "presentable": false, "system": false, "max": null, "min": null, "onlyInt": false },
    { "hidden": false, "id": "text_pr_obs", "name": "observacoes", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
    { "hidden": false, "id": "num_pr_versao", "name": "versao", "type": "number", "required": false, "presentable": false, "system": false, "max": null, "min": null, "onlyInt": true },
    { "hidden": false, "id": "text_pr_origem", "name": "origem", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
    { "hidden": false, "id": "text_pr_criadopor", "name": "criado_por", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
    { "hidden": false, "id": "autodate_pr_c", "name": "created", "type": "autodate", "onCreate": true, "onUpdate": false, "presentable": false, "system": false },
    { "hidden": false, "id": "autodate_pr_u", "name": "updated", "type": "autodate", "onCreate": true, "onUpdate": true, "presentable": false, "system": false }
  ];
  // contrato_id (preparado p/ "Converter em Contrato") — só se a coleção existir
  if (contratosId) {
    fields.push({ "hidden": false, "id": "rel_pr_contrato", "name": "contrato_id", "type": "relation", "required": false, "presentable": false, "system": false, "cascadeDelete": false, "collectionId": contratosId, "maxSelect": 1, "minSelect": 0, "displayFields": [] });
  }

  const collection = new Collection({
    "createRule": "@request.auth.id != ''",
    "deleteRule": "@request.auth.id != ''",
    "listRule": "@request.auth.id != ''",
    "viewRule": "@request.auth.id != ''",
    "updateRule": "@request.auth.id != ''",
    "name": "propostas",
    "type": "base",
    "system": false,
    "id": "pbc_propostas",
    "indexes": [
      "CREATE INDEX `idx_prop_status` ON `propostas` (`status`)",
      "CREATE INDEX `idx_prop_emissao` ON `propostas` (`data_emissao`)"
    ],
    "fields": fields
  });
  try { return app.save(collection); }
  catch (e) { if (e.message.includes("must be unique")) { console.log("propostas já existe"); return; } throw e; }
}, (app) => {
  try { return app.delete(app.findCollectionByNameOrId("pbc_propostas")); }
  catch (e) { if (e.message.includes("no rows")) return; throw e; }
})
