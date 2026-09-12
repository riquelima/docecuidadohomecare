/**
 * Badge.classes.js — Composição de classes da família Badges
 * ============================================================================
 * DS v1.0.0 · Cap. 7 / `API_REFERENCE.md` §3 · D32.
 *
 * Cinco formas, cinco significados — nunca trocados (E-03):
 *   Badge     retangular, mono caixa alta, raio 2   → estado de entidade
 *   Chip      raio 4, sans 12, altura 24, removível → filtro aplicado
 *   Counter   pílula, mono                          → contagem em navegação
 *   StatusDot círculo de 6px + rótulo               → presença, status
 *   Tag       raio 4, sans 12, altura 20            → categoria (DS-006)
 *
 * As quatro primeiras QUALIFICAM (o que o dado significa); Tag CLASSIFICA
 * (a que grupo pertence). Daí a escala de cor separada.
 *
 * Separado do componente pelo mesmo motivo das famílias anteriores: a suíte
 * de navegador monta fixture estática com estas strings.
 *
 * CT-DS-02: uma única classe por propriedade CSS em cada namespace.
 *
 * `cx` vem de `tokens/cx.js` desde 2026-07-29 (correção do handoff §6.1/§8.2)
 * — não é mais definido aqui. Ver aquele módulo para o diagnóstico completo.
 */
import { cx } from '../../tokens/cx.js';
export { cx };

/**
 * Badge — caixa de 20, padding 2/7, raio 2, mono 10 caixa alta.
 *
 * A CAIXA ALTA AQUI FICA, e a decisão foi reavaliada quando o rótulo de
 * campo perdeu a dele. São coisas diferentes:
 *
 *   rótulo de campo   NOMEIA um controle · frase · até quatro palavras
 *   badge             É O DADO · termo único de vocabulário fechado
 *
 * O badge existe para ser escaneado numa coluna, não lido. "VIGENTE",
 * "VENCIDO", "A VENCER" são curtos por contrato (Cap. 7), e é a caixa alta
 * com mono tabular que os alinha verticalmente e faz a coluna Situação
 * virar padrão em vez de texto. O problema que motivou a mudança no
 * formulário — rótulo longo pesado e ilegível — não existe aqui, porque
 * rótulo longo em badge já é proibido pelo próprio capítulo.
 *
 * É também o que preserva a exceção do Cap. 14: o micro-label de 10px é
 * autorizado justamente nesta forma.
 */
export const BADGE_BASE = cx(
  'inline-flex items-center justify-center whitespace-nowrap',
  // `gap` só tem efeito quando existe ícone (Fase 6.0). Badge sem ícone
  // continua com um único filho e renderiza exatamente como antes.
  'gap-ds-1',
  'h-ds-badge px-ds-badge-x py-ds-badge-y rounded-ds-badge',
  'font-ds-mono text-ds-micro uppercase',
);

/** Par fundo/tinta por tom — sempre fixo, nunca recombinado. */
export const BADGE_TONS = Object.freeze({
  positive: 'bg-ds-badge-positive-bg text-ds-badge-positive-fg',
  attention: 'bg-ds-badge-attention-bg text-ds-badge-attention-fg',
  critical: 'bg-ds-badge-critical-bg text-ds-badge-critical-fg',
  info: 'bg-ds-badge-info-bg text-ds-badge-info-fg',
  neutral: 'bg-ds-badge-neutral-bg text-ds-badge-neutral-fg',
});

/**
 * Ícone opcional do badge (Fase 6.0). Decorativo e menor que o texto: o
 * badge continua sendo lido pelo texto, e o ícone só acelera o reconhecimento
 * de quem já conhece a tela. Nunca substitui o rótulo (Cap. 14).
 */
export const BADGE_ICONE = 'inline-flex shrink-0 items-center justify-center h-ds-badge-icon w-ds-badge-icon';

/**
 * Tag — rótulo de CATEGORIA (DS-006 · E-03). Quinta forma da família e a
 * única que classifica em vez de qualificar.
 *
 * A geometria é o que separa os dois sistemas de cor aos olhos de quem lê:
 * Badge é mono/caixa alta/raio 2; Tag é sans/caixa normal/raio 4. Sem essa
 * diferença de forma, um tom categórico pareceria um estado — e a escala
 * categórica existe justamente para NÃO dizer nada sobre estado.
 */
export const TAG_BASE = cx(
  'inline-flex items-center justify-center whitespace-nowrap',
  'h-ds-tag px-ds-tag-x rounded-ds-tag',
  'font-ds-sans text-ds-small',
);

/**
 * Oito degraus ordinais. O número é o nome — nenhum matiz é nomeado, para
 * que repintar o token não transforme o nome em mentira.
 */
export const TAG_CATEGORIAS = Object.freeze({
  1: 'bg-ds-tag-1-bg text-ds-tag-1-fg',
  2: 'bg-ds-tag-2-bg text-ds-tag-2-fg',
  3: 'bg-ds-tag-3-bg text-ds-tag-3-fg',
  4: 'bg-ds-tag-4-bg text-ds-tag-4-fg',
  5: 'bg-ds-tag-5-bg text-ds-tag-5-fg',
  6: 'bg-ds-tag-6-bg text-ds-tag-6-fg',
  7: 'bg-ds-tag-7-bg text-ds-tag-7-fg',
  8: 'bg-ds-tag-8-bg text-ds-tag-8-fg',
});

/** Chip — conteúdo removível, não estado. Forma diferente de propósito. */
export const CHIP_BASE = cx(
  'inline-flex items-center gap-ds-1 whitespace-nowrap',
  'h-ds-chip px-ds-chip-x rounded-ds-chip border',
  'font-ds-sans text-ds-small',
  'bg-ds-chip-bg text-ds-chip-text border-ds-chip-border',
);

/** Botão de remoção do chip — alvo próprio, com rótulo acessível. */
export const CHIP_REMOVER = cx(
  'inline-flex items-center justify-center shrink-0 rounded-ds-full',
  'transition-colors duration-ds-fast ease-ds-out motion-reduce:transition-none',
  'hover:bg-ds-chip-remove-hover',
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-button-ring focus-visible:ring-offset-2',
);

/** Counter — pílula de contagem, só em navegação. */
export const COUNTER_BASE = cx(
  'inline-flex items-center justify-center whitespace-nowrap',
  'px-ds-counter-x rounded-ds-counter',
  'font-ds-mono text-ds-micro tabular-nums',
);

/**
 * Âmbar só quando exige ação; cinza quando dá dimensão de acervo (Cap. 9).
 * Máximo de três por menu — regra de uso, não de componente.
 */
export const COUNTER_TONS = Object.freeze({
  neutral: 'bg-ds-counter-neutral-bg text-ds-counter-neutral-text',
  attention: 'bg-ds-counter-attention-bg text-ds-counter-attention-text',
});

/** StatusDot — o ponto é decorativo; o rótulo é que informa. */
export const DOT_ENVOLTORIO = 'inline-flex items-center gap-ds-2 font-ds-sans text-ds-small';
export const DOT_PONTO = 'inline-block shrink-0 h-ds-dot w-ds-dot rounded-ds-full';

export const DOT_TONS = Object.freeze({
  positive: 'bg-ds-dot-positive',
  attention: 'bg-ds-dot-attention',
  critical: 'bg-ds-dot-critical',
  info: 'bg-ds-dot-info',
  neutral: 'bg-ds-dot-neutral',
});
