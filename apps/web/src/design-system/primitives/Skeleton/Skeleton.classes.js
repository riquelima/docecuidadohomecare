/**
 * Skeleton.classes.js — Composição de classes do estado de carregamento
 * ============================================================================
 * DS v1.0.0 · Família 8 (Fase Feedback, construção) · `API_REFERENCE.md` §8.
 *
 * `SKELETON_BASE` é a mesma classe que o `CardSkeleton` (família 4) já usava
 * — movida para cá, sua casa conceitual, porque o skeleton é um conceito de
 * Feedback, não de Card. `Card.classes.js` agora REIMPORTA daqui (mesmo
 * padrão que a própria família Cards já usa ao importar `DOT_TONS`/
 * `DOT_PONTO` de Badge para o sinal do KPI) — nenhuma duplicação de string,
 * uma só fonte de verdade.
 *
 * Nenhum token novo: pulso de 1200ms, sem varredura brilhante (Cap. 12),
 * `--ds-skeleton-bg`/`--ds-skeleton-radius` já existiam desde a Fase 5
 * (então "EmptyCard e CardSkeleton") e continuam exatamente os mesmos.
 *
 * CT-DS-02: uma única classe por propriedade CSS em cada namespace.
 */
import { cx } from '../../tokens/cx.js';
export { cx };

/** Espelha a forma final; pulso de 1200ms, sem varredura — reduced-motion vira estático. */
export const SKELETON_BASE = cx(
  'block bg-ds-skeleton rounded-ds-skeleton opacity-ds-skeleton',
  'animate-ds-skeleton motion-reduce:animate-none',
);
