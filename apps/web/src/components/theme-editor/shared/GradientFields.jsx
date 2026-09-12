import React from 'react';
import ColorField from './ColorField';
import OptionButton from './OptionButton';
import { GRADIENT_DIRECTION_OPTIONS } from './optionSets';
import { buildGradientCss } from './gradientCss';

/**
 * GradientFields.jsx
 *
 * Bloco "De / Para / Direção" — extraído de ThemeEditor.jsx (Fase 4, Tema
 * Global 2.0, 2026-07-25), onde existia só para o gradiente do Nome
 * Fantasia da Sidebar. Passa a se repetir em ~6 lugares novos (Sidebar
 * Fundo/Cabeçalho/Rodapé, Header do Sistema) — este é o componente único
 * reutilizado por todos eles.
 */
export default function GradientFields({
  from,
  to,
  direction,
  onFromChange,
  onToChange,
  onDirectionChange,
  fromLabel = 'Cor Inicial',
  toLabel = 'Cor Final',
  disabled = false,
}) {
  const previewCss = buildGradientCss(direction || 'horizontal', from, to);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
      <ColorField label={fromLabel} value={from} onCommit={onFromChange} disabled={disabled} />
      <ColorField label={toLabel} value={to} onCommit={onToChange} disabled={disabled} />
      <div className="sm:col-span-2">
        <p className="text-xs font-medium text-muted-foreground mb-2">Direção</p>
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
          {GRADIENT_DIRECTION_OPTIONS.map(o => (
            <OptionButton
              key={o.id}
              active={(direction || 'horizontal') === o.id}
              onClick={() => !disabled && onDirectionChange(o.id)}
              className="!py-2 !text-[11px]"
            >
              <span>{o.label}</span>
            </OptionButton>
          ))}
        </div>
      </div>
      {previewCss && (
        <div className="sm:col-span-2">
          <p className="text-xs font-medium text-muted-foreground mb-2">Prévia</p>
          <div className="h-10 rounded-lg border border-border" style={{ backgroundImage: previewCss }} />
        </div>
      )}
    </div>
  );
}
