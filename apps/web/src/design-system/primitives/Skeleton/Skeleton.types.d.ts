/**
 * Skeleton.types.d.ts — Contrato público da família Skeleton · DS v1.0.0
 * Especificação: `API_REFERENCE.md` §8 (Fase Feedback) · Cap. 12.
 */
import type { HTMLAttributes } from 'react';

export interface SkeletonProps extends HTMLAttributes<HTMLDivElement> {
  /**
   * ms antes de aparecer. Default 200 — preserva o BUG-024 do legado: se o
   * fetch completa antes disso, o skeleton nunca fica visível, eliminando o
   * "véu" cinza em navegações rápidas. Use `0` quando já existe um gate de
   * loading decidido por quem chama (o skeleton não precisa de um segundo
   * debounce dentro de um estado que já é "loading").
   */
  delay?: number;
  className?: string;
}
