/**
 * gradientCss.js
 *
 * Builder ÚNICO de CSS de gradiente para o Tema Global 2.0 (Fase 4,
 * 2026-07-25) — usado por GradientFields.jsx e por qualquer seção/preview
 * NOVA de components/theme-editor/. Mesma convenção direção→CSS já usada em
 * 3 lugares hoje (cada um deliberadamente independente, ver decisão abaixo):
 *   - ThemeEditor.jsx (PREVIEW_GRADIENT_CSS, removido nesta fase)
 *   - Sidebar.jsx (buildSidebarNameGradientCss / buildSidebarBgCss / etc.)
 *   - Header.jsx (buildHeaderBgGradientCss)
 *
 * DECISÃO DE ARQUITETURA (Fase 4 — "Tema Global 2.0"): Sidebar.jsx e
 * Header.jsx NÃO foram refatorados para importar este arquivo. Cada um já
 * tem sua própria cópia validada pelas suítes de regressão
 * Sidebar.documentStudio.test.jsx / Sidebar.temaGlobal2.test.jsx (fora do
 * escopo desta fase) — o ganho de eliminar ~10 linhas duplicadas por
 * arquivo não compensa o risco de tocar componentes de tela real já
 * validados, fora do horário de revisão do cliente. Este módulo é a fonte
 * ÚNICA para todo código NOVO desta fase (ColorField/GradientFields/seções/
 * futuro preview da Fase 5) — o objetivo de "não duplicar mais" é cumprido
 * prospectivamente, sem regressão retroativa.
 */
// `mid` (Tema Institucional Padrão, 2026-07-25) — parâmetro OPCIONAL, 4º
// argumento para preservar todo call site existente (3 args) intacto. Quando
// preenchido, insere uma 3ª parada FIXA em 55% (mesmo contrato/posição fixa
// de buildHeaderBgGradientCss em Header.jsx — ver comentário lá e em
// `headerBgGradientMid` em configurationEngine.js). Hoje só o gradiente do
// Header do Sistema usa 3 paradas; os demais ~6 usos deste builder
// continuam passando só 3 args (`mid` fica `undefined`, comportamento de
// 2 pontos inalterado).
export function buildGradientCss(direction, from, to, mid) {
  if (!from || !to) return undefined;
  const stops = mid ? `${from} 0%, ${mid} 55%, ${to} 100%` : `${from}, ${to}`;
  switch (direction) {
    case 'vertical': return `linear-gradient(to bottom, ${stops})`;
    case 'diagonal': return `linear-gradient(135deg, ${stops})`;
    case 'radial':   return `radial-gradient(circle at left, ${stops})`;
    case 'angular':  return `conic-gradient(from 0deg, ${stops})`;
    case 'horizontal':
    default:          return `linear-gradient(to right, ${stops})`;
  }
}
