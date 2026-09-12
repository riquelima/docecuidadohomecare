/**
 * domainEvents/bus.js
 *
 * DomainEventBus — Barramento central de eventos de domínio.
 *
 * PRINCÍPIOS:
 *   - Desacoplado de todos os motores — não importa EscalaEngine, OSE, DocumentEngine.
 *   - Fire-and-forget: publish() NÃO bloqueia o chamador mesmo se handlers falharem.
 *   - Resiliente: erro em um handler não cancela os demais handlers.
 *   - Observável: sistema funciona normalmente sem nenhum subscriber registrado.
 *   - Extensível: stubs para replay, dead letter, retry (implementação futura).
 *
 * GARANTIAS:
 *   - Zero dependências de motores de negócio.
 *   - Handlers são chamados em ordem de registro (insertion order).
 *   - Erros em handlers são capturados e logados — nunca propagados.
 *   - subscribe() retorna função de cleanup (unsubscribe).
 *
 * Sprint M4 — Domain Event Architecture
 */

import { logPublicacao, logSubscricao, logUnsubscricao, logDespacho, logErro, logAviso, logInfo } from './logger';

class DomainEventBus {
  constructor() {
    /**
     * Mapa de tipo → Set<handler>
     * Usamos Set para evitar registro duplicado do mesmo handler.
     * @type {Map<string, Set<Function>>}
     */
    this._subscribers = new Map();

    /**
     * Middlewares para processar eventos antes do dispatch.
     * Ponto de extensão para futura instrumentação (tracing, métricas).
     * @type {Function[]}
     */
    this._middlewares = [];
  }

  // ── Subscrição ──────────────────────────────────────────────────────────────

  /**
   * Registra um handler para um tipo de evento.
   *
   * @param {string}   tipo    — nome do evento (ex: 'EscalaGerada')
   * @param {Function} handler — função (event) => void | Promise<void>
   * @returns {Function}       — função de cleanup: chame-a para desregistrar
   *
   * @example
   * const unsub = eventBus.subscribe('EscalaGerada', (evt) => {
   *   console.log('Escala gerada para:', evt.entidade.id);
   * });
   * // Para remover: unsub()
   */
  subscribe(tipo, handler) {
    if (typeof handler !== 'function') {
      logAviso(`subscribe() — handler não é uma função para tipo '${tipo}'.`, { tipo });
      return () => {};
    }

    if (!this._subscribers.has(tipo)) {
      this._subscribers.set(tipo, new Set());
    }
    this._subscribers.get(tipo).add(handler);
    logSubscricao(tipo, handler.name || 'anônimo');

    // Retorna função de cleanup
    return () => this.unsubscribe(tipo, handler);
  }

  /**
   * Remove um handler de um tipo de evento.
   *
   * @param {string}   tipo
   * @param {Function} handler
   */
  unsubscribe(tipo, handler) {
    const removed = this._subscribers.get(tipo)?.delete(handler) ?? false;
    if (removed) {
      logUnsubscricao(tipo, handler?.name || 'anônimo');
    }
  }

  // ── Publicação ──────────────────────────────────────────────────────────────

  /**
   * Publica um evento no barramento.
   *
   * IMPORTANTE: fire-and-forget — não aguarde este método.
   * O chamador recebe retorno imediato; os handlers rodam em paralelo.
   *
   * @param {object} event — evento criado por eventFactory.js
   * @returns {this}       — chainable
   *
   * @example
   * eventBus.publish(escalaGerada({ pacienteId, gerados: 5, periodo: {...} }));
   * // Não use "await" — é fire-and-forget por design.
   */
  publish(event) {
    if (!event || typeof event.tipo !== 'string') {
      logAviso('publish() chamado sem evento válido.', { event: typeof event });
      return this;
    }

    // Aplicar middlewares (extensão futura: tracing, metrics)
    let processedEvent = event;
    for (const mw of this._middlewares) {
      try { processedEvent = mw(processedEvent) ?? processedEvent; } catch (_) {}
    }

    logPublicacao(processedEvent);

    const handlers = this._subscribers.get(processedEvent.tipo) ?? new Set();
    logDespacho(processedEvent.tipo, handlers.size, processedEvent.id);

    // Disparar todos os handlers em paralelo, ignorando erros individuais
    for (const handler of handlers) {
      Promise.resolve()
        .then(() => handler(processedEvent))
        .catch(err => logErro(processedEvent.tipo, err, processedEvent));
    }

    return this;
  }

  /**
   * Alias semântico de publish() para contextos de "command dispatch".
   * @param {object} event
   * @returns {this}
   */
  dispatch(event) {
    return this.publish(event);
  }

  // ── Middlewares ─────────────────────────────────────────────────────────────

  /**
   * Registra um middleware para pré-processar eventos antes do dispatch.
   * Ponto de extensão para instrumentação, enriquecimento de metadata, etc.
   *
   * @param {Function} fn — (event) => event | void
   * @returns {this}
   */
  use(fn) {
    if (typeof fn === 'function') {
      this._middlewares.push(fn);
    }
    return this;
  }

  // ── Pontos de extensão (stubs) ──────────────────────────────────────────────

  /**
   * STUB — Replay de eventos a partir de um timestamp.
   *
   * Implementação futura: requer persistência de eventos em banco.
   * Será implementado quando a coleção `domain_events` for criada.
   *
   * @param {string} tipo            — tipo de evento a reprocessar
   * @param {string} fromTimestamp   — ISO timestamp de início
   * @returns {Promise<object[]>}    — eventos reprocessados
   */
  async replay(tipo, fromTimestamp) {
    logAviso('replay() ainda não implementado — aguardando Sprint de Persistência de Eventos.', {
      tipo,
      fromTimestamp,
      proxima_sprint: 'M6 — Event Sourcing',
    });
    return [];
  }

  /**
   * STUB — Dead Letter Queue.
   *
   * Implementação futura: armazenar eventos cujos handlers falharam
   * repetidamente para inspeção manual e reprocessamento.
   *
   * @returns {object[]} — eventos na DLQ
   */
  getDeadLetters() {
    logAviso('getDeadLetters() ainda não implementado.', {
      proxima_sprint: 'M6 — Dead Letter Queue',
    });
    return [];
  }

  /**
   * STUB — Retry de um evento específico.
   *
   * Implementação futura: retentar o processamento de um evento
   * que falhou e foi para a Dead Letter Queue.
   *
   * @param {string} eventId
   * @returns {Promise<boolean>}
   */
  async retry(eventId) {
    logAviso('retry() ainda não implementado.', {
      eventId,
      proxima_sprint: 'M6 — Retry Mechanism',
    });
    return false;
  }

  /**
   * STUB — Persist events to database.
   *
   * Implementação futura: persistir todos os eventos publicados
   * em uma coleção `domain_events` no PocketBase para auditoria e replay.
   *
   * @param {boolean} enabled
   * @returns {this}
   */
  enablePersistence(enabled = true) {
    logAviso(`enablePersistence(${enabled}) ainda não implementado.`, {
      proxima_sprint: 'M6 — Event Sourcing',
    });
    return this;
  }

  // ── Diagnóstico ─────────────────────────────────────────────────────────────

  /**
   * Retorna estatísticas do barramento para diagnóstico.
   * @returns {{ [tipo: string]: number }}
   */
  getStats() {
    const stats = { _total_tipos: 0, _total_handlers: 0 };
    for (const [tipo, handlers] of this._subscribers) {
      stats[tipo] = handlers.size;
      stats._total_tipos++;
      stats._total_handlers += handlers.size;
    }
    return stats;
  }

  /**
   * Remove TODOS os subscribers (útil em testes ou hot-reload).
   * @returns {this}
   */
  clear() {
    this._subscribers.clear();
    logInfo('Barramento limpo — todos os subscribers removidos.');
    return this;
  }
}

export default DomainEventBus;
