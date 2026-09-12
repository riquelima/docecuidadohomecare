/**
 * Button — Família 1 da Component Library · Salutis Care OS
 * ============================================================================
 * DS v1.0.0 · Especificação: Biblioteca Cap. 3 / `FASE1_BOTOES.md`
 * Decisões: ADR-DS-001 · D3 (namespace `ds-*`), D11 (loadingLabel),
 * D22–D23 (camada 3 de tokens), D27 (danger/success sem campo novo).
 *
 * OBJETIVO: executar uma ação. Se não executa nada, não é botão — é link
 * (`<a>`) ou chip.
 *
 * ANATOMIA: [padding-x · ícone 16 · gap 8 · rótulo · padding-x], altura fixa,
 * raio do botão. O gap de 8 é normalização autorizada e registrada
 * (a especificação visual usa 6, que não existe na régua de sete degraus).
 *
 * TODO VALOR VISUAL VEM DA CAMADA 3 (`--ds-button-*`). Nenhum literal, nenhum
 * hex, nenhuma classe com valor arbitrário — verificado por CT-DS-01. É isso
 * que permite ao Theme Global repintar o botão em runtime sem rebuild e sem
 * tocar na anatomia (D22).
 */
import { forwardRef, useCallback, useId, useLayoutEffect, useRef } from 'react';
import { BASE, SPINNER, TAMANHOS, VARIANTES, cx } from './Button.classes.js';

/** Spinner do estado loading — 12px, 800ms, linear, infinito (Cap. 12). */
function Spinner() {
  return (
    <svg
      className={SPINNER}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeOpacity="0.25" strokeWidth="4" />
      <path d="M22 12a10 10 0 0 0-10-10" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

const avisar = (condicao, mensagem) => {
  if (condicao && import.meta.env?.DEV) {
    console.warn(`[design-system/Button] ${mensagem}`);
  }
};

/**
 * @type {React.ForwardRefExoticComponent<import('./Button.types').ButtonProps>}
 */
const Button = forwardRef(function Button(
  {
    variant = 'secondary',
    size = 'default',
    iconStart,
    iconEnd,
    loading = false,
    loadingLabel,
    disabled = false,
    disabledReason,
    fullWidth = false,
    type = 'button',
    onClick,
    className,
    children,
    ...rest
  },
  ref,
) {
  const nodeRef = useRef(null);
  const larguraRef = useRef(null);
  const motivoId = useId();

  avisar(
    size === 'icon' && !rest['aria-label'],
    'size="icon" exige aria-label — sem ele o botão não tem nome acessível.',
  );
  avisar(
    loading && !loadingLabel,
    'loading sem loadingLabel: o rótulo em gerúndio é o que comunica o progresso a quem usa leitor de tela. Ver ADR-DS-001 · D11.',
  );

  /**
   * Loading nunca encolhe o botão. A largura é medida enquanto o conteúdo
   * ainda é o original e reservada como `min-width` antes da troca — em
   * layout effect, portanto antes da pintura. Sem isso, "Salvar" → "Salvando"
   * move o layout ao redor.
   */
  useLayoutEffect(() => {
    const node = nodeRef.current;
    if (!node) return;
    if (loading) {
      if (larguraRef.current) node.style.minWidth = `${larguraRef.current}px`;
      return;
    }
    node.style.minWidth = '';
    larguraRef.current = node.offsetWidth;
  }, [loading, children, loadingLabel, size, variant]);

  const guardarRef = useCallback(
    (node) => {
      nodeRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    },
    [ref],
  );

  const aoClicar = useCallback(
    (evento) => {
      // Loading mantém o foco no elemento (não usa `disabled`, que o tiraria
      // do fluxo de tabulação) — então o clique precisa ser bloqueado aqui.
      if (loading) {
        evento.preventDefault();
        return;
      }
      onClick?.(evento);
    },
    [loading, onClick],
  );

  const rotulo = loading && loadingLabel ? loadingLabel : children;

  return (
    <>
      <button
        {...rest}
        ref={guardarRef}
        type={type}
        disabled={disabled}
        onClick={aoClicar}
        aria-busy={loading || undefined}
        aria-disabled={loading || undefined}
        aria-describedby={disabledReason ? motivoId : rest['aria-describedby']}
        className={cx(BASE, VARIANTES[variant], TAMANHOS[size], fullWidth && 'w-full', className)}
      >
        {loading && <Spinner />}
        {!loading && iconStart && (
          <span className="inline-flex shrink-0" aria-hidden="true">
            {iconStart}
          </span>
        )}
        {rotulo}
        {!loading && iconEnd && (
          <span className="inline-flex shrink-0" aria-hidden="true">
            {iconEnd}
          </span>
        )}
      </button>
      {/* Leitor de tela não vê tooltip: o motivo do desabilitado precisa
          existir como texto associado (Cap. 3, acessibilidade). */}
      {disabledReason && (
        <span id={motivoId} className="sr-only">
          {disabledReason}
        </span>
      )}
    </>
  );
});

/**
 * IconButton — não é componente separado: é `Button` com `size="icon"`.
 * Existe como alias porque `aria-label` deixa de ser opcional aqui.
 */
export const IconButton = forwardRef(function IconButton(props, ref) {
  return <Button {...props} ref={ref} size="icon" />;
});

export { Button };
