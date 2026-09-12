import React from 'react';
import { RadialBarChart, RadialBar, PolarAngleAxis } from 'recharts';
import { COLORS, CHART } from '@/lib/designTokens';
import { ChartContainer } from './ChartContainer';

const DEFAULT_THRESHOLDS = [
  { max: 40, color: COLORS.danger },
  { max: 75, color: COLORS.warning },
  { max: 100, color: COLORS.success },
];

function resolveGaugeColor(percent, thresholds) {
  const hit = thresholds.find((t) => percent <= t.max);
  return (hit || thresholds[thresholds.length - 1]).color;
}

/**
 * Gauge — indicador semicircular (Sprint B3, Etapa 4). Uso típico: "% de
 * cobertura de escala", "SLA", "utilização". Cor por faixa de status
 * (success/warning/danger) — NUNCA a cor institucional, que é reservada para
 * identidade de marca, não para estado (ver regra de "status colors são
 * reservados" no skill de Data Visualization).
 *
 * @param {number} value
 * @param {number} [max=100]
 * @param {string} [label] — texto abaixo do valor central (ex.: "Cobertura")
 * @param {(v:number)=>string} [valueFormatter] — default: "{value}%"
 * @param {Array<{max:number, color:string}>} [thresholds] — faixas ordenadas crescente;
 *   default: ≤40 danger, ≤75 warning, ≤100 success (ajuste por domínio quando o "bom" é baixo, ex. inadimplência)
 * @param {string} [color] — força uma cor única (ignora thresholds) — para gauges de identidade de domínio
 */
export const Gauge = React.memo(function Gauge({
  value,
  max = 100,
  label,
  valueFormatter = (v) => `${Math.round(v)}%`,
  thresholds = DEFAULT_THRESHOLDS,
  color,
  height = 180,
  loading,
  error,
  emptyTitle = 'Sem valor para exibir',
  emptyDescription,
  title,
  subtitle,
  actions,
  className,
}) {
  const percent = max > 0 ? Math.max(0, Math.min(100, (Number(value) / max) * 100)) : 0;
  const resolvedColor = color || resolveGaugeColor(percent, thresholds);
  const hasValue = value !== undefined && value !== null && !Number.isNaN(Number(value));
  const data = [{ name: 'value', value: percent, fill: resolvedColor }];

  return (
    <ChartContainer
      height={height}
      loading={loading}
      error={error}
      data={hasValue ? data : []}
      emptyTitle={emptyTitle}
      emptyDescription={emptyDescription}
      title={title}
      subtitle={subtitle}
      actions={actions}
      className={className}
      overlay={
        hasValue ? (
          <div className="text-center" style={{ marginTop: height * 0.22 }}>
            <div className="text-2xl font-semibold text-foreground">{valueFormatter(Number(value))}</div>
            {label && <div className="text-xs text-muted-foreground">{label}</div>}
          </div>
        ) : undefined
      }
    >
      <RadialBarChart
        data={data}
        startAngle={180}
        endAngle={0}
        innerRadius="70%"
        outerRadius="100%"
        cx="50%"
        cy="65%"
      >
        <PolarAngleAxis type="number" domain={[0, 100]} tick={false} />
        <RadialBar
          dataKey="value"
          background={{ fill: CHART.grid }}
          cornerRadius={8}
          isAnimationActive
          animationDuration={500}
        />
      </RadialBarChart>
    </ChartContainer>
  );
});

export default Gauge;
