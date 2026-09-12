// isaIngress.js — Missao 011 (ISA Foundation), etapa 1/8: INGRESS.
//
// Contrato normalizado de entrada da ISA — independente de canal (canal e
// so mais um campo do envelope, docs/ai/OMNICHANNEL-ARCHITECTURE.md: "canal
// nunca define dominio"). Nenhum canal real (WhatsApp/Telegram/...) e
// integrado nesta missao — este modulo so define e valida a FORMA do
// envelope que um futuro adaptador de canal (IWA, e-mail, portal, API,
// webhook) devera produzir.
//
// Fail-closed por desenho: campos ausentes NAO sao inferidos com valor
// arbitrario — ou tem um default seguro e documentado (attachments=[],
// identity=null, ...), ou a entrada e rejeitada com IngressValidationError
// (nunca um "melhor esforco" silencioso que mascare dado faltante).
import { randomUUID } from 'node:crypto';

export class IngressValidationError extends Error {
  constructor(motivo, camposFaltando = []) {
    super(motivo);
    this.name = 'IngressValidationError';
    this.camposFaltando = camposFaltando;
  }
}

/** Canais aceitos nesta fundacao — espelha exatamente os 8 canais nomeados
 *  em docs/ai/OMNICHANNEL-ARCHITECTURE.md (nenhuma integracao real ainda,
 *  apenas o valor do campo `channel` do contrato). 'internal' cobre eventos
 *  de sistema (nao humanos) que tambem devem passar pelo mesmo pipeline. */
export const CANAIS_SUPORTADOS = Object.freeze([
  'whatsapp', 'telegram', 'email', 'sms', 'formulario', 'portal', 'api', 'webhook', 'internal',
]);

/**
 * Normaliza e valida um payload bruto de entrada no contrato comum da ISA.
 *
 * Campos do contrato (enunciado, secao 2): channel, sender, identity,
 * message, attachments, intent, context, correlationId, timestamp.
 *
 * Obrigatorio: `channel` (precisa ser um dos CANAIS_SUPORTADOS) e pelo
 * menos um entre `message`/`attachments` no-vazio (uma solicitacao sem
 * nenhum conteudo nao e uma solicitacao valida). Todo o resto tem default
 * seguro. `correlationId`/`timestamp` sao gerados aqui se ausentes — ISTO
 * acontece MESMO em caso de falha de validacao (ver isaCore.js), para que
 * toda tentativa de ingress, valida ou nao, seja auditavel com um
 * correlationId estavel.
 *
 * @throws {IngressValidationError} entrada invalida (fail-closed).
 */
export function normalizarIngress(payloadBruto) {
  const bruto = payloadBruto && typeof payloadBruto === 'object' ? payloadBruto : {};
  const camposFaltando = [];

  if (!bruto.channel || typeof bruto.channel !== 'string') {
    camposFaltando.push('channel');
  } else if (!CANAIS_SUPORTADOS.includes(bruto.channel)) {
    throw new IngressValidationError(
      `isaIngress.normalizarIngress: canal '${bruto.channel}' nao suportado (use um de ${CANAIS_SUPORTADOS.join(', ')})`,
      ['channel']
    );
  }

  const temMensagem = typeof bruto.message === 'string' && bruto.message.trim().length > 0;
  const temAnexo = Array.isArray(bruto.attachments) && bruto.attachments.length > 0;
  if (!temMensagem && !temAnexo) {
    camposFaltando.push('message|attachments');
  }

  if (camposFaltando.length > 0) {
    throw new IngressValidationError(
      `isaIngress.normalizarIngress: entrada invalida — campo(s) obrigatorio(s) ausente(s): ${camposFaltando.join(', ')}`,
      camposFaltando
    );
  }

  return Object.freeze({
    channel: bruto.channel,
    sender: bruto.sender ?? null,
    identity: bruto.identity ?? null,
    message: temMensagem ? bruto.message.trim() : '',
    attachments: temAnexo ? Object.freeze([...bruto.attachments]) : Object.freeze([]),
    intent: bruto.intent ?? null,
    context: bruto.context ?? null,
    correlationId: bruto.correlationId || `isa:ingress:${randomUUID()}`,
    timestamp: bruto.timestamp || new Date().toISOString(),
  });
}

/**
 * Gera um correlationId de fallback para uso EXCLUSIVO quando o proprio
 * `normalizarIngress` lanca (a entrada nao pode ser normalizada, mas a
 * tentativa ainda precisa de um identificador auditavel — ver
 * isaCore.js/isaAudit.js). Nunca reaproveitado como correlationId de uma
 * solicitacao valida.
 */
export function gerarCorrelationIdFallback() {
  return `isa:ingress-invalido:${randomUUID()}`;
}
