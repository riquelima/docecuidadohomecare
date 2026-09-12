/**
 * Select.types.d.ts — Contrato público da família Select · DS v1.0.0
 * Especificação: Biblioteca Cap. 4 · Fase 7 · ADR-DS-004.
 */
import type { ButtonHTMLAttributes, ReactNode } from 'react';

/** Variantes de campo — as mesmas do `Input`, porque um select é um campo. */
export type SelectVariant = 'default' | 'filled' | 'outline' | 'ghost';

/** Estados de campo — os mesmos do `Input`. */
export type SelectState =
  | 'default'
  | 'error'
  | 'readonly'
  | 'disabled'
  | 'loading'
  | 'success'
  | 'warning';

/** Alturas de controle — as duas do sistema, nunca uma terceira. */
export type SelectSize = 'md' | 'sm';

export interface SelectProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onChange' | 'value' | 'children'> {
  /** Valor escolhido. Componente controlado. */
  value?: string;
  /** Recebe o valor da opção escolhida. */
  onChange?: (value: string) => void;
  /** Exemplo do que escolher — nunca o rótulo. Default: "Selecione". */
  placeholder?: string;
  variant?: SelectVariant;
  size?: SelectSize;
  /** Força o estado. Sem ela, deriva-se de disabled/readOnly/loading/invalid. */
  state?: SelectState;
  disabled?: boolean;
  readOnly?: boolean;
  /** Não bloqueia a abertura: o painel passa a anunciar `loadingState`. */
  loading?: boolean;
  /** Rótulo em gerúndio anunciado a leitor de tela quando `loading`. */
  loadingLabel?: string;
  /** Texto do painel enquanto as opções carregam. */
  loadingState?: ReactNode;
  /** Texto do painel quando não há nenhuma opção. */
  emptyState?: ReactNode;
  /** Por que está desabilitado. Vira texto associado, não `title`. */
  disabledReason?: string;
  invalid?: boolean;
  /** Ajuda abaixo do controle. Só fora de um `Field` — dentro, use `hint`. */
  helpText?: ReactNode;
  className?: string;
  children?: ReactNode;
}

export interface SelectOptionProps {
  /** Valor devolvido por `onChange`. */
  value: string;
  /** Rótulo visível. Texto, porque a opção é lida linha a linha. */
  children: string;
  /** Linha de apoio sob o rótulo. */
  description?: ReactNode;
  disabled?: boolean;
  /** Por que esta opção está indisponível. Anunciado a leitor de tela. */
  disabledReason?: string;
}

export interface SelectGroupProps {
  /** Nome do grupo, anunciado ao entrar nele. */
  label: string;
  children: ReactNode;
}

export declare const Select: React.ForwardRefExoticComponent<
  SelectProps & React.RefAttributes<HTMLButtonElement>
> & {
  Option: React.FC<SelectOptionProps>;
  Group: React.FC<SelectGroupProps>;
};
export declare const SelectOption: React.FC<SelectOptionProps>;
export declare const SelectGroup: React.FC<SelectGroupProps>;
