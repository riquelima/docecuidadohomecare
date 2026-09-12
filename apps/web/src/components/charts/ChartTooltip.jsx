import React from 'react';
import { CHART } from '@/lib/designTokens';

/**
 * ChartTooltip — tooltip compartilhado para todos os gráficos da Sprint B3
 * (Etapa 5). Substitui o padrão duplicado que existia em 4 arquivos
 * (`FinancialCharts.jsx`, `FinanceiroTab.jsx`, `PacienteDetalheModal.jsx`,
 * `HistoricoPage.jsx` — cada um com seu próprio componente `Tip` local e os
 * mesmos dois hex hardcoded). Aqui os mesmos dois tons vêm de
 * `CHART.ink`/`CHART.inkMuted` — uma única declaração.
 *
 * Uso: `<Tooltip content={<ChartTooltip valueFormatter={fmt} />} />`
 *
 * @param {boolean} active — injetado pelo Recharts
 * @param {Array} payload — injetado pelo Recharts
 * @param {string|number} label — injetado pelo Recharts
 * @param {(value:any, name:string, item:object) => React.ReactNode} [valueFormatter]
 * @param {(label:any) => React.ReactNode} [labelFormatter]
 * @param {'dot'|'line'} [indicator='dot']
 * @param {boolean} [hideLabel=false]
 */
export function ChartTooltip({
  active,
  payload,
  label,
  valueFormatter,
  labelFormatter,
  indicator = 'dot',
  hideLabel = false,
}) {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div
      style={{
        background: CHART.tooltipBg,
        border: `1px solid ${CHART.tooltipBorder}`,
        borderRadius: '8px',
        boxShadow: `0 4px 16px ${CHART.tooltipShadow}`,
        fontSize: '12px',
        padding: '10px 14px',
        lineHeight: '1.6',
        minWidth: '8rem',
      }}
      role="tooltip"
    >
      {!hideLabel && label !== undefined && label !== null && (
        <div style={{ fontWeight: 600, color: CHART.ink, marginBottom: 4 }}>
          {labelFormatter ? labelFormatter(label) : label}
        </div>
      )}
      <div style={{ display: 'grid', gap: '4px' }}>
        {payload
          .filter((item) => item.type !== 'none')
          .map((item, index) => {
            const isMissing = item.value === undefined || item.value === null;
            return (
              <div
                key={`${item.dataKey ?? item.name ?? index}`}
                style={{ display: 'flex', alignItems: 'center', gap: '8px', justifyContent: 'space-between' }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: '6px', color: CHART.inkMuted }}>
                  {indicator === 'dot' ? (
                    <span
                      aria-hidden="true"
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: 2,
                        background: item.color || item.payload?.fill,
                        flexShrink: 0,
                      }}
                    />
                  ) : (
                    <span
                      aria-hidden="true"
                      style={{ width: 10, height: 2, background: item.color || item.payload?.fill, flexShrink: 0 }}
                    />
                  )}
                  {item.name}
                </span>
                <span style={{ fontWeight: 500, color: isMissing ? CHART.inkMuted : CHART.ink, fontVariantNumeric: 'tabular-nums' }}>
                  {isMissing
                    ? 'sem dado'
                    : valueFormatter
                      ? valueFormatter(item.value, item.name, item)
                      : item.value}
                </span>
              </div>
            );
          })}
      </div>
    </div>
  );
}

export default ChartTooltip;
