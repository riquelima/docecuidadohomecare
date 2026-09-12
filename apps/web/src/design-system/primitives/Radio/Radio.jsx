/**
 * Radio — Família 12 da Component Library · Salutis Care OS
 * ============================================================================
 * DS v1.0.0 · Fase Data Entry Avançado (construção) · ADR-DS-010.
 *
 * `<input type="radio">` nativo agrupado por `name` compartilhado — não
 * envolve `@radix-ui/react-radio-group` (já é dependência do projeto, já é
 * o que o componente legado usa). Mesmo raciocínio do `Checkbox`
 * (ADR-DS-010): um grupo de rádios nativos já resolve, de graça, a
 * navegação por seta entre as opções (o navegador move E seleciona ao
 * mesmo tempo quando os `<input type="radio">` compartilham `name` — é
 * exatamente o comportamento que uma implementação em JS precisaria
 * replicar manualmente).
 *
 * API pública preservada do legado: `RadioGroup` (value + onValueChange +
 * aria-label/aria-labelledby) e `RadioGroupItem` (value + id) — mesmos dois
 * nomes de componente, mesma prop `onValueChange` (não `onChange`; é o
 * nome que o Radix já usa e que 3 dos 4 call sites reais já chamam
 * corretamente — ver Design Doc para o achado sobre os outros 2).
 */
import { createContext, forwardRef, useContext, useId } from 'react';
import { GRUPO, INVOLUCRO, ENTRADA_NATIVA, PONTO, classesDoCirculo, cx } from './Radio.classes.js';

const RadioGroupContext = createContext(null);

function useRadioGroupContext() {
  const contexto = useContext(RadioGroupContext);
  if (!contexto) {
    throw new Error('[design-system/Radio] RadioGroupItem precisa estar dentro de um RadioGroup.');
  }
  return contexto;
}

/**
 * @type {React.ForwardRefExoticComponent<import('./Radio.types').RadioGroupProps>}
 */
const RadioGroup = forwardRef(function RadioGroup(
  { value, onValueChange, name, disabled, className, children, ...rest },
  ref,
) {
  const gerado = useId();
  const nomeFinal = name ?? gerado;

  return (
    <RadioGroupContext.Provider value={{ nome: nomeFinal, valor: value, aoMudar: onValueChange, desabilitado: Boolean(disabled) }}>
      <div {...rest} ref={ref} role="radiogroup" className={cx(GRUPO, className)}>
        {children}
      </div>
    </RadioGroupContext.Provider>
  );
});

/**
 * @type {React.ForwardRefExoticComponent<import('./Radio.types').RadioGroupItemProps>}
 */
const RadioGroupItem = forwardRef(function RadioGroupItem(
  { value, disabled, id, className, ...rest },
  ref,
) {
  const grupo = useRadioGroupContext();
  const marcado = grupo.valor === value;
  const estaDesabilitado = disabled ?? grupo.desabilitado;

  return (
    <span className={cx(INVOLUCRO, className)}>
      <input
        {...rest}
        ref={ref}
        type="radio"
        id={id}
        name={grupo.nome}
        value={value}
        checked={marcado}
        disabled={estaDesabilitado}
        onChange={() => grupo.aoMudar?.(value)}
        className={ENTRADA_NATIVA}
      />
      <span aria-hidden="true" className={classesDoCirculo({ marcado, desabilitado: estaDesabilitado })}>
        {marcado && <span className={PONTO} />}
      </span>
    </span>
  );
});

export { RadioGroup, RadioGroupItem };
