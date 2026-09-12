/**
 * Skeleton — família 8 da Component Library · Salutis Care OS
 * ============================================================================
 * DS v1.0.0 · Fase Feedback (construção) · `API_REFERENCE.md` §8 · Cap. 12.
 *
 * Objetivo: espelhar a FORMA do que ainda não chegou — não um retângulo
 * genérico solto na tela, mas do tamanho e raio de onde o dado vai aparecer.
 * Mesma classe visual que o `CardSkeleton` (família 4) já usa — pulso de
 * 1200ms, sem varredura brilhante, estático em `prefers-reduced-motion`.
 *
 * BUG-024 (preservado do legado, `@/components/ui/skeleton`): delay de
 * 200ms antes de aparecer. Se o fetch completa antes disso, o skeleton nunca
 * fica visível — elimina o "véu" cinza em navegações rápidas (fetch local
 * PocketBase). `delay={0}` desliga esse debounce para quando o skeleton já
 * está atrás de um gate de loading decidido por quem chama (ex.:
 * `BaseKPICardSkeleton`, que só renderiza depois que o pai já decidiu
 * `loading === true` — não precisa de um segundo debounce ali dentro).
 *
 * Decorativo por natureza — `aria-hidden` por padrão. Quem hospeda anuncia o
 * carregamento (`role="status"` com um rótulo, ex. "Carregando pacientes");
 * o `Skeleton` em si nunca é o que informa isso a tecnologia assistiva.
 */
import { useEffect, useState } from 'react';
import { SKELETON_BASE, cx } from './Skeleton.classes.js';

/**
 * @type {(props: import('./Skeleton.types').SkeletonProps) => JSX.Element}
 */
function Skeleton({ delay = 200, className, ...rest }) {
  const [visivel, setVisivel] = useState(delay <= 0);

  useEffect(() => {
    if (delay <= 0) return undefined;
    const temporizador = setTimeout(() => setVisivel(true), delay);
    return () => clearTimeout(temporizador);
  }, [delay]);

  if (!visivel) return null;

  return <div {...rest} aria-hidden="true" className={cx(SKELETON_BASE, className)} />;
}

export { Skeleton };
