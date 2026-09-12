import React, { createContext, useContext, useState } from 'react';
import { useLocation } from 'react-router-dom';
import HELP_CONTENT from '@/lib/helpContent';

/**
 * HelpContext — Sistema de ajuda contextual global.
 *
 * Provê:
 * - isOpen:      boolean — painel de ajuda aberto ou fechado
 * - openHelp():  abre o painel
 * - closeHelp(): fecha o painel
 * - toggleHelp():alterna o painel
 * - currentHelp: conteúdo de ajuda da rota atual (ou null se não mapeada)
 *
 * O conteúdo é resolvido automaticamente pelo pathname atual.
 * Para mapear uma nova página, adicionar a entrada em lib/helpContent.js.
 */

const HelpContext = createContext(null);

export const HelpProvider = ({ children }) => {
  const [isOpen, setIsOpen] = useState(false);
  const location = useLocation();

  const currentHelp = HELP_CONTENT[location.pathname] ?? null;

  const openHelp   = () => setIsOpen(true);
  const closeHelp  = () => setIsOpen(false);
  const toggleHelp = () => setIsOpen(v => !v);

  return (
    <HelpContext.Provider value={{ isOpen, openHelp, closeHelp, toggleHelp, currentHelp }}>
      {children}
    </HelpContext.Provider>
  );
};

export const useHelp = () => {
  const ctx = useContext(HelpContext);
  if (!ctx) throw new Error('useHelp deve ser usado dentro de HelpProvider');
  return ctx;
};

export default HelpContext;
