/**
 * kpi/index.js — ponto único de entrada da biblioteca oficial de KPI Cards
 * do Salutis Care OS (Sprint B4). Após esta sprint, nenhum dashboard novo
 * deve criar seu próprio KPI Card — reaproveitar daqui.
 *
 * `FinancialIndicatorCard` (components/) e `IndicatorCard` (components/ui/)
 * continuam existindo e funcionando — não foram migrados nesta sprint.
 */
export { BaseKPICard } from './BaseKPICard';
export { FinancialKPICard } from './FinancialKPICard';
export { OperationalKPICard } from './OperationalKPICard';
export { CRMKPICard } from './CRMKPICard';
export { ClinicalKPICard } from './ClinicalKPICard';
export { DocumentKPICard } from './DocumentKPICard';
export { CoverageKPICard } from './CoverageKPICard';

export { TrendBadge } from './TrendBadge';
export { ComparisonList } from './ComparisonList';
export { StatusBadge } from './StatusBadge';
export { TREND_META, STATUS_META, COMPARISON_PERIOD_LABELS, resolveTone, resolveTrend, resolveStatusMeta } from './kpiTokens';
