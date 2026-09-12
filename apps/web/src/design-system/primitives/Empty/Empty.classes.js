/**
 * Empty.classes.js — Composição de classes do estado vazio autônomo
 * ============================================================================
 * DS v1.0.0 · Família 7 (Fase Feedback, construção) · `API_REFERENCE.md` §7.
 *
 * `Empty` é o irmão EMBUTÍVEL do `EmptyCard` (Card §7m): mesma linguagem de
 * título/texto, mas sem a superfície do Card (sem borda, sem raio) e sem o
 * gradiente quiet — que `Card.docs.md` reserva como "a única aparição
 * autorizada de gradiente em área de conteúdo", exclusiva do `EmptyCard`.
 * Cabe dentro de qualquer container (célula de tabela, painel, card já
 * existente) sem competir com a borda de quem o hospeda.
 *
 * Ao contrário do `EmptyCard`, `action` NÃO é obrigatória aqui — o
 * levantamento da Fase Feedback mostrou que nenhum dos 9 usos reais do
 * `Empty` legado tinha um botão de próximo passo; são indicadores
 * secundários (painel, tabela, widget), não a primeira tela do cliente.
 *
 * CT-DS-02: uma única classe por propriedade CSS em cada namespace.
 */
import { cx } from '../../tokens/cx.js';
export { cx };

/** Pilha central: ícone, título, texto, ação — sem borda, sem fundo. */
export const EMPTY_PILHA = 'flex flex-col items-center gap-ds-2 text-center';

/** Chip do ícone — geometria própria (Família 7), tom por `tone`. */
export const EMPTY_ICONE = cx(
  'flex shrink-0 items-center justify-center',
  'h-ds-empty-icon w-ds-empty-icon rounded-ds-empty-icon',
);

/** Par fundo/tinta por tom — reaproveita os semânticos de camada 2. */
export const EMPTY_ICONE_TONS = Object.freeze({
  neutral: 'bg-ds-empty-icon-bg text-ds-empty-icon-fg',
  critical: 'bg-ds-empty-icon-critical-bg text-ds-empty-icon-critical-fg',
});

export const EMPTY_TITULO = 'font-ds-sans text-ds-h3 text-ds-empty-title';
export const EMPTY_TEXTO = 'font-ds-sans text-ds-small text-ds-empty-text';
