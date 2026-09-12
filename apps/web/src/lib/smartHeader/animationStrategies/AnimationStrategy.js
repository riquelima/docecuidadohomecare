/**
 * lib/smartHeader/animationStrategies/AnimationStrategy.js
 *
 * Fase 5.1, Etapa 8 ("Arquitetura das animações — Strategy Pattern").
 * Contrato único que toda estratégia de animação do Smart Header deve
 * implementar. Nenhum componente visual decide mais "se id === 'bloomberg'
 * então X, senão Y" — cada estratégia é um objeto autocontido que sabe
 * renderizar A SI MESMA e gerenciar seu próprio ciclo de vida.
 *
 * Contrato:
 *   id        — mesmo id persistido em smartHeader.appearance/behavior.animation
 *   label     — rótulo exibido no seletor (Etapa 6/UI)
 *   continuo  — true para as estratégias "ticker" (Bloomberg/Marquee), que
 *               nunca usam o índice discreto de RotationEngine
 *   render(ctx)  → React.ReactNode. Único método que TODA estratégia usa de
 *                  verdade a cada render — delega para os componentes visuais
 *                  já existentes e testados (SmartHeaderAnimatedContent/
 *                  SmartHeaderTicker), nunca duplica JSX/CSS entre estratégias.
 *   start(ctx)   → chamado quando a estratégia PASSA A SER a ativa (widget
 *                  montado ou troca de animação). Estratégias contínuas usam
 *                  isso para retomar a rolagem (ex.: após a aba voltar a
 *                  ficar visível — Etapa 9, não gastar CPU com a aba em
 *                  segundo plano). Estratégias discretas: no-op documentado —
 *                  o timer de troca de widget é do `mode` (Rotação/Estático),
 *                  não da animação escolhida (ver cabeçalho de
 *                  `SmartHeaderRotation.jsx` — motivo de design, não bug).
 *   stop(ctx)    → espelho de start(): pausar (não destruir) o que start()
 *                  ligou. Chamado, por ex., quando a aba fica oculta.
 *   cleanup(ctx) → chamado no unmount da estratégia (troca para outra
 *                  animação ou desmontagem do Smart Header inteiro — Etapa 3,
 *                  ON/OFF). Libera qualquer listener que start() tenha criado.
 *
 * `createStrategy()` é o único lugar que constrói o objeto — garante que
 * toda estratégia tenha exatamente esses 7 campos (Object.freeze protege
 * contra estratégias "incompletas" por engano).
 */

export function createStrategy({ id, label, continuo, render, start, stop, cleanup }) {
  if (!id || typeof render !== 'function') {
    throw new Error('createStrategy: "id" e "render" são obrigatórios.');
  }
  return Object.freeze({
    id,
    label,
    continuo: continuo === true,
    render,
    start: start ?? (() => {}),
    stop: stop ?? (() => {}),
    cleanup: cleanup ?? (() => {}),
  });
}
