import React from 'react';
import { Card } from '@/design-system';
import { COLORS } from '@/lib/designTokens';
import { resolveWidgetState } from './WidgetStates';
import {
  CARD_ACENTO, CARD_ACENTO_TONS, CARD_TOM_GENERICO,
} from '@/design-system/primitives/Card/Card.classes.js';

/**
 * WidgetContainer — casca comum a todos os widgets (Sprint B4, Etapa 7):
 * Header (título/subtítulo/ações), Body, Footer, e os 3 estados (loading/
 * empty/error). Cada tipo de widget (MetricWidget/ChartWidget/TableWidget/
 * AlertWidget/TimelineWidget/DocumentWidget) usa isto por baixo e só decide
 * o que vai no corpo — o mesmo padrão de `ChartContainer.jsx` (Sprint B3),
 * generalizado para além de gráficos.
 *
 * Puro: não busca dados, não acessa Providers/Engines — recebe tudo pronto
 * via props (Etapa 10).
 *
 * CORREÇÃO DA PADRONIZAÇÃO GLOBAL DE CARDS (2026-08-16) — casca única de
 * TODOS os widgets (Dashboard); fixada aqui uma vez, igual a `IndicatorCard`,
 * em vez de em cada `*Widget.jsx` chamador. `tone` (opt-in, indexado pela
 * mesma taxonomia de `CARD_ACENTO_TONS`) escolhe o filete; sem `tone`, cai no
 * padrão institucional genérico (`CARD_TOM_GENERICO`) — nunca fica sem
 * filete (regra "todo card real tem filete", sem exceção). O
 * `style={{ borderColor: COLORS.border }}` que existia aqui pintava as 4
 * bordas por CSS inline (maior especificidade que classe), o que apagaria a
 * cor do filete esquerdo — removido; `Card` já aplica `border-ds-card-border`
 * por padrão (mesmo valor), então nenhuma borda muda de cor fora do filete.
 *
 * @param {string} [title]
 * @param {string} [subtitle]
 * @param {React.ReactNode} [actions]
 * @param {React.ReactNode} [footer]
 * @param {boolean} [loading]
 * @param {boolean} [empty]
 * @param {string|boolean} [error]
 * @param {string} [emptyTitle]
 * @param {string} [emptyDescription]
 * @param {string} [bodyClassName]
 * @param {keyof typeof CARD_ACENTO_TONS} [tone] — tom do filete lateral; padrão `CARD_TOM_GENERICO`.
 */
export const WidgetContainer = React.memo(function WidgetContainer({
  title,
  subtitle,
  actions,
  footer,
  loading = false,
  empty = false,
  error = false,
  emptyTitle,
  emptyDescription,
  className,
  bodyClassName,
  tone = CARD_TOM_GENERICO,
  children,
}) {
  const state = resolveWidgetState({ loading, error, empty, emptyTitle, emptyDescription });
  const tom = CARD_ACENTO_TONS[tone] ? tone : CARD_TOM_GENERICO;

  return (
    <Card className={`${CARD_ACENTO} ${CARD_ACENTO_TONS[tom]} ${className || ''}`}>
      {(title || subtitle || actions) && (
        <Card.Header title={title} description={subtitle} action={actions} />
      )}
      <Card.Body className={bodyClassName}>
        {state ?? children}
      </Card.Body>
      {footer && !state && (
        <Card.Footer className="text-xs" style={{ borderColor: COLORS.border, color: COLORS.text.muted }}>
          {footer}
        </Card.Footer>
      )}
    </Card>
  );
});

export default WidgetContainer;
