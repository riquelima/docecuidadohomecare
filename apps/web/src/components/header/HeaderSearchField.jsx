import React from 'react';
import { Search } from 'lucide-react';
import { SYSTEM_THEME } from '@/lib/designTokens';

/**
 * HeaderSearchField.jsx — BRAND-001 (2026-08-01), Header institucional.
 *
 * Ajuste 3 da revisão de ETAPA 3 do PO: "não implementar um Search fake...
 * o usuário nunca deve interagir com uma busca sem funcionamento."
 *
 * Este componente existe (pronto, visualmente conforme o README §3 — 320×32,
 * `rgba(0,0,0,0.2)`, borda `rgba(255,255,255,0.14)`, placeholder, ícone de
 * lupa, cápsula "⌘K") mas **não é importado/renderizado por Header.jsx**
 * nesta entrega — não há backend de busca real no sistema hoje, e construir
 * um tocaria serviços/dados (fora de "alterar exclusivamente apresentação").
 * Fica pronto para ser montado no dia em que houver uma busca de verdade
 * para alimentá-lo — sem precisar de nova reescrita visual.
 */
const HeaderSearchField = () => (
  <div
    className="flex items-center gap-2 rounded shrink-0"
    style={{
      width: SYSTEM_THEME.header.searchWidthPx,
      height: SYSTEM_THEME.header.searchHeightPx,
      background: SYSTEM_THEME.header.searchBg,
      border: `1px solid ${SYSTEM_THEME.header.searchBorder}`,
      borderRadius: 4,
      padding: '0 10px',
    }}
  >
    <Search className="h-3 w-3 shrink-0" style={{ color: SYSTEM_THEME.header.breadcrumbParentColor }} aria-hidden="true" />
    <span className="flex-1 text-xs truncate" style={{ color: SYSTEM_THEME.header.breadcrumbParentColor }}>
      Buscar paciente, contrato, documento
    </span>
    <span
      className="shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium"
      style={{
        fontFamily: 'var(--ds-font-mono)',
        background: 'rgba(255,255,255,0.12)',
        color: SYSTEM_THEME.header.roleColor,
      }}
    >
      ⌘K
    </span>
  </div>
);

export default HeaderSearchField;
