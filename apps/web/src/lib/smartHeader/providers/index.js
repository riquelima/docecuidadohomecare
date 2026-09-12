/**
 * providers/index.js
 *
 * Barrel único dos Providers do Smart Header (DA-004 — "Congelamento antes
 * da Fase 2"). Consumidores (a camada de orquestração da Fase 3/4 — o hook
 * `useSmartHeaderData`) devem importar exclusivamente daqui, nunca de
 * `CoverageProvider.js`/`FinanceiroProvider.js`/etc. diretamente — mesmo
 * princípio já usado em `coverageService.js` e `dashboardCache/provider.js`.
 *
 * `montarSmartHeader()` (SmartHeaderEngine.js) continua puro e síncrono —
 * ele NUNCA importa nada deste arquivo.
 *
 * providers = { coverage, financeiro, alertas, quotes } — exatamente os 4
 * nomes do diagrama da Decisão Arquitetural. NÃO alterado na Fase 4 (DA-004
 * / "Não alterar Providers públicos").
 *
 * providerObservables — Fase 4, aditivo. Mesmos 4 nomes, cada um expondo
 * `{ subscribe, refresh, invalidate, getSnapshot }` (ver
 * `createObservableCache.js`). É a ÚNICA coisa que `useSmartHeaderData`
 * conhece para reagir a mudanças — o hook nunca importa `eventBus` nem
 * `domainEvents`; só sabe "chame refresh() para buscar, subscribe() para
 * ser avisado quando os dados mudarem". Se/quando um Provider decide
 * conectar isso a um evento de domínio (hoje: só CoverageProvider — ver
 * seu cabeçalho), o hook não muda nada.
 */

import {
  buscarCoverageMetrics,
  subscribe as subscribeCoverage,
  refresh as refreshCoverage,
  invalidate as invalidateCoverage,
  getSnapshot as getSnapshotCoverage,
} from './CoverageProvider';
import {
  buscarFinanceiroHoje,
  subscribe as subscribeFinanceiro,
  refresh as refreshFinanceiro,
  invalidate as invalidateFinanceiro,
  getSnapshot as getSnapshotFinanceiro,
} from './FinanceiroProvider';
import {
  buscarAlertasCriticos,
  subscribe as subscribeAlertas,
  refresh as refreshAlertas,
  invalidate as invalidateAlertas,
  getSnapshot as getSnapshotAlertas,
} from './AlertProvider';
import {
  buscarFrasesInstitucionais,
  subscribe as subscribeQuotes,
  refresh as refreshQuotes,
  invalidate as invalidateQuotes,
  getSnapshot as getSnapshotQuotes,
} from './QuoteProvider';
import {
  buscarAniversariantesHoje,
  subscribe as subscribeAniversarios,
  refresh as refreshAniversarios,
  invalidate as invalidateAniversarios,
  getSnapshot as getSnapshotAniversarios,
} from './AniversarioProvider';

// 5º nome (2026-07-24, feature "Aniversários" aprovada pelo usuário) — a
// nota de "DA-004 / Não alterar Providers públicos" acima protege os 4
// nomes EXISTENTES (coverage/financeiro/alertas/quotes) de terem seu
// contrato modificado; adicionar um 5º nome novo (`aniversarios`) não altera
// nenhum deles.
export const providers = Object.freeze({
  coverage:     buscarCoverageMetrics,
  financeiro:   buscarFinanceiroHoje,
  alertas:      buscarAlertasCriticos,
  quotes:       buscarFrasesInstitucionais,
  aniversarios: buscarAniversariantesHoje,
});

export const providerObservables = Object.freeze({
  coverage:     Object.freeze({ subscribe: subscribeCoverage,     refresh: refreshCoverage,     invalidate: invalidateCoverage,     getSnapshot: getSnapshotCoverage }),
  financeiro:   Object.freeze({ subscribe: subscribeFinanceiro,   refresh: refreshFinanceiro,   invalidate: invalidateFinanceiro,   getSnapshot: getSnapshotFinanceiro }),
  alertas:      Object.freeze({ subscribe: subscribeAlertas,      refresh: refreshAlertas,      invalidate: invalidateAlertas,      getSnapshot: getSnapshotAlertas }),
  quotes:       Object.freeze({ subscribe: subscribeQuotes,       refresh: refreshQuotes,       invalidate: invalidateQuotes,       getSnapshot: getSnapshotQuotes }),
  aniversarios: Object.freeze({ subscribe: subscribeAniversarios, refresh: refreshAniversarios, invalidate: invalidateAniversarios, getSnapshot: getSnapshotAniversarios }),
});

export {
  buscarCoverageMetrics,
  buscarFinanceiroHoje,
  buscarAlertasCriticos,
  buscarFrasesInstitucionais,
  buscarAniversariantesHoje,
};
