/// <reference path="../pb_data/types.d.ts" />
//
// Missao 004 - GATE 2 (Conta Tecnica). Cria uma collection de autenticacao
// SEPARADA de `users` para identidades de agente/automacao - decisao de
// desenho registrada em `docs/ai/AGENT-SECURITY-GOVERNANCE.md` e2 e
// `docs/ai/IOPS-IMPLEMENTATION.md`: em vez de adicionar um novo valor ao
// enum `role` de `users` (que alimenta `roles.js`/`permissions.js` e e
// protegido pelo hook `sec-01-role-guard`), uma collection propria isola
// completamente as identidades de agente do RBAC humano.
//
// Least privilege desde o desenho: `createRule`/`updateRule`/`deleteRule`
// = null (so _superusers). `listRule`/`viewRule` = null tambem (nem o
// proprio agente pode listar contas tecnicas). O campo `ativo` funciona
// como kill switch (GATE de rollback) independente de qualquer papel
// humano.
migrate((app) => {
  const collection = new Collection({
    "id": "pbc_agentes_tecnicos",
    "name": "agentes_tecnicos",
    "type": "auth",
    "system": false,
    "listRule": null,
    "viewRule": null,
    "createRule": null,
    "updateRule": null,
    "deleteRule": null,
    "authRule": "ativo = true",
    "manageRule": null,
    "passwordAuth": { "enabled": true, "identityFields": ["email"] },
    "mfa": { "enabled": false, "duration": 0, "rule": "" },
    "otp": { "enabled": false, "duration": 0, "length": 0, "emailTemplate": null },
    "authAlert": { "enabled": false, "emailTemplate": null },
    "fields": [
      { "autogeneratePattern": "[a-z0-9]{15}", "hidden": false, "id": "text_agtec_id", "max": 15, "min": 15, "name": "id", "pattern": "^[a-z0-9]+$", "presentable": false, "primaryKey": true, "required": true, "system": true, "type": "text" },
      { "hidden": true, "id": "password_agtec", "name": "password", "type": "password", "required": true, "presentable": false, "system": true, "cost": 0, "min": 12, "max": 0, "pattern": "" },
      { "hidden": true, "id": "text_agtec_tokenkey", "name": "tokenKey", "type": "text", "required": true, "presentable": false, "system": true, "autogeneratePattern": "[a-zA-Z0-9_]{50}", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "email_agtec", "name": "email", "type": "email", "required": true, "presentable": false, "system": true, "exceptDomains": null, "onlyDomains": null },
      { "hidden": false, "id": "bool_agtec_emailvis", "name": "emailVisibility", "type": "bool", "required": false, "presentable": false, "system": true },
      { "hidden": false, "id": "bool_agtec_verified", "name": "verified", "type": "bool", "required": false, "presentable": false, "system": true },

      { "hidden": false, "id": "text_agtec_nome", "name": "nome_agente", "type": "text", "required": true, "presentable": true, "system": false, "autogeneratePattern": "", "max": 60, "min": 1, "pattern": "" },
      { "hidden": false, "id": "bool_agtec_is_iops", "name": "is_agente_iops", "type": "bool", "required": false, "presentable": true, "system": false },
      { "hidden": false, "id": "bool_agtec_ativo", "name": "ativo", "type": "bool", "required": false, "presentable": true, "system": false },
      { "hidden": false, "id": "text_agtec_escopo", "name": "escopo_descricao", "type": "text", "required": false, "presentable": false, "system": false, "autogeneratePattern": "", "max": 2000, "min": 0, "pattern": "" },

      { "hidden": false, "id": "autodate_agtec_c", "name": "created", "type": "autodate", "onCreate": true, "onUpdate": false, "presentable": false, "system": false },
      { "hidden": false, "id": "autodate_agtec_u", "name": "updated", "type": "autodate", "onCreate": true, "onUpdate": true, "presentable": false, "system": false }
    ]
  });

  app.save(collection);
  console.log("[217] Collection 'agentes_tecnicos' criada (auth, least-privilege, sem role humano associado).");
}, (app) => {
  try { return app.delete(app.findCollectionByNameOrId("pbc_agentes_tecnicos")); }
  catch (e) { if (e.message && e.message.includes("no rows")) return; throw e; }
});
