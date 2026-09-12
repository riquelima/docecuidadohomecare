/**
 * lib/smartHeader/animationStrategies/index.js
 *
 * Registry único das estratégias de animação (Fase 5.1, Etapa 8). Única
 * fonte de verdade sobre "quais animações existem" — `AnimationRegistry.js`
 * (catálogo declarativo puro, consumido pela UI do modal) deriva sua lista
 * DAQUI, em vez de manter uma segunda lista hardcoded (evita a duplicação
 * que a Etapa 8 pediu para eliminar).
 */
import { FadeStrategy } from './FadeStrategy.js';
import { SlideHorizontalStrategy, SlideVerticalStrategy } from './SlideStrategy.js';
import { CrossfadeStrategy } from './CrossfadeStrategy.js';
import { FlipStrategy } from './FlipStrategy.js';
import { CardsStrategy } from './CardsStrategy.js';
import { BloombergStrategy } from './BloombergStrategy.js';
import { MarqueeStrategy } from './MarqueeStrategy.js';
import { AutoStrategy } from './AutoStrategy.js';
import { StaticStrategy } from './StaticStrategy.jsx';

// Ordem = ordem de exibição no seletor "Animação" do modal (Etapa 6/UI).
// `StaticStrategy` NÃO entra aqui — não é uma opção do seletor de animação
// (só usada internamente por SmartHeader.jsx quando mode==='estatico', ver
// StaticStrategy.js). Persistência/seletor continuam com os mesmos 9 ids
// de sempre — nenhuma migração de dado necessária por causa deste refactor.
export const ANIMATION_STRATEGIES = Object.freeze([
  FadeStrategy,
  SlideHorizontalStrategy,
  SlideVerticalStrategy,
  BloombergStrategy,
  MarqueeStrategy,
  CrossfadeStrategy,
  FlipStrategy,
  CardsStrategy,
  AutoStrategy,
]);

const POR_ID = Object.freeze(
  Object.fromEntries(ANIMATION_STRATEGIES.map(s => [s.id, s]))
);

/** Busca a estratégia pelo id persistido. `null`/id desconhecido → undefined
 *  (quem chama decide o fallback — ver AnimationRegistry.resolverAnimacao). */
export function getStrategy(id) {
  return POR_ID[id];
}

export { StaticStrategy };
