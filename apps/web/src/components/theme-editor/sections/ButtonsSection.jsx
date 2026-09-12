import React from 'react';
import SectionCard from '../shared/SectionCard';
import ColorField from '../shared/ColorField';
import { BUTTON_VARIANTS, BUTTON_PROPS } from '../shared/optionSets';

/**
 * ButtonsSection.jsx — "Botões" (Fase 4, Tema Global 2.0, 2026-07-25).
 * Grade de 4 variantes (Primary/Secondary/Ghost/Outline) × 6 propriedades
 * (Bg/Text/Hover/Active/Disabled/Border) = 24 campos `btn{Variante}{Prop}`.
 * Consumidos por components/ui/button.jsx via `var(--button-{variante}-
 * {prop}, <fallback atual>)` (Fase 2). Radius é ÚNICO — ver AdvancedSection
 * (`radiusButtons`), não duplicado por variante aqui.
 */
export default function ButtonsSection({ t, set, disabled }) {
  return (
    <div className="space-y-5">
      {BUTTON_VARIANTS.map(variant => (
        <SectionCard key={variant.id} title={variant.label}>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {BUTTON_PROPS.map(prop => {
              const field = `btn${variant.id}${prop.id}`;
              return (
                <ColorField
                  key={field}
                  label={prop.label}
                  value={t[field]}
                  onCommit={hex => set(field, hex)}
                  emptyLabel="Padrão"
                  disabled={disabled}
                />
              );
            })}
          </div>
        </SectionCard>
      ))}
    </div>
  );
}
