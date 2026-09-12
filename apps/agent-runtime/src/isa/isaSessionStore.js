// isaSessionStore.js — Missao 025 (ISA Conversational Runtime + Session
// Real). Borda de I/O PURA sobre `pb.collection('agent_isa_sessoes')`
// (migration 233) — mesmo padrao ja usado em TODO o resto do repositorio
// (`icrmAgent.js`/`ipadAgent.js`/`iescAgent.js`: `servicos`/`pb` sempre
// injetado, nunca importado direto). Este modulo NAO decide nada de
// negocio (isso e `isaSession.js`) — so traduz operacoes de sessao em
// chamadas `pb.collection(...)`.
//
// "Nunca usar apenas memoria do processo como fonte unica de verdade
// para sessao real" (enunciado secao 1): este e o UNICO caminho de
// persistencia real de sessao da ISA neste repositorio — nao existe (por
// desenho) nenhuma variante "em memoria" deste modulo em codigo de
// producao. Testes injetam um DOUBLE com a MESMA forma (ver
// `test/isaSessionHelpers.js`), nunca uma reimplementacao em memoria
// dentro de `src/`.
export const COLLECTION_ISA_SESSOES = 'agent_isa_sessoes';

function agoraISO() {
  return new Date().toISOString();
}

/**
 * Cria uma nova sessao. `dados`: {channel, externalConversationId,
 * actorTipo, actorId, actorStatus}. `sessionId` (= `id` do registro
 * PocketBase, autogerado) e devolvido pelo proprio `pb.create`.
 */
export async function criarSessao(pb, dados) {
  const agora = agoraISO();
  const registro = await pb.collection(COLLECTION_ISA_SESSOES).create({
    channel: dados.channel,
    external_conversation_id: dados.externalConversationId ?? null,
    actor_tipo: dados.actorTipo ?? null,
    actor_id: dados.actorId ?? null,
    actor_status: dados.actorStatus,
    status: 'ATIVA',
    turn_count: 0,
    started_at: agora,
    last_activity_at: agora,
    context: [],
    // Missao 053-D.1 (Persistencia Real da Memoria de Sessao) — mesmo
    // motivo de `context: []` acima (migration 233): nunca depender do
    // campo chegar vazio "por acaso" — toda sessao NOVA ja nasce com a
    // estrutura canonica vazia (`isaConversationContext.js::criarMemoriaVazia()`,
    // repetida aqui como literal para nao criar uma dependencia
    // isaSessionStore.js -> isaConversationContext.js: este modulo e
    // borda de I/O pura, nunca importa logica de negocio). Sessoes
    // criadas ANTES da migration 257 simplesmente nao tem este campo no
    // registro real — retrocompatibilidade e responsabilidade exclusiva
    // da camada de leitura (`isaConversationMemoryStore.js`), nunca desta
    // funcao.
    conversation_memory: { turns: [], memoryTruncated: false, sizeBytes: 0 },
    ended_reason: null,
  });
  return registro;
}

/** Busca a sessao ATIVA mais recente para a chave channel+externalConversationId+actorId (nunca por sessionId sozinho — ver `isaSession.js` para a regra de ownership). `null` se nao houver nenhuma. */
export async function obterSessaoAtivaPorChave(pb, { channel, externalConversationId, actorId }) {
  const filtroPartes = [
    `channel = "${escaparAspas(channel)}"`,
    `status = "ATIVA"`,
  ];
  filtroPartes.push(externalConversationId
    ? `external_conversation_id = "${escaparAspas(externalConversationId)}"`
    : `external_conversation_id = ""`);
  filtroPartes.push(actorId
    ? `actor_id = "${escaparAspas(actorId)}"`
    : `actor_id = ""`);
  try {
    return await pb.collection(COLLECTION_ISA_SESSOES).getFirstListItem(filtroPartes.join(' && '), { sort: '-last_activity_at' });
  } catch (erro) {
    if (erro && erro.status === 404) return null;
    throw erro;
  }
}

/** Busca uma sessao por sessionId (id do registro). `null` se nao existir. */
export async function obterSessaoPorId(pb, sessionId) {
  try {
    return await pb.collection(COLLECTION_ISA_SESSOES).getOne(sessionId);
  } catch (erro) {
    if (erro && erro.status === 404) return null;
    throw erro;
  }
}

/** Atualiza campos de uma sessao existente (turn_count/last_activity_at/context/status/ended_reason). Nunca reescreve channel/actorTipo/actorId/actor_status/started_at (imutaveis apos criacao). */
export async function atualizarSessao(pb, sessionId, campos) {
  return pb.collection(COLLECTION_ISA_SESSOES).update(sessionId, campos);
}

function escaparAspas(valor) {
  return String(valor).replace(/"/g, '\\"');
}
