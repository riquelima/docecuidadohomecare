/**
 * Empty.types.d.ts — Contrato público da família Empty · DS v1.0.0
 * Especificação: `API_REFERENCE.md` §7 (Fase Feedback).
 */
import type { HTMLAttributes, ReactNode } from 'react';

export interface EmptyProps extends HTMLAttributes<HTMLDivElement> {
  /** Ícone decorativo, exibido dentro de um chip. Sem ícone, sem chip. */
  icon?: ReactNode;
  /** Nomeia o que aconteceu — nunca a ausência ("Sem dados" avisa em dev). */
  title: string;
  description?: ReactNode;
  /**
   * Próximo passo, quando existe um. Ao contrário do `EmptyCard`, NÃO é
   * obrigatório — `Empty` também cobre indicadores secundários (painel,
   * tabela, widget) sem ação disponível.
   */
  action?: ReactNode;
  /** Tom do chip do ícone. Default: `neutral`. */
  tone?: 'neutral' | 'critical';
  className?: string;
}
