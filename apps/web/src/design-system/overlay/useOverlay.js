/**
 * useOverlay.js — Composição da infraestrutura de camada
 * ============================================================================
 * DS v1.0.0 · Fase 8 · ADR-DS-005.
 *
 * Une pilha, posicionamento, descarte, devolução de foco e bloqueio de
 * rolagem numa chamada só. Cada peça continua utilizável isoladamente — quem
 * precisar só de descarte importa `useDismiss` —, mas o caminho recomendado é
 * este, porque a ORDEM em que as peças se compõem tem regras que ninguém
 * deveria ter de redescobrir:
 *
 *   • a camada precisa estar registrada na pilha ANTES de o descarte decidir
 *     se é a do topo;
 *   • o descarte precisa conhecer âncora E camada, ou um clique na própria
 *     camada é lido como clique fora;
 *   • a devolução de foco só age se o foco ficou órfão.
 *
 * Não devolve componente nem JSX: quem renderiza é o chamador. Este gancho
 * entrega estado e ganchos de DOM, e nada mais.
 */
import { useEffect, useId, useMemo, useRef } from 'react';
import { registrarCamada } from './overlayStack.js';
import { useAnchoredPosition } from './useAnchoredPosition.js';
import { useDismiss } from './useDismiss.js';
import { useFocusRestore } from './useFocusRestore.js';
import { useScrollLock } from './useScrollLock.js';

/**
 * @param {object} params
 * @param {boolean} params.aberto
 * @param {(motivo: 'fora'|'escape') => void} params.aoDescartar
 * @param {boolean} [params.ancorar=true]      Posiciona colado à âncora.
 * @param {boolean} [params.travarRolagem=false] Só camada modal usa.
 * @param {boolean} [params.devolverFoco=true]
 * @param {boolean} [params.descartarForaDoClique=true] Repassado direto a
 *   `useDismiss` (existe lá desde a Fase 8/ADR-DS-005; esta chamada só o
 *   expõe). `false` mantém `Esc` funcionando e desliga só o descarte por
 *   clique fora — caso de uso: confirmação de ação destrutiva (DS-014A).
 * @param {'ancora'|number} [params.larguraDaCamada='ancora'] Repassado a
 *   `useAnchoredPosition`/`calcularPosicao` — ver documentação lá. Default
 *   `'ancora'`: a camada espelha a largura da âncora, o comportamento de
 *   sempre (`Select`, sem nenhuma mudança). Um número: largura FIXA,
 *   independente da âncora (`DatePicker`, ver `useDatePickerPanel.js`).
 */
export function useOverlay({
  aberto,
  aoDescartar,
  ancorar = true,
  travarRolagem = false,
  devolverFoco = true,
  descartarForaDoClique = true,
  // Sem default aqui, de propósito: `undefined` repassado adiante aciona o
  // default de `useAnchoredPosition` (`'ancora'`) — fonte única do valor
  // default, em vez de duplicar a mesma string em dois arquivos.
  larguraDaCamada,
}) {
  const id = useId();
  const ancoraRef = useRef(null);
  const camadaRef = useRef(null);

  // Registrar ANTES de qualquer decisão de topo. Um efeito que registrasse
  // depois do de descarte deixaria a primeira tecla `Esc` sem dono.
  useEffect(() => {
    if (!aberto) return undefined;
    return registrarCamada(id);
  }, [aberto, id]);

  const regioes = useMemo(() => [ancoraRef, camadaRef], []);

  useDismiss({ aberto, id, regioes, aoDescartar, descartarForaDoClique });
  useFocusRestore({ aberto, ativo: devolverFoco });
  useScrollLock(aberto && travarRolagem);

  const { posicao, medirAoAnexar } = useAnchoredPosition({
    aberto: aberto && ancorar,
    ancoraRef,
    camadaRef,
    larguraDaCamada,
  });

  /**
   * Estilo pronto para a camada. Fica escondida (`opacity: 0`) até a primeira
   * medição: sem isso, ela pisca no canto superior esquerdo por um quadro.
   */
  const estiloDaCamada = useMemo(() => {
    if (!ancorar) return undefined;
    if (!posicao) return { position: 'fixed', opacity: 0, pointerEvents: 'none' };
    return {
      position: 'fixed',
      top: posicao.top,
      left: posicao.left,
      width: posicao.width,
      maxHeight: posicao.maxHeight,
    };
  }, [ancorar, posicao]);

  /**
   * `camadaRef` devolvido a quem consome (2026-07-31, correção da Causa 1)
   * NÃO é mais o objeto puro criado acima — é `medirAoAnexar`, o ref
   * callback que `useAnchoredPosition` constrói para medir no exato commit
   * em que `OverlayPortal` anexa o nó real (ver documentação lá, "MEDIÇÃO NO
   * COMMIT CERTO"). O objeto puro continua vivo por baixo — `medirAoAnexar`
   * escreve nele a cada anexação/remoção — então `useDismiss` (que recebeu
   * o objeto puro em `regioes`, acima) e qualquer leitura externa de
   * `camadaRef.current` (ex.: `Select` rolando até a opção ativa, em
   * `useListbox.js`) continuam corretas sem mudar uma linha. `DatePicker` e
   * `Select` também não mudam: os dois só fazem `ref={camada.camadaRef}`,
   * que aceita objeto OU função igualmente — nenhum dos dois sabe, nem
   * precisa saber, que o mecanismo por baixo mudou.
   */
  return { id, ancoraRef, camadaRef: medirAoAnexar, posicao, estiloDaCamada };
}
