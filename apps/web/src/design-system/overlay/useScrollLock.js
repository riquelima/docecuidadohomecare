/**
 * useScrollLock.js — Bloqueio da rolagem do documento
 * ============================================================================
 * DS v1.0.0 · Fase 8 · ADR-DS-005.
 *
 * NENHUMA CAMADA DE HOJE USA ISTO, e a distinção é importante o bastante para
 * ficar escrita aqui: **um dropdown não bloqueia rolagem.** Rolar com um
 * `Select` aberto é comportamento normal — o painel acompanha a âncora
 * (`useAnchoredPosition`) ou é descartado. Bloquear ali deixaria a página
 * presa por causa de uma lista de opções.
 *
 * Quem vai usar é a camada MODAL (`Dialog`, Fase 9): lá o fundo não deve
 * rolar, porque não deve ser alcançável. A Fase 8 entrega a peça porque o
 * escopo pediu a infraestrutura completa, e porque construí-la agora, com
 * teste, é mais barato do que descobrir na Fase 9 que a compensação de
 * largura da barra de rolagem foi esquecida.
 *
 * Contador, não booleano: duas camadas modais aninhadas fecham em ordem, e a
 * primeira a fechar não pode destravar a rolagem que a segunda ainda precisa.
 */
import { useEffect } from 'react';

let travas = 0;
let estiloAnterior = null;

/** Largura da barra de rolagem — o quanto o conteúdo saltaria ao travar. */
const larguraDaBarra = () => window.innerWidth - document.documentElement.clientWidth;

function travar() {
  travas += 1;
  if (travas > 1) return;

  const corpo = document.body;
  estiloAnterior = {
    overflow: corpo.style.overflow,
    paddingRight: corpo.style.paddingRight,
  };

  const compensacao = larguraDaBarra();
  corpo.style.overflow = 'hidden';
  // Sem a compensação, esconder a barra alarga a área útil e a página inteira
  // salta para a direita no instante em que a camada abre.
  if (compensacao > 0) {
    const atual = parseFloat(window.getComputedStyle(corpo).paddingRight) || 0;
    corpo.style.paddingRight = `${atual + compensacao}px`;
  }
}

function destravar() {
  travas = Math.max(0, travas - 1);
  if (travas > 0 || !estiloAnterior) return;

  document.body.style.overflow = estiloAnterior.overflow;
  document.body.style.paddingRight = estiloAnterior.paddingRight;
  estiloAnterior = null;
}

/**
 * @param {boolean} ativo
 */
export function useScrollLock(ativo) {
  useEffect(() => {
    if (!ativo) return undefined;
    travar();
    return destravar;
  }, [ativo]);
}

/** Quantidade de travas ativas. Só para teste. */
export const _travasAtivas = () => travas;
