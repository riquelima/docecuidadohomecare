/// <reference path="../pb_data/types.d.ts" />
// PA-1 — Plano Assistencial VERSIONADO. Camada operacional entre Contrato e Escala.
// NÃO gera escala/alocações/atendimentos (apenas estrutura + versionamento).
migrate((app) => {
  const contratos = app.findCollectionByNameOrId("contratos");
  const pacientes = app.findCollectionByNameOrId("pacientes");

  const collection = new Collection({
    "createRule": "@request.auth.id != ''",
    "deleteRule": "@request.auth.id != ''",
    "listRule": "@request.auth.id != ''",
    "viewRule": "@request.auth.id != ''",
    "updateRule": "@request.auth.id != ''",
    "name": "planos_assistenciais",
    "type": "base",
    "system": false,
    "id": "pbc_planos_assist",
    "indexes": [
      "CREATE INDEX `idx_plano_contrato` ON `planos_assistenciais` (`contrato_id`)",
      "CREATE INDEX `idx_plano_contrato_versao` ON `planos_assistenciais` (`contrato_id`,`versao`)",
      "CREATE INDEX `idx_plano_status` ON `planos_assistenciais` (`status`)"
    ],
    "fields": [
      { "autogeneratePattern": "[a-z0-9]{15}", "hidden": false, "id": "text_pl_id", "max": 15, "min": 15, "name": "id", "pattern": "^[a-z0-9]+$", "presentable": false, "primaryKey": true, "required": true, "system": true, "type": "text" },
      { "hidden": false, "id": "rel_pl_contrato", "name": "contrato_id", "type": "relation", "required": true, "presentable": false, "system": false, "cascadeDelete": false, "collectionId": contratos.id, "maxSelect": 1, "minSelect": 0, "displayFields": [] },
      { "hidden": false, "id": "rel_pl_paciente", "name": "paciente_id", "type": "relation", "required": false, "presentable": false, "system": false, "cascadeDelete": false, "collectionId": pacientes.id, "maxSelect": 1, "minSelect": 0, "displayFields": [] },
      { "hidden": false, "id": "num_pl_versao", "name": "versao", "type": "number", "required": false, "presentable": false, "system": false, "max": null, "min": null, "onlyInt": true },
      { "hidden": false, "id": "select_pl_status", "name": "status", "type": "select", "required": false, "presentable": false, "system": false, "maxSelect": 1, "values": ["rascunho", "vigente", "substituido", "encerrado"] },
      { "hidden": false, "id": "date_pl_vini", "name": "vigencia_inicio", "type": "date", "required": false, "presentable": false, "system": false, "max": "", "min": "" },
      { "hidden": false, "id": "date_pl_vfim", "name": "vigencia_fim", "type": "date", "required": false, "presentable": false, "system": false, "max": "", "min": "" },
      { "hidden": false, "id": "select_pl_complex", "name": "grau_complexidade", "type": "select", "required": false, "presentable": false, "system": false, "maxSelect": 1, "values": ["baixa", "media", "alta"] },
      { "hidden": false, "id": "select_pl_critic", "name": "criticidade", "type": "select", "required": false, "presentable": false, "system": false, "maxSelect": 1, "values": ["estavel", "instavel", "critico"] },
      { "hidden": false, "id": "select_pl_prior", "name": "prioridade", "type": "select", "required": false, "presentable": false, "system": false, "maxSelect": 1, "values": ["rotina", "prioritario", "urgente"] },
      { "hidden": false, "id": "select_pl_requis", "name": "requisitos_assistenciais", "type": "select", "required": false, "presentable": false, "system": false, "maxSelect": 10, "values": ["alzheimer", "parkinson", "acamado", "gtt", "sne", "traqueostomia", "oxigenoterapia", "mobilizacao", "transferencia", "outros"] },
      { "hidden": false, "id": "text_pl_obs", "name": "observacoes", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_pl_origem", "name": "origem", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text_pl_criadopor", "name": "criado_por", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "autodate_pl_c", "name": "created", "type": "autodate", "onCreate": true, "onUpdate": false, "presentable": false, "system": false },
      { "hidden": false, "id": "autodate_pl_u", "name": "updated", "type": "autodate", "onCreate": true, "onUpdate": true, "presentable": false, "system": false }
    ]
  });
  try { return app.save(collection); }
  catch (e) { if (e.message.includes("must be unique")) { console.log("planos_assistenciais já existe"); return; } throw e; }
}, (app) => {
  try { return app.delete(app.findCollectionByNameOrId("pbc_planos_assist")); }
  catch (e) { if (e.message.includes("no rows")) return; throw e; }
})
