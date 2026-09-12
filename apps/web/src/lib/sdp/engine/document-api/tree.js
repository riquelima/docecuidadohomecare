/**
 * SDP · Árvore semântica — serialização canônica e imutabilidade
 * Cláusulas: SC-ARQ-03/ADR-011 (árvore é a fonte da verdade; CT-07),
 * determinismo (08 §1 — base da suíte-sentinela).
 *
 * A serialização é CANÔNICA: chaves ordenadas lexicograficamente em todos os
 * níveis → a mesma árvore produz sempre o mesmo texto, independentemente da
 * ordem de inserção das propriedades (pré-requisito de comparação/snapshot).
 */
import { validarArvoreOuFalhar } from '../validation/index.js';

/** Congela profundamente (árvore imutável pós-build — 04 §2). */
export function congelarProfundo(valor) {
  if (valor && typeof valor === 'object' && !Object.isFrozen(valor)) {
    Object.freeze(valor);
    for (const v of Object.values(valor)) congelarProfundo(v);
  }
  return valor;
}

function ordenarChaves(valor) {
  if (Array.isArray(valor)) return valor.map(ordenarChaves);
  if (valor && typeof valor === 'object') {
    const ordenado = {};
    for (const k of Object.keys(valor).sort()) ordenado[k] = ordenarChaves(valor[k]);
    return ordenado;
  }
  return valor;
}

/** Árvore → texto canônico (JSON, chaves ordenadas, indentação estável). */
export function serializarArvore(arvore) {
  return JSON.stringify(ordenarChaves(arvore), null, 2);
}

/** Texto → árvore VALIDADA (fail-closed: texto inválido ou árvore inválida lançam). */
export function desserializarArvore(texto) {
  const arvore = JSON.parse(texto);
  validarArvoreOuFalhar(arvore);
  return congelarProfundo(arvore);
}
