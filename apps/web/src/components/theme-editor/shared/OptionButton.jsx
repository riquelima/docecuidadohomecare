import React from 'react';

/**
 * OptionButton.jsx
 *
 * Movido verbatim de components/ThemeEditor.jsx (Fase 4, Tema Global 2.0,
 * 2026-07-25) — só ganhou `type="button"` explícito (nunca existia risco de
 * submit acidental de formulário nos usos atuais, mas é mais seguro por
 * padrão). Reexportado por components/theme-editor/index.js no MESMO
 * caminho já usado por "Ordem do Menu" (ConfiguracoesPage.jsx).
 */
export default function OptionButton({ active, onClick, children, className = '' }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex flex-col items-center justify-center gap-1.5 rounded-lg border-2 px-3 py-3 text-xs font-medium transition-all ${
        active
          ? 'border-primary bg-primary/5 text-primary'
          : 'border-border text-muted-foreground hover:border-primary/40 hover:bg-muted/20'
      } ${className}`}
    >
      {children}
    </button>
  );
}
