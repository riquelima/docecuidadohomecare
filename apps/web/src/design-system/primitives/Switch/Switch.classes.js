/**
 * Switch.classes.js — Composição de classes da família Switch
 * ============================================================================
 * DS v1.0.0 · Família 13 · Fase Data Entry Avançado (construção) · ADR-DS-010
 * (reaplicada — ver Switch.jsx e Design Doc, mesma pergunta nativo-vs-Radix
 * já respondida para Checkbox/Radio).
 *
 * CT-DS-02: uma única classe por propriedade CSS em cada namespace.
 */
import { cx } from '../../tokens/cx.js';
export { cx };

/** Invólucro: só existe para o input nativo (absoluto) e a trilha visual conviverem. */
export const INVOLUCRO = 'relative inline-flex shrink-0 items-center h-ds-switch-track w-ds-switch-track';

/**
 * O `<input type="checkbox" role="switch">` real: cobre 100% do invólucro,
 * invisível, mas INTERATIVO — é ele que recebe clique, foco e teclado
 * (Espaço). A trilha e o polegar (abaixo) são decorativos (`aria-hidden`) e
 * só existem para o produto controlar a pintura sem depender de
 * `::before`/`accent-color` nativo, que varia entre navegadores e não seria
 * auditável pelos contratos de token (mesma razão do Checkbox, ADR-DS-010).
 */
export const ENTRADA_NATIVA = cx(
  'peer absolute inset-0 h-full w-full cursor-pointer appearance-none',
  'disabled:cursor-not-allowed',
);

/** Base da trilha visual: geometria e transição comuns a todo estado. */
const TRILHO_BASE = cx(
  'pointer-events-none flex h-full w-full items-center rounded-ds-full border-2 border-transparent',
  'peer-focus-visible:outline-none peer-focus-visible:ring-2 peer-focus-visible:ring-ds-button-ring peer-focus-visible:ring-offset-2',
  'transition-colors duration-ds-fast ease-ds-out motion-reduce:transition-none',
);

const TRILHO_VAZIO = 'bg-ds-switch-track-bg';
const TRILHO_MARCADO = 'bg-ds-switch-track-checked-bg';

/**
 * Resolve a trilha visual em exatamente uma classe. Mesma precedência que
 * `classesDaCaixa` (Checkbox) e `classesDoCirculo` (Radio) já usam.
 *
 * @param {{ marcado?: boolean, desabilitado?: boolean }} estado
 */
export function classesDoTrilho({ marcado = false, desabilitado = false } = {}) {
  const cor = marcado ? TRILHO_MARCADO : TRILHO_VAZIO;
  if (desabilitado) return cx(TRILHO_BASE, cor, 'opacity-ds-disabled');
  return cx(TRILHO_BASE, cor);
}

/**
 * O polegar: um círculo de 16px (`--ds-checkbox-size`, reaproveitado direto
 * — ver comentário em `components.js`) que desliza dentro da trilha. A
 * distância do deslocamento (`translate-x-4`, 1rem) é a mesma medida do
 * legado: com a trilha de 36px e a borda transparente de 2px reservando
 * espaço nas duas pontas, a área útil interna é 32px — um polegar de 16px
 * viaja exatamente 16px (`translate-x-4`) para encostar na ponta oposta.
 */
const POLEGAR_BASE = cx(
  'pointer-events-none block h-ds-checkbox w-ds-checkbox rounded-ds-full bg-ds-switch-thumb-bg shadow-ds-control',
  'transition-transform duration-ds-fast ease-ds-out motion-reduce:transition-none',
);

/**
 * @param {{ marcado?: boolean }} estado
 */
export function classesDoPolegar({ marcado = false } = {}) {
  return cx(POLEGAR_BASE, marcado ? 'translate-x-4' : 'translate-x-0');
}
