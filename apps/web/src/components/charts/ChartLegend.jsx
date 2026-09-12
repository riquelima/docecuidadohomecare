import React from 'react';
import { CHART } from '@/lib/designTokens';

/**
 * ChartLegend — legenda compartilhada (Sprint B3, Etapa 6).
 * Uso: `<Legend content={<ChartLegend />} />`
 *
 * Regra do skill de Data Visualization: identidade nunca só por cor — a
 * legenda é sempre exibida quando há 2+ séries (nenhuma série única precisa
 * dela, o título já nomeia). Os componentes desta sprint decidem "mostrar
 * Legend" checando `series.length >= 2` antes de renderizar este componente
 * (ver BarChart.jsx/LineChart.jsx/etc.) — aqui só cuidamos da apresentação.
 *
 * @param {Array} payload — injetado pelo Recharts
 * @param {'top'|'bottom'} [verticalAlign='bottom']
 * @param {(entry:object) => void} [onItemClick] — opcional, permite toggle de série
 * @param {Array<string>} [inactiveKeys] — dataKeys "apagados" (série oculta pelo usuário)
 */
export function ChartLegend({ payload, verticalAlign = 'bottom', onItemClick, inactiveKeys = [] }) {
  if (!payload || payload.length === 0) return null;

  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '16px',
        fontSize: '12px',
        color: CHART.inkMuted,
        paddingTop: verticalAlign === 'top' ? 0 : '10px',
        paddingBottom: verticalAlign === 'top' ? '10px' : 0,
      }}
      role="list"
      aria-label="Legenda do gráfico"
    >
      {payload
        .filter((entry) => entry.type !== 'none')
        .map((entry, index) => {
          const inactive = inactiveKeys.includes(entry.dataKey ?? entry.value);
          const clickable = typeof onItemClick === 'function';
          return (
            <button
              key={`${entry.dataKey ?? entry.value ?? index}`}
              type="button"
              role="listitem"
              onClick={clickable ? () => onItemClick(entry) : undefined}
              disabled={!clickable}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                background: 'none',
                border: 'none',
                padding: 0,
                cursor: clickable ? 'pointer' : 'default',
                opacity: inactive ? 0.4 : 1,
                font: 'inherit',
                color: 'inherit',
              }}
            >
              <span
                aria-hidden="true"
                style={{ width: 8, height: 8, borderRadius: '9999px', background: entry.color, flexShrink: 0 }}
              />
              {entry.value}
            </button>
          );
        })}
    </div>
  );
}

export default ChartLegend;
