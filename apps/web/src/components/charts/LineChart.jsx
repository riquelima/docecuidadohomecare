import React from 'react';
import {
  LineChart as RLineChart,
  Line,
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
 * LineChart — componente base de linhas (Sprint B3, Etapa 4).
 * Traços de 2px, marcadores de destaque (`activeDot`) ≥ 8px no hover, crosshair
 * via `LINE_CURSOR` — seguindo os mark specs do skill de Data Visualization.
 *
 * @param {Array<object>} data
 * @param {string} xKey
 * @param {Array<{dataKey:string, name:string, color?:string, domain?:string}>} series
 * @param {number} [height=260]
 * @param {boolean} [smooth=false] — usa curva `monotone` em vez de `linear`
 */
export const LineChart = React.memo(function LineChart({
  data,
  xKey = 'name',
  series,
  height = 260,
  smooth = false,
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
      <RLineChart data={data} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
        <CartesianGrid {...GRID_PROPS} />
        <XAxis dataKey={xKey} {...AXIS_PROPS} />
        <YAxis {...AXIS_PROPS} tickFormatter={yAxisFormatter} width={44} />
        <Tooltip cursor={LINE_CURSOR} content={<ChartTooltip valueFormatter={valueFormatter} indicator="line" />} />
        {showLegend && <Legend content={<ChartLegend />} />}
        {resolvedSeries.map((s) => (
          <Line
            key={s.dataKey}
            type={smooth ? 'monotone' : 'linear'}
            dataKey={s.dataKey}
            name={s.name}
            stroke={s.color}
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 4, strokeWidth: 2, stroke: '#fff' }}
            connectNulls
            {...LINE_ANIMATION}
          />
        ))}
      </RLineChart>
    </ChartContainer>
  );
});

export default LineChart;
