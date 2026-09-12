// isaSession.js — Missao 025 (ISA Conversational Runtime + Session
// Real), enunciado secao 1 (SESSION MODEL) + secao 7 (CONTEXT RESET).
//
// Logica de CICLO DE VIDA de sessao — cria/recupera/atualiza/encerra/
// expira/reseta. Toda persistencia real passa por `isaSessionStore.js`
// (injecao de dependencia via `store` — mesma convencao de `servicos` em
// `icrmAgent.js`/`ipadAgent.js`). Nenhuma logica de negocio aqui alem do
// PROPRIO ciclo de vida da sessao (nunca dado transacional Salutis —
// enunciado: "separar identidade; contexto conversacional; dados
// transacionais").
//
// SESSION MODEL (enunciado secao 1) — campos devolvidos por toda funcao
// deste modulo: sessionId (= id do registro), channel,
// externalConversationId, actorId (+actorTipo/actorStatus — a IDENTIDADE,
// nunca dado de negocio), startedAt, lastActivityAt, turnCount, status
// (ATIVA/ENCERRADA/EXPIRADA), context (array de referencias OPACAS — ver
// `isaConversationContext.js`).
//
// OWNERSHIP (secao 8 — session hijacking/identity mismatch): uma sessao
// so e reutilizada quando channel+actorId (identidade JA RESOLVIDA pela
// ISA, nunca a alegacao do chamador) baterem EXATAMENTE com o registro —
// um sessionId de outra pessoa/canal NUNCA e aceito silenciosamente (ver
// `obterSessaoDoDono` abaixo, unico ponto de leitura por sessionId usado
// pelo adaptador conversacional).
import { randomUUID } from 'node:crypto';
import * as store from './isaSessionStore.js';

export const ESTADOS_SESSAO = Object.freeze({
  ATIVA: 'ATIVA',
  ENCERRADA: 'ENCERRADA',
  EXPIRADA: 'EXPIRADA',
});

export const TTL_PADRAO_MS = 30 * 60 * 1000; // 30 minutos de inatividade — ver docs/ai/SESSION-PRIVACY.md.

function agoraMs() {
  return Date.now();
}

function projetar(registro) {
  if (!registro) return null;
  return Object.freeze({
    sessionId: registro.id,
    channel: registro.channel,
    externalConversationId: registro.external_conversation_id || null,
    actorTipo: registro.actor_tipo || null,
    actorId: registro.actor_id || null,
    actorStatus: registro.actor_status,
    status: registro.status,
    turnCount: registro.turn_count || 0,
    startedAt: registro.started_at,
    lastActivityAt: registro.last_activity_at,
    context: Object.freeze([...(registro.context || [])]),
    endedReason: registro.ended_reason || null,
  });
}

function expirouPorInatividade(registro, ttlMs) {
  if (registro.status !== ESTADOS_SESSAO.ATIVA) return false;
  const ultima = new Date(registro.last_activity_at).getTime();
  return agoraMs() - ultima > ttlMs;
}

/**
 * Resolve a sessao a usar para esta requisicao. Regras (enunciado secao
 * 1/2/7 — "nova conversa" + isolamento):
 *   - `sessionIdSolicitado` presente: so e reutilizada se pertencer ao
 *     MESMO channel + actorId (identidade ja resolvida) E ainda estiver
 *     ATIVA e nao expirada — qualquer divergencia (dono diferente, canal
 *     diferente, encerrada, expirada) NUNCA e "corrigida" silenciosamente:
 *     uma sessao NOVA e criada, e o motivo fica em `motivoNovaSessao`
 *     (auditavel, nunca um erro fatal — enunciado: "garantir isolamento
 *     completo", nunca negar o turno inteiro por isso).
 *   - `sessionIdSolicitado` ausente: procura a sessao ATIVA mais recente
 *     para channel+externalConversationId+actorId; se nao houver, ou se a
 *     encontrada expirou por inatividade, cria uma nova.
 */
export async function resolverSessao({
  pb, sessionIdSolicitado, channel, externalConversationId, actorId, actorTipo, actorStatus, ttlMs = TTL_PADRAO_MS,
}) {
  let motivoNovaSessao = null;

  if (sessionIdSolicitado) {
    const registro = await store.obterSessaoPorId(pb, sessionIdSolicitado);
    if (!registro) {
      motivoNovaSessao = 'sessionId informado nao existe';
    } else if (registro.channel !== channel || (registro.actor_id || null) !== (actorId || null)) {
      // Enunciado secao 8 — session hijacking / identity mismatch / cross-channel:
      // NUNCA reusa uma sessao de outro dono/canal, mesmo que o sessionId seja
      // valido. Isolamento > conveniencia.
      motivoNovaSessao = 'sessionId pertence a outro actorId/channel — isolamento aplicado';
    } else if (registro.status !== ESTADOS_SESSAO.ATIVA) {
      motivoNovaSessao = `sessao ${registro.status.toLowerCase()} — nao pode ser reutilizada`;
    } else if (expirouPorInatividade(registro, ttlMs)) {
      await store.atualizarSessao(pb, registro.id, { status: ESTADOS_SESSAO.EXPIRADA, ended_reason: 'expirada por inatividade' });
      motivoNovaSessao = 'sessao expirada por inatividade';
    } else {
      return { sessao: projetar(registro), novaSessao: false, motivoNovaSessao: null };
    }
  } else {
    const registro = await store.obterSessaoAtivaPorChave(pb, { channel, externalConversationId, actorId });
    if (registro) {
      if (expirouPorInatividade(registro, ttlMs)) {
        await store.atualizarSessao(pb, registro.id, { status: ESTADOS_SESSAO.EXPIRADA, ended_reason: 'expirada por inatividade' });
        motivoNovaSessao = 'sessao expirada por inatividade';
      } else {
        return { sessao: projetar(registro), novaSessao: false, motivoNovaSessao: null };
      }
    }
  }

  const criado = await store.criarSessao(pb, { channel, externalConversationId, actorTipo, actorId, actorStatus });
  return { sessao: projetar(criado), novaSessao: true, motivoNovaSessao };
}

/**
 * Registra um turno concluido — incrementa turnCount, atualiza
 * lastActivityAt, e substitui `context` pelo array ja mesclado (calculado
 * por `isaConversationContext.js::mesclarReferencias` — este modulo NUNCA
 * decide QUAIS referencias entram, so persiste o resultado).
 */
export async function registrarTurno({ pb, sessao, novoContexto }) {
  const atualizado = await store.atualizarSessao(pb, sessao.sessionId, {
    turn_count: sessao.turnCount + 1,
    last_activity_at: new Date().toISOString(),
    context: novoContexto,
  });
  return projetar(atualizado);
}

/** Encerramento explicito (enunciado secao 7 — "encerramento"). */
export async function encerrarSessao({ pb, sessao, motivo = 'encerrada pelo canal' }) {
  const atualizado = await store.atualizarSessao(pb, sessao.sessionId, {
    status: ESTADOS_SESSAO.ENCERRADA,
    ended_reason: motivo,
    last_activity_at: new Date().toISOString(),
  });
  return projetar(atualizado);
}

/**
 * Reset solicitado pelo usuario (enunciado secao 7 — "reset solicitado
 * pelo usuario"). Encerra a sessao atual (motivo explicito, auditavel) e
 * cria IMEDIATAMENTE uma nova, com `turnCount=0` e `context=[]` —
 * isolamento completo garantido por construcao (nunca "limpa" o `context`
 * da mesma linha, sempre uma linha NOVA — impossivel para qualquer bug
 * futuro reintroduzir contexto antigo por engano).
 */
export async function resetarSessao({ pb, sessao, motivo = 'reset solicitado pelo usuario' }) {
  await encerrarSessao({ pb, sessao, motivo });
  const criado = await store.criarSessao(pb, {
    channel: sessao.channel,
    externalConversationId: sessao.externalConversationId,
    actorTipo: sessao.actorTipo,
    actorId: sessao.actorId,
    actorStatus: sessao.actorStatus,
  });
  return projetar(criado);
}

/**
 * Busca uma sessao por sessionId e verifica OWNERSHIP (channel+actorId) —
 * unico ponto usado por acoes explicitas (reset/end) que recebem um
 * sessionId do CHAMADOR. Devolve `null` tanto para "nao existe" quanto
 * para "existe mas e de outro dono/canal" — NUNCA distingue os dois casos
 * na resposta (enunciado secao 8: nao revelar a um chamador nao-dono se
 * um sessionId de outra pessoa existe).
 */
export async function obterSessaoDoDono({ pb, sessionId, channel, actorId }) {
  const registro = await store.obterSessaoPorId(pb, sessionId);
  if (!registro) return null;
  if (registro.channel !== channel || (registro.actor_id || null) !== (actorId || null)) return null;
  return projetar(registro);
}

export { randomUUID };
