/**
 * domainEvents/logger.js
 *
 * Logger centralizado do DomainEventBus.
 * ZERO imports — leaf node da árvore de dependências.
 *
 * Formato padrão:
 *   [DomainEvent] | <Tipo> | origem=<motor> | entidade=<tipo>:<id> | id=<uuid> | <timestamp> | payload=<resumo>
 *
 * Nenhum console.* deve existir fora deste arquivo no módulo domainEvents.
 *
 * Sprint M4 — Domain Event Architecture
 */

const PREFIX = '[DomainEvent]';
const _ts = () => new Date().toISOString();
const _resumirPayload = (payload) => {
  try {
    const str = JSON.stringify(payload);
    return str.length > 200 ? str.slice(0, 200) + '…' : str;
  } catch {
    return '[payload não serializável]';
  }
};

// ── Publicação ────────────────────────────────────────────────────────────────

/**
 * Loga a publicação de um evento no barramento.
 * @param {object} event — evento de domínio completo
 */
export function logPublicacao(event) {
  console.info(
    `${PREFIX} | PUBLISH | ${event.tipo} | origem=${event.origem} | entidade=${event.entidade?.tipo}:${event.entidade?.id} | id=${event.id} | ${_ts()} | payload=${_resumirPayload(event.payload)}`
  );
}

// ── Subscrição ────────────────────────────────────────────────────────────────

/**
 * Loga o registro de um subscriber.
 * @param {string} tipo        — tipo do evento
 * @param {string} handlerName — nome da função handler (para rastreabilidade)
 */
export function logSubscricao(tipo, handlerName) {
  console.info(
    `${PREFIX} | SUBSCRIBE | tipo=${tipo} | handler=${handlerName || 'anônimo'} | ${_ts()}`
  );
}

/**
 * Loga a remoção de um subscriber.
 * @param {string} tipo
 * @param {string} handlerName
 */
export function logUnsubscricao(tipo, handlerName) {
  console.info(
    `${PREFIX} | UNSUBSCRIBE | tipo=${tipo} | handler=${handlerName || 'anônimo'} | ${_ts()}`
  );
}

// ── Despacho ──────────────────────────────────────────────────────────────────

/**
 * Loga o despacho de um evento para os handlers registrados.
 * @param {string} tipo
 * @param {number} totalHandlers
 * @param {string} eventId
 */
export function logDespacho(tipo, totalHandlers, eventId) {
  console.info(
    `${PREFIX} | DISPATCH | tipo=${tipo} | handlers=${totalHandlers} | id=${eventId} | ${_ts()}`
  );
}

// ── Erros ─────────────────────────────────────────────────────────────────────

/**
 * Loga um erro ocorrido durante o processamento de um evento por um handler.
 * O erro NÃO interrompe outros handlers — apenas é registrado.
 * @param {string} tipo
 * @param {Error}  err
 * @param {object} event
 */
export function logErro(tipo, err, event) {
  console.error(
    `${PREFIX} | ERRO | tipo=${tipo} | erro=${err?.message} | eventId=${event?.id ?? '?'} | ${_ts()}`
  );
}

// ── Avisos e Info ─────────────────────────────────────────────────────────────

/**
 * Aviso do barramento (ex: tipo desconhecido, stub chamado, etc.).
 * @param {string} mensagem
 * @param {object} [ctx]
 */
export function logAviso(mensagem, ctx = {}) {
  console.warn(
    `${PREFIX} | AVISO | ${mensagem} | ${JSON.stringify(ctx)} | ${_ts()}`
  );
}

/**
 * Log informativo genérico do barramento.
 * @param {string} mensagem
 * @param {object} [ctx]
 */
export function logInfo(mensagem, ctx = {}) {
  console.info(
    `${PREFIX} | ${mensagem} | ${JSON.stringify(ctx)} | ${_ts()}`
  );
}
