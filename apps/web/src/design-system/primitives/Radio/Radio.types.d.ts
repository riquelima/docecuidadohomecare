/**
 * Radio.types.d.ts — Contrato público da família Radio · DS v1.0.0
 * Fase Data Entry Avançado (construção) · ADR-DS-010.
 */
import type { InputHTMLAttributes, ReactNode } from 'react';

export interface RadioGroupProps {
  /** Valor selecionado do grupo. */
  value?: string;
  /** Mesmo nome do Radix — não `onChange`. Ver Design Doc. */
  onValueChange?: (value: string) => void;
  /** Gerado automaticamente quando omitido — agrupa os `<input type="radio">` nativos. */
  name?: string;
  /** Desabilita o grupo inteiro; cada item pode sobrescrever individualmente. */
  disabled?: boolean;
  className?: string;
  'aria-label'?: string;
  'aria-labelledby'?: string;
  children: ReactNode;
}

export interface RadioGroupItemProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'checked' | 'onChange' | 'value' | 'className'> {
  /** Obrigatório — o valor que este item representa dentro do grupo. */
  value: string;
  /** Sobrescreve o `disabled` do grupo, quando presente. */
  disabled?: boolean;
  id?: string;
  className?: string;
}

export declare const RadioGroup: React.ForwardRefExoticComponent<
  RadioGroupProps & React.RefAttributes<HTMLDivElement>
>;
export declare const RadioGroupItem: React.ForwardRefExoticComponent<
  RadioGroupItemProps & React.RefAttributes<HTMLInputElement>
>;
