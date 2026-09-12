/**
 * DatePicker.types.d.ts — Contrato público da família DatePicker · DS v1.0.0
 * Fase Data Entry Avançado (construção).
 */
export interface DatePickerProps {
  /** Data escolhida, em ISO curto ('YYYY-MM-DD'), ou '' quando vazia. */
  value?: string;
  /** Recebe a data escolhida em ISO curto ('YYYY-MM-DD'), ou '' ao limpar. */
  onChange?: (value: string) => void;
  /** Exemplo do formato — nunca o rótulo. Default: "dd/mm/aaaa". */
  placeholder?: string;
  disabled?: boolean;
  /** Ano mínimo navegável. Default: ano atual - 100. */
  fromYear?: number;
  /** Ano máximo navegável. Default: ano atual + 5. */
  toYear?: number;
  id?: string;
  name?: string;
  className?: string;
}

declare const DatePicker: React.ForwardRefExoticComponent<
  DatePickerProps & React.RefAttributes<HTMLButtonElement>
>;
export { DatePicker };
export default DatePicker;
