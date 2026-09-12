/// <reference path="../pb_data/types.d.ts" />
// EPIC-CRM-002 — Consolidação do Fluxo Comercial Oficial.
// Expande a collection `leads` com campos adicionais de CRM:
// - bairro (localização granular para marketing/filtro)
// - campanha (campanha de marketing de origem)
// - cliente_id (preenchido no aceite — rastreabilidade Lead → Cliente)
// Ver docs/crm/anexos/DOMAIN_MODEL_CRM.md §"Lead".
migrate((app) => {
  const c = app.findCollectionByNameOrId("leads");

  if (!c.fields.getByName("bairro")) {
    c.fields.add(new Field({
      "id": "text_ld_bairro", "name": "bairro", "type": "text",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "autogeneratePattern": "", "max": 0, "min": 0, "pattern": ""
    }));
  }

  if (!c.fields.getByName("campanha")) {
    c.fields.add(new Field({
      "id": "text_ld_campanha", "name": "campanha", "type": "text",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "autogeneratePattern": "", "max": 0, "min": 0, "pattern": ""
    }));
  }

  if (!c.fields.getByName("cliente_id")) {
    c.fields.add(new Field({
      "id": "text_ld_cliente_id", "name": "cliente_id", "type": "text",
      "required": false, "presentable": false, "system": false, "hidden": false,
      "autogeneratePattern": "", "max": 0, "min": 0, "pattern": ""
    }));
  }

  app.save(c);
  console.log("[044] Leads expandido: bairro, campanha, cliente_id.");
}, (app) => {
  const c = app.findCollectionByNameOrId("leads");
  ["text_ld_bairro", "text_ld_campanha", "text_ld_cliente_id"].forEach(id => {
    try { c.fields.removeById(id); } catch (e) {}
  });
  app.save(c);
});
