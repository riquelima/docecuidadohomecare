/**
 * optionSets.js
 *
 * Constantes de opções (paletas, presets, listas de radio/OptionButton) do
 * Tema Global 2.0 — fonte única, usada pelas seções de
 * components/theme-editor/sections/. Migradas verbatim de ThemeEditor.jsx
 * (Fase 4, "Reorganização Completa da Configuração Visual", 2026-07-25) +
 * novas listas para os campos inéditos desta fase (BG_MODE_*, LOGO_*,
 * SHADOW_ELEMENT_OPTIONS, TRANSITION_SPEED_OPTIONS, SIDEBAR_MENU_STATES,
 * BUTTON_VARIANTS/PROPS). Não duplicar estes valores em nenhum outro arquivo.
 */

export const COLOR_PALETTE = [
  { hex: '#0F766E', label: 'Verde Salutis' },
  { hex: '#1D4ED8', label: 'Azul' },
  { hex: '#7C3AED', label: 'Violeta' },
  { hex: '#DB2777', label: 'Rosa' },
];

export const HEADER_PRESETS = [
  { hex: '#0F766E', label: 'Verde Salutis' },
  { hex: '#1D4ED8', label: 'Azul Corporativo' },
  { hex: '#1E293B', label: 'Grafite Escuro' },
  { hex: '#FFFFFF', label: 'Branco' },
];

export const BG_PRESETS = [
  { hex: '#FFFFFF', label: 'Branco' },
  { hex: '#F8FAFC', label: 'Gelo' },
  { hex: '#F1F5F9', label: 'Cinza' },
  { hex: '#F0FDF4', label: 'Verde' },
  { hex: '#EFF6FF', label: 'Azul' },
  { hex: '#FDF4FF', label: 'Lilás' },
];

// Radius do sistema (radiusGlobal, em Avançado) — sempre tem um valor, nunca
// "sem override" (mesmas 5 opções do ThemeEditor.jsx original).
export const RADIUS_OPTIONS = [
  { id: 'none', label: 'Sem',      value: '0rem' },
  { id: 'sm',   label: 'Pequeno',  value: '0.375rem' },
  { id: 'md',   label: 'Médio',    value: '0.75rem' },
  { id: 'lg',   label: 'Grande',   value: '1rem' },
  { id: 'full', label: 'Total',    value: '1.5rem' },
];
// Radius POR ELEMENTO (radiusButtons/radiusCards/radiusInputs) — aceitam
// "Padrão" (value='') = segue --radius/--button-radius/--card-radius global.
export const RADIUS_OPTIONS_INHERIT = [
  { id: 'inherit', label: 'Padrão', value: '' },
  ...RADIUS_OPTIONS,
];

export const FONT_OPTIONS = [
  { id: 'inter',   label: 'Inter',             style: { fontFamily: 'Inter, sans-serif' } },
  { id: 'jakarta', label: 'Plus Jakarta Sans',  style: { fontFamily: 'Plus Jakarta Sans, sans-serif' } },
  { id: 'system',  label: 'Sistema (padrão)',   style: { fontFamily: 'system-ui, sans-serif' } },
];

export const CARD_SHADOW_OPTIONS = [
  { id: 'none',   label: 'Sem Sombra', shadow: 'none' },
  { id: 'subtle', label: 'Sutil',       shadow: '0 1px 4px rgba(0,0,0,0.07)' },
  { id: 'medium', label: 'Média',       shadow: '0 4px 16px rgba(0,0,0,0.10)' },
];

export const SIDEBAR_NAME_FONT_OPTIONS = [
  { id: 'inherit', label: 'Institucional (padrão)' },
  { id: 'inter',   label: 'Inter' },
  { id: 'jakarta', label: 'Plus Jakarta Sans' },
  { id: 'system',  label: 'Sistema' },
  { id: 'roboto',  label: 'Roboto' },
  { id: 'poppins', label: 'Poppins' },
];
export const SIDEBAR_NAME_WEIGHT_OPTIONS = [
  { id: '500', label: 'Normal' },
  { id: '600', label: 'Semi-negrito' },
  { id: '700', label: 'Negrito' },
  { id: '800', label: 'Extra-negrito' },
];
export const SIDEBAR_NAME_SIZE_OPTIONS = [
  { id: 'sm', label: 'Pequeno' },
  { id: 'md', label: 'Médio' },
  { id: 'lg', label: 'Grande' },
  { id: 'xl', label: 'Extra' },
];
export const SIDEBAR_NAME_SPACING_OPTIONS = [
  { id: 'tight',  label: 'Compacto' },
  { id: 'normal', label: 'Normal' },
  { id: 'wide',   label: 'Espaçado' },
  { id: 'wider',  label: 'Mais espaçado' },
];
export const SIDEBAR_NAME_LINE_HEIGHT_OPTIONS = [
  { id: 'tight',   label: 'Compacta' },
  { id: 'normal',  label: 'Normal' },
  { id: 'relaxed', label: 'Relaxada' },
];
export const SIDEBAR_NAME_TRANSFORM_OPTIONS = [
  { id: 'none',       label: 'Normal' },
  { id: 'uppercase',  label: 'MAIÚSCULAS' },
  { id: 'lowercase',  label: 'minúsculas' },
  { id: 'capitalize', label: 'Capitalizado' },
];
export const SIDEBAR_NAME_ALIGN_OPTIONS = [
  { id: 'left',   label: 'Esquerda' },
  { id: 'center', label: 'Centro' },
];
export const SIDEBAR_NAME_COLOR_MODE_OPTIONS = [
  { id: 'solid',    label: 'Cor sólida' },
  { id: 'gradient', label: 'Gradiente' },
];

export const GRADIENT_DIRECTION_OPTIONS = [
  { id: 'horizontal', label: 'Horizontal' },
  { id: 'vertical',   label: 'Vertical' },
  { id: 'diagonal',   label: 'Diagonal' },
  { id: 'radial',     label: 'Radial' },
  { id: 'angular',    label: 'Angular' },
];

// Tema Global 2.0 (novos) — modo de fundo com 2 estados (Sidebar Fundo,
// Header do Sistema: sempre têm uma cor sólida de base, nunca "sem fundo").
export const BG_MODE_OPTIONS = [
  { id: 'solid',    label: 'Cor sólida' },
  { id: 'gradient', label: 'Gradiente' },
];
// Modo de fundo com 3 estados, incluindo "Padrão"/inherit (Sidebar Cabeçalho
// e Rodapé — blocos que hoje não têm fundo próprio, "Padrão" preserva isso).
export const BG_MODE_INHERIT_OPTIONS = [
  { id: 'inherit',  label: 'Padrão' },
  { id: 'solid',    label: 'Cor sólida' },
  { id: 'gradient', label: 'Gradiente' },
];

export const LOGO_SIZE_OPTIONS = [
  { id: 'sm', label: 'Pequena' },
  { id: 'md', label: 'Média' },
  { id: 'lg', label: 'Grande' },
];
export const LOGO_MARGIN_OPTIONS = [
  { id: 'none', label: 'Nenhuma' },
  { id: 'sm',   label: 'Pequena' },
  { id: 'md',   label: 'Média' },
  { id: 'lg',   label: 'Grande' },
];

export const SHADOW_ELEMENT_OPTIONS = [
  { id: '',     label: 'Padrão' },
  { id: 'none', label: 'Sem sombra' },
  { id: 'sm',   label: 'Pequena' },
  { id: 'md',   label: 'Média' },
  { id: 'lg',   label: 'Grande' },
];

export const TRANSITION_SPEED_OPTIONS = [
  { id: '',       label: 'Padrão' },
  { id: 'none',   label: 'Nenhuma (instantâneo)' },
  { id: 'normal', label: 'Normal' },
  { id: 'smooth', label: 'Suave' },
];

// "Paleta": um clique define Primária + Secundária + Destaque de uma vez.
export const PALETTES = [
  { id: 'teal',    label: 'Verde Salutis', primary: '175 77% 26%', secondary: '175 77% 26%', accent: '138 76% 97%' },
  { id: 'blue',    label: 'Azul',          primary: '224 76% 48%', secondary: '224 76% 48%', accent: '214 100% 97%' },
  { id: 'violet',  label: 'Violeta',       primary: '262 83% 58%', secondary: '262 83% 58%', accent: '289 100% 98%' },
  { id: 'rose',    label: 'Rosa',          primary: '333 71% 51%', secondary: '333 71% 51%', accent: '289 100% 98%' },
];

// Sidebar — Menu: grade 4 estados × 3 propriedades (Bg/Text/Icon).
// Mapeamento documentado (Fase 4, sem correspondência óbvia pré-existente):
// "Ativo" = NavLink do item exato da rota atual (isActive); "Selecionado" =
// GroupHeader do grupo que contém a rota atual mas está fechado (hasActive).
export const SIDEBAR_MENU_STATES = [
  { id: 'Normal',   label: 'Normal' },
  { id: 'Hover',    label: 'Hover' },
  { id: 'Active',   label: 'Ativo (item da rota atual)' },
  { id: 'Selected', label: 'Selecionado (grupo fechado com a rota atual)' },
];

// Botões — grade 4 variantes × 6 propriedades.
export const BUTTON_VARIANTS = [
  { id: 'Primary',   label: 'Primary (padrão)' },
  { id: 'Secondary', label: 'Secondary' },
  { id: 'Ghost',     label: 'Ghost' },
  { id: 'Outline',   label: 'Outline' },
];
export const BUTTON_PROPS = [
  { id: 'Bg',       label: 'Fundo' },
  { id: 'Text',     label: 'Texto' },
  { id: 'Hover',    label: 'Hover' },
  { id: 'Active',   label: 'Ativo' },
  { id: 'Disabled', label: 'Desabilitado' },
  { id: 'Border',   label: 'Borda' },
];
