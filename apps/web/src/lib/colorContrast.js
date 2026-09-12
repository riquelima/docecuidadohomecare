/**
 * lib/colorContrast.js
 *
 * Sprint 2 — Header + Navegação · UI Polish (2026-07-30, item HDR-04).
 *
 * `getLuminance(hex)` (luminância relativa WCAG) já existia TRIPLICADA —
 * `components/Header.jsx`, `components/Sidebar.jsx`,
 * `components/theme-editor/preview/PreviewHeader.jsx` — cada uma com o
 * comentário "duplicado aqui por isolamento" (justificado nesses 3 casos:
 * são consumidores de runtime/preview que não podem ganhar uma dependência
 * cruzada entre si). Este módulo NÃO substitui nenhuma das 3 cópias — são
 * usos diferentes (cálculo de contraste automático de conteúdo sobre fundo
 * já resolvido) do que HDR-04 precisa (validar se DOIS hex escolhidos
 * livremente pelo admin têm contraste suficiente). Fonte única só para o
 * novo uso, sem tocar nos 3 consumidores existentes (fora de escopo desta
 * sprint — "não alterar Smart Header funcional" e itens não autorizados).
 *
 * Fórmula: WCAG 2.x, mesmo cálculo de luminância relativa + razão de
 * contraste (https://www.w3.org/TR/WCAG21/#dfn-relative-luminance).
 */

/** Luminância relativa WCAG (0–1) de um hex #RRGGBB. Hex inválido → null. */
export function getLuminance(hex) {
  const clean = String(hex || '').replace('#', '');
  if (!/^[0-9A-Fa-f]{6}$/.test(clean)) return null;
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const toLinear = (c) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

/**
 * Razão de contraste WCAG entre 2 cores hex (1:1 a 21:1). `null` quando
 * qualquer um dos 2 hex é inválido/incompleto — chamador decide o que
 * fazer (aqui: não mostrar aviso algum, nunca travar a digitação).
 */
export function getContrastRatio(hexA, hexB) {
  const lumA = getLuminance(hexA);
  const lumB = getLuminance(hexB);
  if (lumA === null || lumB === null) return null;
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return (lighter + 0.05) / (darker + 0.05);
}

/** Limiar "básico" usado pelo aviso de HDR-04 — WCAG AA para texto normal. */
export const CONTRASTE_MINIMO_AA = 4.5;

/**
 * `true` quando o contraste é insuficiente (abaixo do limiar). `false`
 * tanto para "contraste OK" quanto para "não dá pra calcular" (hex
 * inválido/incompleto) — o chamador não deve avisar nesse 2º caso, e
 * `false` já cobre isso sem um 3º estado.
 */
export function isLowContrast(hexA, hexB, minimo = CONTRASTE_MINIMO_AA) {
  const ratio = getContrastRatio(hexA, hexB);
  return ratio !== null && ratio < minimo;
}
