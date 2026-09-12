/// <reference path="../pb_data/types.d.ts" />
// EPIC-CRM-002 — Consolidação do Fluxo Comercial Oficial.
// Expande 3 collections existentes com campos de rastreabilidade:
// - propostas: lead_id, cliente_id, simulacao_id
// - contratos: cliente_id
// - pacientes: cliente_id, parentesco_cliente
// Ver docs/crm/anexos/DOMAIN_MODEL_CRM.md §"Relacionamentos 1:N".
migrate((app) => {

  // ── Propostas ───────────────────────────────────────────────────────────────
  const propostas = app.findCollectionByNameOrId("propostas");

  if (!propostas.fields.getByName("lead_id")) {
    propostas.fields.add(new Field({
      "id": "text_pr_lead_id", "name": "lead_id", "type": "text",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "autogeneratePattern": "", "max": 0, "min": 0, "pattern": ""
    }));
  }

  if (!propostas.fields.getByName("cliente_id")) {
    propostas.fields.add(new Field({
      "id": "text_pr_cliente_id", "name": "cliente_id", "type": "text",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "autogeneratePattern": "", "max": 0, "min": 0, "pattern": ""
    }));
  }

  if (!propostas.fields.getByName("simulacao_id")) {
    const simulacoes = app.findCollectionByNameOrId("estudos_comerciais_simulacoes");
    propostas.fields.add(new Field({
      "id": "rel_pr_simulacao", "name": "simulacao_id", "type": "relation",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "cascadeDelete": false, "collectionId": simulacoes.id, "maxSelect": 1, "minSelect": 0, "displayFields": []
    }));
  }

  app.save(propostas);
  console.log("[046] Propostas expandida: lead_id, cliente_id, simulacao_id.");

  // ── Contratos ───────────────────────────────────────────────────────────────
  const contratos = app.findCollectionByNameOrId("contratos");

  if (!contratos.fields.getByName("cliente_id")) {
    contratos.fields.add(new Field({
      "id": "text_ct_cliente_id", "name": "cliente_id", "type": "text",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "autogeneratePattern": "", "max": 0, "min": 0, "pattern": ""
    }));
  }

  app.save(contratos);
  console.log("[046] Contratos expandida: cliente_id.");

  // ── Pacientes ───────────────────────────────────────────────────────────────
  const pacientes = app.findCollectionByNameOrId("pacientes");

  if (!pacientes.fields.getByName("cliente_id")) {
    pacientes.fields.add(new Field({
      "id": "text_pac_cliente_id", "name": "cliente_id", "type": "text",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "autogeneratePattern": "", "max": 0, "min": 0, "pattern": ""
    }));
  }

  if (!pacientes.fields.getByName("parentesco_cliente")) {
    pacientes.fields.add(new Field({
      "id": "text_pac_parentesco", "name": "parentesco_cliente", "type": "text",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "autogeneratePattern": "", "max": 0, "min": 0, "pattern": ""
    }));
  }

  app.save(pacientes);
  console.log("[046] Pacientes expandida: cliente_id, parentesco_cliente.");

}, (app) => {
  // DOWN — remove campos adicionados
  const propostas = app.findCollectionByNameOrId("propostas");
  ["text_pr_lead_id", "text_pr_cliente_id", "rel_pr_simulacao"].forEach(id => {
    try { propostas.fields.removeById(id); } catch (e) {}
  });
  app.save(propostas);

  const contratos = app.findCollectionByNameOrId("contratos");
  try { contratos.fields.removeById("text_ct_cliente_id"); } catch (e) {}
  app.save(contratos);

  const pacientes = app.findCollectionByNameOrId("pacientes");
  ["text_pac_cliente_id", "text_pac_parentesco"].forEach(id => {
    try { pacientes.fields.removeById(id); } catch (e) {}
  });
  app.save(pacientes);
});
