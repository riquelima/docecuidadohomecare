import React from 'react';
import { STATUS } from '@/lib/designTokens';
import { resolveTrend } from './kpiTokens';
import { cn } from '@/lib/utils';

/**
 * TrendBadge — indicador de tendência (Sprint B4, Etapa 4): up/down/stable/
 * new/warning/critical, ícone + variação, sempre consumindo `STATUS`
 * (designTokens.js) — nenhum HEX, nenhum CSS local.
 *
 * "Menor é melhor" (ex.: custo, inadimplência, tempo de espera): passe
 * `sentiment="positive"` explicitamente para pintar `down` como sucesso em
 * vez do padrão (perigo) — a leitura de "bom/ruim" é uma decisão do
 * consumidor (que conhece o significado de negócio), nunca calculada aqui.
 *
 * @param {'up'|'down'|'stable'|'new'|'warning'|'critical'} direction
 * @param {string|number} [variation] — texto já formatado (ex.: "+12%", "-3 dias")
 * @param {'positive'|'negative'|'neutral'} [sentiment] — sobrescreve o tom padrão de `direction`
 * @param {boolean} [compact=false]
 */
export const TrendBadge = React.memo(function TrendBadge({ direction, variation, sentiment, compact = false, className }) {
  const meta = resolveTrend(direction);
  if (!meta) return null;

  const tone = sentiment
    ? STATUS[sentiment === 'positive' ? 'success' : sentiment === 'negative' ? 'danger' : 'neutral']
    : STATUS[meta.tone];
  const Icon = meta.icon;

  return (
    <span
      className={cn('inline-flex items-center gap-1 rounded-full font-medium', compact ? 'px-1.5 py-0.5 text-[11px]' : 'px-2 py-0.5 text-xs', className)}
      style={{ color: tone.fg, background: tone.bg }}
      title={meta.label}
    >
      <Icon className={compact ? 'h-3 w-3' : 'h-3.5 w-3.5'} aria-hidden="true" />
      {variation !== undefined && variation !== null && variation !== '' ? variation : meta.label}
    </span>
  );
});

export default TrendBadge;
