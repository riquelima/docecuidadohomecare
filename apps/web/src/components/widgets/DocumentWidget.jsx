import React from 'react';
import { FileText } from 'lucide-react';
import { COLORS } from '@/lib/designTokens';
import { WidgetContainer } from './WidgetContainer';
import { StatusBadge } from '@/components/kpi/StatusBadge';
import { cn } from '@/lib/utils';

/**
 * DocumentWidget — lista de documentos (Sprint B4, Etapa 7) — ex.: pendências
 * de assinatura, documentos vencendo, últimos gerados. Puramente
 * apresentação: recebe os itens já resolvidos (o "estado" do documento —
 * vigente/vencido/pendente/etc. — continua sendo decisão do domínio de
 * Documentos, não deste componente).
 *
 * @param {Array<{
 *   id: string|number,
 *   name: string,
 *   meta?: string,
 *   status?: 'success'|'warning'|'danger'|'info'|'neutral'|'pending'|'paused'|'disabled',
 *   statusLabel?: string,
 *   icon?: React.ComponentType,
 *   onClick?: () => void,
 * }>} documents
 */
export const DocumentWidget = React.memo(function DocumentWidget({
  title,
  subtitle,
  actions,
  footer,
  documents,
  loading,
  empty,
  error,
  emptyTitle = 'Nenhum documento',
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
      empty={empty ?? (!documents || documents.length === 0)}
      error={error}
      emptyTitle={emptyTitle}
      emptyDescription={emptyDescription}
      bodyClassName="px-0 pb-0"
      className={className}
    >
      <ul className="divide-y" style={{ borderColor: COLORS.border }}>
        {(documents || []).map((doc) => {
          const Icon = doc.icon || FileText;
          const clickable = typeof doc.onClick === 'function';
          return (
            <li
              key={doc.id}
              onClick={clickable ? doc.onClick : undefined}
              className={cn('flex items-center gap-2.5 px-4 py-2.5', clickable && 'cursor-pointer hover:bg-muted/40')}
            >
              <Icon className="h-4 w-4 shrink-0" style={{ color: COLORS.text.muted }} aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium" style={{ color: COLORS.text.primary }}>{doc.name}</p>
                {doc.meta && <p className="truncate text-xs" style={{ color: COLORS.text.muted }}>{doc.meta}</p>}
              </div>
              {doc.status && <StatusBadge status={doc.status} label={doc.statusLabel} />}
            </li>
          );
        })}
      </ul>
    </WidgetContainer>
  );
});

export default DocumentWidget;
