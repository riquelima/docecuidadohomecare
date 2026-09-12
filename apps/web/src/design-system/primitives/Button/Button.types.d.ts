/**
 * Button.types.d.ts — Contrato público do Button · DS v1.0.0
 * Especificação: Biblioteca Cap. 3 / `FASE1_BOTOES.md` · ADR-DS-001 · D11.
 */
import type { ButtonHTMLAttributes, ReactNode } from 'react';

/** Papel da ação. `success` confirma fluxo concluído — não é sinônimo de primary. */
export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'outline'
  | 'ghost'
  | 'danger'
  | 'success';

/**
 * Duas alturas de controle (28/32) mais o alvo de toque (44). `icon` é
 * quadrado na altura padrão (32); `iconCompact` é quadrado na altura
 * compacta (28) — para grupos de botões-ícone lado a lado em espaço denso.
 */
export type ButtonSize = 'compact' | 'default' | 'icon' | 'iconCompact' | 'touch';

export interface ButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type'> {
  /** Papel visual da ação. Default: `secondary`. */
  variant?: ButtonVariant;
  /** Altura e tipografia. Default: `default`. */
  size?: ButtonSize;
  /** Ícone antes do rótulo — decorativo, escondido de leitor de tela. */
  iconStart?: ReactNode;
  /** Ícone depois do rótulo — decorativo, escondido de leitor de tela. */
  iconEnd?: ReactNode;
  /** Bloqueia o clique, troca o conteúdo e preserva a largura medida. */
  loading?: boolean;
  /** Rótulo em gerúndio exibido durante o loading. Exigido quando `loading`. */
  loadingLabel?: string;
  /** Desabilita o botão de verdade (atributo nativo), sem sombra e sem borda. */
  disabled?: boolean;
  /** Motivo do desabilitado, anunciado por `aria-describedby`. */
  disabledReason?: string;
  /** Ocupa a largura do container. Só em mobile e modal — proibido em desktop. */
  fullWidth?: boolean;
  /** Tipo nativo. Default: `button`. */
  type?: 'button' | 'submit' | 'reset';
  /** Handler de clique. Não dispara quando `disabled` ou `loading`. */
  onClick?: (event: React.MouseEvent<HTMLButtonElement>) => void;
  /** Obrigatório quando `size="icon"`. */
  'aria-label'?: string;
  /** Classes adicionais do container — nunca para sobrescrever token. */
  className?: string;
  children?: ReactNode;
}

/** `Button` com `size="icon"`. Exige `aria-label`. */
export interface IconButtonProps extends Omit<ButtonProps, 'size'> {
  'aria-label': string;
}

declare const Button: React.ForwardRefExoticComponent<
  ButtonProps & React.RefAttributes<HTMLButtonElement>
>;
export declare const IconButton: React.ForwardRefExoticComponent<
  IconButtonProps & React.RefAttributes<HTMLButtonElement>
>;
export { Button };
export default Button;
