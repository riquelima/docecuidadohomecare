/**
 * Alert.types.d.ts — Contrato público da família Alert · DS v1.0.0
 * Especificação: `API_REFERENCE.md` §9 (Fase Feedback) · E-02.
 */
import type { HTMLAttributes, ReactNode } from 'react';

export interface AlertProps extends HTMLAttributes<HTMLDivElement> {
  /**
   * Cor do filete lateral de 3px (E-02). Default: `attention`.
   * DS-020G (2026-08-01): `positive`/`info` adicionados — evolução aditiva,
   * mesmos 2 tons que já existiam na Camada 2 (`--ds-semantic-positive-fg`/
   * `-info-fg`), agora alcançáveis pelo filete do Alert/WarningCard.
   */
  tone?: 'attention' | 'critical' | 'positive' | 'info';
  className?: string;
  children: ReactNode;
}

export interface AlertTitleProps extends HTMLAttributes<HTMLElement> {
  children: ReactNode;
}

export interface AlertDescriptionProps extends HTMLAttributes<HTMLParagraphElement> {
  children: ReactNode;
}
