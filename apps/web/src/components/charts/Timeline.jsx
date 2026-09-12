import React from 'react';
import { BarChart as RBarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell } from 'recharts';
import { AXIS_PROPS, GRID_PROPS } from '@/lib/chartTheme';
import { ChartContainer } from './ChartContainer';
import { withResolvedColors } from './chartUtils';

/**
 * Timeline — linha do tempo / gráfico de barras de intervalo (estilo Gantt)
 * (Sprint B3, Etapa 4). Útil para "plantões no período", "vigência de
 * contrato", "prazo de documento".
 *
 * Técnica: cada item vira duas barras empilhadas na mesma categoria — uma
 * invisível (`_offset`, do início do eixo até o início do evento) e uma
 * visível (`_duration`, a duração real) — o truque padrão para barras
 * "flutuantes" no Recharts, que não tem um primitivo de intervalo nativo.
 *
 * @param {Array<{label:string, start:number, end:number, color?:string, domain?:string, statusLabel?:string}>} items
 *   `start`/`end` em qualquer unidade numérica comum ao eixo (ex.: dia do mês, timestamp em ms/dia)
 * @param {(v:number)=>string} [axisFormatter] — formata o eixo X (ex.: dia → "01/07")
 */
export const Timeline = React.memo(function Timeline({
  items,
  height = 260,
  axisFormatter,
  loading,
  error,
  filtered,
  emptyTitle = 'Sem período para exibir',
  emptyDescription,
  title,
  subtitle,
  actions,
  className,
}) {
  const resolved = React.useMemo(() => withResolvedColors(items?.map((it) => ({ ...it, dataKey: '_duration' }))), [items]);
  const data = React.useMemo(
    () =>
      (resolved || []).map((it) => ({
        label: it.label,
        _offset: it.start,
        _duration: Math.max(it.end - it.start, 0),
        color: it.color,
        statusLabel: it.statusLabel,
        start: it.start,
        end: it.end,
      })),
    [resolved]
  );

  return (
    <ChartContainer
      height={height}
      loading={loading}
      error={error}
      data={items}
      filtered={filtered}
      emptyTitle={emptyTitle}
      emptyDescription={emptyDescription}
      title={title}
      subtitle={subtitle}
      actions={actions}
      className={className}
    >
      <RBarChart data={data} layout="vertical" margin={{ top: 4, right: 16, left: 0, bottom: 0 }} barCategoryGap="30%">
        <CartesianGrid {...GRID_PROPS} horizontal={false} vertical />
        <XAxis type="number" {...AXIS_PROPS} tickFormatter={axisFormatter} domain={['dataMin', 'dataMax']} />
        <YAxis type="category" dataKey="label" {...AXIS_PROPS} width={110} />
        <Tooltip
          cursor={false}
          content={({ active, payload }) => {
            if (!active || !payload?.length) return null;
            const item = payload.find((p) => p.dataKey === '_duration')?.payload;
            if (!item) return null;
            return (
              <div className="rounded-lg border bg-background px-2.5 py-1.5 text-xs shadow-xl">
                <div className="font-medium text-foreground">{item.label}</div>
                <div className="text-muted-foreground">
                  {axisFormatter ? axisFormatter(item.start) : item.start} — {axisFormatter ? axisFormatter(item.end) : item.end}
                </div>
                {item.statusLabel && <div className="text-muted-foreground">{item.statusLabel}</div>}
              </div>
            );
          }}
        />
        <Bar dataKey="_offset" stackId="tl" fill="transparent" isAnimationActive={false} />
        <Bar dataKey="_duration" stackId="tl" radius={[4, 4, 4, 4]} maxBarSize={22} isAnimationActive animationDuration={400}>
          {data.map((d, i) => (
            <Cell key={i} fill={d.color} />
          ))}
        </Bar>
      </RBarChart>
    </ChartContainer>
  );
});

export default Timeline;
