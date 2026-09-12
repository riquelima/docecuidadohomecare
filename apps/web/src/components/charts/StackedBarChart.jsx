import React from 'react';
import {
  BarChart as RBarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { AXIS_PROPS, GRID_PROPS, BAR_CURSOR, BAR_ANIMATION } from '@/lib/chartTheme';
import { CHART } from '@/lib/designTokens';
import { ChartContainer } from './ChartContainer';
import { ChartTooltip } from './ChartTooltip';
import { ChartLegend } from './ChartLegend';
import { withResolvedColors, formatCompactNumber } from './chartUtils';

/**
 * StackedBarChart — barras empilhadas (Sprint B3, Etapa 4). Um `stroke` na
 * cor de superfície (`CHART.tooltipBg`) separa os segmentos por um traço de
 * 2px — o "spacer de 2px entre preenchimentos" pedido pelo skill de Data
 * Visualization para segmentos empilhados adjacentes.
 *
 * @param {Array<object>} data
 * @param {string} xKey
 * @param {Array<{dataKey:string, name:string, color?:string, domain?:string}>} series
 * @param {boolean} [percent=false] — normaliza para 100% empilhado (proporção, não valor absoluto)
 */
export const StackedBarChart = React.memo(function StackedBarChart({
  data,
  xKey = 'name',
  series,
  height = 260,
  percent = false,
  valueFormatter,
  yAxisFormatter = formatCompactNumber,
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
  const resolvedSeries = React.useMemo(() => withResolvedColors(series), [series]);
  const showLegend = resolvedSeries.length >= 2;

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
    >
      <RBarChart
        data={data}
        stackOffset={percent ? 'expand' : undefined}
        margin={{ top: 4, right: 8, left: 0, bottom: 0 }}
        barCategoryGap="20%"
      >
        <CartesianGrid {...GRID_PROPS} />
        <XAxis dataKey={xKey} {...AXIS_PROPS} />
        <YAxis
          {...AXIS_PROPS}
          width={44}
          tickFormatter={percent ? (v) => `${Math.round(v * 100)}%` : yAxisFormatter}
        />
        <Tooltip
          cursor={BAR_CURSOR}
          content={
            <ChartTooltip
              indicator="dot"
              valueFormatter={percent ? (v) => `${Math.round(v * 100)}%` : valueFormatter}
            />
          }
        />
        {showLegend && <Legend content={<ChartLegend />} />}
        {resolvedSeries.map((s, i) => (
          <Bar
            key={s.dataKey}
            dataKey={s.dataKey}
            name={s.name}
            fill={s.color}
            stackId="stack"
            stroke={CHART.tooltipBg}
            strokeWidth={2}
            radius={i === resolvedSeries.length - 1 ? [4, 4, 0, 0] : [0, 0, 0, 0]}
            maxBarSize={40}
            {...BAR_ANIMATION}
          />
        ))}
      </RBarChart>
    </ChartContainer>
  );
});

export default StackedBarChart;
