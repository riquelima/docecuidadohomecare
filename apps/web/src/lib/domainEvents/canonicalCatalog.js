/**
 * domainEvents/canonicalCatalog.js
 *
 * FASE 2 — EVENT CONTRACT FOUNDATION (MASTER NIGHT SHIFT, 26/08/2026).
 * Opção A aprovada: consolidar o CATÁLOGO/CONTRATO sem alterar
 * comportamento funcional de nenhum domínio.
 *
 * Antes desta auditoria, o sistema tinha 4 catálogos paralelos +
 * literais inline nunca declarados em catálogo nenhum:
 *
 *   1. domainEvents/eventTypes.js         (TIPOS_EVENTO)            — catálogo principal
 *   2. domainEvents/registry.js           (EVENT_REGISTRY)          — metadados de integração
 *   3. coverageEngine/registry.js         (COVERAGE_EVENTS_REGISTRY)— catálogo local do CoverageEngine
 *   4. workflowEngine/workflowEvents.js   (WF_EVENTOS + WF_EVENTOS_CONSUMIDOS) — catálogo local do WorkflowEngine
 *   5. literais inline em workflowExecutor.js — nunca catalogados (ver INLINE_DISCOVERED_TYPES)
 *
 * ESTE MÓDULO NÃO SUBSTITUI NENHUM DOS 4 CATÁLOGOS ACIMA — cada um
 * continua sendo a fonte de verdade para seu próprio domínio/consumidor
 * já existente (Opção A: não fazer big-bang, não alterar quem já importa
 * os catálogos originais). Este módulo é uma VIEW de leitura, aditiva,
 * agregando os 4 + os literais inline descobertos, usada por:
 *
 *   (a) canonicalEnvelope.js — validação/log de tipo desconhecido
 *       (nunca bloqueia publish(), só registra em log — ver ali);
 *   (b) descoberta centralizada para quem for integrar um novo domínio.
 *
 * ZERO side effects. ZERO mutação dos catálogos de origem. ZERO import de
 * `domainEvents/index.js` (evita ciclo — os catálogos de origem importados
 * aqui não importam domainEvents estaticamente, só via lazy `import()`
 * dentro de funções, o que não cria ciclo de inicialização).
 */

import { TIPOS_EVENTO } from './eventTypes';
import { EVENT_REGISTRY } from './registry';
import { COVERAGE_EVENTS_REGISTRY } from '@/lib/coverageEngine/registry';
import { WF_EVENTOS, WF_EVENTOS_CONSUMIDOS } from '@/lib/workflowEngine/workflowEvents';

/**
 * Tipos de evento publicados apenas como literal inline em
 * `workflowEngine/workflowExecutor.js`, nunca declarados em nenhum dos 4
 * catálogos antes desta auditoria (Fase 2, 26/08/2026). Confirmados por
 * leitura direta do código-fonte, não inferidos:
 *
 *   - PropostaConvertida                  (workflowExecutor.js ~L2660)
 *   - SubstituicaoPersistida              (workflowExecutor.js ~L2707, dinâmico)
 *   - SubstituicaoAguardandoConfirmacao   (workflowExecutor.js ~L2717, dinâmico)
 *   - ReajusteContratual                  (workflowExecutor.js ~L2824)
 *   - PlanoAssistencialAtualizado         (workflowExecutor.js ~L2841)
 *   - ContratoRenovado                    (workflowExecutor.js ~L3009)
 *   - ContratoAtivado                     (workflowExecutor.js ~L4481)
 *
 * Mantidos aqui como catálogo de DESCOBERTA — deliberadamente NÃO
 * promovidos a `TIPOS_EVENTO` nesta fase (Opção A: fundação de contrato,
 * não refatoração de domínio) para não ampliar o raio de mudança além do
 * necessário. Candidatos naturais à promoção quando o domínio
 * Contratos/Workflow for efetivamente integrado à nova arquitetura
 * (Fase 5+ — Escalas/Cobertura, ou uma fase futura dedicada a Contratos).
 */
export const INLINE_DISCOVERED_TYPES = Object.freeze([
  'PropostaConvertida',
  'SubstituicaoPersistida',
  'SubstituicaoAguardandoConfirmacao',
  'ReajusteContratual',
  'PlanoAssistencialAtualizado',
  'ContratoRenovado',
  'ContratoAtivado',
]);

const _todosOsTipos = new Set([
  ...Object.values(TIPOS_EVENTO),
  ...Object.keys(EVENT_REGISTRY),
  ...Object.keys(COVERAGE_EVENTS_REGISTRY),
  ...Object.values(WF_EVENTOS),
  ...WF_EVENTOS_CONSUMIDOS,
  ...INLINE_DISCOVERED_TYPES,
]);

/**
 * Lista completa (sem duplicatas) de todos os tipos de evento conhecidos
 * no sistema, agregando os 4 catálogos pré-existentes + o catálogo de
 * descoberta inline.
 * @returns {string[]}
 */
export function listarTodosOsTiposConhecidos() {
  return Array.from(_todosOsTipos);
}

/**
 * true se `tipo` aparece em QUALQUER um dos 4 catálogos pré-existentes ou
 * na lista de descoberta inline. Usado apenas para log informativo em
 * `canonicalEnvelope.js` — nunca para bloquear publish() (ver nota de
 * compatibilidade lá: "unknown → log, nunca reject/derrubar o sistema").
 * @param {string} tipo
 * @returns {boolean}
 */
export function isTipoCatalogado(tipo) {
  return _todosOsTipos.has(tipo);
}

/**
 * Origem(ns) onde um tipo foi encontrado — só para diagnóstico/debug
 * manual (não usado no caminho crítico de publish/subscribe).
 * @param {string} tipo
 * @returns {string[]}
 */
export function origensDoTipo(tipo) {
  const origens = [];
  if (Object.values(TIPOS_EVENTO).includes(tipo)) origens.push('domainEvents/eventTypes.js');
  if (Object.prototype.hasOwnProperty.call(EVENT_REGISTRY, tipo)) origens.push('domainEvents/registry.js');
  if (Object.prototype.hasOwnProperty.call(COVERAGE_EVENTS_REGISTRY, tipo)) origens.push('coverageEngine/registry.js');
  if (Object.values(WF_EVENTOS).includes(tipo) || WF_EVENTOS_CONSUMIDOS.includes(tipo)) origens.push('workflowEngine/workflowEvents.js');
  if (INLINE_DISCOVERED_TYPES.includes(tipo)) origens.push('workflowExecutor.js (inline, não catalogado)');
  return origens;
}
