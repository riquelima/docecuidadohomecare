import React from 'react';
import { WidgetContainer } from './WidgetContainer';

/**
 * ChartWidget — moldura de widget para qualquer gráfico da Sprint B3
 * (`@/components/charts` — BarChart/LineChart/AreaChart/PieChart/DonutChart/
 * StackedBarChart/Heatmap/Timeline/Gauge/Sparkline), Sprint B4 Etapa 7.
 *
 * Uso: passe o título/subtítulo/ações AQUI (no ChartWidget), e NÃO no
 * componente de gráfico filho — os componentes de gráfico da Sprint B3
 * também aceitam `title`/`subtitle` (para uso standalone), mas dentro de um
 * `ChartWidget` isso duplicaria o cabeçalho. Loading/empty/error também
 * ficam aqui (o `ChartWidget` decide se mostra o gráfico ou o estado —
 * os gráficos da B3 têm seus PRÓPRIOS estados internos também, úteis quando
 * usados fora de um widget).
 *
 * @example
 * <ChartWidget title="Receita por mês" actions={<RefreshButton/>}>
 *   <BarChart data={data} series={series} height={220} />
 * </ChartWidget>
 */
export const ChartWidget = React.memo(function ChartWidget({
  title,
  subtitle,
  actions,
  footer,
  loading,
  empty,
  error,
  emptyTitle = 'Sem dados para o período',
  emptyDescription,
  className,
  children,
}) {
  return (
    <WidgetContainer
      title={title}
      subtitle={subtitle}
      actions={actions}
      footer={footer}
      loading={loading}
      empty={empty}
      error={error}
      emptyTitle={emptyTitle}
      emptyDescription={emptyDescription}
      bodyClassName="px-1 pb-1"
      className={className}
    >
      {children}
    </WidgetContainer>
  );
});

export default ChartWidget;
