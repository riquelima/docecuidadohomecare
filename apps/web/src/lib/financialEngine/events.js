/**
 * financialEngine/events.js
 * Integração com DomainEventBus — consumir e publicar eventos financeiros.
 * Lazy import do eventBus para evitar dependência circular.
 *
 * EVENT PLATFORM Fase 2 (correção de mecanismo, achado da auditoria Fase 1):
 * as 3 funções abaixo chamavam `eventBus.publish(tipo, evento)` com 2
 * argumentos — `DomainEventBus.publish(event)` só lê o 1º argumento, então
 * a publicação era descartada silenciosamente (o `evento` já corretamente
 * montado nunca chegava a ser distribuído). Corrigido para o contrato
 * oficial de 1 argumento: `eventBus.publish(evento)`. Nenhum `tipo`, campo
 * de `payload` ou regra de cálculo foi alterado — só a chamada ao bus.
 *
 * Imports: errorCodes, logger.
 */

import { CODIGOS_FE, criarObservacao } from './errorCodes.js';
import { logEvento, logErro, logAviso } from './logger.js';

// ─── Publicar eventos financeiros ─────────────────────────────────────────────

/**
 * Publica ReceitaPrevistaAtualizada após consolidarMes.
 * @param {{ pacienteId, mes, valorReceber, tipoCobranca }} payload
 */
export const publicarReceitaPrevistaAtualizada = async (payload) => {
  try {
    const { eventBus } = await import('@/lib/domainEvents');
    const evento = {
      tipo:      'ReceitaPrevistaAtualizada',
      payload: {
        paciente_id:   payload.pacienteId,
        mes:           payload.mes,
        valor_receber: payload.valorReceber,
        tipo_cobranca: payload.tipoCobranca,
        motor:         'FinancialEngine',
      },
      timestamp: new Date().toISOString(),
    };
    eventBus.publish(evento);
    logEvento('ReceitaPrevistaAtualizada', payload);
  } catch (err) {
    // Fail-open: evento falha sem bloquear operação financeira
    logErro('publicarReceitaPrevistaAtualizada', err);
  }
};

/**
 * Publica o evento de atualização do fluxo de caixa após um pagamento ou
 * recebimento ser efetivado. Propaga `payload.tipo` quando informado pelo
 * chamador (ex.: `usePagamentos.js`/`useRecebimentos.js` publicam
 * `'PagamentoEfetuado'`/`'RecebimentoEfetuado'`) — corrigido para não mais
 * sobrescrever esse `tipo` com um valor fixo, o que fazia o evento
 * realmente disparado nunca corresponder a nenhum `subscribe()` registrado
 * (ver `registrarConsumidores` acima, que já esperava esses dois tipos).
 * Sem `payload.tipo`, mantém o padrão histórico `'FluxoCaixaAtualizado'`.
 * @param {{ mes, saldo, entradas, saidas, tipo? }} payload
 */
export const publicarFluxoCaixaAtualizado = async (payload) => {
  try {
    const { eventBus } = await import('@/lib/domainEvents');
    const tipoEvento = payload?.tipo || 'FluxoCaixaAtualizado';
    const evento = {
      tipo:    tipoEvento,
      payload: { ...payload, motor: 'FinancialEngine' },
      timestamp: new Date().toISOString(),
    };
    eventBus.publish(evento);
    logEvento(tipoEvento, payload);
  } catch (err) {
    logErro('publicarFluxoCaixaAtualizado', err);
  }
};

/**
 * Publica MargemAtualizada após cálculo de KPIs.
 * @param {{ mes, margemBruta, margemBrutaPercent, lucroLiquido }} payload
 */
export const publicarMargemAtualizada = async (payload) => {
  try {
    const { eventBus } = await import('@/lib/domainEvents');
    const evento = {
      tipo:    'MargemAtualizada',
      payload: { ...payload, motor: 'FinancialEngine' },
      timestamp: new Date().toISOString(),
    };
    eventBus.publish(evento);
    logEvento('MargemAtualizada', payload);
  } catch (err) {
    logErro('publicarMargemAtualizada', err);
  }
};

// TASK-AUD-006: publicarConsolidacaoMensalAtualizada removida — publicava o
// evento 'ConsolidacaoMensalAtualizada', que só era disparado pelo fluxo
// legado de consolidação mensal (usePagamentos.consolidarCompetencia,
// useRecebimentos.consolidarMes, workflowExecutor.publicarEventosConsolidacao),
// todos eliminados. Ver domainEvents/eventTypes.js e registry.js.

// ─── Consumir eventos de outros motores ──────────────────────────────────────

/**
 * FASE 3 — CACHE FOUNDATION (Night Shift, 26/08/2026).
 * Invalida o cache TTL de `resolver.js` sempre que um dos 3 eventos abaixo é
 * consumido — GARANTIA DE PLATAFORMA, independente de qual handler (padrão
 * de log ou um custom fornecido pelo chamador via `registrarConsumidores(
 * handlers)`) processa o evento em seguida. Antes desta fase, os handlers
 * padrão só logavam (`logEvento`) — `invalidarCacheFE()` nunca era chamado
 * a partir daqui, apesar de `PagamentoEfetuado`/`RecebimentoEfetuado`/
 * `EscalaGerada` já dispararem de verdade em produção (`usePagamentos.js`,
 * `useRecebimentos.js`, `workflowExecutor.js`) — gap real de até 5min
 * (CACHE_TTL_MS) de dado financeiro stale após um pagamento/recebimento,
 * encontrado pela auditoria de caches desta fase.
 *
 * Import dinâmico (mesmo padrão já usado nas funções de `publicar*` acima
 * para `@/lib/domainEvents`) — mantém a ordem topológica documentada no
 * topo de `index.js` (events.js não ganha uma dependência ESTÁTICA de
 * resolver.js; resolver.js continua livre para depender de events.js no
 * futuro sem risco de ciclo). Fail-open: nunca lança, nunca impede o
 * consumo do evento nem os handlers (padrão ou custom) de rodar.
 */
const _invalidarCacheFinanceiro = async (origemEvento) => {
  try {
    const { invalidarCacheFE } = await import('./resolver.js');
    invalidarCacheFE();
    logEvento(`cache-invalidado:${origemEvento}`);
  } catch (err) {
    logErro('_invalidarCacheFinanceiro', err);
  }
};

// A0.1: guard de idempotência — impede múltiplos registros ao longo da vida da app
let _consumidoresRegistrados = false;

/**
 * Registra os consumidores de eventos financeiros no DomainEventBus.
 * Deve ser chamado uma vez na inicialização do FinancialEngine (App.jsx).
 * Idempotente: chamadas subsequentes são ignoradas.
 *
 * Eventos consumidos:
 *   EscalaGerada          → notifica que novos atendimentos podem ter sido criados
 *   PagamentoEfetuado     → atualiza saldo a pagar
 *   RecebimentoEfetuado   → atualiza saldo a receber
 *
 * @param {Object} [handlers] — callbacks opcionais; usa handlers de log como padrão
 * @param {Function} [handlers.onEscalaGerada]
 * @param {Function} [handlers.onPagamento]
 * @param {Function} [handlers.onRecebimento]
 */
export const registrarConsumidores = async (handlers = {}) => {
  // A0.1: idempotência — chamadas duplicadas são silenciosamente ignoradas
  if (_consumidoresRegistrados) {
    logAviso('registrarConsumidores já executado — ignorando chamada duplicada');
    return;
  }
  try {
    const { eventBus } = await import('@/lib/domainEvents');

    // Handlers padrão: logging de rastreabilidade quando nenhum callback externo fornecido
    const onEscalaGerada  = handlers.onEscalaGerada  || ((ev) => logEvento('EscalaGerada recebida', { pacienteId: ev?.payload?.pacienteId }));
    const onPagamento     = handlers.onPagamento     || ((ev) => logEvento('PagamentoEfetuado recebido', { id: ev?.payload?.pagamento_id }));
    const onRecebimento   = handlers.onRecebimento   || ((ev) => logEvento('RecebimentoEfetuado recebido', { id: ev?.payload?.recebimento_id }));

    // EscalaGerada → KPIs devem ser recalculados
    eventBus.subscribe('EscalaGerada', (evento) => {
      logEvento('consumindo:EscalaGerada', { pacienteId: evento?.payload?.pacienteId });
      _invalidarCacheFinanceiro('EscalaGerada');
      try { onEscalaGerada(evento); } catch (e) { logErro('consumidor:EscalaGerada', e); }
    });

    // PagamentoEfetuado → saldo a pagar diminuiu
    eventBus.subscribe('PagamentoEfetuado', (evento) => {
      logEvento('consumindo:PagamentoEfetuado', { id: evento?.payload?.pagamento_id });
      _invalidarCacheFinanceiro('PagamentoEfetuado');
      try { onPagamento(evento); } catch (e) { logErro('consumidor:PagamentoEfetuado', e); }
    });

    // RecebimentoEfetuado → saldo a receber diminuiu
    eventBus.subscribe('RecebimentoEfetuado', (evento) => {
      logEvento('consumindo:RecebimentoEfetuado', { id: evento?.payload?.recebimento_id });
      _invalidarCacheFinanceiro('RecebimentoEfetuado');
      try { onRecebimento(evento); } catch (e) { logErro('consumidor:RecebimentoEfetuado', e); }
    });

    _consumidoresRegistrados = true;
    logAviso('FinancialEngine: consumidores registrados no DomainEventBus');
  } catch (err) {
    logErro('registrarConsumidores', err);
  }
};

/** Retorna se os consumidores já foram registrados (útil para testes e status()). */
export const consumidoresRegistrados = () => _consumidoresRegistrados;
