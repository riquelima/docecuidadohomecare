/**
 * Switch — Família 13 da Component Library · Salutis Care OS
 * ============================================================================
 * DS v1.0.0 · Fase Data Entry Avançado (construção) · ADR-DS-010 (reaplicada).
 *
 * POR QUE `<input type="checkbox" role="switch">` NATIVO, e não envolver
 * `@radix-ui/react-switch` (já é dependência do projeto, já é o que o
 * componente legado usa): mesma pergunta que ADR-DS-010 já respondeu para
 * `Checkbox` e `Radio` — não é reaberta como decisão nova aqui (ver Design
 * Doc §2). Um switch é, estruturalmente, um checkbox com papel visual e
 * semântico diferente: o atributo `role="switch"` do WAI-ARIA sobre um
 * `<input type="checkbox">` é o padrão de acessibilidade recomendado — o
 * navegador/leitor de tela anuncia "ligado"/"desligado" em vez de
 * "marcado"/"não marcado", sem abrir mão de nenhum comportamento nativo
 * (Espaço alterna, Tab foca, participa de `<form>`).
 *
 * API preservada 1:1 do componente legado (`checked` + `onCheckedChange`,
 * não `onChange` de evento nativo) — mesma decisão que `Checkbox` e
 * `CurrencyInput` já tomaram: migração futura dos 2 arquivos reais troca só
 * o import.
 */
import { forwardRef } from 'react';
import { INVOLUCRO, ENTRADA_NATIVA, classesDoTrilho, classesDoPolegar, cx } from './Switch.classes.js';

/**
 * @type {React.ForwardRefExoticComponent<import('./Switch.types').SwitchProps>}
 */
const Switch = forwardRef(function Switch(
  { checked = false, onCheckedChange, disabled, id, name, className, ...rest },
  ref,
) {
  return (
    <span className={cx(INVOLUCRO, className)}>
      <input
        {...rest}
        ref={ref}
        type="checkbox"
        role="switch"
        id={id}
        name={name}
        checked={checked === true}
        disabled={disabled}
        onChange={(evento) => onCheckedChange?.(evento.target.checked)}
        className={ENTRADA_NATIVA}
      />
      <span aria-hidden="true" className={classesDoTrilho({ marcado: checked === true, desabilitado: Boolean(disabled) })}>
        <span className={classesDoPolegar({ marcado: checked === true })} />
      </span>
    </span>
  );
});

export { Switch };
