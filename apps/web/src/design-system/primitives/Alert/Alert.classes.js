/**
 * Alert.classes.js — Composição de classes da família Alert
 * ============================================================================
 * DS v1.0.0 · Família 9 (Fase Feedback, construção) · `API_REFERENCE.md` §9 · E-02.
 *
 * O filete de acento de 3px é o MESMO dispositivo que `WarningCard` (família
 * Cards) já usa — E-02, ratificada em `EMENDAS_FUNDACAO.md` desde 27/07/2026
 * (Fase 5.2, confirmado pelo usuário/orquestrador no repositório real).
 * `Card.docs.md` já registrava a intenção: "é outro dispositivo que a borda
 * de contorno... e existe em WarningCard, Alert e Toast". Por isso o acento
 * é REIMPORTADO de `Card.classes.js` aqui — mesmo padrão que a família Cards
 * já usa ao reimportar `DOT_TONS`/`DOT_PONTO` de Badge para o sinal do KPI —
 * nenhuma duplicação de string, uma só fonte de verdade para o dispositivo.
 *
 * A SUPERFÍCIE (fundo/borda/raio/texto), ao contrário do acento, é própria
 * do Alert — mesma convenção de toda a biblioteca (cada família tem seus
 * tokens de camada 3, ainda que o valor final coincida com o de outra
 * família por herdarem a mesma camada 1/2).
 *
 * CT-DS-02: uma única classe por propriedade CSS em cada namespace.
 */
import { cx } from '../../tokens/cx.js';
import { CARD_ACENTO, CARD_ACENTO_TONS } from '../Card/Card.classes.js';

export { cx };
export { CARD_ACENTO as ALERT_ACENTO, CARD_ACENTO_TONS as ALERT_ACENTO_TONS };

/** Superfície: fundo neutro, borda de contorno, raio — sem sombra (Fundação 2.7). */
export const ALERT_BASE = cx(
  'flex flex-col gap-ds-1 border rounded-ds-alert p-ds-card',
  'bg-ds-alert-bg border-ds-alert-border text-ds-alert-text',
);
