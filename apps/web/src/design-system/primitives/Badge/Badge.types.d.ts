/**
 * Badge.types.d.ts — Contrato público da família Badges · DS v1.0.0
 * Especificação: Biblioteca Cap. 7 / `API_REFERENCE.md` §3 · D32.
 */
import type { HTMLAttributes, ReactNode } from 'react';

/** Os cinco papéis semânticos da Fundação. */
export type Tone = 'positive' | 'attention' | 'critical' | 'info' | 'neutral';

/** Domínios do vocabulário fechado. */
export type BadgeDomain = 'paciente' | 'pagamento' | 'contrato' | 'documento' | 'escala';

/**
 * Degraus da escala categórica (DS-006). Ordinal e sem significado: responde
 * "a que grupo pertence", nunca "o que significa" — não confundir com `Tone`.
 */
export type Category = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export interface BadgeProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'onClick'> {
  /** Papel semântico. Default: `neutral`. */
  tone?: Tone;
  /**
   * Ícone decorativo de 10px à esquerda do texto (Fase 6.0). Renderizado com
   * `aria-hidden` — acelera o reconhecimento, nunca carrega informação.
   */
  icon?: ReactNode;
  /** Texto obrigatório — cor é reforço, nunca informação. */
  children: string;
  className?: string;
}

export interface TagProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'onClick'> {
  /** Degrau da escala categórica. Default: `1`. */
  category?: Category;
  /** Texto obrigatório — a cor agrupa, o texto é que nomeia o grupo. */
  children: string;
  className?: string;
}

export interface StatusBadgeProps extends Omit<BadgeProps, 'tone' | 'children'> {
  /** Domínio do vocabulário. */
  domain: BadgeDomain;
  /** Estado, em caixa alta, como aparece na tela. */
  status: string;
}

export interface ChipProps extends HTMLAttributes<HTMLSpanElement> {
  /** Quando informado, renderiza o botão de remoção. */
  onRemove?: () => void;
  /** Rótulo acessível do botão. Default: "Remover {texto}". */
  removeLabel?: string;
  children: ReactNode;
  className?: string;
}

export interface CounterProps extends HTMLAttributes<HTMLSpanElement> {
  /** Contagem. Sempre número. */
  value: number;
  /** `attention` só quando exige ação; `neutral` quando dá dimensão. */
  tone?: 'neutral' | 'attention';
  className?: string;
}

export interface StatusDotProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: Tone;
  /** Obrigatório e sempre renderizado — cor nunca é canal único. */
  label: string;
  className?: string;
}

export declare const Badge: React.ForwardRefExoticComponent<
  BadgeProps & React.RefAttributes<HTMLSpanElement>
>;
export declare const StatusBadge: React.ForwardRefExoticComponent<
  StatusBadgeProps & React.RefAttributes<HTMLSpanElement>
>;
export declare const Tag: React.ForwardRefExoticComponent<
  TagProps & React.RefAttributes<HTMLSpanElement>
>;
export declare const Chip: React.ForwardRefExoticComponent<
  ChipProps & React.RefAttributes<HTMLSpanElement>
>;
export declare const Counter: React.ForwardRefExoticComponent<
  CounterProps & React.RefAttributes<HTMLSpanElement>
>;
export declare const StatusDot: React.ForwardRefExoticComponent<
  StatusDotProps & React.RefAttributes<HTMLSpanElement>
>;
