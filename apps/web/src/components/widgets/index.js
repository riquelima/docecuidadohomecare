/**
 * widgets/index.js — ponto único de entrada da Widget Foundation do Salutis
 * Care OS (Sprint B4, Etapa 7). Todos compartilham Header/Body/Footer/
 * Actions/Loading/Empty/Error via `WidgetContainer`.
 */
export { WidgetContainer } from './WidgetContainer';
export { MetricWidget } from './MetricWidget';
export { ChartWidget } from './ChartWidget';
export { TableWidget } from './TableWidget';
export { AlertWidget } from './AlertWidget';
export { TimelineWidget } from './TimelineWidget';
export { DocumentWidget } from './DocumentWidget';

export {
  WidgetLoadingState,
  WidgetEmptyState,
  WidgetErrorState,
  resolveWidgetState,
} from './WidgetStates';
