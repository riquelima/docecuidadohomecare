/**
 * Dialog.types.d.ts — Contrato público da família Dialog · DS v1.0.0
 * Especificação: Biblioteca Cap. 8 · Fase 9 · ADR-DS-006.
 */
import type { HTMLAttributes, ReactElement, ReactNode, RefObject } from 'react';

/** As cinco larguras do padrão de modal já em produção. */
export type DialogSize = 'sm' | 'md' | 'lg' | 'xl' | '2xl';

/**
 * Papel ARIA do painel (DS-014A, aditivo). `'alertdialog'` é para
 * confirmações que exigem uma decisão explícita do usuário — não muda foco
 * nem descarte, só a semântica anunciada a leitor de tela. Ver
 * `BaseConfirmDialog`/DS-014.
 */
export type DialogRole = 'dialog' | 'alertdialog';

export interface DialogProps {
  /** Abertura controlada. Sem ela, o diálogo controla a si mesmo. */
  open?: boolean;
  /** Estado inicial no modo não controlado. Default: `false`. */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  children: ReactNode;
}

export interface DialogTriggerProps {
  /** Elemento único que abre o diálogo. Recebe `onClick` e ARIA por clone. */
  children: ReactElement;
}

export interface DialogContentProps extends HTMLAttributes<HTMLDivElement> {
  /** Largura máxima. Default: `md`. */
  size?: DialogSize;
  /** Controle que recebe o foco ao abrir. Sem ele, o primeiro focável. */
  initialFocusRef?: RefObject<HTMLElement>;
  /**
   * Papel ARIA do painel. Default: `'dialog'`. Ver `DialogRole` — troca
   * aditiva (DS-014A), não muda nenhum comportamento de foco ou descarte.
   */
  role?: DialogRole;
  /**
   * Clique fora do painel fecha o diálogo. Default: `true`. Com `false`,
   * `Esc` e o fechamento explícito (`Dialog.Close`/ação) continuam
   * funcionando normalmente — só o clique no véu deixa de descartar.
   * Aditivo (DS-014A); pensado para confirmações de ação destrutiva, onde um
   * clique acidental fora não deve descartar a decisão.
   */
  fecharAoClicarFora?: boolean;
  className?: string;
  children: ReactNode;
}

export interface DialogHeaderProps extends HTMLAttributes<HTMLElement> {
  children: ReactNode;
}

export interface DialogTitleProps extends HTMLAttributes<HTMLHeadingElement> {
  /** Obrigatório — é ele que nomeia o diálogo por `aria-labelledby`. */
  children: ReactNode;
}

export interface DialogDescriptionProps extends HTMLAttributes<HTMLParagraphElement> {
  children: ReactNode;
}

export interface DialogBodyProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}

export interface DialogFooterProps extends HTMLAttributes<HTMLElement> {
  children: ReactNode;
}

export interface DialogCloseProps {
  /** Elemento único que fecha o diálogo. Recebe `onClick` por clone. */
  children: ReactElement;
}

export declare const Dialog: React.FC<DialogProps> & {
  Trigger: React.FC<DialogTriggerProps>;
  Content: React.ForwardRefExoticComponent<DialogContentProps>;
  Header: React.ForwardRefExoticComponent<DialogHeaderProps>;
  Title: React.ForwardRefExoticComponent<DialogTitleProps>;
  Description: React.ForwardRefExoticComponent<DialogDescriptionProps>;
  Body: React.ForwardRefExoticComponent<DialogBodyProps>;
  Footer: React.ForwardRefExoticComponent<DialogFooterProps>;
  Close: React.FC<DialogCloseProps>;
};
export declare const DialogTrigger: React.FC<DialogTriggerProps>;
export declare const DialogContent: React.ForwardRefExoticComponent<DialogContentProps>;
export declare const DialogHeader: React.ForwardRefExoticComponent<DialogHeaderProps>;
export declare const DialogTitle: React.ForwardRefExoticComponent<DialogTitleProps>;
export declare const DialogDescription: React.ForwardRefExoticComponent<DialogDescriptionProps>;
export declare const DialogBody: React.ForwardRefExoticComponent<DialogBodyProps>;
export declare const DialogFooter: React.ForwardRefExoticComponent<DialogFooterProps>;
export declare const DialogClose: React.FC<DialogCloseProps>;
