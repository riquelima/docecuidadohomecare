import React from 'react';
import { COLORS, STATUS } from '@/lib/designTokens';
import { WidgetContainer } from './WidgetContainer';
import { StatusBadge } from '@/components/kpi/StatusBadge';
import { resolveStatusMeta } from '@/components/kpi/kpiTokens';
import { cn } from '@/lib/utils';

/**
 * AlertWidget — lista de alertas (Sprint B4, Etapa 7). Puramente
 * apresentação: recebe os alertas JÁ RESOLVIDOS (o Alert Engine — `lib/
 * alertEngine` — continua sendo quem decide QUAIS alertas existem; este
 * componente só decide COMO mostrá-los). Compatível por construção com
 * qualquer origem de alerta (Alert Engine, Pendências, System Health) desde
 * que o consumidor mapeie para o formato de item abaixo — nenhum dos
 * serviços existentes foi alterado (Etapa 8/9: compatibilidade, não migração).
 *
 * @param {Array<{
 *   id: string|number,
 *   title: string,
 *   description?: string,
 *   status?: 'success'|'warning'|'danger'|'info'|'neutral'|'pending'|'paused'|'disabled',
 *   timestamp?: string,
 *   onClick?: () => void,
 * }>} alerts
 */
export const AlertWidget = React.memo(function AlertWidget({
  title,
  subtitle,
  actions,
  footer,
  alerts,
  loading,
  empty,
  error,
  emptyTitle = 'Nenhum alerta',
  emptyDescription = 'Tudo certo por aqui.',
  className,
}) {
  return (
    <WidgetContainer
      title={title}
      subtitle={subtitle}
      actions={actions}
      footer={footer}
      loading={loading}
      empty={empty ?? (!alerts || alerts.length === 0)}
      error={error}
      emptyTitle={emptyTitle}
      emptyDescription={emptyDescription}
      bodyClassName="px-0 pb-0"
      className={className}
    >
      <ul className="divide-y" style={{ borderColor: COLORS.border }}>
        {(alerts || []).map((alert) => {
          const status = alert.status ?? 'neutral';
          const meta = resolveStatusMeta(status);
          const tone = STATUS[status] || STATUS.neutral;
          const Icon = meta.icon;
          const clickable = typeof alert.onClick === 'function';
          return (
            <li
              key={alert.id}
              onClick={clickable ? alert.onClick : undefined}
              className={cn('flex items-start gap-2.5 px-4 py-2.5', clickable && 'cursor-pointer hover:bg-muted/40')}
            >
              <Icon className="mt-0.5 h-4 w-4 shrink-0" style={{ color: tone.fg }} aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-sm font-medium" style={{ color: COLORS.text.primary }}>{alert.title}</p>
                  {alert.status && <StatusBadge status={alert.status} hideIcon />}
                </div>
                {alert.description && <p className="text-xs" style={{ color: COLORS.text.muted }}>{alert.description}</p>}
                {alert.timestamp && <p className="mt-0.5 text-[11px]" style={{ color: COLORS.text.muted }}>{alert.timestamp}</p>}
              </div>
            </li>
          );
        })}
      </ul>
    </WidgetContainer>
  );
});

export default AlertWidget;
