/**
 * Button.classes.js — Composição de classes do Button
 * ============================================================================
 * DS v1.0.0 · Separado de `Button.jsx` de propósito: a suíte de navegador
 * (`__browser__/button.spec.ts`) precisa das MESMAS strings de classe para
 * montar sua fixture estática, e não pode importar um arquivo com JSX. Com o
 * mapa aqui, fixture e componente não têm como divergir.
 *
 * Toda classe resolve para um token — nenhuma cor, medida ou duração literal,
 * nenhuma classe com valor arbitrário. Verificado por CT-DS-01.
 *
 * `cx` vem de `tokens/cx.js` desde 2026-07-29 (correção do handoff §6.1/§8.2)
 * — não é mais definido aqui. Ver aquele módulo para o diagnóstico completo.
 */
import { cx } from '../../tokens/cx.js';
export { cx };

export const BASE = cx(
  'inline-flex items-center justify-center whitespace-nowrap',
  'gap-ds-2 border rounded-ds-button font-ds-sans',
  // Movimento: hover em 120ms, pressed em 80ms, ambos só em background.
  // Sem scale, sem bounce (Cap. 12). reduced-motion zera tudo.
  'transition-colors duration-ds-fast ease-ds-out active:duration-ds-press',
  'motion-reduce:transition-none',
  // Foco: anel de 2px com offset de 2px, instantâneo. Só por teclado —
  // `:focus-visible` não desenha anel em clique de mouse (Cap. 14).
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-button-ring focus-visible:ring-offset-2',
  // Disabled perde sombra e borda — não é só opacidade (Cap. 3).
  'disabled:cursor-not-allowed disabled:shadow-none disabled:border-transparent',
  'disabled:text-ds-button-disabled-text',
);

/**
 * Variantes. `success` existe para confirmação de fluxo concluído e NÃO é
 * sinônimo de primary — na dúvida, use primary (Cap. 3).
 */
export const VARIANTES = Object.freeze({
  primary: cx(
    'bg-ds-button-primary-bg text-ds-button-primary-text border-ds-button-primary-border',
    'hover:bg-ds-button-primary-hover active:bg-ds-button-primary-active',
    'disabled:bg-ds-button-primary-disabled',
  ),
  secondary: cx(
    'bg-ds-button-secondary-bg text-ds-button-secondary-text border-ds-button-secondary-border shadow-ds-control',
    'hover:bg-ds-button-secondary-hover active:bg-ds-button-secondary-active',
    'disabled:bg-ds-button-secondary-disabled',
  ),
  outline: cx(
    'bg-ds-button-outline-bg text-ds-button-outline-text border-ds-button-outline-border',
    'hover:bg-ds-button-outline-hover active:bg-ds-button-outline-active',
    'disabled:bg-ds-button-outline-disabled',
  ),
  ghost: cx(
    'bg-ds-button-ghost-bg text-ds-button-ghost-text border-ds-button-ghost-border',
    'hover:bg-ds-button-ghost-hover active:bg-ds-button-ghost-active',
    'disabled:bg-ds-button-ghost-disabled',
  ),
  danger: cx(
    'bg-ds-button-danger-bg text-ds-button-danger-text border-ds-button-danger-border',
    'hover:bg-ds-button-danger-hover active:bg-ds-button-danger-active',
    'disabled:bg-ds-button-danger-disabled',
  ),
  success: cx(
    'bg-ds-button-success-bg text-ds-button-success-text border-ds-button-success-border',
    'hover:bg-ds-button-success-hover active:bg-ds-button-success-active',
    'disabled:bg-ds-button-success-disabled',
  ),
});

/**
 * Tamanhos. Duas alturas de controle no sistema — 28 compacto e 32 padrão —
 * mais o alvo de 44 para toque. `icon` é quadrado na altura padrão;
 * `iconCompact` é quadrado na altura compacta — mesmo token de
 * `--ds-size-control-compact` que `compact` já usa, nenhum token novo (ex.:
 * 2-3 botões-ícone lado a lado num card denso, como o Kanban de Contratos).
 * A altura vem de `--ds-size-control*` (camada 1): mudar a altura do botão é
 * mudar a altura de controle do sistema, que é o comportamento sistêmico.
 */
export const TAMANHOS = Object.freeze({
  compact: 'h-ds-control-compact px-ds-3 text-ds-small font-semibold',
  default: 'h-ds-control px-ds-4 text-ds-body-strong',
  icon: 'h-ds-control w-ds-control text-ds-body-strong',
  iconCompact: 'h-ds-control-compact w-ds-control-compact text-ds-body-strong',
  touch: 'h-ds-control-touch px-ds-4 text-ds-h3',
});

/** Classe do spinner do estado loading — 12px, 800ms, linear, infinito. */
export const SPINNER = 'h-ds-button-spinner w-ds-button-spinner shrink-0 animate-ds-spin motion-reduce:animate-none';
