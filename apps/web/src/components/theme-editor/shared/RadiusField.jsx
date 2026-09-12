import React from 'react';

/**
 * RadiusField.jsx
 *
 * Grade de botões para os campos de arredondamento (radiusGlobal/
 * radiusButtons/radiusCards/radiusInputs) — extraído do bloco
 * "Arredondamento" de ThemeEditor.jsx (Fase 4, Tema Global 2.0). Diferente
 * de EnumField: compara/propaga o VALOR CSS (`r.value`, ex. "0.375rem"),
 * não o id da opção — mesmo padrão do controle original.
 */
export default function RadiusField({ label, options, value, onChange }) {
  return (
    <div>
      {label && <p className="text-xs font-medium text-muted-foreground mb-2">{label}</p>}
      <div className="flex gap-2 flex-wrap">
        {options.map(r => (
          <button
            key={r.id}
            type="button"
            onClick={() => onChange(r.value)}
            className={`px-4 py-2 text-sm font-medium border-2 transition-all ${
              (value || '') === r.value ? 'border-primary bg-primary/5 text-primary' : 'border-border text-muted-foreground hover:border-primary/40'
            }`}
            style={{ borderRadius: r.value || '0.375rem' }}
          >
            {r.label}
          </button>
        ))}
      </div>
    </div>
  );
}
