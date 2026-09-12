import { CHART, DOMAIN_PALETTES } from '@/lib/designTokens';

/**
 * chartUtils.js — helpers compartilhados pelos componentes de gráfico da
 * Sprint B3. Nenhum hex aqui — tudo resolve para `CHART`/`DOMAIN_PALETTES`
 * (designTokens.js).
 */

/**
 * Resolve a cor de uma série, na ordem de prioridade:
 *   1. `series.color` explícito (uso pontual, ex.: reproduzir uma cor de
 *      status já em uso em outro lugar da tela);
 *   2. `series.domain` — usa o accent do domínio de negócio (ver
 *      DOMAIN_PALETTES em designTokens.js: financeiro/operacional/escalas/
 *      assistencial/crm/documentos/compliance);
 *   3. fallback — a ordem categórica oficial validada (`CHART.categoricalDefault`),
 *      por posição, nunca regenerada/ciclada aleatoriamente.
 *
 * @param {{color?: string, domain?: string}} series
 * @param {number} index
 * @returns {string} hex
 */
export function resolveSeriesColor(series, index) {
  if (series?.color) return series.color;
  if (series?.domain && DOMAIN_PALETTES[series.domain]) return DOMAIN_PALETTES[series.domain].accent;
  const palette = CHART.categoricalDefault;
  return palette[index % palette.length];
}

/** Aplica resolveSeriesColor a uma lista de séries, retornando cópias com `color` preenchido. */
export function withResolvedColors(seriesList = []) {
  return seriesList.map((s, i) => ({ ...s, color: resolveSeriesColor(s, i) }));
}

/** Formata número compacto (1200 → "1,2 mil") para eixos/labels densos — pt-BR. */
export function formatCompactNumber(value) {
  if (value === null || value === undefined || Number.isNaN(value)) return '';
  return new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 1 }).format(value);
}

/**
 * Gera um tom sequencial (uma única família de cor, claro→escuro) a partir de
 * um hex-base e um valor 0..1 — usado pelo Heatmap. Não introduz nenhuma cor
 * nova: interpola opacidade sobre o mesmo hex (mantém a regra "sequential =
 * um único hue").
 */
export function sequentialShade(baseHex, t, minAlpha = 0.08, maxAlpha = 0.92) {
  const clamped = Math.max(0, Math.min(1, t ?? 0));
  const alpha = minAlpha + (maxAlpha - minAlpha) * clamped;
  const { r, g, b } = hexToRgb(baseHex);
  return `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
}

function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  const bigint = parseInt(clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean, 16);
  return { r: (bigint >> 16) & 255, g: (bigint >> 8) & 255, b: bigint & 255 };
}
