import React from 'react';
import SectionCard from '../shared/SectionCard';
import ColorField from '../shared/ColorField';
import RadiusField from '../shared/RadiusField';
import { RADIUS_OPTIONS_INHERIT } from '../shared/optionSets';

/**
 * InputsSection.jsx — "Campos de Formulário" (Fase 4, Tema Global 2.0,
 * 2026-07-25). Todos os 7 campos são NOVOS (`inputBg`, `inputText`,
 * `inputPlaceholderColor`, `inputFocusBorderColor`, `inputDisabledBg`,
 * `inputDisabledText`, `radiusInputs`). Borda (estado normal) reaproveita
 * `borderColor` (Branding).
 */
export default function InputsSection({ t, set, disabled }) {
  return (
    <div className="space-y-5">
      <SectionCard title="Estado Normal" description="Fundo, texto e cor do placeholder">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <ColorField label="Fundo" value={t.inputBg} onCommit={hex => set('inputBg', hex)} emptyLabel="Transparente" disabled={disabled} />
          <ColorField label="Texto" value={t.inputText} onCommit={hex => set('inputText', hex)} emptyLabel="Automático" disabled={disabled} />
          <ColorField label="Placeholder" value={t.inputPlaceholderColor} onCommit={hex => set('inputPlaceholderColor', hex)} emptyLabel="Automático" disabled={disabled} />
        </div>
      </SectionCard>

      <SectionCard title="Foco e Desabilitado">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <ColorField label="Borda em Foco" value={t.inputFocusBorderColor} onCommit={hex => set('inputFocusBorderColor', hex)} emptyLabel="Padrão" disabled={disabled} />
          <ColorField label="Fundo Desabilitado" value={t.inputDisabledBg} onCommit={hex => set('inputDisabledBg', hex)} emptyLabel="Igual ao normal" disabled={disabled} />
          <ColorField label="Texto Desabilitado" value={t.inputDisabledText} onCommit={hex => set('inputDisabledText', hex)} emptyLabel="Automático" disabled={disabled} />
        </div>
      </SectionCard>

      <SectionCard title="Arredondamento">
        <RadiusField options={RADIUS_OPTIONS_INHERIT} value={t.radiusInputs} onChange={v => set('radiusInputs', v)} />
      </SectionCard>
    </div>
  );
}
