/**
 * variants.jsx — SummaryCard, InfoCard, WarningCard, EmptyCard, CardSkeleton
 * ============================================================================
 * DS v1.0.0 · Cap. 5 / `API_REFERENCE.md` §4.
 *
 * Todos compõem `Card` — nenhum reimplementa a superfície. É o que garante
 * que mudar o raio do card mude os seis de uma vez.
 */
import { forwardRef } from 'react';
import { Card } from './Card.jsx';
import {
  CARD_ACENTO,
  CARD_ACENTO_TONS,
  CARD_BODY,
  EMPTY_PILHA,
  EMPTY_TEXTO,
  EMPTY_TITULO,
  SKELETON_BASE,
  SUMMARY_LINHA,
  SUMMARY_LISTA,
  SUMMARY_ROTULO,
  SUMMARY_VALOR,
  cx,
} from './Card.classes.js';

const avisar = (condicao, mensagem) => {
  if (condicao && import.meta.env?.DEV) {
    console.warn(`[design-system/Card] ${mensagem}`);
  }
};

/**
 * SummaryCard — cabeçalho com uma ação e uma lista de pares rótulo/valor.
 * @type {React.ForwardRefExoticComponent<import('./Card.types').SummaryCardProps>}
 */
export const SummaryCard = forwardRef(function SummaryCard(
  { title, action, items = [], className, ...rest },
  ref,
) {
  return (
    <Card {...rest} ref={ref} className={className}>
      <Card.Header title={title} action={action} />
      <dl className={SUMMARY_LISTA}>
        {items.map((item) => (
          <div key={item.label} className={SUMMARY_LINHA}>
            <dt className={SUMMARY_ROTULO}>{item.label}</dt>
            <dd className={SUMMARY_VALOR}>{item.value}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
});

/**
 * InfoCard — um assunto, um texto. A forma mais simples da família.
 * @type {React.ForwardRefExoticComponent<import('./Card.types').InfoCardProps>}
 */
export const InfoCard = forwardRef(function InfoCard(
  { title, description, action, className, children, ...rest },
  ref,
) {
  return (
    <Card {...rest} ref={ref} className={className}>
      {title && <Card.Header title={title} action={action} />}
      <Card.Body>{children ?? description}</Card.Body>
    </Card>
  );
});

/**
 * WarningCard — mensagem inline, com filete de acento lateral de 3px na cor
 * do tom e o resto neutro (E-02). Sem ícone colorido gigante: o filete já
 * qualifica, e o texto informa.
 * @type {React.ForwardRefExoticComponent<import('./Card.types').WarningCardProps>}
 */
export const WarningCard = forwardRef(function WarningCard(
  { title, description, action, tone = 'attention', className, ...rest },
  ref,
) {
  return (
    <Card
      {...rest}
      ref={ref}
      className={cx(CARD_ACENTO, CARD_ACENTO_TONS[tone], className)}
      role="status"
    >
      <div className={CARD_BODY}>
        <strong>{title}</strong>
        {description && <p>{description}</p>}
        {action}
      </div>
    </Card>
  );
});

/**
 * EmptyCard — o estado vazio é a primeira tela de todo cliente novo, não uma
 * exceção. O título nomeia o **próximo passo**, nunca a ausência:
 * "Nenhum plantão hoje" + ação — jamais "Sem dados".
 *
 * `action` é obrigatório. Empty state sem saída é beco.
 * @type {React.ForwardRefExoticComponent<import('./Card.types').EmptyCardProps>}
 */
export const EmptyCard = forwardRef(function EmptyCard(
  { title, description, action, icon, className, ...rest },
  ref,
) {
  avisar(!action, 'EmptyCard sem ação: o estado vazio precisa nomear o próximo passo (Cap. 5).');
  avisar(
    /^(sem dados|nenhum dado|vazio)$/i.test(String(title ?? '')),
    `"${title}" nomeia a ausência, não o próximo passo. Prefira "Nenhum plantão hoje" + ação.`,
  );

  return (
    <Card {...rest} ref={ref} className={className}>
      <div className={EMPTY_PILHA}>
        {icon && <span aria-hidden="true">{icon}</span>}
        <strong className={EMPTY_TITULO}>{title}</strong>
        {description && <span className={EMPTY_TEXTO}>{description}</span>}
        {action}
      </div>
    </Card>
  );
});

/**
 * CardSkeleton — espelha a estrutura final, não um retângulo genérico. Pulso
 * de 1200ms, sem varredura brilhante (Cap. 12).
 * @type {React.ForwardRefExoticComponent<import('./Card.types').CardSkeletonProps>}
 */
export const CardSkeleton = forwardRef(function CardSkeleton(
  { lines = 3, header = true, className, ...rest },
  ref,
) {
  return (
    <Card {...rest} ref={ref} className={className} aria-hidden="true">
      {header && <Card.Header title={<span className={cx(SKELETON_BASE, 'h-ds-3 w-ds-12')} />} />}
      <Card.Body>
        <span className="flex flex-col gap-ds-2">
          {Array.from({ length: lines }, (_, i) => (
            <span key={i} className={cx(SKELETON_BASE, 'h-ds-3')} />
          ))}
        </span>
      </Card.Body>
    </Card>
  );
});
