/**
 * timelineShared/index.js
 * EPIC-CRM-001 — "Melhoria obrigatória #2": Timeline reutilizável.
 *
 * Único construtor oficial de entradas de timeline do sistema. Antes desta
 * EPIC, `estudoComercialEngine` tinha sua própria implementação de
 * `criarEntradaTimeline` — extraída aqui para ser a fonte única, reutilizada
 * por qualquer Engine que precise de histórico auditável (Lead, Estudo
 * Comercial, e futuramente Paciente/Contrato/Implantação — ver
 * `docs/crm/anexos/LEAD_TIMELINE.md`).
 *
 * Módulo PURO — zero IO, zero PocketBase, zero React. Mesmo contrato de
 * pureza de `pricingEngine`/`estudoComercialEngine`.
 */

/**
 * Constrói uma entrada de timeline — formato único usado por todos os
 * domínios (`leads.timeline`, `estudos_comerciais.timeline`, e futuros).
 *
 * @param {{ evento:string, autor?:string, quando:string, detalhes?:object }} dados
 * @returns {{ evento:string, autor:string, quando:string, detalhes:object }}
 */
export function criarEntradaTimeline({ evento, autor, quando, detalhes = {} }) {
  return { evento, autor: autor || 'Sistema', quando, detalhes };
}

/**
 * Adiciona uma entrada a uma timeline existente sem mutar o array original
 * — helper puro para os Services que persistem `timeline` (json) em
 * qualquer collection.
 *
 * @param {Array} timelineAtual
 * @param {{ evento:string, autor?:string, quando:string, detalhes?:object }} novaEntrada
 * @returns {Array}
 */
export function adicionarEntradaTimeline(timelineAtual, novaEntrada) {
  const atual = Array.isArray(timelineAtual) ? timelineAtual : [];
  return [...atual, novaEntrada];
}
