/**
 * Checkbox — Família 11 da Component Library · Salutis Care OS
 * ============================================================================
 * DS v1.0.0 · Fase Data Entry Avançado (construção) · ADR-DS-010.
 *
 * POR QUE `<input type="checkbox">` NATIVO, e não envolver
 * `@radix-ui/react-checkbox` (já é dependência do projeto, já é o que o
 * componente legado usa): decisão registrada em ADR-DS-010. Resumo — um
 * checkbox nativo já resolve teclado (Espaço), foco, semântica de
 * formulário e leitor de tela de graça; nenhuma das cinco famílias do DS
 * construídas até aqui (Select, Dialog, DatePicker) envolve um primitivo do
 * Radix — todas são implementação própria sobre HTML nativo ou
 * infraestrutura de Overlay própria. `Checkbox` segue o mesmo padrão.
 *
 * API preservada 1:1 do componente legado (`checked` + `onCheckedChange`,
 * não `onChange` de evento nativo) — mesma decisão que `CurrencyInput`
 * tomou: migração futura dos 10 arquivos reais troca só o import.
 */
import { forwardRef, useEffect, useRef } from 'react';
import { INVOLUCRO, ENTRADA_NATIVA, ICONE, classesDaCaixa, cx } from './Checkbox.classes.js';

/** Marcado. */
function IconeCheck() {
  return (
    <svg className={ICONE} viewBox="0 0 16 16" fill="none" aria-hidden="true" focusable="false">
      <path d="M3 8.5l3 3 7-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Indeterminado — nenhum uso real hoje (ver Design Doc), suportado por ser nativo e de custo zero. */
function IconeIndeterminado() {
  return (
    <svg className={ICONE} viewBox="0 0 16 16" fill="none" aria-hidden="true" focusable="false">
      <path d="M3 8h10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/**
 * @type {React.ForwardRefExoticComponent<import('./Checkbox.types').CheckboxProps>}
 */
const Checkbox = forwardRef(function Checkbox(
  { checked = false, onCheckedChange, disabled, id, name, className, ...rest },
  ref,
) {
  const internoRef = useRef(null);

  useEffect(() => {
    if (internoRef.current) internoRef.current.indeterminate = checked === 'indeterminate';
  }, [checked]);

  const marcada = checked === true || checked === 'indeterminate';

  return (
    <span className={cx(INVOLUCRO, className)}>
      <input
        {...rest}
        ref={(no) => {
          internoRef.current = no;
          if (typeof ref === 'function') ref(no);
          else if (ref) ref.current = no;
        }}
        type="checkbox"
        id={id}
        name={name}
        checked={checked === true}
        disabled={disabled}
        onChange={(evento) => onCheckedChange?.(evento.target.checked)}
        className={ENTRADA_NATIVA}
      />
      <span aria-hidden="true" className={classesDaCaixa({ marcada, desabilitada: Boolean(disabled) })}>
        {checked === 'indeterminate' && <IconeIndeterminado />}
        {checked === true && <IconeCheck />}
      </span>
    </span>
  );
});

export { Checkbox };
