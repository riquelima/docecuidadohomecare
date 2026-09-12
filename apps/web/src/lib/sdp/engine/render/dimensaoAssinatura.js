/**
 * SDP · Render Engine — dimensionamento da imagem de assinatura (mm).
 *
 * SDP-PO-012 (rodada de acabamento visual — correção 3 do PO): "a assinatura
 * da Fernanda está muito pequena no DOCX e não possui o mesmo peso visual do
 * PDF". Até esta correção, `renderers/html.js` e `renderers/docx.js` tinham
 * CADA UM a sua PRÓPRIA cópia da mesma fórmula (`proporcao < 2 ? 15 : 11`) —
 * hoje idênticas, mas duas cópias independentes são exatamente o tipo de
 * duplicação que diverge silenciosamente numa correção futura (uma porta é
 * editada, a outra não) — causa raiz plausível da assimetria relatada. Esta
 * função é a ÚNICA fonte da regra; as duas portas a importam — impossível
 * divergirem de novo.
 *
 * Também AUMENTA a presença da rubrica "quadrada/alta" (proporção < 2, caso
 * da assinatura da Fernanda: 964×722 ≈ 1.335) — a inspeção dos ativos-fonte
 * (SHA-256 confirmados, ver migration 188) mostra que a tinta já ocupa ~95%
 * da tela (sem margem transparente relevante para recortar); o ganho de
 * "peso visual" pedido vem de altura-alvo maior, não de corte de margem.
 * Ajuste proporcional nos dois ramos para preservar o equilíbrio entre
 * assinantes (William, proporção larga, ganha o mesmo incremento relativo).
 *
 * @param {number} proporcao — largura/altura da imagem-fonte.
 * @returns {{ alturaMm: number, larguraMm: number }}
 */
export function dimensaoAssinaturaMm(proporcao) {
  const p = Number.isFinite(proporcao) && proporcao > 0 ? proporcao : 3;
  const alturaMm = p < 2 ? 19 : 14;
  return { alturaMm, larguraMm: Math.round(alturaMm * p * 100) / 100 };
}

/** Fator de conversão milímetro → pixel a 96dpi — unidade nativa de `docx` (ImageRun.transformation). */
export const MM_PARA_PX_96DPI = 3.7795;
