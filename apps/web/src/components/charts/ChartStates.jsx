import React from 'react';
import { BarChart3, AlertTriangle, FilterX } from 'lucide-react';
import { Skeleton, Empty } from '@/design-system';
import { cn } from '@/lib/utils';

/**
 * ChartStates.jsx — Estados padrão da infraestrutura de gráficos
 * (Sprint B3 — Data Visualization Foundation, Etapa 7).
 *
 * Reaproveita os primitivos de estado já existentes na base (Sprint B2:
 * `Skeleton`, `Empty*`) em vez de inventar um novo padrão visual — um
 * gráfico "carregando" ou "vazio" deve parecer, na mesma tela, com qualquer
 * outra lista/tabela carregando ou vazia.
 *
 * Cobre os 5 estados pedidos pela sprint:
 *   - loading        → ChartLoadingState (Skeleton)
 *   - empty          → ChartEmptyState (nenhum dado ainda)
 *   - noData         → alias de empty com ícone/texto de "sem dados no período"
 *   - error          → ChartErrorState
 *   - filtroVazio    → ChartEmptyState com texto customizado (filtro sem resultado)
 *
 * "Dados parciais" (parte da Etapa 7) não é um estado de tela cheia — é
 * tratado pelo próprio gráfico (ex.: renderiza normalmente, mas o
 * ChartTooltip indica quando um ponto tem valor ausente). Ver ChartTooltip.jsx.
 */

export function ChartLoadingState({ height = 260, className }) {
  return (
    <div
      className={cn('flex w-full flex-col justify-end gap-2 p-2', className)}
      style={{ height }}
      role="status"
      aria-label="Carregando gráfico"
    >
      <div className="flex flex-1 items-end gap-2">
        {[55, 80, 40, 95, 65, 75, 50].map((h, i) => (
          <Skeleton key={i} delay={0} className="flex-1" style={{ height: `${h}%` }} />
        ))}
      </div>
      <Skeleton delay={0} className="h-3 w-2/3" />
    </div>
  );
}

export function ChartEmptyState({
  height = 260,
  title = 'Sem dados para exibir',
  description = 'Ainda não há dados suficientes neste período.',
  icon: Icon = BarChart3,
  className,
}) {
  return (
    <div className={cn('flex w-full items-center justify-center', className)} style={{ height }}>
      <Empty
        className="border-none p-4 md:p-4"
        icon={<Icon />}
        title={title}
        description={description}
      />
    </div>
  );
}

export function ChartFilterEmptyState({ height = 260, className }) {
  return (
    <ChartEmptyState
      height={height}
      className={className}
      icon={FilterX}
      title="Nenhum resultado para este filtro"
      description="Ajuste os filtros para ver os dados."
    />
  );
}

export function ChartErrorState({
  height = 260,
  title = 'Não foi possível carregar o gráfico',
  description = 'Tente novamente em instantes.',
  className,
}) {
  return (
    <div className={cn('flex w-full items-center justify-center', className)} style={{ height }} role="alert">
      <Empty
        className="border-none p-4 md:p-4"
        icon={<AlertTriangle />}
        title={title}
        description={description}
        tone="critical"
      />
    </div>
  );
}

/**
 * Decide qual estado renderizar (se algum) antes do conteúdo real do gráfico.
 * Uso: `const state = resolveChartState({ loading, error, data }); if (state) return state;`
 */
export function resolveChartState({ loading, error, data, height, emptyTitle, emptyDescription, filtered }) {
  if (loading) return <ChartLoadingState height={height} />;
  if (error) return <ChartErrorState height={height} description={typeof error === 'string' ? error : undefined} />;
  if (!data || data.length === 0) {
    return filtered
      ? <ChartFilterEmptyState height={height} />
      : <ChartEmptyState height={height} title={emptyTitle} description={emptyDescription} />;
  }
  return null;
}
