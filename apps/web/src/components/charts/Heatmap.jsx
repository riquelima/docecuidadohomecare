import React from 'react';
import { cn } from '@/lib/utils';
import { COLORS, CHART } from '@/lib/designTokens';
import { resolveChartState } from './ChartStates';
import { sequentialShade } from './chartUtils';

/**
 * Heatmap — mapa de calor em grade (Sprint B3, Etapa 4). Não usa Recharts
 * (a biblioteca não tem um primitivo de heatmap) — é uma grade CSS própria,
 * mas consome os mesmos tokens (`CHART`/`COLORS`) e o mesmo padrão de
 * estados/tooltip do resto da infraestrutura.
 *
 * Cor sequencial: UMA única cor-base (claro→escuro por opacidade), nunca um
 * arco-íris — regra do skill de Data Visualization para dado de magnitude.
 *
 * @param {Array<{row:string, col:string, value:number}>} data
 * @param {Array<string>} rows — rótulos das linhas, na ordem desejada
 * @param {Array<string>} cols — rótulos das colunas, na ordem desejada
 * @param {string} [baseColor=COLORS.primary] — hue único da rampa sequencial
 * @param {(v:number)=>string} [valueFormatter]
 * @param {number} [cellHeight=28]
 */
export const Heatmap = React.memo(function Heatmap({
  data,
  rows,
  cols,
  baseColor = COLORS.primary,
  valueFormatter = (v) => String(v),
  cellHeight = 28,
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
  const [hovered, setHovered] = React.useState(null);
  const gridRef = React.useRef(null);

  const handleEnter = (row, col, value, key) => (e) => {
    if (value === undefined || value === null) return;
    const cellRect = e.currentTarget.getBoundingClientRect();
    const containerRect = gridRef.current?.getBoundingClientRect();
    if (!containerRect) return;
    setHovered({
      row,
      col,
      value,
      key,
      x: cellRect.left - containerRect.left + cellRect.width / 2,
      y: cellRect.top - containerRect.top,
    });
  };

  const grid = React.useMemo(() => {
    const map = new Map((data || []).map((d) => [`${d.row}|${d.col}`, d.value]));
    const values = (data || []).map((d) => Number(d.value)).filter((v) => !Number.isNaN(v));
    const min = values.length ? Math.min(...values) : 0;
    const max = values.length ? Math.max(...values) : 1;
    return { map, min, max: max === min ? min + 1 : max };
  }, [data]);

  const state = resolveChartState({
    loading,
    error,
    data: rows && cols && rows.length && cols.length ? data : [],
    height: rows ? rows.length * (cellHeight + 4) : 200,
    emptyTitle,
    emptyDescription,
    filtered,
  });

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
      {state || (
        <div className="relative overflow-x-auto">
          <div
            ref={gridRef}
            className="relative grid gap-[2px]"
            style={{ gridTemplateColumns: `minmax(72px,auto) repeat(${cols.length}, minmax(28px, 1fr))` }}
          >
            <div />
            {cols.map((col) => (
              <div key={col} className="truncate px-1 text-center text-[10px] font-medium text-muted-foreground">
                {col}
              </div>
            ))}
            {rows.map((row) => (
              <React.Fragment key={row}>
                <div className="flex items-center truncate pr-2 text-xs text-muted-foreground">{row}</div>
                {cols.map((col) => {
                  const raw = grid.map.get(`${row}|${col}`);
                  const has = raw !== undefined && raw !== null;
                  const t = has ? (Number(raw) - grid.min) / (grid.max - grid.min) : 0;
                  const key = `${row}|${col}`;
                  return (
                    <div
                      key={col}
                      role="gridcell"
                      aria-label={`${row}, ${col}: ${has ? valueFormatter(raw) : 'sem dado'}`}
                      onMouseEnter={handleEnter(row, col, raw, key)}
                      onMouseLeave={() => setHovered((h) => (h?.key === key ? null : h))}
                      className="rounded-[3px] transition-[filter]"
                      style={{
                        height: cellHeight,
                        background: has ? sequentialShade(baseColor, t) : CHART.grid,
                        outline: hovered?.key === key ? `2px solid ${baseColor}` : 'none',
                        outlineOffset: -1,
                        cursor: has ? 'pointer' : 'default',
                      }}
                    />
                  );
                })}
              </React.Fragment>
            ))}
            {hovered && (
              <div
                className="pointer-events-none absolute z-10 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs shadow-xl"
                style={{
                  background: CHART.tooltipBg,
                  borderColor: CHART.tooltipBorder,
                  boxShadow: `0 4px 16px ${CHART.tooltipShadow}`,
                  top: hovered.y,
                  left: hovered.x,
                  transform: 'translate(-50%, calc(-100% - 6px))',
                }}
              >
                <div style={{ fontWeight: 600, color: CHART.ink }}>{hovered.row} · {hovered.col}</div>
                <div style={{ color: CHART.inkMuted }}>{valueFormatter(hovered.value)}</div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
});

export default Heatmap;
