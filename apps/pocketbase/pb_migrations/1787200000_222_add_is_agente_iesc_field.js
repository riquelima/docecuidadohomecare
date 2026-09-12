/// <reference path="../pb_data/types.d.ts" />
//
// Missao 006 - GATE 2 (Conta Tecnica IESC). Adiciona o campo booleano
// `is_agente_iesc` a collection `agentes_tecnicos` ja existente (migration
// 217, Missao 004) - REUTILIZA a mesma collection de identidade tecnica em
// vez de criar uma segunda (decisao explicita, ver docs/ai/DECISIONS.md
// Missao 006, D-022). Cada agente de dominio tem seu proprio campo
// booleano dedicado (mesmo padrao de `is_agente_iops`) em vez de um campo
// generico "tipo_agente" - preserva a mesma semantica de API Rule simples
// (`@request.auth.is_agente_iesc = true`) ja usada e testada para IOPS.
// Aditiva, idempotente, reversivel - mesmo padrao de
// `1787000000_213_add_proposta_id_documentos_gerados.js`.
migrate((app) => {
  const collection = app.findCollectionByNameOrId("agentes_tecnicos");

  const jaExiste = collection.fields.getByName("is_agente_iesc");
  if (jaExiste) {
    console.log("[222] Campo 'is_agente_iesc' ja existe, ignorando.");
    return;
  }

  collection.fields.add(new Field({
    "hidden": false,
    "id": "bool_agtec_is_iesc",
    "name": "is_agente_iesc",
    "type": "bool",
    "required": false,
    "presentable": true,
    "system": false,
  }));
  app.save(collection);
  console.log("[222] Campo 'is_agente_iesc' adicionado a 'agentes_tecnicos'.");
}, (app) => {
  try {
    const collection = app.findCollectionByNameOrId("agentes_tecnicos");
    collection.fields.removeByName("is_agente_iesc");
    app.save(collection);
  } catch (e) { console.warn("[222:down] " + e.message); }
});
