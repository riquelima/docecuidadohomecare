import React from 'react';
import { COLORS } from '@/lib/designTokens';
import { TrendBadge } from './TrendBadge';
import { COMPARISON_PERIOD_LABELS } from './kpiTokens';
import { cn } from '@/lib/utils';

/**
 * ComparisonList — Camada de Comparação (Sprint B4, Etapa 5). Puramente de
 * apresentação: recebe comparações JÁ CALCULADAS (nunca calcula nada aqui) e
 * renderiza uma linha por comparação, reaproveitando `TrendBadge` (Etapa 4)
 * para o ícone/cor de cada uma.
 *
 * Cobre os 6 tipos pedidos — diária/semanal/mensal/anual/vs meta/vs período
 * anterior — via `period` (usa o rótulo padrão de `COMPARISON_PERIOD_LABELS`)
 * ou um `label` customizado.
 *
 * @param {Array<{
 *   period?: 'daily'|'weekly'|'monthly'|'yearly'|'target'|'previous',
 *   label?: string,
 *   value: string|number,
 *   direction?: 'up'|'down'|'stable'|'new'|'warning'|'critical',
 *   sentiment?: 'positive'|'negative'|'neutral',
 * }>} comparisons
 * @param {boolean} [compact=false]
 */
export const ComparisonList = React.memo(function ComparisonList({ comparisons, compact = false, className }) {
  if (!comparisons || comparisons.length === 0) return null;

  return (
    <ul className={cn('flex flex-col gap-1', className)} aria-label="Comparações">
      {comparisons.map((c, i) => (
        <li key={`${c.period ?? c.label ?? i}`} className="flex items-center justify-between gap-2 text-xs">
          <span style={{ color: COLORS.text.muted }}>{c.label ?? COMPARISON_PERIOD_LABELS[c.period] ?? c.period}</span>
          <TrendBadge direction={c.direction ?? 'stable'} variation={c.value} sentiment={c.sentiment} compact={compact} />
        </li>
      ))}
    </ul>
  );
});

export default ComparisonList;
