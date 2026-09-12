/**
 * components/theme-editor/index.js
 *
 * Barrel do Tema Global 2.0 (Fase 4, 2026-07-25) — substitui
 * components/ThemeEditor.jsx (removido). Mesmo caminho de import
 * (`@/components/theme-editor`) e mesmo contrato de exports (default +
 * SectionCard/OptionButton nomeados) já usado por ConfiguracoesPage.jsx,
 * inclusive pelo bloco "Ordem do Menu" (fora do domínio de `theme`, que só
 * reaproveitava o mesmo padrão visual).
 */
export { default } from './ThemeEditorShell';
export { default as SectionCard } from './shared/SectionCard';
export { default as OptionButton } from './shared/OptionButton';
