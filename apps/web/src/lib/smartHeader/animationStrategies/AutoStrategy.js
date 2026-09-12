/**
 * AutoStrategy.js
 *
 * "Auto (escolha inteligente)" — nunca é uma transição própria: a cada
 * troca de widget, delega para uma das 4 estratégias discretas da
 * sequência abaixo, escolhida pelo índice de rotação (determinístico —
 * nunca `Math.random()`, para o comportamento ser prévisível e
 * testável, igual à Fase 5 original). Importa as estratégias concretas
 * diretamente (não o registry inteiro) para não criar import circular com
 * `index.js`.
 */
import { createStrategy } from './AnimationStrategy.js';
import { FadeStrategy } from './FadeStrategy.js';
import { SlideHorizontalStrategy } from './SlideStrategy.js';
import { CrossfadeStrategy } from './CrossfadeStrategy.js';
import { CardsStrategy } from './CardsStrategy.js';

const SEQUENCIA = Object.freeze([FadeStrategy, SlideHorizontalStrategy, CrossfadeStrategy, CardsStrategy]);

/** Resolve a estratégia concreta para um índice de rotação — exportada para
 *  quem precisar saber qual `animationId` está de fato ativo (ex.: exibir
 *  na UI qual transição está rodando agora). */
export function resolverEstrategiaAuto(indiceRotacao = 0) {
  return SEQUENCIA[indiceRotacao % SEQUENCIA.length];
}

export const AutoStrategy = createStrategy({
  id: 'auto',
  label: 'Auto (escolha inteligente)',
  continuo: false,
  render: (ctx) => resolverEstrategiaAuto(ctx?.index).render(ctx),
});
