import React from 'react';
import {
  AreaChart as RAreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { AXIS_PROPS, GRID_PROPS, LINE_CURSOR, LINE_ANIMATION } from '@/lib/chartTheme';
import { ChartContainer } from './ChartContainer';
import { ChartTooltip } from './ChartTooltip';
import { ChartLegend } from './ChartLegend';
import { withResolvedColors, formatCompactNumber } from './chartUtils';

/**
 * AreaChart — componente base de área (Sprint B3, Etapa 4). Usado para
 * tendências/acumulados. Preenchimento em gradiente (100%→8% de opacidade)
 * na cor de cada série, traço de 2px por cima.
 *
 * @param {Array<object>} data
 * @param {string} xKey
 * @param {Array<{dataKey:string, name:string, color?:string, domain?:string}>} series
 * @param {boolean} [stacked=false] — empilha as áreas (para "acumulado por categoria")
 */
export const AreaChart = React.memo(function AreaChart({
  data,
  xKey = 'name',
  series,
  height = 260,
  stacked = false,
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
      <RAreaChart data={data} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
        <defs>
          {resolvedSeries.map((s) => (
            <linearGradient key={s.dataKey} id={`area-fill-${s.dataKey}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={s.color} stopOpacity={0.35} />
              <stop offset="100%" stopColor={s.color} stopOpacity={0.03} />
            </linearGradient>
          ))}
        </defs>
        <CartesianGrid {...GRID_PROPS} />
        <XAxis dataKey={xKey} {...AXIS_PROPS} />
        <YAxis {...AXIS_PROPS} tickFormatter={yAxisFormatter} width={44} />
        <Tooltip cursor={LINE_CURSOR} content={<ChartTooltip valueFormatter={valueFormatter} indicator="line" />} />
        {showLegend && <Legend content={<ChartLegend />} />}
        {resolvedSeries.map((s) => (
          <Area
            key={s.dataKey}
            type="monotone"
            dataKey={s.dataKey}
            name={s.name}
            stroke={s.color}
            strokeWidth={2}
            fill={`url(#area-fill-${s.dataKey})`}
            stackId={stacked ? 'stack' : undefined}
            dot={false}
            activeDot={{ r: 4, strokeWidth: 2, stroke: '#fff' }}
            connectNulls
            {...LINE_ANIMATION}
          />
        ))}
      </RAreaChart>
    </ChartContainer>
  );
});

export default AreaChart;
