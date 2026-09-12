/// <reference path="../pb_data/types.d.ts" />
//
// Missao 030 (Operational State Foundation, RT-001/enunciado secao 5).
// Persiste o cache de idempotencia de `agent-os-core/salutisAgentAdapter.js`
// (Missao 006) — hoje um `Map` em memoria de processo, chave
// `${agentId}::${tool}::${idempotencyKey}`. Esta collection e a
// implementacao OPT-IN (`pocketbaseIdempotencyStore.js`) do novo
// `IdempotencyStore` injetavel — o default em memoria (comportamento
// IDENTICO ao anterior) permanece inalterado para quem nao configurar um
// store persistente (zero regressao).
//
// GARANTIA DE ATOMICIDADE ENTRE PROCESSOS (enunciado secao 5/11 —
// "processo A != processo B mas ambos enxergam a mesma chave"): o indice
// UNICO em `cache_key` abaixo e o mecanismo real. Dois processos que
// tentam `create()` a MESMA `cache_key` ao mesmo tempo — so UM vence (o
// outro recebe erro de violacao de unicidade do proprio banco, nunca uma
// corrida resolvida em memoria de aplicacao); o perdedor entao LE o
// registro vencedor (`getFirstListItem`) para decidir se aguarda
// (`IN_PROGRESS`) ou usa o resultado (`COMPLETED`). Nenhuma logica de
// lock adicional e necessaria — o proprio SQLite subjacente ao PocketBase
// garante a serializacao do `create()`.
//
// SEPARACAO BUSINESS DATA x OPERATIONAL STATE (enunciado secao 2, ver
// docs/ai/IDEMPOTENCY-PERSISTENCE.md para a analise completa): o campo
// `resultado` aqui NUNCA inclui `dados` (o payload de negocio que uma
// tool devolveria) — apenas o envelope de controle (`ok`/`erro`/
// `correlationId`/`actorId`/`tentativas`/`duracaoMs`). Isso e uma mudanca
// DELIBERADA em relacao ao cache em memoria (que guarda o envelope
// COMPLETO, `dados` incluido) — o cache em memoria (default) continua
// como estava; SO a variante persistente tem essa restricao, exatamente
// para nao duplicar dado transacional do negocio dentro do Agent OS.
//
// Least privilege: reusa `agente:isa` (migration 231/232).
migrate((app) => {
  const collection = new Collection({
    "id": "pbc_idempotency_keys",
    "name": "idempotency_keys",
    "type": "base",
    "system": false,
    "listRule": "@request.auth.is_agente_isa = true",
    "viewRule": "@request.auth.is_agente_isa = true",
    "createRule": "@request.auth.is_agente_isa = true",
    "updateRule": "@request.auth.is_agente_isa = true",
    "deleteRule": null,
    "indexes": [
      "CREATE UNIQUE INDEX `idx_ik_cachekey` ON `idempotency_keys` (`cache_key`)"
    ],
    "fields": [
      { "autogeneratePattern": "[a-z0-9]{15}", "hidden": false, "id": "text_ik_id", "max": 15, "min": 15, "name": "id", "pattern": "^[a-z0-9]+$", "presentable": false, "primaryKey": true, "required": true, "system": true, "type": "text" },

      { "hidden": false, "id": "text_ik_cachekey", "name": "cache_key", "type": "text", "required": true, "presentable": true, "system": false, "autogeneratePattern": "", "max": 300, "min": 1, "pattern": "" },
      { "hidden": false, "id": "text_ik_agentid", "name": "agent_id", "type": "text", "required": true, "presentable": true, "system": false, "autogeneratePattern": "", "max": 60, "min": 1, "pattern": "" },
      { "hidden": false, "id": "text_ik_tool", "name": "tool", "type": "text", "required": true, "presentable": false, "system": false, "autogeneratePattern": "", "max": 80, "min": 1, "pattern": "" },
      { "hidden": false, "id": "select_ik_status", "name": "status", "type": "select", "required": true, "presentable": true, "system": false, "maxSelect": 1, "values": ["IN_PROGRESS", "COMPLETED"] },
      { "hidden": false, "id": "json_ik_resultado", "name": "resultado", "type": "json", "required": false, "presentable": false, "system": false, "maxSize": 2000 },

      { "hidden": false, "id": "autodate_ik_c", "name": "created", "type": "autodate", "onCreate": true, "onUpdate": false, "presentable": false, "system": false },
      { "hidden": false, "id": "autodate_ik_u", "name": "updated", "type": "autodate", "onCreate": true, "onUpdate": true, "presentable": false, "system": false }
    ]
  });

  app.save(collection);
  console.log("[237] Collection 'idempotency_keys' criada (unique em cache_key para claim atomico, so 'agente:isa').");
}, (app) => {
  try { return app.delete(app.findCollectionByNameOrId("pbc_idempotency_keys")); }
  catch (e) { if (e.message && e.message.includes("no rows")) return; throw e; }
});
