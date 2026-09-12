/**
 * Badges — família 3 da Component Library · Salutis Care OS
 * ============================================================================
 * DS v1.0.0 · Cap. 7 / `API_REFERENCE.md` §3 · D32.
 *
 * REGRA DURA: badge **sempre tem texto**. Cor é reforço, nunca informação —
 * é o que faz a coluna Situação funcionar para quem não distingue as cores, e
 * é exigência do Cap. 14 ("nenhum status é comunicado só por cor").
 *
 * Um badge por linha. Risco e prioridade aparecem como `StatusDot` ou coluna
 * própria — nunca como segundo badge.
 *
 * Cinco formas, cinco significados, nunca trocados (E-03). `Badge` não é
 * clicável: o que é clicável é `Chip` (removível) ou `Button`.
 *
 * As quatro primeiras qualificam — dizem o que o dado SIGNIFICA. `Tag`, a
 * quinta, classifica — diz a que grupo o dado PERTENCE, e não significa nada
 * sobre ele. É a razão de a escala categórica ser um vocabulário separado.
 */
import { forwardRef } from 'react';
import {
  BADGE_BASE,
  BADGE_ICONE,
  BADGE_TONS,
  CHIP_BASE,
  CHIP_REMOVER,
  COUNTER_BASE,
  COUNTER_TONS,
  DOT_ENVOLTORIO,
  DOT_PONTO,
  DOT_TONS,
  TAG_BASE,
  TAG_CATEGORIAS,
  cx,
} from './Badge.classes.js';
import { tomDoEstado } from './badgeVocabulary.js';

const avisar = (condicao, mensagem) => {
  if (condicao && import.meta.env?.DEV) {
    console.warn(`[design-system/Badge] ${mensagem}`);
  }
};

const vazio = (filhos) =>
  filhos === null || filhos === undefined || filhos === false ||
  (typeof filhos === 'string' && filhos.trim() === '');

/**
 * Badge — estado de entidade.
 * @type {React.ForwardRefExoticComponent<import('./Badge.types').BadgeProps>}
 */
const Badge = forwardRef(function Badge({ tone = 'neutral', icon, className, children, ...rest }, ref) {
  avisar(vazio(children), 'badge sem texto: cor é reforço, nunca informação (Cap. 7).');
  avisar(
    'onClick' in rest,
    'badge não é clicável. O que é clicável é Chip (removível) ou Button — cinco formas, cinco significados.',
  );

  return (
    <span {...rest} ref={ref} className={cx(BADGE_BASE, BADGE_TONS[tone], className)} data-ds-tone={tone}>
      {/* O ícone é decorativo e fica FORA da árvore de acessibilidade: quem
          usa leitor de tela recebe o texto, que é o canal da informação. */}
      {icon && <span className={BADGE_ICONE} aria-hidden="true">{icon}</span>}
      {children}
    </span>
  );
});

/**
 * Badge do vocabulário — resolve o tom pelo domínio, não pelo chamador.
 * É a forma recomendada: garante que o mesmo estado tenha o mesmo tom em
 * todos os módulos.
 */
export const StatusBadge = forwardRef(function StatusBadge({ domain, status, ...rest }, ref) {
  return (
    <Badge {...rest} ref={ref} tone={tomDoEstado(domain, status)}>
      {status}
    </Badge>
  );
});

/**
 * Tag — rótulo de CATEGORIA (DS-006 · ADR-DS-003 · E-03).
 *
 * A quinta forma da família, e a única que classifica em vez de qualificar.
 * `Badge tone="critical"` diz *este contrato está encerrado*; `Tag
 * category={4}` diz apenas *este item é do grupo 4* — nada sobre o estado
 * dele. Por isso a escala categórica não reaproveita nenhum dos cinco papéis
 * semânticos: o degrau é ordinal e não significa nada sozinho.
 *
 * O número não é a informação — o TEXTO é. A cor apenas agrupa visualmente o
 * que o texto já nomeia, exatamente como no Badge (Cap. 14).
 *
 * Para manter a mesma chave no mesmo degrau em todas as telas, resolva o
 * número com `mapaDeCategorias` em vez de escolher à mão.
 *
 * @type {React.ForwardRefExoticComponent<import('./Badge.types').TagProps>}
 */
export const Tag = forwardRef(function Tag({ category = 1, className, children, ...rest }, ref) {
  avisar(vazio(children), 'tag sem texto: a cor agrupa, o texto é que nomeia o grupo (Cap. 14).');
  avisar(
    !(category in TAG_CATEGORIAS),
    `categoria ${category} não existe: a escala tem oito degraus (DS-006). Acima disso, agrupe as categorias.`,
  );
  avisar(
    'onClick' in rest,
    'tag não é clicável. Categoria que filtra é Chip; ação é Button.',
  );

  return (
    <span
      {...rest}
      ref={ref}
      className={cx(TAG_BASE, TAG_CATEGORIAS[category] ?? TAG_CATEGORIAS[1], className)}
      data-ds-category={category}
    >
      {children}
    </span>
  );
});

/**
 * Chip — filtro aplicado. Removível, sans 12, altura 24.
 * @type {React.ForwardRefExoticComponent<import('./Badge.types').ChipProps>}
 */
export const Chip = forwardRef(function Chip(
  { onRemove, removeLabel, className, children, ...rest },
  ref,
) {
  avisar(vazio(children), 'chip sem texto.');

  return (
    <span {...rest} ref={ref} className={cx(CHIP_BASE, className)}>
      {children}
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          className={CHIP_REMOVER}
          aria-label={removeLabel ?? `Remover ${typeof children === 'string' ? children : 'filtro'}`}
        >
          <svg viewBox="0 0 16 16" fill="none" width="12" height="12" aria-hidden="true" focusable="false">
            <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </button>
      )}
    </span>
  );
});

/**
 * Counter — contagem em navegação. Âmbar só quando exige ação; cinza quando
 * dá dimensão de acervo.
 * @type {React.ForwardRefExoticComponent<import('./Badge.types').CounterProps>}
 */
export const Counter = forwardRef(function Counter(
  { value, tone = 'neutral', className, ...rest },
  ref,
) {
  avisar(
    typeof value !== 'number',
    'counter espera um número. Contador é dimensão ou pendência — nunca texto.',
  );

  return (
    <span {...rest} ref={ref} className={cx(COUNTER_BASE, COUNTER_TONS[tone], className)} data-ds-tone={tone}>
      {value}
    </span>
  );
});

/**
 * StatusDot — presença e status de sistema. O ponto é decorativo; **o rótulo
 * é obrigatório** e sempre renderizado, porque cor nunca é canal único.
 * @type {React.ForwardRefExoticComponent<import('./Badge.types').StatusDotProps>}
 */
export const StatusDot = forwardRef(function StatusDot(
  { tone = 'neutral', label, className, ...rest },
  ref,
) {
  avisar(
    vazio(label),
    'StatusDot sem rótulo: cor nunca é o único canal (Cap. 14). O ponto acompanha o texto, não o substitui.',
  );

  return (
    <span {...rest} ref={ref} className={cx(DOT_ENVOLTORIO, className)} data-ds-tone={tone}>
      <span className={cx(DOT_PONTO, DOT_TONS[tone])} aria-hidden="true" />
      {label}
    </span>
  );
});

export { Badge };
