import React from 'react';
import { Search } from 'lucide-react';
import { SYSTEM_THEME } from '@/lib/designTokens';

/**
 * HeaderGlobalSearchTrigger.jsx — Busca Global (Ctrl+K), Fase 1.
 *
 * Ícone de lupa inserido "entre o Smart Header e os ícones atuais"
 * (especificação). Deliberadamente clonado do MESMO padrão visual de
 * `HeaderSystemStatus.jsx`/`HeaderAlertStatus.jsx` — mesmo tamanho
 * (`avatarSizePx`, 32×32), mesma cor (`roleColor`), mesmo
 * `focus-visible:ring`, mesmo `border-radius` circular — "nenhuma diferença
 * visual deverá existir" (requisito literal do README). Não introduz nenhum
 * token novo.
 *
 * Só renderiza no modo Institucional — mesma condição que já governa os
 * ícones irmãos em `Header.jsx` (`{institucional && ...}`): a Busca Global
 * reaproveita a paleta fixa `SYSTEM_THEME`, que só existe/faz sentido nesse
 * modo (no modo Legado o Header usa cores configuráveis pelo Theme Editor,
 * sem os literais de `SYSTEM_THEME.header`).
 */
const HeaderGlobalSearchTrigger = ({ onClick, isOpen }) => (
  <button
    type="button"
    onClick={onClick}
    aria-label="Buscar no sistema (Ctrl+K)"
    aria-keyshortcuts="Control+K"
    aria-expanded={isOpen}
    title="Buscar (Ctrl+K)"
    data-testid="header-global-search-trigger"
    className="relative flex items-center justify-center shrink-0 rounded-full focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-current"
    style={{ width: SYSTEM_THEME.header.avatarSizePx, height: SYSTEM_THEME.header.avatarSizePx }}
  >
    <Search className="h-4 w-4" style={{ color: SYSTEM_THEME.header.roleColor }} aria-hidden="true" />
  </button>
);

export default HeaderGlobalSearchTrigger;
