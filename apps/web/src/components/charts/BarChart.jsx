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
import { ChartContainer } from './ChartContainer';
import { ChartTooltip } from './ChartTooltip';
import { ChartLegend } from './ChartLegend';
import { withResolvedColors, formatCompactNumber } from './chartUtils';

/**
 * BarChart — componente base de barras agrupadas (Sprint B3, Etapa 4).
 * Para barras empilhadas, ver `StackedBarChart.jsx`.
 *
 * @param {Array<object>} data
 * @param {string} xKey — chave do eixo de categorias
 * @param {Array<{dataKey:string, name:string, color?:string, domain?:string}>} series
 * @param {number} [height=260]
 * @param {boolean} [horizontal=false] — barras horizontais (categorias no eixo Y)
 * @param {(v:any)=>string} [valueFormatter]
 * @param {(v:any)=>string} [yAxisFormatter]
 * @param {boolean} [allowDecimals=true] — (Sprint B5, extensão aditiva) repassado ao eixo numérico
 *   (Y no modo padrão, X no modo `horizontal`) — `true` é o mesmo default do Recharts, então quem já
 *   usa `BarChart` sem informar esta prop não tem nenhuma mudança de comportamento. Útil para séries
 *   de contagem inteira (nº de contratos, leads etc.), onde ticks fracionários no eixo não fazem sentido.
 * @param {boolean} [loading] {boolean} [error] — ver ChartContainer/ChartStates
 */
export const BarChart = React.memo(function BarChart({
  data,
  xKey = 'name',
  series,
  height = 260,
  horizontal = false,
  valueFormatter,
  yAxisFormatter = formatCompactNumber,
  allowDecimals = true,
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
        layout={horizontal ? 'vertical' : 'horizontal'}
        margin={{ top: 4, right: 8, left: 0, bottom: 0 }}
        barCategoryGap="20%"
      >
        <CartesianGrid {...GRID_PROPS} horizontal={!horizontal} vertical={horizontal} />
        {horizontal ? (
          <>
            <XAxis type="number" {...AXIS_PROPS} tickFormatter={yAxisFormatter} allowDecimals={allowDecimals} />
            <YAxis type="category" dataKey={xKey} {...AXIS_PROPS} width={90} />
          </>
        ) : (
          <>
            <XAxis dataKey={xKey} {...AXIS_PROPS} />
            <YAxis {...AXIS_PROPS} tickFormatter={yAxisFormatter} width={44} allowDecimals={allowDecimals} />
          </>
        )}
        <Tooltip
          cursor={BAR_CURSOR}
          content={<ChartTooltip valueFormatter={valueFormatter} indicator="dot" />}
        />
        {showLegend && <Legend content={<ChartLegend />} />}
        {resolvedSeries.map((s) => (
          <Bar
            key={s.dataKey}
            dataKey={s.dataKey}
            name={s.name}
            fill={s.color}
            radius={horizontal ? [0, 4, 4, 0] : [4, 4, 0, 0]}
            maxBarSize={40}
            {...BAR_ANIMATION}
          />
        ))}
      </RBarChart>
    </ChartContainer>
  );
});

export default BarChart;
