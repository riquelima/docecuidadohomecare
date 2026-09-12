/// <reference path="../pb_data/types.d.ts" />
//
// Migration 257 — Missão 053-D.1 (Persistência Real da Memória de
// Sessão da ISA).
//
// Adiciona `agent_isa_sessoes.conversation_memory` (json) — persistência
// real do histórico estruturado por turno criado na Missão 053-D
// (`isaConversationContext.js::criarRegistroTurno`/`registrarTurnoNaMemoria`,
// forma pura `{turns:[...], memoryTruncated, sizeBytes}`), até agora
// existente SOMENTE em memória de processo (nenhuma coluna equivalente
// existia — confirmado por inspeção direta do schema real da migration
// 233, nenhuma suposição de "campo livre").
//
// Nome do campo em snake_case (`conversation_memory`), seguindo a MESMA
// convenção já usada por TODOS os demais campos desta collection
// (`external_conversation_id`, `actor_tipo`, `actor_id`, `actor_status`,
// `turn_count`, `started_at`, `last_activity_at`, `ended_reason`) — o
// nome conceitual "conversationMemory" da aprovação 053-D.1 é mapeado
// para snake_case exatamente como `isaSessionStore.js` já faz para todos
// os outros campos (camelCase só no lado JS, nunca no schema).
//
// Separação preservada (053-D.1, decisão arquitetural explícita): este
// é um campo NOVO, paralelo a `context` (json, migration 233) — nunca
// substitui, nunca duplica, nunca é lido/escrito pela lógica de
// `context` (referências operacionais opacas, `isaConversationContext.js`
// linhas 1-201). `context` continua exatamente como está.
//
// `required: false` (mesma decisão de `context` na migration 233) —
// sessões criadas ANTES desta migration não têm este campo (valor
// ausente/`null` no registro real do PocketBase; PocketBase NÃO faz
// backfill de campos json em registros existentes ao adicionar uma
// coluna). Retrocompatibilidade total é responsabilidade da CAMADA DE
// LEITURA (`isaConversationMemoryStore.js::carregarMemoriaConversacionalDaSessao`,
// Missão 053-D.1): ausência do campo é tratada como memória vazia
// (`{turns:[], memoryTruncated:false, sizeBytes:0}`), nunca um erro —
// nenhuma intervenção manual nos registros antigos é necessária. Sessões
// CRIADAS a partir desta migration recebem o valor default estrutural já
// na criação (`isaSessionStore.js::criarSessao`, alteração aditiva da
// mesma subetapa), pelo mesmo motivo que `context` já recebe `[]` na
// criação desde a migration 233 — nunca depender do campo chegar vazio
// por acaso.
//
// `maxSize` (bytes, mesma convenção de limite defensivo já usada em toda
// collection deste projeto — ver `context` acima com 4000, ou
// `agent_analises_escala.achados` com 50000): o teto de aplicação real
// já é `isaConversationContext.js::MAX_BYTES_MEMORIA` (24576 bytes,
// MEDIDO na Missão 053-D — ver comentário na própria constante), e
// nenhum caminho de escrita desta subetapa (`persistirMemoriaConversacionalNaSessao`)
// grava um valor que ultrapasse esse teto (é uma pré-condição validada
// antes do `pb.collection(...).update(...)`, nunca confiança cega).
// `maxSize` aqui é a SEGUNDA linha de defesa no próprio banco (nunca a
// primeira) — arredondado para 32768 (32KB), com margem sobre o teto
// aplicativo de 24576B para cobrir o overhead de serialização do
// wrapper (`memoryTruncated`/`sizeBytes`) e nunca rejeitar por uma
// diferença de poucos bytes entre a estimativa em memória e o JSON
// realmente serializado pelo PocketBase.
//
// NÃO criado nesta migration (fora de escopo da 053-D.1):
//   - qualquer índice sobre este campo (histórico de conversa nunca é
//     filtrado/consultado por conteúdo, só lido pela própria sessão);
//   - qualquer novo campo de controle de concorrência (ver relatório da
//     053-D.1, seção "concorrência" — reaproveita exatamente a mesma
//     estratégia de escrita já usada por `context`/`turn_count`, nenhum
//     mecanismo novo).
migrate((app) => {
  const collection = app.findCollectionByNameOrId("agent_isa_sessoes");

  if (collection.fields.getByName("conversation_memory")) {
    console.log("[257] Campo 'conversation_memory' ja existe em 'agent_isa_sessoes', ignorando.");
    return;
  }

  collection.fields.add(new JSONField({
    "id": "json_agtisa_convmem",
    "name": "conversation_memory",
    "type": "json",
    "required": false,
    "presentable": false,
    "hidden": false,
    "system": false,
    "maxSize": 32768,
  }));

  app.save(collection);
  console.log("[257] Campo 'conversation_memory' adicionado a 'agent_isa_sessoes' (Missao 053-D.1).");
}, (app) => {
  try {
    const collection = app.findCollectionByNameOrId("agent_isa_sessoes");
    collection.fields.removeByName("conversation_memory");
    app.save(collection);
  } catch (e) { console.warn("[257:down] " + e.message); }
});
