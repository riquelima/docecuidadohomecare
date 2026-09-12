/**
 * createDiscreteStrategy.js
 *
 * Fábrica compartilhada pelas 6 estratégias discretas (Estático, Fade,
 * Slide Horizontal, Slide Vertical, Crossfade, Flip, Cards) — todas
 * delegam `render()` para `SmartHeaderAnimatedContent` (framer-motion,
 * já existente/testado), variando apenas o `animationId` repassado a ele.
 * Nenhuma lógica de transição é duplicada aqui — este arquivo só faz a
 * ligação Strategy → componente visual.
 *
 * start/stop/cleanup são no-op DE PROPÓSITO (ver AnimationStrategy.js): a
 * troca de widget é controlada pelo `mode` (Rotação/Estático) via
 * `useSmartHeaderRotation`, não pela animação escolhida — uma estratégia
 * discreta só decide COMO o widget entra/sai da tela, nunca QUANDO.
 */
import React from 'react';
import { createStrategy } from './AnimationStrategy.js';
import SmartHeaderAnimatedContent from '@/components/header/SmartHeaderAnimatedContent';

export function createDiscreteStrategy({ id, label, animationId = id }) {
  return createStrategy({
    id,
    label,
    continuo: false,
    render: ({ widget, textColor, mutedColor, iconColor }) => (
      <SmartHeaderAnimatedContent
        widget={widget}
        animationId={animationId}
        textColor={textColor}
        mutedColor={mutedColor}
        iconColor={iconColor}
      />
    ),
  });
}
