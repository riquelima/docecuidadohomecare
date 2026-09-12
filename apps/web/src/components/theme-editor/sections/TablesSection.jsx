import React from 'react';
import SectionCard from '../shared/SectionCard';
import ColorField from '../shared/ColorField';

/**
 * TablesSection.jsx — "Tabelas" (Fase 4, Tema Global 2.0, 2026-07-25).
 * Todos os 6 campos são NOVOS. Borda reaproveita `borderColor` (Branding).
 */
export default function TablesSection({ t, set, disabled }) {
  return (
    <div className="space-y-5">
      <SectionCard title="Cabeçalho da Tabela">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <ColorField label="Fundo" value={t.tableHeaderBg} onCommit={hex => set('tableHeaderBg', hex)} emptyLabel="Transparente" disabled={disabled} />
          <ColorField label="Texto" value={t.tableHeaderText} onCommit={hex => set('tableHeaderText', hex)} emptyLabel="Automático" disabled={disabled} />
        </div>
      </SectionCard>

      <SectionCard title="Linhas da Tabela">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <ColorField label="Fundo" value={t.tableRowBg} onCommit={hex => set('tableRowBg', hex)} emptyLabel="Transparente" disabled={disabled} />
          <ColorField label="Texto" value={t.tableRowText} onCommit={hex => set('tableRowText', hex)} emptyLabel="Automático" disabled={disabled} />
          <ColorField label="Fundo em Hover" value={t.tableRowHoverBg} onCommit={hex => set('tableRowHoverBg', hex)} emptyLabel="Padrão" disabled={disabled} />
          <ColorField label="Fundo Selecionada" value={t.tableRowSelectedBg} onCommit={hex => set('tableRowSelectedBg', hex)} emptyLabel="Padrão" disabled={disabled} />
        </div>
      </SectionCard>
    </div>
  );
}
