/// <reference path="../pb_data/types.d.ts" />
//
// Missao 033 (Agent Access Preflight — RBAC least-privilege ICRM/ICON/IPAD).
// Adiciona o campo booleano `is_agente_ipad` a collection `agentes_tecnicos`
// — mesmo padrao exato de `1787700800_242_add_is_agente_icrm_field.js`
// (ver aquele arquivo para o contexto completo do achado D-214).
migrate((app) => {
  const collection = app.findCollectionByNameOrId("agentes_tecnicos");

  const jaExiste = collection.fields.getByName("is_agente_ipad");
  if (jaExiste) {
    console.log("[244] Campo 'is_agente_ipad' ja existe, ignorando.");
    return;
  }

  collection.fields.add(new Field({
    "hidden": false,
    "id": "bool_agtec_is_ipad",
    "name": "is_agente_ipad",
    "type": "bool",
    "required": false,
    "presentable": true,
    "system": false,
  }));
  app.save(collection);
  console.log("[244] Campo 'is_agente_ipad' adicionado a 'agentes_tecnicos'.");
}, (app) => {
  try {
    const collection = app.findCollectionByNameOrId("agentes_tecnicos");
    collection.fields.removeByName("is_agente_ipad");
    app.save(collection);
  } catch (e) { console.warn("[244:down] " + e.message); }
});
