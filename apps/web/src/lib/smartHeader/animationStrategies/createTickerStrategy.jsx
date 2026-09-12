/**
 * createTickerStrategy.js
 *
 * Fábrica compartilhada por Bloomberg e Marquee (as 2 estratégias
 * `continuo:true`) — ambas delegam `render()` para `SmartHeaderTicker`
 * (CSS `@keyframes`, já existente/testado), variando só o `variant`
 * repassado a ele (controla separador e velocidade relativa — ver
 * cabeçalho de `SmartHeaderTicker.jsx`).
 *
 * DIFERENÇA REAL em relação às estratégias discretas: aqui `start()`/
 * `stop()`/`cleanup()` fazem algo de verdade (Etapa 8 pedia isso
 * explicitamente, e aqui há um ganho real de performance — Etapa 9):
 * a rolagem contínua roda via `animation-play-state` no CSS. Quando a aba
 * fica oculta (`document.visibilitychange`), `stop()` pausa a animação —
 * sem isso, o navegador continuaria animando um ticker que ninguém está
 * vendo, gastando CPU/bateria à toa. `start()` retoma quando a aba volta a
 * ficar visível. `cleanup()` remove o listener ao trocar de estratégia ou
 * desmontar o Smart Header (Etapa 3 — ON/OFF nunca deixa listenerórfão).
 *
 * `ctx.elementoRef` é um React ref para o elemento com a classe
 * `.smart-header-ticker-track` (repassado por `SmartHeaderTicker`) — é
 * nele que `animationPlayState` é alternado.
 */
import React from 'react';
import { createStrategy } from './AnimationStrategy.js';
import SmartHeaderTicker from '@/components/header/SmartHeaderTicker';

function aplicarPlayState(elementoRef, estado) {
  const el = elementoRef?.current;
  if (el) el.style.animationPlayState = estado;
}

export function createTickerStrategy({ id, label, variant = id }) {
  return createStrategy({
    id,
    label,
    continuo: true,
    render: ({ widgets, speedMs, textColor, mutedColor, elementoRef, iconColor, separatorColor }) => (
      <SmartHeaderTicker
        widgets={widgets}
        variant={variant}
        speedMs={speedMs}
        textColor={textColor}
        mutedColor={mutedColor}
        trackRef={elementoRef}
        iconColor={iconColor}
        separatorColor={separatorColor}
      />
    ),
    start: (ctx) => aplicarPlayState(ctx?.elementoRef, 'running'),
    stop:  (ctx) => aplicarPlayState(ctx?.elementoRef, 'paused'),
    cleanup: (ctx) => {
      if (ctx?.removerListenerVisibilidade) ctx.removerListenerVisibilidade();
    },
  });
}
