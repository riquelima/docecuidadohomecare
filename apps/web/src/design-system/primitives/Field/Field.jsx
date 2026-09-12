/**
 * Field — invólucro da família Campos · Salutis Care OS
 * ============================================================================
 * DS v1.0.0 · Cap. 4 / `API_REFERENCE.md` §2.
 *
 * Anatomia: rótulo micro acima · controle de 32 · ajuda ou mensagem abaixo em
 * 12px. **Rótulo sempre visível** — placeholder nunca é rótulo; placeholder é
 * exemplo real ("Ex.: Maria Aparecida Souza").
 *
 * O Field gera os identificadores e distribui estado para o controle por
 * contexto: quem escreve `<Field label="CPF"><Input /></Field>` recebe
 * `for`/`id`, `aria-describedby` e `aria-invalid` corretos sem precisar
 * pensar. Passar as props direto no `Input` continua funcionando — o contexto
 * só preenche o que não foi informado.
 */
import { createContext, forwardRef, useContext, useId, useMemo } from 'react';
import { AJUDA, LABEL, MENSAGEM, OBRIGATORIO, PILHA, cx } from './Field.classes.js';

/** @type {React.Context<null | object>} */
const FieldContext = createContext(null);

/** Lê o contexto do Field. `null` quando o controle é usado solto. */
export const useFieldContext = () => useContext(FieldContext);

/**
 * Qual mensagem o campo está exibindo. Erro vence qualquer outra — um campo
 * não está simultaneamente errado e certo.
 */
function resolverMensagem({ error, warning, success }) {
  if (error) return { tom: 'error', texto: error };
  if (warning) return { tom: 'warning', texto: warning };
  if (success) return { tom: 'success', texto: success };
  return null;
}

/**
 * @type {React.ForwardRefExoticComponent<import('./Field.types').FieldProps>}
 */
const Field = forwardRef(function Field(
  {
    label,
    htmlFor,
    hint,
    error,
    warning,
    success,
    optional = false,
    required = false,
    disabled = false,
    readOnly = false,
    loading = false,
    className,
    children,
    ...rest
  },
  ref,
) {
  const gerado = useId();
  const id = htmlFor || `${gerado}-controle`;
  const idAjuda = `${gerado}-ajuda`;
  const idMensagem = `${gerado}-mensagem`;

  const mensagem = resolverMensagem({ error, warning, success });

  const descritores = cx(hint && idAjuda, mensagem && idMensagem) || undefined;

  const contexto = useMemo(
    () => ({
      id,
      describedBy: descritores,
      invalid: Boolean(error),
      required,
      disabled,
      readOnly,
      loading,
      tom: mensagem?.tom,
    }),
    [id, descritores, error, required, disabled, readOnly, loading, mensagem?.tom],
  );

  return (
    <FieldContext.Provider value={contexto}>
      <div {...rest} ref={ref} className={cx(PILHA, className)}>
        <label htmlFor={id} className={LABEL}>
          {label}
          {/* Marca-se o opcional quando a maioria é obrigatória, e vice-versa.
              Nunca asterisco em tudo (Cap. 4). */}
          {optional && <span> · opcional</span>}
          {required && (
            <span className={OBRIGATORIO} aria-hidden="true">
              {' '}
              *
            </span>
          )}
        </label>

        {children}

        {hint && (
          <span id={idAjuda} className={AJUDA}>
            {hint}
          </span>
        )}
        {mensagem && (
          <span
            id={idMensagem}
            className={MENSAGEM[mensagem.tom]}
            role={mensagem.tom === 'error' ? 'alert' : undefined}
          >
            {mensagem.texto}
          </span>
        )}
      </div>
    </FieldContext.Provider>
  );
});

export { Field };
