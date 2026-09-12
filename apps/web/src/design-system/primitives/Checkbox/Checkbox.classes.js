/**
 * Checkbox.classes.js — Composição de classes da família Checkbox
 * ============================================================================
 * DS v1.0.0 · Família 11 · Fase Data Entry Avançado (construção) · ADR-DS-010.
 *
 * CT-DS-02: uma única classe por propriedade CSS em cada namespace.
 */
import { cx } from '../../tokens/cx.js';
export { cx };

/** Invólucro: só existe para o input nativo (absoluto) e a caixa visual conviverem. */
export const INVOLUCRO = 'relative inline-flex shrink-0 items-center justify-center h-ds-checkbox w-ds-checkbox';

/**
 * O `<input type="checkbox">` real: cobre 100% do invólucro, invisível, mas
 * INTERATIVO — é ele que recebe clique, foco e teclado (Espaço). A caixa
 * visual (abaixo) é decorativa (`aria-hidden`) e só existe para o produto
 * controlar a pintura sem depender do `::before`/`accent-color` nativo do
 * navegador, que varia entre navegadores e não seria auditável pelos
 * contratos de token (ADR-DS-010).
 */
export const ENTRADA_NATIVA = cx(
  'peer absolute inset-0 h-full w-full cursor-pointer appearance-none',
  'disabled:cursor-not-allowed',
);

/** Base da caixa visual: geometria e transição comuns a todo estado. */
const CAIXA_BASE = cx(
  'pointer-events-none flex h-full w-full items-center justify-center',
  'rounded-ds-sm border',
  'peer-focus-visible:outline-none peer-focus-visible:ring-2 peer-focus-visible:ring-ds-button-ring peer-focus-visible:ring-offset-2',
  'transition-colors duration-ds-fast ease-ds-out motion-reduce:transition-none',
);

const CAIXA_VAZIA = 'bg-ds-checkbox-bg border-ds-checkbox-border';
const CAIXA_MARCADA = 'bg-ds-checkbox-checked-bg border-ds-checkbox-checked-border text-ds-checkbox-checked-icon';

/**
 * Resolve a caixa visual em exatamente uma classe. `checked`/`indeterminate`
 * pintam igual (fundo cheio da marca) — só o ÍCONE interno muda, decidido
 * pelo componente, não por esta função (mesma separação que `classesDoDia`
 * do DatePicker já usa entre "cor do estado" e "o que desenha por cima").
 *
 * @param {{ marcada?: boolean, desabilitada?: boolean }} estado
 */
export function classesDaCaixa({ marcada = false, desabilitada = false } = {}) {
  const cor = marcada ? CAIXA_MARCADA : CAIXA_VAZIA;
  if (desabilitada) return cx(CAIXA_BASE, cor, 'opacity-ds-disabled');
  return cx(CAIXA_BASE, cor);
}

/** Ícone de marcado/indeterminado — um pouco menor que a caixa de 16px. */
export const ICONE = 'h-ds-checkbox-icon w-ds-checkbox-icon';
