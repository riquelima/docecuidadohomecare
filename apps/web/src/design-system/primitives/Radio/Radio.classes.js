/**
 * Radio.classes.js — Composição de classes da família Radio
 * ============================================================================
 * DS v1.0.0 · Família 12 · Fase Data Entry Avançado (construção) · ADR-DS-010.
 *
 * REAPROVEITA os tokens de cor do `Checkbox` DIRETO (mesmas classes, mesma
 * variável CSS por baixo) — mesmo tamanho de caixa (16px), mesma borda de
 * repouso, mesma cor de marcado, mesma tinta inversa do ponto. A ÚNICA
 * diferença visual real entre um checkbox e um radio é a geometria (quadrado
 * com raio pequeno vs. círculo) e o miolo (marca em V vs. ponto sólido) — não
 * há razão para um segundo conjunto de tokens de cor dizer a mesma coisa
 * duas vezes. Mesma lógica que `Skeleton` já aplicou reaproveitando a base
 * do `Card`, e que `Alert` aplicou reaproveitando o filete do `Card`.
 *
 * CT-DS-02: uma única classe por propriedade CSS em cada namespace.
 */
import { cx } from '../../tokens/cx.js';
export { cx };

export const GRUPO = 'grid gap-ds-2';

/** Invólucro: input nativo + círculo visual convivem. */
export const INVOLUCRO = 'relative inline-flex shrink-0 items-center justify-center h-ds-checkbox w-ds-checkbox';

export const ENTRADA_NATIVA = cx(
  'peer absolute inset-0 h-full w-full cursor-pointer appearance-none',
  'disabled:cursor-not-allowed',
);

/** Base do círculo visual: geometria e transição comuns a todo estado. */
const CIRCULO_BASE = cx(
  'pointer-events-none flex h-full w-full items-center justify-center',
  'rounded-ds-full border',
  'peer-focus-visible:outline-none peer-focus-visible:ring-2 peer-focus-visible:ring-ds-button-ring peer-focus-visible:ring-offset-2',
  'transition-colors duration-ds-fast ease-ds-out motion-reduce:transition-none',
);

const CIRCULO_VAZIO = 'bg-ds-checkbox-bg border-ds-checkbox-border';
const CIRCULO_MARCADO = 'bg-ds-checkbox-bg border-ds-checkbox-checked-border';

/**
 * Resolve o círculo visual em exatamente uma classe. Diferente do
 * `classesDaCaixa` do Checkbox: o FUNDO do círculo continua vazio quando
 * marcado (só a borda muda de cor) — é o PONTO interno, não o preenchimento
 * da moldura inteira, que comunica seleção (mesma anatomia do legado:
 * anel + ponto, não uma pílula cheia).
 *
 * @param {{ marcado?: boolean, desabilitado?: boolean }} estado
 */
export function classesDoCirculo({ marcado = false, desabilitado = false } = {}) {
  const cor = marcado ? CIRCULO_MARCADO : CIRCULO_VAZIO;
  if (desabilitado) return cx(CIRCULO_BASE, cor, 'opacity-ds-disabled');
  return cx(CIRCULO_BASE, cor);
}

/** O ponto sólido do centro, visível só quando marcado. */
export const PONTO = 'h-ds-radio-dot w-ds-radio-dot rounded-ds-full bg-ds-checkbox-checked-bg';
