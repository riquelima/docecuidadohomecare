import React from 'react';

/**
 * SectionCard.jsx
 *
 * Movido verbatim de components/ThemeEditor.jsx (Fase 4, Tema Global 2.0,
 * 2026-07-25). Reexportado por components/theme-editor/index.js no MESMO
 * caminho já usado por "Ordem do Menu" (ConfiguracoesPage.jsx) — não mudar
 * a assinatura sem atualizar aquele import.
 *
 * GO-LIVE-001 (B4-D-007): usava `rounded-xl border bg-card shadow-sm` —
 * raio genérico e SOMBRA, violando a regra "Card sem sombra, elevação só
 * por borda" (Cap. 5). Corrigido para o mesmo wrapper `rounded-ds-card
 * border-ds-card-border bg-ds-card-bg` já usado nas outras abas desta
 * mesma tela (comentário "DS-017" em ConfiguracoesPage.jsx).
 */
export default function SectionCard({ title, description, children }) {
  return (
    <div className="rounded-ds-card border border-ds-card-border bg-ds-card-bg overflow-hidden">
      <div className="px-5 py-3.5 border-b bg-muted/20">
        <p className="text-sm font-semibold text-foreground">{title}</p>
        {description && <p className="text-xs text-muted-foreground mt-0.5">{description}</p>}
      </div>
      <div className="p-5">{children}</div>
    </div>
  );
}
