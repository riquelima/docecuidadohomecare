/**
 * charts/index.js — ponto único de entrada da infraestrutura oficial de
 * Data Visualization do Salutis Care OS (Sprint B3).
 *
 * Consumidores (Dashboard Executivo, Dashboard Operacional, Minha Empresa
 * Hoje, Smart Header, Relatórios, Analytics, Widgets futuros) devem importar
 * exclusivamente daqui — nunca montar `<Recharts.XChart>` diretamente, para
 * que qualquer evolução futura do tema (cor, tooltip, legenda, animação)
 * propague automaticamente para todos os consumidores.
 */
export { BarChart } from './BarChart';
export { LineChart } from './LineChart';
export { AreaChart } from './AreaChart';
export { PieChart } from './PieChart';
export { DonutChart } from './DonutChart';
export { StackedBarChart } from './StackedBarChart';
export { Heatmap } from './Heatmap';
export { Timeline } from './Timeline';
export { Gauge } from './Gauge';
export { Sparkline } from './Sparkline';

export { ChartContainer } from './ChartContainer';
export { ChartTooltip } from './ChartTooltip';
export { ChartLegend } from './ChartLegend';
export {
  ChartLoadingState,
  ChartEmptyState,
  ChartFilterEmptyState,
  ChartErrorState,
  resolveChartState,
} from './ChartStates';

export { resolveSeriesColor, withResolvedColors, formatCompactNumber, sequentialShade } from './chartUtils';
