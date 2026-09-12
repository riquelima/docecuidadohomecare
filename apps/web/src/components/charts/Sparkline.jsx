import React from 'react';
import { ResponsiveContainer, AreaChart, Area, Tooltip } from 'recharts';
import { cn } from '@/lib/utils';
import { COLORS, CHART } from '@/lib/designTokens';

/**
 * Sparkline — mini-gráfico de tendência, sem eixos/grid/legenda (Sprint B3,
 * Etapa 4). Uso típico: dentro de um KPI Card, ao lado do número, para dar
 * contexto de tendência sem competir visualmente com o valor principal.
 *
 * Deliberadamente sem `ChartContainer` (não tem título/estado próprio — é um
 * elemento auxiliar dentro de outro componente, que já trata loading/empty).
 * Se `data` estiver vazio, não renderiza nada (silencioso, não é um "gráfico"
 * autônomo que precise de estado de erro/vazio próprio).
 *
 * @param {Array<{value:number}>} data
 * @param {'up'|'down'|'neutral'} [trend='neutral'] — success/danger/institucional automaticamente
 * @param {string} [color] — força uma cor (ignora `trend`)
 * @param {number} [height=32]
 * @param {boolean} [showArea=true]
 */
export const Sparkline = React.memo(function Sparkline({
  data,
  trend = 'neutral',
  color,
  height = 32,
  showArea = true,
  valueFormatter,
  className,
}) {
  const gradientId = React.useId().replace(/:/g, '');

  if (!data || data.length === 0) return null;

  const resolvedColor =
    color || (trend === 'up' ? COLORS.success : trend === 'down' ? COLORS.danger : COLORS.primary);

  return (
    <div className={cn('w-full', className)} style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 2, right: 2, left: 2, bottom: 2 }}>
          <defs>
            <linearGradient id={`spark-${gradientId}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={resolvedColor} stopOpacity={0.3} />
              <stop offset="100%" stopColor={resolvedColor} stopOpacity={0} />
            </linearGradient>
          </defs>
          {valueFormatter && (
            <Tooltip
              cursor={false}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                return (
                  <div
                    className="rounded border px-1.5 py-0.5 text-[10px] shadow"
                    style={{ background: CHART.tooltipBg, borderColor: CHART.tooltipBorder, color: CHART.ink }}
                  >
                    {valueFormatter(payload[0].value)}
                  </div>
                );
              }}
            />
          )}
          <Area
            type="monotone"
            dataKey="value"
            stroke={resolvedColor}
            strokeWidth={2}
            fill={showArea ? `url(#spark-${gradientId})` : 'transparent'}
            dot={false}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
});

export default Sparkline;
