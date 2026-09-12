/**
 * domainEvents/canonicalEnvelope.js
 *
 * FASE 2 — EVENT CONTRACT FOUNDATION (MASTER NIGHT SHIFT, 26/08/2026).
 * Opção A aprovada pelo usuário: consolidar o ENVELOPE sem quebrar
 * nenhum evento existente e sem alterar semântica funcional de nenhum
 * domínio.
 *
 * ENVELOPE-ALVO (especificação do usuário):
 *   type, version, aggregate, aggregateId, occurredAt, actorId,
 *   correlationId, source, payload
 *
 * COMPATIBILIDADE — mapeamento evento legado → contrato-alvo:
 *
 *   Eventos construídos por eventFactory.js (catálogo oficial) já usam
 *   um envelope quase equivalente, só que com nomes em português:
 *
 *     tipo      → alias  type
 *     timestamp → alias  occurredAt
 *     entidade.tipo → alias aggregate
 *     entidade.id   → alias aggregateId
 *     origem    → alias  source
 *     versao    → alias  version
 *     metadata.correlationId → alias correlationId
 *
 *   Eventos inline (financialEngine/events.js, workflowEvents.js,
 *   workflowExecutor.js) só têm `{ tipo, payload, timestamp }` — os
 *   campos novos ficam ausentes/null quando não há informação confiável
 *   para preenchê-los (ex.: correlationId nunca é inventado — ver nota
 *   abaixo).
 *
 * REGRA DE OURO — NUNCA QUEBRAR O EXISTENTE:
 *   1. NUNCA remover, renomear ou sobrescrever um campo já existente no
 *      evento (`tipo`, `payload`, `timestamp`, `id`, `origem`, `entidade`,
 *      `versao`, `metadata` continuam exatamente como eram).
 *   2. NUNCA mutar o objeto de evento original — `eventFactory.js`
 *      produz eventos com `Object.freeze()`; construímos sempre uma cópia
 *      nova (`{ ...event, ...camposNovos }`).
 *   3. Os campos novos só são ADICIONADOS quando ainda não existem no
 *      evento (nunca sobrescrevem um campo de mesmo nome que o próprio
 *      produtor já tenha definido).
 *
 * correlationId / actorId — implementados SOMENTE onde já existe
 * contexto confiável (nunca gerados arbitrariamente só para preencher o
 * campo, por instrução explícita do usuário):
 *   - correlationId: hoje só existe em `metadata.correlationId`
 *     (eventFactory.js já reserva o campo, hoje sempre `null` — nenhum
 *     produtor ainda o preenche). Copiado quando presente; `null` quando
 *     ausente — nunca inventado aqui.
 *   - actorId: deve ser o identificador técnico estável (`user.id`),
 *     nunca e-mail/nome. Hoje nenhum produtor declara isso de forma
 *     confiável e uniforme (workflowEvents.js manda `ctx?.usuario`, que é
 *     texto livre, não confirmado como `user.id`) — por isso, nesta fase,
 *     `actorId` fica `null` quando não há uma fonte técnica inequívoca.
 *     Ver KNOWN_BUGS / dívida técnica desta wave para o plano de
 *     preenchimento real quando cada domínio for integrado.
 *
 * version — CONTRACT version do envelope, distinta de `payload.versao`
 * (campo de domínio que alguns payloads podem ter com semântica própria,
 * ex.: versão de um contrato de paciente). Eventos do catálogo oficial já
 * têm `versao` no NÍVEL DO ENVELOPE (não dentro de payload) com o
 * significado de versão de contrato — usado como `version` aqui. Eventos
 * inline sem esse campo recebem `version: 1` (primeira versão implícita,
 * nunca migração forçada).
 *
 * unknown-type handling: tipo fora de todos os catálogos conhecidos →
 * LOG apenas (via console.warn), NUNCA rejeita/derruba a publicação — o
 * bus já é permissivo com eventos malformados hoje
 * (`eventPlatformAudit.conformance.test.js` fixa esse comportamento como
 * esperado: `publish({semTipo:true})` não lança). Rejeitar aqui seria
 * quebrar esse contrato já pinado.
 */

import { isTipoCatalogado } from './canonicalCatalog';

// Tipos já avisados nesta sessão do processo — evita spam de log a cada
// publish() do mesmo tipo desconhecido (ex.: em loop de testes/dev).
const _tiposDesconhecidosJaAvisados = new Set();

function _avisarTipoDesconhecido(tipo) {
  if (_tiposDesconhecidosJaAvisados.has(tipo)) return;
  _tiposDesconhecidosJaAvisados.add(tipo);
  // eslint-disable-next-line no-console
  console.warn(
    `[domainEvents/canonicalEnvelope] tipo de evento fora do catálogo canônico: '${tipo}'. ` +
    'Publicação NÃO foi bloqueada (unknown → log, nunca reject). ' +
    'Se este tipo for legítimo, adicione-o a domainEvents/eventTypes.js.'
  );
}

/**
 * Constrói o envelope canônico a partir de um evento existente, como uma
 * função pura e aditiva — nunca muta `event`, nunca sobrescreve um campo
 * que já exista nele.
 *
 * @param {object} event — evento no formato atual (catálogo oficial ou
 *                          inline), sempre com `.tipo` string válido
 *                          (garantido pelo chamador — ver bus.js publish()).
 * @returns {object} novo objeto: `event` + campos canônicos adicionados
 */
export function toCanonicalEnvelope(event) {
  if (!isTipoCatalogado(event.tipo)) {
    _avisarTipoDesconhecido(event.tipo);
  }

  const enriched = { ...event };

  if (enriched.type === undefined) {
    enriched.type = event.tipo;
  }

  if (enriched.occurredAt === undefined) {
    enriched.occurredAt = typeof event.timestamp === 'string' ? event.timestamp : new Date().toISOString();
  }

  if (enriched.aggregate === undefined) {
    enriched.aggregate = event.entidade?.tipo ?? null;
  }

  if (enriched.aggregateId === undefined) {
    enriched.aggregateId = event.entidade?.id ?? null;
  }

  if (enriched.source === undefined) {
    enriched.source = event.origem ?? null;
  }

  if (enriched.version === undefined) {
    enriched.version = typeof event.versao === 'number' ? event.versao : 1;
  }

  if (enriched.correlationId === undefined) {
    enriched.correlationId = event.metadata?.correlationId ?? null;
  }

  if (enriched.actorId === undefined) {
    // Nenhuma fonte técnica inequívoca de user.id hoje — ver nota acima.
    // Nunca usar e-mail/nome como actorId, mesmo que estivesse disponível.
    enriched.actorId = event.metadata?.actorId ?? null;
  }

  return enriched;
}

/**
 * Middleware para registrar em `eventBus.use(...)`. Aplica
 * `toCanonicalEnvelope` a todo evento publicado, com fail-open: qualquer
 * erro inesperado aqui é engolido pelo próprio `publish()` do bus (ver
 * `bus.js`: `try { processedEvent = mw(processedEvent) ?? processedEvent }
 * catch (_) {}`) — mas cobrimos com try/catch local também, por defesa em
 * profundidade, retornando o evento original sem enriquecimento em caso
 * de falha (nunca bloqueia a publicação).
 *
 * @param {object} event
 * @returns {object}
 */
export function canonicalEnvelopeMiddleware(event) {
  try {
    return toCanonicalEnvelope(event);
  } catch (_e) {
    return event;
  }
}
