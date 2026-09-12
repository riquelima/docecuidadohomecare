import React from 'react';
import { Search } from 'lucide-react';
import { SYSTEM_THEME } from '@/lib/designTokens';

/**
 * GlobalSearchBar.jsx — Busca Global (Ctrl+K), Fase 1, "Estado 2 — Modo
 * Busca" do Smart Header.
 *
 * Ocupa exatamente o mesmo espaço de `SmartHeader.jsx` dentro de
 * `HeaderCenterRegion.jsx` — NÃO é um modal, é uma troca de conteúdo dentro
 * da própria região `1fr` do grid do Header (requisito mais importante da
 * especificação: "NÃO criar um modal"). `SmartHeader.jsx` em si não foi
 * tocado — este é um componente irmão, escolhido condicionalmente por
 * `HeaderCenterRegion.jsx`.
 *
 * Reaproveita a MESMA paleta de `HeaderSearchField.jsx` (BRAND-001,
 * 2026-08-01 — `searchBg`/`searchBorder`/`breadcrumbParentColor`/
 * `roleColor` de `SYSTEM_THEME.header`), que já existia pronta e sem uso
 * ("não há backend de busca real" era o motivo documentado lá) — nenhum
 * token novo, nenhum CSS paralelo. Diferença estrutural: `HeaderSearchField`
 * tinha largura fixa (320px, um placeholder estático); este componente é
 * `flex-1` (preenche a região inteira, como o próprio `SmartHeader` já
 * fazia) e é um input de verdade, controlado por `useGlobalSearch`.
 *
 * REFINAMENTO DA TRANSIÇÃO (2026-08-04): a animação de entrada (antes
 * `animate-in fade-in-0 duration-300`, 300ms, própria deste componente) saiu
 * daqui — a troca Smart Header ↔ busca passou a ser orquestrada de fora, por
 * `HeaderCenterRegion.jsx` (`framer-motion`, `AnimatePresence`), que anima
 * ENTRADA e SAÍDA dos dois como um único gesto contínuo (Tailwind
 * `animate-in` só sabe animar entrada — não dava para coordenar a saída do
 * Smart Header com a entrada da busca a partir daqui). Este componente
 * continua 100% "burro" quanto a isso: só marcação e estilo estático: quem
 * decide COMO ele entra/sai é sempre o pai.
 */
const GlobalSearchBar = ({ query, onChange, onKeyDown, inputRef, onClose }) => (
  <div
    className="flex-1 min-w-0 flex items-center gap-2 rounded"
    style={{
      height: SYSTEM_THEME.header.searchHeightPx,
      background: SYSTEM_THEME.header.searchBg,
      border: `1px solid ${SYSTEM_THEME.header.searchBorder}`,
      borderRadius: 4,
      padding: '0 10px',
    }}
  >
    <Search className="h-3.5 w-3.5 shrink-0" style={{ color: SYSTEM_THEME.header.breadcrumbParentColor }} aria-hidden="true" />
    <input
      ref={inputRef}
      type="text"
      role="combobox"
      aria-expanded="true"
      aria-autocomplete="list"
      aria-controls="global-search-results-panel"
      aria-label="Buscar pacientes, profissionais, escalas, contratos e outros registros"
      value={query}
      onChange={(event) => onChange(event.target.value)}
      onKeyDown={onKeyDown}
      placeholder="Buscar pacientes, profissionais, escalas, contratos..."
      autoComplete="off"
      spellCheck={false}
      data-testid="global-search-input"
      className="flex-1 min-w-0 bg-transparent text-sm outline-none placeholder:opacity-70"
      style={{ color: '#FFFFFF' }}
    />
    <button
      type="button"
      onClick={onClose}
      aria-label="Fechar busca (Esc)"
      data-testid="global-search-close"
      className="shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-current"
      style={{
        fontFamily: 'var(--ds-font-mono)',
        background: 'rgba(255,255,255,0.12)',
        color: SYSTEM_THEME.header.roleColor,
      }}
    >
      ESC
    </button>
  </div>
);

export default GlobalSearchBar;
