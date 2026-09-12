/**
 * useFocusRestore.js — Devolução do foco ao fechar
 * ============================================================================
 * DS v1.0.0 · Fase 8 · ADR-DS-005.
 *
 * Quando a camada sai do DOM, o elemento que tinha o foco pode sair junto —
 * e o navegador devolve o foco ao `<body>`. Para quem navega por teclado isso
 * é perder o lugar na página: o próximo `Tab` recomeça do topo.
 *
 * ISTO NÃO É ARMADILHA DE FOCO. A camada não prende o `Tab`, e não deve: o
 * `Select` mantém o foco no gatilho o tempo todo (padrão APG), e prender o
 * `Tab` numa camada não-modal é justamente o defeito de acessibilidade que a
 * Fase 7 evitou. Prender foco é responsabilidade de quem for construir
 * `Dialog` — camada modal, outra fase.
 *
 * O que este gancho faz é só: lembrar quem tinha o foco quando a camada
 * abriu, e devolvê-lo se — e somente se — o foco tiver ficado órfão.
 */
import { useEffect, useRef } from 'react';

/**
 * @param {object} params
 * @param {boolean} params.aberto
 * @param {boolean} [params.ativo=true] Desliga a devolução (o chamador já
 *   cuida do foco por conta própria).
 */
export function useFocusRestore({ aberto, ativo = true }) {
  const anteriorRef = useRef(null);

  useEffect(() => {
    if (!aberto || !ativo) return undefined;

    anteriorRef.current = document.activeElement;

    return () => {
      const anterior = anteriorRef.current;
      anteriorRef.current = null;
      if (!anterior?.focus) return;

      // Só devolve se o foco ficou órfão. Se o usuário já foi para outro
      // controle — clicou fora, deu Tab —, roubar o foco de volta seria pior
      // do que não fazer nada.
      const focoAtual = document.activeElement;
      const orfao = !focoAtual || focoAtual === document.body;
      if (!orfao) return;

      // O elemento pode ter saído do DOM junto com a camada.
      if (!document.contains(anterior)) return;
      anterior.focus();
    };
  }, [aberto, ativo]);
}
