/**
 * Card.types.d.ts — Contrato público da família Cards · DS v1.0.0
 * Especificação: Biblioteca Cap. 5 / `API_REFERENCE.md` §4 · E-02.
 */
import type { HTMLAttributes, ReactNode } from 'react';

export interface CardProps extends HTMLAttributes<HTMLElement> {
  /** Raio 6 em vez de 4 — para card que flutua sobre o conteúdo. */
  floating?: boolean;
  /**
   * Wave 8b. Torna o card operável por clique e por teclado (`role="button"`,
   * `tabIndex`, Enter/Espaço) e aplica destaque de hover/foco por BORDA e
   * FUNDO — nunca sombra (Cap. 5 continua proibindo elevação por sombra).
   * Exige `onClick` para ter efeito prático; sem `interactive`, `onClick`
   * continua passando direto, sem nenhuma affordance visual/teclado extra
   * (comportamento anterior a esta prop, inalterado).
   */
  interactive?: boolean;
  /**
   * CORREÇÃO (2026-08-16). Card reconhecível como fora de uso: nenhum hover
   * (nem o discreto, padrão de todo card, nem o de `interactive`), nenhum
   * `onClick`/teclado mesmo que passados, `aria-disabled`, opacidade
   * reduzida. Aditivo — sem `disabled`, comportamento inalterado.
   */
  disabled?: boolean;
  onClick?: (event: React.SyntheticEvent) => void;
  className?: string;
  children: ReactNode;
}

export interface CardHeaderProps extends HTMLAttributes<HTMLElement> {
  /** Título do card. Quando ausente, `children` assume o lugar. */
  title?: ReactNode;
  /**
   * Linha de apoio sob o título (Fase 6.0). Quando presente — e só então —
   * o cabeçalho empilha e deixa de ter a altura fixa de 36. Exige `title`.
   */
  description?: ReactNode;
  /** A ação única do cabeçalho. Duas ações não cabem aqui (Cap. 5). */
  action?: ReactNode;
}

export interface KpiCardProps extends Omit<HTMLAttributes<HTMLElement>, 'onClick'> {
  label: string;
  value: string | number;
  /** Obrigatório na prática: "128" o quê? Avisa em dev quando ausente. */
  unit?: string;
  delta?: {
    value: string;
    direction: 'up' | 'down' | 'flat';
    tone?: 'positive' | 'critical' | 'neutral';
  };
  /** Linha de apoio: "R$ 18.400 · 4 títulos". */
  context?: string;
  /** Ponto de 6px junto ao label — NUNCA barra. */
  signal?: 'attention' | 'critical';
  /** Sparkline: cinza, com o último ponto na cor da marca. */
  series?: number[];
  /** Torna o card operável por clique e por teclado. */
  onClick?: (event: React.SyntheticEvent) => void;
}

export interface StatisticCardProps extends HTMLAttributes<HTMLElement> {
  title: string;
  value: string | number;
  unit?: string;
  series?: number[];
  action?: ReactNode;
}

export interface SummaryCardProps extends HTMLAttributes<HTMLElement> {
  title: string;
  action?: ReactNode;
  items: Array<{ label: string; value: ReactNode }>;
}

export interface InfoCardProps extends HTMLAttributes<HTMLElement> {
  title?: string;
  description?: ReactNode;
  action?: ReactNode;
  children?: ReactNode;
}

export interface WarningCardProps extends HTMLAttributes<HTMLElement> {
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  /**
   * Define a cor do filete lateral de 3px. Default: `attention`.
   * `attention`/`critical`/`positive`/`info` são SEVERIDADE (quão grave é a
   * mensagem). `recebimento`/`pagamento`/`documento`/`assistencial`/
   * `conflito` são TAXONOMIA DE NEGÓCIO (SDP-PO-015, 2026-08-16) — a qual
   * domínio o card pertence, nunca combinado com severidade no mesmo card.
   */
  tone?: 'attention' | 'critical' | 'positive' | 'info' | 'recebimento' | 'pagamento' | 'documento' | 'assistencial' | 'conflito';
}

export interface EmptyCardProps extends HTMLAttributes<HTMLElement> {
  /** Nomeia o PRÓXIMO PASSO, nunca a ausência. */
  title: string;
  description?: ReactNode;
  /** Obrigatório — empty state sem saída é beco. */
  action: ReactNode;
  icon?: ReactNode;
}

export interface CardSkeletonProps extends HTMLAttributes<HTMLElement> {
  /** Quantidade de linhas do corpo. Default: 3. */
  lines?: number;
  /** Renderiza a barra do cabeçalho. Default: true. */
  header?: boolean;
}
