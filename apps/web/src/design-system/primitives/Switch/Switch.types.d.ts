/**
 * Switch.types.d.ts — Contrato público da família Switch · DS v1.0.0
 * Fase Data Entry Avançado (construção) · ADR-DS-010 (reaplicada).
 */
import type { InputHTMLAttributes } from 'react';

export interface SwitchProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'checked' | 'onChange' | 'className'> {
  checked?: boolean;
  /** Recebe o booleano — nunca o evento. Mesmo contrato do componente legado. */
  onCheckedChange?: (checked: boolean) => void;
  disabled?: boolean;
  id?: string;
  name?: string;
  className?: string;
}

export declare const Switch: React.ForwardRefExoticComponent<
  SwitchProps & React.RefAttributes<HTMLInputElement>
>;
