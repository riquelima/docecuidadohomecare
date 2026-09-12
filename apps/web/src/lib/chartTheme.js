/**
 * chartTheme.js — Tema centralizado para todos os gráficos do sistema
 * Paleta corporativa sóbria · WCAG AA · Recharts
 *
 * Sprint B1 (2026-07-21): `primary` passou a importar de designTokens.js
 * (Teal #0F766E, cor institucional oficial) em vez de declarar `#16A34A`
 * próprio — isso é uma MUDANÇA VISUAL INTENCIONAL e aprovada nas séries que
 * usam `CHART_COLORS.primary` (Plantões, Novos Contratos, Leads, Saldo do
 * Mês — ver HistoricoPage/DashboardPage/FluxoCaixaPage), alinhando-as à
 * identidade de marca. `lucro`/`margem` continuam apontando para o verde
 * (agora oficialmente o token Success), preservando o valor de pixel
 * idêntico ao anterior — nenhuma regressão nessas séries.
 *
 * Sprint B3 (2026-07-21) — Data Visualization Foundation: os hex que ainda
 * restavam neste arquivo (receita/custo/acumulado/azul/amarelo/grid/axis/
 * pie, e todos os valores de tooltip/cursor/eixo/legenda) foram trocados
 * pelos tokens equivalentes em designTokens.js (`COLORS`/`CHART`) — TODOS
 * os valores de pixel foram preservados exatamente; nenhuma mudança visual
 * nos gráficos já em produção (DashboardPage/HistoricoPage/FluxoCaixaPage/
 * FinancialCharts/FinanceiroTab/PacienteDetalheModal). Este arquivo
 * permanece a única fonte de verdade para quem consome Recharts — os novos
 * componentes da Sprint B3 (`src/components/charts/`) consomem os mesmos
 * tokens diretamente.
 */
import { COLORS, CHART } from './designTokens';

// ── Paleta ────────────────────────────────────────────────────────────────────
export const CHART_COLORS = {
  receita:    COLORS.info,             // #3B82F6 — receita/faturamento
  custo:      COLORS.danger,           // #EF4444 — custo/despesa
  lucro:      COLORS.success,          // Success — lucro bruto (valor preservado: #16A34A)
  margem:     COLORS.success,          // Success — margem % (valor preservado: #16A34A)
  acumulado:  CHART.categorical.violet, // #8B7BA8 — violeta suave
  primary:    COLORS.primary,          // Teal institucional (#0F766E) — via designTokens
  azul:       COLORS.info,             // #3B82F6 — azul corporativo (mesmo tom de `receita`)
  amarelo:    COLORS.warning,          // #F59E0B — âmbar — atenção
  grid:       CHART.grid,              // #E5E7EB
  axis:       CHART.axis,              // #9CA3AF
  // Pie / distribuição — valores preservados (mesma ordem/hex de antes desta
  // sprint). Para gráficos NOVOS multi-série, ver CHART.categoricalDefault
  // em designTokens.js (ordem validada contra CVD pelo skill de dataviz).
  pie: [COLORS.success, COLORS.info, CHART.categorical.violet, COLORS.warning, COLORS.danger, COLORS.neutral[500], CHART.categorical.greenAlt, CHART.categorical.orange],
};

// ── Tooltip ───────────────────────────────────────────────────────────────────
// Aparece com delay de 120ms e fade de 150ms — sem aquele "pop" abrupto
export const TOOLTIP_WRAPPER_STYLE = {
  outline: 'none',
  transition: 'opacity 150ms ease',
  transitionDelay: '80ms',
  pointerEvents: 'none',
};

export const TOOLTIP_CONTENT_STYLE = {
  background: CHART.tooltipBg,
  border: `1px solid ${CHART.tooltipBorder}`,
  borderRadius: '8px',
  boxShadow: `0 4px 16px ${CHART.tooltipShadow}`,
  fontSize: '12px',
  padding: '10px 14px',
  lineHeight: '1.6',
};

export const TOOLTIP_LABEL_STYLE = {
  fontWeight: 600,
  color: CHART.ink,
  marginBottom: 4,
  fontSize: '12px',
};

export const TOOLTIP_ITEM_STYLE = {
  color: CHART.inkMuted,
  fontSize: '12px',
};

// cursor suave nos BarCharts
export const BAR_CURSOR    = { fill: CHART.cursorBar };
// cursor suave nos LineCharts/AreaCharts
export const LINE_CURSOR   = { stroke: CHART.gridAlt, strokeWidth: 1 };

// ── Eixos ─────────────────────────────────────────────────────────────────────
export const AXIS_TICK  = { fontSize: 11, fill: CHART.axisAlt };
export const AXIS_PROPS = {
  tickLine: false,
  axisLine: false,
  tick: AXIS_TICK,
};

// ── Grid ──────────────────────────────────────────────────────────────────────
export const GRID_PROPS = {
  strokeDasharray: '3 3',
  stroke: CHART.gridAlt,
  vertical: false,
};

// ── Legend ────────────────────────────────────────────────────────────────────
export const LEGEND_PROPS = {
  iconType: 'circle',
  iconSize: 8,
  wrapperStyle: { fontSize: '12px', color: CHART.inkMuted, paddingTop: '10px' },
};

// ── Animação ──────────────────────────────────────────────────────────────────
// Reduz a animação inicial das barras/linhas (padrão Recharts: 1500ms)
export const BAR_ANIMATION  = { isAnimationActive: true, animationDuration: 500, animationEasing: 'ease-out' };
export const LINE_ANIMATION = { isAnimationActive: true, animationDuration: 600, animationEasing: 'ease-out' };
