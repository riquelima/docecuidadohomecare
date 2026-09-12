import React from 'react';
import { COLORS, STATUS } from '@/lib/designTokens';
import { WidgetContainer } from './WidgetContainer';

/**
 * TimelineWidget — linha do tempo vertical de eventos/atividade recente
 * (Sprint B4, Etapa 7) — ex.: histórico de um paciente, log de atividade de
 * um contrato. Diferente do `Timeline` da Sprint B3 (`@/components/charts`,
 * um gráfico de barras de INTERVALO/Gantt) — este é uma lista de eventos
 * pontuais (um marcador por evento, não uma barra de duração). Os dois
 * cobrem necessidades diferentes e não se substituem.
 *
 * Puramente apresentação: eventos já vêm prontos, ordenados pelo consumidor.
 *
 * @param {Array<{
 *   id: string|number,
 *   label: string,
 *   description?: string,
 *   timestamp?: string,
 *   status?: 'success'|'warning'|'danger'|'info'|'neutral'|'pending'|'paused'|'disabled',
 * }>} events
 */
export const TimelineWidget = React.memo(function TimelineWidget({
  title,
  subtitle,
  actions,
  footer,
  events,
  loading,
  empty,
  error,
  emptyTitle = 'Sem eventos',
  emptyDescription,
  className,
}) {
  return (
    <WidgetContainer
      title={title}
      subtitle={subtitle}
      actions={actions}
      footer={footer}
      loading={loading}
      empty={empty ?? (!events || events.length === 0)}
      error={error}
      emptyTitle={emptyTitle}
      emptyDescription={emptyDescription}
      className={className}
    >
      <ol className="relative ml-1.5 flex flex-col gap-3 border-l pl-4" style={{ borderColor: COLORS.border }}>
        {(events || []).map((event) => {
          const tone = STATUS[event.status] || STATUS.neutral;
          return (
            <li key={event.id} className="relative">
              <span
                className="absolute -left-[21px] top-0.5 h-2.5 w-2.5 rounded-full border-2"
                style={{ background: tone.fg, borderColor: COLORS.surface }}
                aria-hidden="true"
              />
              <p className="text-sm font-medium" style={{ color: COLORS.text.primary }}>{event.label}</p>
              {event.description && <p className="text-xs" style={{ color: COLORS.text.muted }}>{event.description}</p>}
              {event.timestamp && <p className="mt-0.5 text-[11px]" style={{ color: COLORS.text.muted }}>{event.timestamp}</p>}
            </li>
          );
        })}
      </ol>
    </WidgetContainer>
  );
});

export default TimelineWidget;
