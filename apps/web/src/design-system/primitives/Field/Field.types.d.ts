/**
 * Field.types.d.ts — Contrato público da família Campos · DS v1.0.0
 * Especificação: Biblioteca Cap. 4 / `API_REFERENCE.md` §2 · D11, D31.
 */
import type { InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from 'react';

/** `default` é a aparência congelada do Cap. 4; as demais são D31 · item 2. */
export type FieldVariant = 'default' | 'filled' | 'outline' | 'ghost';

/** Os cinco primeiros vêm do Cap. 4; `success` e `warning` são D31 · item 3. */
export type FieldState =
  | 'default'
  | 'error'
  | 'readonly'
  | 'disabled'
  | 'loading'
  | 'success'
  | 'warning';

/** Máscaras previstas no Cap. 4. Nenhuma implementada na Fase 2. */
export type FieldMask = 'cpf' | 'cnpj' | 'phone' | 'cep' | 'date' | 'time' | 'currency';

/** Duas alturas de controle: `md` (32) é o padrão; `sm` (28) é o compacto. */
export type FieldSize = 'sm' | 'md';

export interface FieldProps {
  /** Obrigatório e sempre renderizado — placeholder nunca é rótulo. */
  label: string;
  /** Id do controle. Gerado automaticamente quando omitido. */
  htmlFor?: string;
  /** Ajuda permanente, quando a regra é sempre relevante. */
  hint?: string;
  /** Mensagem que diz COMO corrigir. Vence aviso e sucesso. */
  error?: string;
  /** Aviso que não impede o envio. */
  warning?: string;
  /** Confirmação de valor válido. */
  success?: string;
  /** Marca "· opcional" quando a maioria dos campos é obrigatória. */
  optional?: boolean;
  /** Marca obrigatório quando a maioria é opcional. Nunca asterisco em tudo. */
  required?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  loading?: boolean;
  className?: string;
  children: ReactNode;
}

/**
 * Props compartilhadas por todo controle da família. Exportada de propósito:
 * é assim que o manifesto da API (CT-DS-03) enxerga as props herdadas — uma
 * interface interna deixaria metade da superfície pública fora do congelamento.
 */
export interface FieldControlProps {
  /** Aparência. Default: `default`. */
  variant?: FieldVariant;
  /** Altura e tipografia. Default: `md` — idêntico ao comportamento anterior. */
  size?: FieldSize;
  /** Estado explícito. Sem ele, deriva-se de disabled/readOnly/loading/invalid. */
  state?: FieldState;
  /** Bloqueia o campo e exige `disabledReason`. */
  disabled?: boolean;
  /** Mantém o valor focável e copiável — não usa `disabled`. */
  readOnly?: boolean;
  /** Spinner de 12px à esquerda e campo bloqueado. */
  loading?: boolean;
  /** Texto de progresso anunciado. Exigido quando `loading` (D11). */
  loadingLabel?: string;
  /** Motivo do desabilitado, anunciado por `aria-describedby`. */
  disabledReason?: string;
  /** Força o estado de erro sem passar pelo `Field`. */
  invalid?: boolean;
  /** Exemplo real do valor esperado — nunca instrução. */
  placeholder?: string;
  className?: string;
}

export interface InputProps
  extends FieldControlProps,
    Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'prefix' | 'className'> {
  type?: 'text' | 'password' | 'search' | 'number' | 'email' | 'url' | 'tel';
  /** Máscara prevista no Cap. 4. Nenhuma implementada na Fase 2. */
  mask?: FieldMask;
  /** `right` é automático em número e moeda. */
  align?: 'left' | 'right';
  /** Aplica mono tabular — para valor comparável linha a linha. */
  numeric?: boolean;
  /** Conteúdo antes do valor, dentro da moldura. Ex.: "R$". */
  prefix?: ReactNode;
  /** Conteúdo depois do valor, dentro da moldura. Ex.: unidade. */
  suffix?: ReactNode;
  /** Validação de FORMATO. Roda no blur — nunca a cada tecla. */
  validate?: (value: string) => string | null;
  /** Recebe o resultado de `validate` a cada blur. */
  onValidationChange?: (message: string | null) => void;
}

export interface TextareaProps
  extends FieldControlProps,
    Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'className'> {
  /** Mínimo de três linhas (Cap. 4). */
  rows?: number;
}

/**
 * `CurrencyInput` (Fase Data Entry Avançado, ADR-DS-009) NÃO é `typeof
 * Input`: o valor de domínio é número (nunca a string formatada), e o
 * `onChange` entrega um evento sintético — `{ target: { name, value } }`,
 * `value` sempre número (ou `''`) — mesmo formato do componente legado que
 * substitui, para migração futura trocar só o import.
 */
export interface CurrencyInputProps {
  /** Valor de domínio: número, ou `''` quando vazio. NUNCA a string exibida. */
  value?: number | '';
  /** `evento.target.value` é sempre número (ou `''`) — não a string formatada. */
  onChange?: (evento: { target: { name?: string; value: number | '' } }) => void;
  name?: string;
  /** Default `'0,00'`. */
  placeholder?: string;
  disabled?: boolean;
  id?: string;
  className?: string;
}

export declare const Field: React.ForwardRefExoticComponent<
  FieldProps & React.RefAttributes<HTMLDivElement>
>;
export declare const Input: React.ForwardRefExoticComponent<
  InputProps & React.RefAttributes<HTMLInputElement>
>;
export declare const Textarea: React.ForwardRefExoticComponent<
  TextareaProps & React.RefAttributes<HTMLTextAreaElement>
>;

export declare const PasswordInput: typeof Input;
export declare const SearchInput: typeof Input;
export declare const NumberInput: typeof Input;
export declare const EmailInput: typeof Input;
export declare const UrlInput: typeof Input;
export declare const TelInput: typeof Input;
export declare const CurrencyInput: React.ForwardRefExoticComponent<
  CurrencyInputProps & React.RefAttributes<HTMLInputElement>
>;
