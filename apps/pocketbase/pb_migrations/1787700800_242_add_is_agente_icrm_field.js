/// <reference path="../pb_data/types.d.ts" />
//
// Missao 033 (Agent Access Preflight — RBAC least-privilege ICRM/ICON/IPAD).
// Adiciona o campo booleano `is_agente_icrm` a collection `agentes_tecnicos`
// ja existente (migration 217) — MESMO padrao ja usado para IOPS
// (`is_agente_iops`, migration 218), IESC (`is_agente_iesc`, migration 222)
// e ISA (`is_agente_isa`, migration 231): cada agente de dominio tem seu
// proprio campo booleano dedicado, nunca um campo generico "tipo_agente" —
// preserva a mesma semantica simples de API Rule
// (`@request.auth.is_agente_icrm = true`) ja usada e testada.
//
// Contexto (achado D-214, Missao 032/PILOT-SECURITY.md §2, aprovado para
// correcao nesta missao): ICRM nunca teve conta tecnica nem flag de RBAC —
// esta migration e o primeiro dos 3 passos (campo -> seed -> read rules,
// migrations 242/245/248) que devolvem a ele um caminho de leitura real,
// sempre least-privilege (list+view apenas, nunca create/update/delete).
migrate((app) => {
  const collection = app.findCollectionByNameOrId("agentes_tecnicos");

  const jaExiste = collection.fields.getByName("is_agente_icrm");
  if (jaExiste) {
    console.log("[242] Campo 'is_agente_icrm' ja existe, ignorando.");
    return;
  }

  collection.fields.add(new Field({
    "hidden": false,
    "id": "bool_agtec_is_icrm",
    "name": "is_agente_icrm",
    "type": "bool",
    "required": false,
    "presentable": true,
    "system": false,
  }));
  app.save(collection);
  console.log("[242] Campo 'is_agente_icrm' adicionado a 'agentes_tecnicos'.");
}, (app) => {
  try {
    const collection = app.findCollectionByNameOrId("agentes_tecnicos");
    collection.fields.removeByName("is_agente_icrm");
    app.save(collection);
  } catch (e) { console.warn("[242:down] " + e.message); }
});
