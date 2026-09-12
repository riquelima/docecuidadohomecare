import React from 'react';
import { COLORS } from '@/lib/designTokens';
import { WidgetContainer } from './WidgetContainer';
import { TrendBadge } from '@/components/kpi/TrendBadge';
import { ComparisonList } from '@/components/kpi/ComparisonList';
import { Sparkline } from '@/components/charts';

/**
 * MetricWidget — widget de métrica única (Sprint B4, Etapa 7). É o primeiro
 * consumidor real que combina a biblioteca de KPI (Etapas 2-6, deste mesmo
 * sprint) com a infraestrutura de gráficos da Sprint B3 (`Sparkline`) — até
 * aqui, nada em `src/` importava de `components/charts`.
 *
 * Diferente de um `BaseKPICard` solto, o `MetricWidget` tem a casca completa
 * de widget (header com ações, footer, estados) — útil quando o "KPI" é o
 * conteúdo principal de um card de dashboard maior, não um mini-card de
 * grade.
 *
 * @param {string} title
 * @param {string} [subtitle]
 * @param {string|number} value
 * @param {'up'|'down'|'stable'|'new'|'warning'|'critical'} [trend]
 * @param {string|number} [variation]
 * @param {Array} [comparisons] — ver ComparisonList
 * @param {Array<{value:number}>} [sparklineData] — opcional; renderiza um Sparkline (Sprint B3) no rodapé
 * @param {'up'|'down'|'neutral'} [sparklineTrend]
 * @param {React.ReactNode} [actions]
 */
export const MetricWidget = React.memo(function MetricWidget({
  title,
  subtitle,
  value,
  trend,
  variation,
  comparisons,
  sparklineData,
  sparklineTrend = 'neutral',
  actions,
  loading,
  empty,
  error,
  emptyTitle,
  emptyDescription,
  className,
}) {
  return (
    <WidgetContainer
      title={title}
      subtitle={subtitle}
      actions={actions}
      loading={loading}
      empty={empty}
      error={error}
      emptyTitle={emptyTitle}
      emptyDescription={emptyDescription}
      className={className}
    >
      <div className="flex items-baseline gap-2">
        <p className="text-2xl font-bold leading-tight" style={{ color: COLORS.text.primary }}>{value}</p>
        {trend && <TrendBadge direction={trend} variation={variation} />}
      </div>
      {comparisons && comparisons.length > 0 && <ComparisonList comparisons={comparisons} className="mt-2" />}
      {sparklineData && sparklineData.length > 0 && (
        <Sparkline data={sparklineData} trend={sparklineTrend} className="mt-3" height={36} />
      )}
    </WidgetContainer>
  );
});

export default MetricWidget;
