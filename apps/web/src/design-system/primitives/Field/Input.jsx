/**
 * Input — controle base da família Campos · Salutis Care OS
 * ============================================================================
 * DS v1.0.0 · Cap. 4 / `API_REFERENCE.md` §2.
 *
 * Objetivo: capturar dado com o menor esforço e a menor chance de erro.
 *
 * É a base de TODOS os tipos do domínio: Password, Search, Number, Email,
 * URL, Tel — e, quando as máscaras chegarem, Date, Time, Currency, CPF, CNPJ,
 * CEP. Nenhum deles é implementação separada; são presets tipados deste
 * componente (Cap. 4).
 *
 * Regras de validação (Cap. 4): formato valida no **blur**, negócio valida no
 * **submit**, nunca a cada tecla. Campo corrigido limpa o erro imediatamente.
 */
import { forwardRef, useCallback, useId } from 'react';
import {
  ADORNO,
  ALINHAMENTO,
  CAMPO_INTERNO,
  HOVER_EDITAVEL,
  INVOLUCRO_BASE,
  NUMERICO,
  SPINNER,
  TAMANHOS_LINHA,
  classesDoCampo,
  cx,
} from './Field.classes.js';
import { useFieldContext } from './Field.jsx';
import { alinhamentoDe, aplicarMascara } from './masks.js';

const avisar = (condicao, mensagem) => {
  if (condicao && import.meta.env?.DEV) {
    console.warn(`[design-system/Input] ${mensagem}`);
  }
};

/** Spinner do estado loading — 12px à esquerda, campo bloqueado (Cap. 4). */
function Spinner() {
  return (
    <svg className={SPINNER} viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeOpacity="0.25" strokeWidth="4" />
      <path d="M22 12a10 10 0 0 0-10-10" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Estado efetivo do controle. A prop `state` vence; sem ela, deriva-se do
 * que o campo realmente é. Erro vence sucesso e aviso — um campo não está
 * simultaneamente errado e certo.
 */
export function resolverEstado({ state, disabled, readOnly, loading, invalid, tom }) {
  if (state) return state;
  if (disabled) return 'disabled';
  if (readOnly) return 'readonly';
  if (loading) return 'loading';
  if (invalid) return 'error';
  if (tom === 'warning' || tom === 'success') return tom;
  return 'default';
}

/**
 * @type {React.ForwardRefExoticComponent<import('./Field.types').InputProps>}
 */
const Input = forwardRef(function Input(
  {
    variant = 'default',
    size = 'md',
    state,
    type = 'text',
    mask,
    align,
    numeric = false,
    disabled,
    readOnly,
    loading,
    loadingLabel,
    disabledReason,
    invalid,
    prefix,
    suffix,
    placeholder,
    validate,
    onValidationChange,
    onChange,
    onBlur,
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
    'loading sem loadingLabel: o texto de progresso é o que comunica o estado a quem usa leitor de tela. Ver ADR-DS-001 · D11.',
  );
  avisar(
    estaDesabilitado && !disabledReason,
    'desabilitado sem disabledReason: campo desabilitado sempre explica por quê (Cap. 4).',
  );

  const alinhamento = align ?? alinhamentoDe(mask, type);
  const editavel = !estaDesabilitado && !estaSomenteLeitura;

  const aoMudar = useCallback(
    (evento) => {
      // Máscara ainda não implementada devolve o valor intacto (ver masks.js).
      const formatado = aplicarMascara(mask, evento.target.value);
      if (formatado !== evento.target.value) evento.target.value = formatado;
      onChange?.(evento);
    },
    [mask, onChange],
  );

  const aoSair = useCallback(
    (evento) => {
      // Formato valida no blur. Negócio valida no submit — nunca aqui.
      if (validate) onValidationChange?.(validate(evento.target.value) ?? null);
      onBlur?.(evento);
    },
    [validate, onValidationChange, onBlur],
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
          TAMANHOS_LINHA[size],
          classesDoCampo(variant, estado),
          editavel && HOVER_EDITAVEL,
          className,
        )}
        data-ds-state={estado}
      >
        {estaCarregando && <Spinner />}
        {prefix && <span className={ADORNO}>{prefix}</span>}

        <input
          {...rest}
          ref={ref}
          id={idFinal}
          type={type}
          placeholder={placeholder}
          disabled={estaDesabilitado}
          // readonly usa `readOnly`, não `disabled`: o valor precisa continuar
          // focável e copiável (Cap. 4).
          readOnly={estaSomenteLeitura || estaCarregando}
          aria-invalid={estado === 'error' || undefined}
          aria-required={contexto?.required || undefined}
          aria-disabled={estaDesabilitado || undefined}
          aria-busy={estaCarregando || undefined}
          aria-describedby={descritores}
          onChange={aoMudar}
          onBlur={aoSair}
          className={cx(CAMPO_INTERNO, ALINHAMENTO[alinhamento], numeric && NUMERICO)}
        />

        {suffix && <span className={ADORNO}>{suffix}</span>}
      </div>

      {/* Leitor de tela não vê tooltip: o motivo precisa existir como texto. */}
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

export { Input };
