/// <reference path="../pb_data/types.d.ts" />
//
// Missao 030 (Operational State Foundation, enunciado secao 6/11). Espelho
// OPT-IN e compartilhavel do limitador de janela fixa hoje em memoria
// (`apiChannelAdapter.js::criarRateLimiter`, Missao 012) — usado por
// API/WhatsApp (`isa/channel/`). O default em memoria (Map por processo)
// permanece INALTERADO; esta collection so e usada quando
// `criarRateLimiterPersistente(pb)` e configurado explicitamente.
//
// DESENHO: 1 linha por (`chave`, `janela_inicio`) — chave e o
// identificador do ator (token de API ou remetente WhatsApp), nunca dado
// de negocio. `janela_inicio` e o inicio da janela deslizante atual
// (arredondado para o tamanho da janela). Indice UNICO em
// (`chave`,`janela_inicio`) garante que a PRIMEIRA requisicao de uma
// janela cria a linha (create atomico, mesmo padrao de `idempotency_keys`)
// e as demais fazem update com o modificador nativo `+contagem` do
// PocketBase (incremento atomico no proprio SQLite — nunca um
// read-modify-write de aplicacao, que seria a mesma race condition que
// multiplas instancias tentariam explorar). "Nao permitir que multiplas
// instancias contornem o limite" (enunciado secao 6) fica garantido pelo
// banco, nunca pela memoria de nenhum processo individual.
//
// Least privilege: reusa `agente:isa` (migration 231/232) — o rate limit
// de canal e infraestrutura do MESMO nivel (isa/channel/), nunca dado de
// dominio.
migrate((app) => {
  const collection = new Collection({
    "id": "pbc_rate_limit_state",
    "name": "rate_limit_state",
    "type": "base",
    "system": false,
    "listRule": "@request.auth.is_agente_isa = true",
    "viewRule": "@request.auth.is_agente_isa = true",
    "createRule": "@request.auth.is_agente_isa = true",
    "updateRule": "@request.auth.is_agente_isa = true",
    "deleteRule": "@request.auth.is_agente_isa = true",
    "indexes": [
      "CREATE UNIQUE INDEX `idx_rl_chave_janela` ON `rate_limit_state` (`chave`, `janela_inicio`)"
    ],
    "fields": [
      { "autogeneratePattern": "[a-z0-9]{15}", "hidden": false, "id": "text_rl_id", "max": 15, "min": 15, "name": "id", "pattern": "^[a-z0-9]+$", "presentable": false, "primaryKey": true, "required": true, "system": true, "type": "text" },

      { "hidden": false, "id": "text_rl_chave", "name": "chave", "type": "text", "required": true, "presentable": true, "system": false, "autogeneratePattern": "", "max": 150, "min": 1, "pattern": "" },
      { "hidden": false, "id": "date_rl_janelainicio", "name": "janela_inicio", "type": "date", "required": true, "presentable": false, "system": false, "max": "", "min": "" },
      { "hidden": false, "id": "num_rl_contagem", "name": "contagem", "type": "number", "required": true, "presentable": false, "system": false, "max": null, "min": 0, "onlyInt": true },

      { "hidden": false, "id": "autodate_rl_c", "name": "created", "type": "autodate", "onCreate": true, "onUpdate": false, "presentable": false, "system": false },
      { "hidden": false, "id": "autodate_rl_u", "name": "updated", "type": "autodate", "onCreate": true, "onUpdate": true, "presentable": false, "system": false }
    ]
  });

  app.save(collection);
  console.log("[238] Collection 'rate_limit_state' criada (janela compartilhavel entre instancias, so 'agente:isa').");
}, (app) => {
  try { return app.delete(app.findCollectionByNameOrId("pbc_rate_limit_state")); }
  catch (e) { if (e.message && e.message.includes("no rows")) return; throw e; }
});
