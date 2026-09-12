/**
 * overlayStack.js — Pilha de camadas abertas
 * ============================================================================
 * DS v1.0.0 · Fase 8 · ADR-DS-005.
 *
 * ISTO NÃO É UMA FAMÍLIA. É infraestrutura interna, e a Fase 8 existe para
 * construir só o que a Wave 3 provou faltar — nada além.
 *
 * O que a pilha resolve, e é a única coisa que ela resolve: **quem responde
 * ao `Esc` e ao clique fora quando há mais de uma camada aberta.** Sem ela,
 * um `Esc` fecharia as duas camadas de uma vez, porque as duas escutam o
 * mesmo evento no documento.
 *
 * O que a pilha DELIBERADAMENTE não faz: aritmética de z-index. Camadas do
 * mesmo tipo compartilham a mesma parada (`--ds-z-dropdown`, `--ds-z-modal`…)
 * e **a ordem do DOM decide** — quem abriu depois é anexado depois e pinta
 * por cima. Somar z-index por profundidade seria inventar valores que a
 * Fundação não tem, para resolver um problema que o navegador já resolve.
 *
 * Módulo puro, sem React: a pilha é global por natureza, e prendê-la a um
 * contexto obrigaria toda camada a viver sob um provider.
 */

/** @type {string[]} identificadores, do mais antigo ao mais recente. */
let pilha = [];

/** @type {Set<(pilha: string[]) => void>} */
const ouvintes = new Set();

const notificar = () => {
  const copia = [...pilha];
  ouvintes.forEach((ouvinte) => ouvinte(copia));
};

/**
 * Anuncia que uma camada abriu. Devolve a função que a remove — o mesmo
 * formato de um `useEffect`, para que esquecer de limpar seja difícil.
 *
 * @param {string} id
 * @returns {() => void}
 */
export function registrarCamada(id) {
  if (!pilha.includes(id)) {
    pilha.push(id);
    notificar();
  }
  return () => removerCamada(id);
}

/** @param {string} id */
export function removerCamada(id) {
  const antes = pilha.length;
  pilha = pilha.filter((atual) => atual !== id);
  if (pilha.length !== antes) notificar();
}

/**
 * `true` quando a camada é a mais recente aberta — a única autorizada a
 * consumir `Esc` e clique fora.
 * @param {string} id
 */
export const ehCamadaDoTopo = (id) => pilha.length > 0 && pilha[pilha.length - 1] === id;

/** Quantidade de camadas abertas. Usado pelo bloqueio de rolagem e por teste. */
export const camadasAbertas = () => pilha.length;

/** Cópia da pilha, para inspeção. Nunca a referência viva. */
export const instantaneoDaPilha = () => [...pilha];

/**
 * Observa mudanças na pilha. Devolve a função de cancelamento.
 * @param {(pilha: string[]) => void} ouvinte
 */
export function observarPilha(ouvinte) {
  ouvintes.add(ouvinte);
  return () => ouvintes.delete(ouvinte);
}

/**
 * Zera a pilha. **Só para teste** — em produção, camada que abre é camada que
 * fecha, e um reset global esconderia vazamento em vez de corrigi-lo.
 */
export function _reiniciarPilha() {
  pilha = [];
  notificar();
}
