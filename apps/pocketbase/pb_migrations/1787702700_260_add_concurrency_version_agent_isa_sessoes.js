/// <reference path="../pb_data/types.d.ts" />
//
// Migration 260 — ISA-057, Frente A (Concorrência de conversation_memory).
//
// Adiciona `agent_isa_sessoes.concurrency_version` (number, onlyInt) —
// token de concorrência otimista (compare-and-swap) para os 3 campos
// que já sofriam escrita concorrente (`turn_count`/`context`/
// `conversation_memory`, hook `isa-sessao-concorrencia.pb.js`).
//
// Causa raiz do achado ISA-057 Frente A.1: o hook pré-existente
// (`isa-sessao-concorrencia.pb.js`, ISA-055 Frente H) já MESCLA os 3
// campos, mas sua leitura (`$app.findRecordById`) e a persistência real
// (disparada por `e.next()`) não são a mesma operação atômica — duas
// requisições concorrentes podem ler o MESMO "anterior" antes de
// qualquer uma commitar, produzindo uma mescla baseada em estado já
// obsoleto quando a segunda persiste (reproduzido ao vivo na ISA-056
// Frente E: 2 de 4 rodadas de 3 writers colidiram). Um timestamp não
// resolve isso (relógios de wall-clock não ordenam corretamente
// escritas que competem pela mesma linha em menos de 1ms de diferença,
// e `last_activity_at` já é, por si só, um dos campos em risco).
//
// Mecanismo escolhido (ISA-057 Frente A.2, prioridade 1 do mandato:
// "optimistic concurrency/version check"): a cada escrita guardada, o
// hook agora relê o registro, recalcula a mescla e persiste via UPDATE
// condicional (`WHERE concurrency_version = <lido>`) — se 0 linhas forem
// afetadas (alguém venceu a corrida entre a leitura e a escrita), o hook
// tenta de novo com uma leitura fresca, até um limite de tentativas.
// Nunca sobrescreve silenciosamente: exaure as tentativas -> erro
// explícito e tipado (409), nunca um estado mais novo perdido.
//
// `required: false` (mesma convenção de `context`/`conversation_memory`
// nesta collection): registros existentes ficam sem o campo (tratado
// como versão 0 por toda a lógica de leitura, nunca um erro).
// `onlyInt: true` — é um contador puro, nunca fracionário.
//
// NÃO criado nesta migration: nenhum índice (o campo só é lido/escrito
// pelo próprio registro via `id`, nunca filtrado por valor).
migrate((app) => {
  const collection = app.findCollectionByNameOrId("agent_isa_sessoes");

  if (collection.fields.getByName("concurrency_version")) {
    console.log("[260] Campo 'concurrency_version' ja existe em 'agent_isa_sessoes', ignorando.");
    return;
  }

  collection.fields.add(new NumberField({
    "id": "number_agtisa_concver",
    "name": "concurrency_version",
    "type": "number",
    "required": false,
    "presentable": false,
    "hidden": false,
    "system": false,
    "onlyInt": true,
  }));

  app.save(collection);
  console.log("[260] Campo 'concurrency_version' adicionado a 'agent_isa_sessoes' (ISA-057 Frente A).");
}, (app) => {
  try {
    const collection = app.findCollectionByNameOrId("agent_isa_sessoes");
    collection.fields.removeByName("concurrency_version");
    app.save(collection);
  } catch (e) { console.warn("[260:down] " + e.message); }
});
