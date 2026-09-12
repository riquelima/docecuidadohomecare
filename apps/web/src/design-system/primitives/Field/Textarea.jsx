/**
 * Textarea — texto longo da família Campos · Salutis Care OS
 * ============================================================================
 * DS v1.0.0 · Cap. 4: "Textarea · 3 linhas mínimo, redimensionável na
 * vertical." Horizontal não: largura de campo é decisão de layout, não do
 * usuário — soltar isso desalinha o formulário inteiro.
 *
 * Mesma casca, mesmos estados e mesmos tokens do `Input`. O que muda é a
 * altura, que acompanha o conteúdo em vez de ser fixa em 32.
 */
import { forwardRef, useId } from 'react';
import {
  CAMPO_AREA,
  CAMPO_INTERNO,
  HOVER_EDITAVEL,
  INVOLUCRO_BASE,
  TAMANHOS_AREA,
  classesDoCampo,
  cx,
} from './Field.classes.js';
import { useFieldContext } from './Field.jsx';
import { resolverEstado } from './Input.jsx';

const avisar = (condicao, mensagem) => {
  if (condicao && import.meta.env?.DEV) {
    console.warn(`[design-system/Textarea] ${mensagem}`);
  }
};

/**
 * @type {React.ForwardRefExoticComponent<import('./Field.types').TextareaProps>}
 */
const Textarea = forwardRef(function Textarea(
  {
    variant = 'default',
    size = 'md',
    state,
    rows = 3,
    disabled,
    readOnly,
    loading,
    loadingLabel,
    disabledReason,
    invalid,
    placeholder,
    className,
    id,
    'aria-describedby': ariaDescribedBy,
    ...rest
  },
  ref,
) {
  const contexto = useFieldContext();
  const gerado = useId();
  const idMotivo = `${gerado}-motivo`;

  const idFinal = id ?? contexto?.id ?? gerado;
  const estaDesabilitado = disabled ?? contexto?.disabled ?? false;
  const estaSomenteLeitura = readOnly ?? contexto?.readOnly ?? false;
  const estaCarregando = loading ?? contexto?.loading ?? false;
  const estaInvalido = invalid ?? contexto?.invalid ?? false;

  const estado = resolverEstado({
    state,
    disabled: estaDesabilitado,
    readOnly: estaSomenteLeitura,
    loading: estaCarregando,
    invalid: estaInvalido,
    tom: contexto?.tom,
  });

  avisar(
    estaCarregando && !loadingLabel,
    'loading sem loadingLabel: ver ADR-DS-001 · D11.',
  );
  avisar(
    estaDesabilitado && !disabledReason,
    'desabilitado sem disabledReason: campo desabilitado sempre explica por quê (Cap. 4).',
  );

  // `aria-describedby` é ACUMULATIVO por especificação: vale uma lista de
  // ids. O do consumidor entra na lista em vez de ser substituído por ela
  // (Wave 4.5) — antes, o atributo explícito abaixo sobrescrevia o que
  // viesse pelo {...rest}, e a descrição de quem chamou sumia sem aviso.
  const descritores = cx(ariaDescribedBy, contexto?.describedBy, disabledReason && idMotivo) || undefined;

  return (
    <>
      <div
        className={cx(
          INVOLUCRO_BASE,
          TAMANHOS_AREA[size],
          classesDoCampo(variant, estado),
          !estaDesabilitado && !estaSomenteLeitura && HOVER_EDITAVEL,
          className,
        )}
        data-ds-state={estado}
      >
        <textarea
          {...rest}
          ref={ref}
          id={idFinal}
          rows={rows}
          placeholder={placeholder}
          disabled={estaDesabilitado}
          readOnly={estaSomenteLeitura || estaCarregando}
          aria-invalid={estado === 'error' || undefined}
          aria-required={contexto?.required || undefined}
          aria-disabled={estaDesabilitado || undefined}
          aria-busy={estaCarregando || undefined}
          aria-describedby={descritores}
          className={cx(CAMPO_INTERNO, CAMPO_AREA)}
        />
      </div>

      {disabledReason && (
        <span id={idMotivo} className="sr-only">
          {disabledReason}
        </span>
      )}
      {estaCarregando && loadingLabel && (
        <span className="sr-only" aria-live="polite">
          {loadingLabel}
        </span>
      )}
    </>
  );
});

export { Textarea };
