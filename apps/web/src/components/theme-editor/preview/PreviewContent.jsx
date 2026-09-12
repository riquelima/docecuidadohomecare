import React from 'react';

/**
 * PreviewContent.jsx
 *
 * Fase 5 — Expansão do SystemThemePreview (Tema Global 2.0, 2026-07-25).
 * NOVO nesta fase — não existia no preview antes: um card de exemplo (com
 * cabeçalho/rodapé próprios), 4 botões (uma amostra por variante Primary/
 * Secondary/Ghost/Outline), um input, uma mini-tabela (2-3 linhas, com uma
 * "selecionada" simulada) e os badges semânticos (Primário + Sucesso/
 * Alerta/Info/Erro) — necessário para qualquer campo novo de Botões/Cards/
 * Inputs/Tabelas/Badges ser visível sem sair da tela de configuração.
 *
 * ISOLAMENTO (garantia herdada de SystemThemePreview.jsx — ver aquele
 * arquivo para o comentário completo): este componente NUNCA escreve em
 * `document.documentElement`, em CSS custom properties globais, nem em
 * `localStorage`. Todo o visual vem de ESTILOS INLINE calculados aqui a
 * partir da prop `theme` recebida — em especial, NÃO usa `var(--button-*)`/
 * `var(--card-*)`/`var(--input-*)`/`var(--table-*)` (as CSS custom
 * properties reais que components/ui/button.jsx, card.jsx, input.jsx e
 * table.jsx leem — Fase 2 do Tema Global 2.0), porque essas variáveis vivem
 * em `:root` e refletiriam o tema JÁ SALVO do sistema, não o rascunho ainda
 * não salvo que este preview precisa mostrar.
 *
 * Espelha os campos editados em CardsSection/ButtonsSection/InputsSection/
 * TablesSection/BadgesSection (components/theme-editor/sections/).
 */

// Mesmos valores default de --success/--warning/--info/--destructive
// (tema claro) hardcoded em index.css — fallback quando o admin ainda não
// personalizou nenhum semantic{Nome}Color/Text (campo vazio = "padrão do
// sistema"). Formato HSL "H S% L%", mesmo padrão de secondary/accent.
const SEMANTIC_FALLBACK = {
  Success: { bg: '142 76% 36%', text: '0 0% 100%',  label: 'Sucesso' },
  Warning: { bg: '38 92% 50%',  text: '222 47% 11%', label: 'Alerta' },
  Info:    { bg: '217 91% 60%', text: '0 0% 100%',  label: 'Info' },
  Error:   { bg: '0 84% 60%',   text: '0 0% 100%',  label: 'Erro' },
};
const CARD_SHADOW_MAP = { none: 'none', subtle: '0 1px 4px rgba(0,0,0,0.07)', medium: '0 4px 16px rgba(0,0,0,0.10)' };

// 4 variantes de botão cobertas por BRANDING_THEME_FIELDS (ButtonsSection.jsx)
// — fallback reproduz o visual atual das mesmas variantes em button.jsx.
const BUTTON_VARIANTS = [
  { id: 'Primary',   label: 'Primary' },
  { id: 'Secondary', label: 'Secondary' },
  { id: 'Ghost',     label: 'Ghost' },
  { id: 'Outline',   label: 'Outline' },
];
const BUTTON_FALLBACK = (t) => ({
  Primary:   { bg: `hsl(${t.primary})`, text: '#FFFFFF', border: 'transparent' },
  Secondary: { bg: `hsl(${t.secondary || t.primary})`, text: '#FFFFFF', border: 'transparent' },
  Ghost:     { bg: 'transparent', text: t.textColor || '#0F172A', border: 'transparent' },
  Outline:   { bg: 'transparent', text: t.textColor || '#0F172A', border: t.borderColor || '#CBD5E1' },
});

const TABLE_ROWS = [
  { id: 'row-1', label: 'Linha 1' },
  { id: 'row-2', label: 'Linha 2 (selecionada)', selected: true },
  { id: 'row-3', label: 'Linha 3' },
];

export default function PreviewContent({ theme }) {
  const t = theme;
  const radiusGlobal  = t.radius || '0.375rem';
  const radiusButtons = t.radiusButtons || radiusGlobal;
  const radiusCards   = t.radiusCards   || radiusGlobal;
  const radiusInputs  = t.radiusInputs  || radiusGlobal;

  const cardShadow = CARD_SHADOW_MAP[t.cardShadow] ?? CARD_SHADOW_MAP.subtle;
  const buttonFallback = BUTTON_FALLBACK(t);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <p style={{ fontSize: 9, fontWeight: 600, color: t.textColor || '#0F172A' }}>Título da Página</p>
      <p style={{ fontSize: 7, color: t.mutedColor || '#64748B', marginTop: -6 }}>Texto secundário de exemplo</p>

      {/* Card de exemplo — fundo/cabeçalho/rodapé próprios */}
      <div
        data-testid="preview-card"
        style={{
          borderRadius: radiusCards, boxShadow: cardShadow,
          border: `1px solid ${t.borderColor || 'rgba(0,0,0,0.08)'}`,
          background: t.cardBg || '#FFFFFF', overflow: 'hidden',
        }}
      >
        <div
          data-testid="preview-card-header"
          style={{ padding: '5px 8px', fontSize: 7, fontWeight: 600, color: t.textColor || '#0F172A', background: t.cardHeaderBg || 'transparent' }}
        >
          Cabeçalho do Card
        </div>
        <div style={{ padding: '6px 8px', fontSize: 7, color: t.textColor || '#0F172A' }}>
          Conteúdo de exemplo.
        </div>
        <div
          data-testid="preview-card-footer"
          style={{ padding: '5px 8px', fontSize: 6, color: t.mutedColor || '#64748B', background: t.cardFooterBg || 'transparent' }}
        >
          Rodapé do card
        </div>
      </div>

      {/* Botões — 4 variantes (Primary/Secondary/Ghost/Outline) */}
      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
        {BUTTON_VARIANTS.map(v => {
          const fb = buttonFallback[v.id];
          const bg     = t[`btn${v.id}Bg`]     || fb.bg;
          const text   = t[`btn${v.id}Text`]   || fb.text;
          const border = t[`btn${v.id}Border`] || fb.border;
          return (
            <span
              key={v.id}
              data-testid={`preview-btn-${v.id.toLowerCase()}`}
              style={{
                fontSize: 7, fontWeight: 600, padding: '3px 8px', borderRadius: radiusButtons,
                background: bg, color: text, border: `1px solid ${border}`,
              }}
            >
              {v.label}
            </span>
          );
        })}
      </div>

      {/* Input de exemplo */}
      <div
        data-testid="preview-input"
        style={{
          fontSize: 7, padding: '4px 6px', borderRadius: radiusInputs,
          border: `1px solid ${t.inputFocusBorderColor || t.borderColor || '#CBD5E1'}`,
          background: t.inputBg || '#FFFFFF', color: t.inputPlaceholderColor || '#94A3B8',
        }}
      >
        Placeholder de exemplo
      </div>

      {/* Mini-tabela — 3 linhas, uma "selecionada" simulada */}
      <div data-testid="preview-table" style={{ borderRadius: 4, overflow: 'hidden', border: `1px solid ${t.borderColor || 'rgba(0,0,0,0.08)'}` }}>
        <div
          data-testid="preview-table-header"
          style={{ display: 'flex', fontSize: 6, fontWeight: 600, padding: '3px 6px', background: t.tableHeaderBg || 'transparent', color: t.tableHeaderText || (t.mutedColor || '#64748B') }}
        >
          <span style={{ flex: 1 }}>Nome</span>
          <span style={{ width: 32 }}>Status</span>
        </div>
        {TABLE_ROWS.map(row => (
          <div
            key={row.id}
            data-testid={row.selected ? 'preview-table-row-selected' : 'preview-table-row'}
            style={{
              display: 'flex', fontSize: 6, padding: '3px 6px',
              background: row.selected ? (t.tableRowSelectedBg || 'rgba(0,0,0,0.04)') : (t.tableRowBg || 'transparent'),
              color: t.tableRowText || (t.textColor || '#0F172A'),
              borderTop: `1px solid ${t.borderColor || 'rgba(0,0,0,0.05)'}`,
            }}
          >
            <span style={{ flex: 1 }} className="truncate">{row.label}</span>
            <span style={{ width: 32 }}>OK</span>
          </div>
        ))}
      </div>

      {/* Badges — só as 5 variantes semânticas do <Badge> (Primário + as 4
          semânticas abaixo); Primário reaproveita `primary` (Branding),
          não tem campo próprio (decisão do cliente, ver BadgesSection.jsx). */}
      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
        <span
          data-testid="preview-badge-primary"
          style={{ fontSize: 6, fontWeight: 600, padding: '2px 6px', borderRadius: 4, background: `hsl(${t.primary})`, color: '#FFFFFF' }}
        >
          Primário
        </span>
        {Object.entries(SEMANTIC_FALLBACK).map(([id, fb]) => {
          const bg   = t[`semantic${id}Color`] || fb.bg;
          const text = t[`semantic${id}Text`]  || fb.text;
          return (
            <span
              key={id}
              data-testid={`preview-badge-${id.toLowerCase()}`}
              style={{ fontSize: 6, fontWeight: 600, padding: '2px 6px', borderRadius: 4, background: `hsl(${bg})`, color: `hsl(${text})` }}
            >
              {fb.label}
            </span>
          );
        })}
      </div>
    </div>
  );
}
