/**
 * overlay/ — Infraestrutura de camada · INTERNA
 * ============================================================================
 * DS v1.0.0 · Fase 8 · ADR-DS-005.
 *
 * NÃO É UMA FAMÍLIA e não sai por `index.js`. Nada aqui é API pública, e há
 * contrato (CT-DS-03) que falha se algum destes nomes vazar para a superfície
 * congelada.
 *
 * A razão é simples: quem escreve tela do ERP não monta camada — consome o
 * componente que já usa a camada. Publicar portal e posicionamento criaria
 * uma segunda maneira de fazer overlay no produto, concorrendo com os
 * componentes do próprio Design System.
 *
 * Consumidor legítimo: as famílias da biblioteca. Hoje, o `Select`.
 */
export { OverlayPortal, obterConteinerDeOverlay } from './OverlayPortal.jsx';
export { useOverlay } from './useOverlay.js';
export { useAnchoredPosition, calcularPosicao } from './useAnchoredPosition.js';
export { useDismiss } from './useDismiss.js';
export { useFocusRestore } from './useFocusRestore.js';
export { useScrollLock } from './useScrollLock.js';
export {
  registrarCamada,
  removerCamada,
  ehCamadaDoTopo,
  camadasAbertas,
  instantaneoDaPilha,
  observarPilha,
} from './overlayStack.js';
