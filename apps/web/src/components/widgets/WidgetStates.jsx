import React from 'react';
import { Inbox, AlertTriangle } from 'lucide-react';
import { Skeleton, Empty } from '@/design-system';
import { cn } from '@/lib/utils';

/**
 * WidgetStates.jsx — estados padrão da Widget Foundation (Sprint B4, Etapa 7).
 * Mesmo princípio da Sprint B3 (`ChartStates.jsx`): reaproveita os primitivos
 * `Skeleton`/`Empty` da Sprint B2 em vez de inventar um novo estilo visual —
 * mas com um skeleton GENÉRICO em blocos (não em barras, que é específico de
 * gráfico) para caber em qualquer corpo de widget (tabela, timeline, lista de
 * alertas, etc.).
 */

export function WidgetLoadingState({ lines = 4, className }) {
  return (
    <div className={cn('flex flex-col gap-2 p-1', className)} role="status" aria-label="Carregando widget">
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton key={i} delay={0} className={cn('h-4', i === 0 ? 'w-1/2' : i % 2 === 0 ? 'w-full' : 'w-4/5')} />
      ))}
    </div>
  );
}

export function WidgetEmptyState({
  title = 'Sem dados para exibir',
  description,
  icon: Icon = Inbox,
  className,
}) {
  return (
    <div className={cn('flex w-full items-center justify-center py-6', className)}>
      <Empty
        className="border-none p-4 md:p-4"
        icon={<Icon />}
        title={title}
        description={description}
      />
    </div>
  );
}

export function WidgetErrorState({
  title = 'Não foi possível carregar',
  description = 'Tente novamente em instantes.',
  className,
}) {
  return (
    <div className={cn('flex w-full items-center justify-center py-6', className)} role="alert">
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

/** Decide qual estado renderizar (se algum) antes do corpo real do widget. */
export function resolveWidgetState({ loading, error, empty, emptyTitle, emptyDescription }) {
  if (loading) return <WidgetLoadingState />;
  if (error) return <WidgetErrorState description={typeof error === 'string' ? error : undefined} />;
  if (empty) return <WidgetEmptyState title={emptyTitle} description={emptyDescription} />;
  return null;
}
