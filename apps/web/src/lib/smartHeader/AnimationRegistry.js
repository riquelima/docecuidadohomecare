/**
 * AnimationRegistry.js
 *
 * Fase 5 do Smart Header Center (Etapa 6 — "Animações"). Catálogo
 * declarativo, PURO (zero IO, zero React, zero CSS-in-JS) — mesma família
 * de `WidgetRegistry.js`. Só metadados; quem aplica de fato as classes CSS
 * é a camada visual (`SmartHeaderRotation.jsx`/`SmartHeaderContent.jsx`),
 * reaproveitando exclusivamente utilitários já disponíveis no projeto
 * (`tailwindcss-animate`, já uma dependência existente — nenhuma
 * biblioteca nova) + keyframes CSS próprios para os modos contínuos
 * (Bloomberg/Marquee), que não existiam antes.
 *
 * `contínuo: true` marca os modos que NÃO usam o índice discreto de
 * `RotationEngine`/`useSmartHeaderRotation` — em vez de trocar de widget a
 * cada tick, todos os widgets ativos são concatenados numa única faixa que
 * rola continuamente (efeito "ticker" de mercado financeiro).
 */

export const ANIMATION_TYPES = Object.freeze([
  { id: 'fade',              label: 'Fade',              continuo: false },
  { id: 'slide-horizontal',  label: 'Slide Horizontal',  continuo: false },
  { id: 'slide-vertical',    label: 'Slide Vertical',    continuo: false },
  { id: 'bloomberg',         label: 'Bloomberg (ticker)', continuo: true },
  { id: 'marquee',           label: 'Marquee',           continuo: true },
  { id: 'crossfade',         label: 'Crossfade',         continuo: false },
  { id: 'flip',              label: 'Flip',              continuo: false },
  { id: 'cards',             label: 'Cards',             continuo: false },
  { id: 'auto',              label: 'Auto (escolha inteligente)', continuo: false },
]);

export const ANIMATION_IDS = Object.freeze(ANIMATION_TYPES.map(a => a.id));

export const DEFAULT_ANIMATION = 'fade';

/** Sequência usada por `animation: 'auto'` — determinística (nunca Math.random),
 *  varia por índice de rotação para dar sensação de variedade sem ficar aleatória
 *  entre re-renders/testes. */
const AUTO_SEQUENCE = Object.freeze(['fade', 'slide-horizontal', 'crossfade', 'cards']);

/** Resolve o id de animação efetivo — nunca retorna 'auto' (já resolvido
 *  para uma animação concreta), nem um id desconhecido (cai em 'fade'). */
export function resolverAnimacao(animationId, indiceRotacao = 0) {
  if (animationId === 'auto') {
    return AUTO_SEQUENCE[indiceRotacao % AUTO_SEQUENCE.length];
  }
  return ANIMATION_IDS.includes(animationId) ? animationId : DEFAULT_ANIMATION;
}

/** true se o modo de animação é contínuo (Bloomberg/Marquee) — a camada
 *  visual usa isso para decidir entre o índice discreto e a faixa contínua. */
export function isAnimacaoContinua(animationId) {
  return ANIMATION_TYPES.find(a => a.id === animationId)?.continuo === true;
}

export function getAnimationDefinition(id) {
  return ANIMATION_TYPES.find(a => a.id === id);
}
