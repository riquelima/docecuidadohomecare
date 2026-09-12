import React from 'react';
import { Badge } from '@/components/ui/badge';

/**
 * ColorBadge — badge com cor livre (bg/text/border em hex), para os casos em
 * que a paleta vem de um mapa de dados (ex.: tipo de evento, categoria) em vez
 * das variantes fixas do design system.
 *
 * Extraído em 2026-07 para eliminar a duplicação de `TipoBadge` que existia,
 * idêntica, em `AgendaEventosPage.jsx` e `EventosAssistenciaisPage.jsx` — os
 * dois usavam o mesmo JSX/estilo só trocando a fonte do mapa de cor. Qualquer
 * novo "badge colorido por mapa" (tipo, categoria, etc.) deve reaproveitar
 * este componente em vez de recriar o `<span>`/estilo inline.
 *
 * @param {{ bg: string, text: string, border?: string }} color — cores em hex
 * @param {React.ReactNode} children
 * @param {string} [className]
 */
export const ColorBadge = React.memo(({ color, children, className = '' }) => (
  <Badge
    className={`text-[11px] font-semibold border ${className}`}
    style={{ background: color?.bg, color: color?.text, borderColor: color?.border }}
  >
    {children}
  </Badge>
));
ColorBadge.displayName = 'ColorBadge';

export default ColorBadge;
