/**
 * useDismiss.js — Fechamento por clique fora e por `Esc`
 * ============================================================================
 * DS v1.0.0 · Fase 8 · ADR-DS-005.
 *
 * O DEFEITO QUE ISTO CORRIGE, e que a Fase 7 tinha: com a camada dentro da
 * árvore do campo, "clique fora" era "fora da âncora" — e bastava. Com
 * portal, a camada deixa de ser descendente da âncora, então essa mesma
 * verificação passa a considerar um clique NA PRÓPRIA CAMADA como clique
 * fora, e o painel fecha antes de a escolha acontecer.
 *
 * A correção não é um detalhe de implementação: é a razão de o descarte
 * precisar conhecer as DUAS regiões, e de isso virar infraestrutura em vez de
 * ficar espalhado por componente.
 *
 * `Esc` só é consumido pela camada do TOPO. Sem a pilha, um `Esc` fecharia
 * todas as camadas abertas de uma vez, porque todas escutam o documento.
 */
import { useEffect } from 'react';
import { ehCamadaDoTopo } from './overlayStack.js';

/**
 * @param {object} params
 * @param {boolean} params.aberto
 * @param {string} params.id                      Identificador na pilha.
 * @param {Array<React.RefObject<HTMLElement>>} params.regioes
 *   Tudo que conta como "dentro": âncora e camada, no mínimo.
 * @param {(motivo: 'fora'|'escape') => void} params.aoDescartar
 * @param {boolean} [params.descartarNoEscape=true]
 * @param {boolean} [params.descartarForaDoClique=true]
 */
export function useDismiss({
  aberto,
  id,
  regioes,
  aoDescartar,
  descartarNoEscape = true,
  descartarForaDoClique = true,
}) {
  useEffect(() => {
    if (!aberto) return undefined;

    const dentroDeAlguma = (alvo) =>
      regioes.some((regiao) => regiao.current?.contains?.(alvo));

    const aoApontar = (evento) => {
      if (!descartarForaDoClique) return;
      // Só a camada do topo responde: um clique fora deve fechar a mais
      // recente, não a pilha inteira de uma vez.
      if (!ehCamadaDoTopo(id)) return;
      if (dentroDeAlguma(evento.target)) return;
      aoDescartar('fora');
    };

    const aoTeclar = (evento) => {
      if (!descartarNoEscape || evento.key !== 'Escape') return;
      if (!ehCamadaDoTopo(id)) return;
      // `stopPropagation` para que a camada de baixo não veja o mesmo `Esc`
      // e feche em cascata.
      evento.stopPropagation();
      aoDescartar('escape');
    };

    // `pointerdown` e não `click`: o descarte precisa acontecer antes de o
    // conteúdo sob o ponteiro reagir, e `capture` garante que a camada veja
    // o evento mesmo quando alguém no caminho o interrompe.
    document.addEventListener('pointerdown', aoApontar, true);
    document.addEventListener('keydown', aoTeclar, true);

    return () => {
      document.removeEventListener('pointerdown', aoApontar, true);
      document.removeEventListener('keydown', aoTeclar, true);
    };
  }, [aberto, id, regioes, aoDescartar, descartarNoEscape, descartarForaDoClique]);
}
