import React from 'react';
import { ResponsiveContainer } from 'recharts';
import { cn } from '@/lib/utils';
import { resolveChartState } from './ChartStates';

/**
 * ChartContainer — casca comum a todos os gráficos da Sprint B3.
 *
 * Responsabilidades (únicas, para não duplicar em cada um dos 10 componentes):
 *   - Título/subtítulo/ações opcionais no cabeçalho do card do gráfico;
 *   - Responsividade (Etapa 8) — `ResponsiveContainer` com `debounce` para
 *     não re-renderizar em cada pixel de resize;
 *   - Estados (Etapa 7) — loading/error/empty/filtro vazio, via
 *     `resolveChartState` (ChartStates.jsx), antes de montar o Recharts.
 *
 * Cada componente de gráfico (BarChart, LineChart, ...) usa isto por baixo e
 * só é responsável pelo `<Recharts.XChart>` em si.
 */
export const ChartContainer = React.memo(function ChartContainer({
  height = 260,
  minWidth = 0,
  loading = false,
  error = null,
  data,
  filtered = false,
  emptyTitle,
  emptyDescription,
  title,
  subtitle,
  actions,
  className,
  children,
  /** Conteúdo posicionado absoluto, centralizado sobre a área do gráfico
   *  (usado pelo DonutChart para o total central e pelo Gauge para o valor). */
  overlay,
}) {
  const state = resolveChartState({ loading, error, data, height, emptyTitle, emptyDescription, filtered });

  return (
    <div className={cn('w-full', className)}>
      {(title || subtitle || actions) && (
        <div className="mb-2 flex items-start justify-between gap-2">
          <div className="min-w-0">
            {title && <h4 className="truncate text-sm font-semibold text-foreground">{title}</h4>}
            {subtitle && <p className="truncate text-xs text-muted-foreground">{subtitle}</p>}
          </div>
          {actions && <div className="flex shrink-0 items-center gap-1">{actions}</div>}
        </div>
      )}
      {state ?? (
        <div className="relative w-full" style={{ height }}>
          <ResponsiveContainer width="100%" height={height} minWidth={minWidth} debounce={150}>
            {children}
          </ResponsiveContainer>
          {overlay && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              {overlay}
            </div>
          )}
        </div>
      )}
    </div>
  );
});

export default ChartContainer;
