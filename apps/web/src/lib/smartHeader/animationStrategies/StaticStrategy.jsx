/**
 * StaticStrategy.js
 *
 * Usada internamente por `SmartHeader.jsx` quando `mode === 'estatico'` —
 * não é uma opção do seletor "Animação" (esse continua só relevante para
 * `mode === 'rotacao'`, decisão de design já documentada em
 * `SmartHeaderBehaviorSection.jsx` desde a Fase 5). Renderiza o widget
 * ativo SEM nenhum wrapper de transição (nem framer-motion) — swap
 * imediato, zero custo de animação, o mais barato possível (Etapa 9).
 */
import React from 'react';
import { createStrategy } from './AnimationStrategy.js';
import SmartHeaderContent from '@/components/header/SmartHeaderContent';

export const StaticStrategy = createStrategy({
  id: 'estatico',
  label: 'Estático',
  continuo: false,
  render: ({ widget, textColor, mutedColor, iconColor }) => (
    <SmartHeaderContent widget={widget} textColor={textColor} mutedColor={mutedColor} iconColor={iconColor} />
  ),
});
