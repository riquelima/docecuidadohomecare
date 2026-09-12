/**
 * ExportButton.types.d.ts — Contrato público da família ExportButton · DS v1.0.0
 * Especificação: "PADRONIZAÇÃO GLOBAL DOS BOTÕES DE EXPORTAÇÃO (EXPORT ACTIONS)".
 */
import type { ButtonHTMLAttributes, ReactNode } from 'react';

export type ExportButtonType = 'excel' | 'pdf' | 'word' | 'csv' | 'print';

export interface ExportButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type' | 'onClick' | 'className'> {
  /** Formato — decide ícone, cor do ícone e rótulo padrão. Obrigatório. */
  type: ExportButtonType;
  /** Sobrescreve o texto padrão do formato (ex.: "Exportar planilha"). */
  label?: string;
  /** Atalho de teclado, se existir na tela — aparece em `title`/`aria-label`. */
  shortcut?: string;
  loading?: boolean;
  loadingLabel?: string;
  disabled?: boolean;
  /** Default `secondary` — use `ghost` só para caber numa toolbar densa já existente (ex.: DocumentCenterToolbar). */
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'success';
  /** Default `default` (32px, spec). `compact` (28px) só para toolbars densas já existentes. */
  size?: 'compact' | 'default' | 'touch';
  className?: string;
  onClick?: (event: React.MouseEvent<HTMLButtonElement>) => void | Promise<void>;
}

export interface ExportButtonGroupProps {
  children?: ReactNode;
  className?: string;
}

export declare const EXPORT_TYPES: readonly ExportButtonType[];

export declare const ExportButton: React.ForwardRefExoticComponent<
  ExportButtonProps & React.RefAttributes<HTMLButtonElement>
>;

export declare const ExportButtonGroup: React.FC<ExportButtonGroupProps>;
