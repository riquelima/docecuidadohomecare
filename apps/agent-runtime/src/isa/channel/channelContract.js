// channelContract.js — Missao 012 (Omnichannel Foundation), secao 1:
// OMNICHANNEL CONTRACT.
//
// Contrato CANONICO de mensagem de ENTRADA multicanal — a camada que fica
// ANTES do contrato de ingress da ISA (`isa/isaIngress.js`, Missao 011).
// Relacao entre os dois contratos (deliberada, nao acidental):
//
//   CANAL (bruto, especifico) -> [este modulo] -> envelope OMNICHANNEL
//     (messageId/channel/channelMessageId/sender/recipient/identity/
//      message/attachments/timestamp/correlationId/metadata)
//     -> `paraIsaIngress()` -> subconjunto compativel com
//        `isaIngress.normalizarIngress()` (Missao 011, NAO alterado)
//        -> `isaCore.processarSolicitacao()`.
//
// Isto preserva a fundacao da Missao 011 intacta (zero mudanca nos 11
// modulos de `isa/*.js`) e concentra toda a responsabilidade nova
// (idempotencia, messageId, recipient, metadata, deduplicacao) numa
// camada estritamente anterior ao pipeline ja congelado.
//
// Fail-closed, mesmo racional de `isaIngress.js`: campo obrigatorio
// ausente ou malformado nunca e inferido — a entrada e rejeitada com
// `ChannelValidationError`.
import { randomUUID } from 'node:crypto';
import { CANAIS_SUPORTADOS } from '../isaIngress.js';

export { CANAIS_SUPORTADOS };

export class ChannelValidationError extends Error {
  constructor(motivo, camposFaltando = []) {
    super(motivo);
    this.name = 'ChannelValidationError';
    this.camposFaltando = camposFaltando;
  }
}

// registro de idempotencia — EM MEMORIA de processo (mesmo padrao de
// `isaAudit.js`/`approvalLayer.js`): chave `${channel}::${channelMessageId}`
// -> primeiro envelope canonico processado para aquela chave. Nao e
// promovido a collection persistida nesta missao (mesma razao de
// `isaAudit.js`: fundacao, sem operacao critica, promovivel quando uma
// missao futura precisar de dedup entre reinicios do processo).
const registroIdempotencia = new Map();

function agoraISO() {
  return new Date().toISOString();
}

/**
 * Verifica se `channel`+`channelMessageId` ja foi visto antes. Retorna o
 * envelope canonico da primeira vez que foi visto, ou `null` se e inedito.
 * `channelMessageId` ausente NUNCA e deduplicado (cada mensagem sem id
 * proprio do canal e tratada como unica — dedup exige um identificador
 * estavel fornecido pelo canal, nunca inventado aqui).
 */
export function verificarDuplicata(channel, channelMessageId) {
  if (!channelMessageId) return null;
  return registroIdempotencia.get(`${channel}::${channelMessageId}`) || null;
}

function registrarIdempotencia(envelope) {
  if (!envelope.channelMessageId) return;
  const chave = `${envelope.channel}::${envelope.channelMessageId}`;
  if (!registroIdempotencia.has(chave)) {
    registroIdempotencia.set(chave, envelope);
  }
}

/**
 * Determina o status de identidade recebida do canal, ANTES de passar
 * adiante para `isaIdentity.resolverIdentidade` (Missao 011, inalterado).
 * Este modulo nao resolve identidade — apenas classifica o FORMATO do que
 * o canal enviou, para permitir a secao 4 do enunciado ("identidade
 * valida/desconhecida/ambigua/nao autorizado" — o "nao autorizado" e
 * responsabilidade do adaptador/Policy Layer, nao deste contrato).
 *
 *   'valida'     — {tipo, id} completos.
 *   'ausente'    — nenhum campo `identity` (pode haver `sender`).
 *   'ambigua'    — `identity` presente mas incompleta (ex.: so `tipo`, ou
 *                  so `id`, ou tipos errados) — NUNCA repassada adiante
 *                  como se fosse valida (ver `paraIsaIngress`).
 */
export function classificarIdentidadeCanal(identity) {
  if (identity === null || identity === undefined) return 'ausente';
  if (typeof identity !== 'object') return 'ambigua';
  const temTipo = typeof identity.tipo === 'string' && identity.tipo.length > 0;
  const temId = typeof identity.id === 'string' && identity.id.length > 0;
  if (temTipo && temId) return 'valida';
  if (!temTipo && !temId) return 'ausente';
  return 'ambigua';
}

/**
 * Normaliza e valida um payload bruto vindo de QUALQUER adaptador de canal
 * no contrato omnichannel canonico (enunciado secao 1). Nao sabe nada de
 * HTTP/WhatsApp/etc — quem traduz do formato bruto do canal para este
 * payload e o adaptador (`channelAdapter.js`/`apiChannelAdapter.js`).
 *
 * Campos: messageId (gerado se ausente), channel (obrigatorio, um dos
 * CANAIS_SUPORTADOS), channelMessageId (opcional — chave de idempotencia),
 * sender, recipient, identity, message, attachments, timestamp (gerado se
 * ausente), correlationId (gerado se ausente), metadata (default {}).
 *
 * @throws {ChannelValidationError}
 */
export function normalizarEntradaCanal(payloadBruto) {
  const bruto = payloadBruto && typeof payloadBruto === 'object' ? payloadBruto : {};
  const camposFaltando = [];

  if (!bruto.channel || typeof bruto.channel !== 'string') {
    camposFaltando.push('channel');
  } else if (!CANAIS_SUPORTADOS.includes(bruto.channel)) {
    throw new ChannelValidationError(
      `channelContract.normalizarEntradaCanal: canal '${bruto.channel}' nao suportado (use um de ${CANAIS_SUPORTADOS.join(', ')})`,
      ['channel']
    );
  }

  const temMensagem = typeof bruto.message === 'string' && bruto.message.trim().length > 0;
  const temAnexo = Array.isArray(bruto.attachments) && bruto.attachments.length > 0;
  if (!temMensagem && !temAnexo) {
    camposFaltando.push('message|attachments');
  }

  const statusIdentidade = classificarIdentidadeCanal(bruto.identity ?? null);
  if (statusIdentidade === 'ambigua') {
    throw new ChannelValidationError(
      "channelContract.normalizarEntradaCanal: identidade ambigua — 'identity' precisa trazer {tipo, id} completos, ou ser omitido",
      ['identity']
    );
  }

  if (camposFaltando.length > 0) {
    throw new ChannelValidationError(
      `channelContract.normalizarEntradaCanal: entrada invalida — campo(s) obrigatorio(s) ausente(s): ${camposFaltando.join(', ')}`,
      camposFaltando
    );
  }

  const envelope = Object.freeze({
    messageId: bruto.messageId || `msg:${randomUUID()}`,
    channel: bruto.channel,
    channelMessageId: bruto.channelMessageId ?? null,
    sender: bruto.sender ?? null,
    recipient: bruto.recipient ?? null,
    identity: statusIdentidade === 'valida' ? { tipo: bruto.identity.tipo, id: bruto.identity.id, organizacaoId: bruto.identity.organizacaoId ?? null } : null,
    message: temMensagem ? bruto.message.trim() : '',
    attachments: temAnexo ? Object.freeze([...bruto.attachments]) : Object.freeze([]),
    intent: bruto.intent ?? null,
    context: bruto.context ?? null,
    timestamp: bruto.timestamp || agoraISO(),
    correlationId: bruto.correlationId || `isa:channel:${randomUUID()}`,
    metadata: Object.freeze({ ...(bruto.metadata || {}) }),
  });

  registrarIdempotencia(envelope);
  return envelope;
}

/**
 * Projeta o envelope omnichannel canonico no subconjunto de campos que
 * `isaIngress.normalizarIngress` (Missao 011) espera. Campos exclusivos do
 * contrato omnichannel (messageId, channelMessageId, recipient, metadata)
 * NAO atravessam para a ISA — sao responsabilidade do adaptador/resposta
 * de canal (`channelResponse.js`), nunca do pipeline interno da ISA.
 */
export function paraIsaIngress(envelopeCanal) {
  return {
    channel: envelopeCanal.channel,
    sender: envelopeCanal.sender,
    identity: envelopeCanal.identity,
    message: envelopeCanal.message,
    attachments: envelopeCanal.attachments,
    intent: envelopeCanal.intent,
    context: envelopeCanal.context,
    correlationId: envelopeCanal.correlationId,
    timestamp: envelopeCanal.timestamp,
  };
}

/** Uso exclusivo de teste — limpa o registro de idempotencia em memoria. */
export function _resetParaTeste() {
  registroIdempotencia.clear();
}
