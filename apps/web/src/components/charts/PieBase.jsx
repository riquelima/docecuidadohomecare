import React from 'react';
import { PieChart as RPieChart, Pie, Cell, Tooltip, Legend } from 'recharts';
import { CHART } from '@/lib/designTokens';
import { ChartContainer } from './ChartContainer';
import { ChartTooltip } from './ChartTooltip';
import { ChartLegend } from './ChartLegend';
import { resolveSeriesColor } from './chartUtils';

/**
 * PieBase — núcleo compartilhado por `PieChart` e `DonutChart` (Sprint B3,
 * Etapa 4). Não é exportado no índice público — use `PieChart`/`DonutChart`.
 *
 * Regra do skill de Data Visualization aplicada aqui:
 *   - Legenda sempre presente para 2+ fatias (nunca some, mesmo com rótulo direto);
 *   - Rótulo direto (nome + %) só até 4 fatias — acima disso vira ilegível e a
 *     legenda basta;
 *   - Ordem categórica fixa (`resolveSeriesColor`), nunca cor por índice aleatório.
 */
export function PieBase({
  data,
  height = 260,
  innerRadius = 0,
  valueFormatter,
  centerLabel,
  loading,
  error,
  filtered,
  emptyTitle,
  emptyDescription,
  title,
  subtitle,
  actions,
  className,
}) {
  const isDonut = innerRadius !== 0 && innerRadius !== '0' && innerRadius !== '0%';
  const resolved = React.useMemo(
    () => (data || []).map((d, i) => ({ ...d, color: d.color || resolveSeriesColor(d, i) })),
    [data]
  );
  const showLegend = resolved.length >= 2;
  const showDirectLabels = resolved.length > 0 && resolved.length <= 4;
  const total = React.useMemo(() => resolved.reduce((sum, d) => sum + (Number(d.value) || 0), 0), [resolved]);

  return (
    <ChartContainer
      height={height}
      loading={loading}
      error={error}
      data={data}
      filtered={filtered}
      emptyTitle={emptyTitle}
      emptyDescription={emptyDescription}
      title={title}
      subtitle={subtitle}
      actions={actions}
      className={className}
      overlay={
        isDonut ? (
          <div className="text-center">
            <div className="text-lg font-semibold text-foreground">{centerLabel ?? total}</div>
          </div>
        ) : undefined
      }
    >
      <RPieChart>
        <Pie
          data={resolved}
          dataKey="value"
          nameKey="name"
          innerRadius={innerRadius}
          outerRadius="80%"
          paddingAngle={resolved.length > 1 ? 2 : 0}
          isAnimationActive
          animationDuration={500}
          animationEasing="ease-out"
          label={
            showDirectLabels
              ? ({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`
              : false
          }
          labelLine={showDirectLabels}
        >
          {resolved.map((entry) => (
            <Cell key={entry.name} fill={entry.color} stroke={CHART.tooltipBg} strokeWidth={2} />
          ))}
        </Pie>
        <Tooltip content={<ChartTooltip valueFormatter={valueFormatter} indicator="dot" hideLabel />} />
        {showLegend && <Legend content={<ChartLegend />} />}
      </RPieChart>
    </ChartContainer>
  );
}

export default PieBase;
