import React from 'react';
import { STATUS } from '@/lib/designTokens';
import { ColorBadge } from '@/components/ui/color-badge';
import { resolveStatusMeta } from './kpiTokens';
import { cn } from '@/lib/utils';

/**
 * StatusBadge — pílula de status (Sprint B4, Etapa 6): Success/Warning/
 * Danger/Info/Neutral/Pending/Paused/Disabled, sempre ícone + rótulo (nunca
 * só cor — regra do skill de Data Visualization, reaproveitada aqui porque
 * `pending`/`paused`/`disabled` não são intuitivos só por cor).
 *
 * Reaproveita `ColorBadge` (já existente, extraído para eliminar duplicação
 * de "badge com cor vinda de um mapa" entre AgendaEventosPage/
 * EventosAssistenciaisPage) em vez de recriar o `<span>` de badge — este
 * componente só resolve QUAL cor/ícone usar a partir do token de Status.
 *
 * @param {'success'|'warning'|'danger'|'info'|'neutral'|'pending'|'paused'|'disabled'} status
 * @param {string} [label] — sobrescreve o rótulo padrão do status
 * @param {boolean} [hideIcon=false]
 */
export const StatusBadge = React.memo(function StatusBadge({ status = 'neutral', label, hideIcon = false, className }) {
  const tone = STATUS[status] || STATUS.neutral;
  const meta = resolveStatusMeta(status);
  const Icon = meta.icon;
  const text = label ?? meta.label;

  return (
    <ColorBadge color={{ bg: tone.bg, text: tone.fg, border: tone.border }} className={cn('gap-1', className)}>
      {!hideIcon && Icon && <Icon className="h-3 w-3" aria-hidden="true" />}
      {text}
    </ColorBadge>
  );
});

export default StatusBadge;
