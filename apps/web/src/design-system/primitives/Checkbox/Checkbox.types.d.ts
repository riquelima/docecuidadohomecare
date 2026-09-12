/**
 * Checkbox.types.d.ts — Contrato público da família Checkbox · DS v1.0.0
 * Fase Data Entry Avançado (construção) · ADR-DS-010.
 */
import type { InputHTMLAttributes } from 'react';

export interface CheckboxProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'checked' | 'onChange' | 'className'> {
  /** `'indeterminate'` não tem uso real medido hoje — suportado por ser nativo, custo zero. */
  checked?: boolean | 'indeterminate';
  /** Recebe o booleano — nunca o evento. Mesmo contrato do componente legado. */
  onCheckedChange?: (checked: boolean) => void;
  disabled?: boolean;
  id?: string;
  name?: string;
  className?: string;
}

export declare const Checkbox: React.ForwardRefExoticComponent<
  CheckboxProps & React.RefAttributes<HTMLInputElement>
>;
