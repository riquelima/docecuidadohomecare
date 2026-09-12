/**
 * components.js — Espelho JS da camada 3 (tokens de componente)
 * ============================================================================
 * DS v1.0.0 · ADR-DS-001 · D23.
 *
 * Espelha `components.css` exatamente, na mesma ordem. Divergência quebra o
 * build (`components.parity.test.js`), pelo mesmo motivo do espelho da
 * camada 1/2: não há caminho suportado para importar valor de CSS em JS no
 * Vite sem plugin novo.
 *
 * Componente NÃO importa daqui — componente consome a classe Tailwind `ds-*`
 * ou `var(--ds-*)`. Este módulo existe para consumidores em JavaScript puro
 * e para os contratos automatizados.
 */

/** Camada 3 — todos os tokens do bloco `:root` de components.css. */
export const DS_COMPONENT_TOKENS = Object.freeze({
  // 0 · Superfície (lacuna da fundação registrada em D29 · item 1)
  '--ds-surface-default': '#ffffff',

  // 1 · Botão — geometria e foco
  '--ds-button-radius': 'var(--ds-radius-sm)',
  '--ds-button-spinner-size': '12px',
  '--ds-button-ring': 'var(--ds-color-teal-700)',
  '--ds-button-ring-on-navy': 'var(--ds-color-teal-300)',
  '--ds-button-disabled-text': 'var(--ds-text-color-disabled)',

  // 2 · Botão — primary
  '--ds-button-primary-bg': 'var(--ds-color-teal-700)',
  '--ds-button-primary-text': 'var(--ds-text-color-inverse)',
  '--ds-button-primary-border': 'transparent',
  '--ds-button-primary-hover': 'var(--ds-color-teal-800)',
  '--ds-button-primary-active': 'var(--ds-color-teal-900)',
  '--ds-button-primary-disabled': 'var(--ds-color-neutral-100)',

  // 3 · Botão — secondary
  '--ds-button-secondary-bg': 'var(--ds-surface-default)',
  '--ds-button-secondary-text': 'var(--ds-text-color-secondary)',
  '--ds-button-secondary-border': 'var(--ds-border-control)',
  '--ds-button-secondary-hover': 'var(--ds-color-neutral-50)',
  '--ds-button-secondary-active': 'var(--ds-color-neutral-100)',
  '--ds-button-secondary-disabled': 'var(--ds-color-neutral-100)',

  // 4 · Botão — outline
  '--ds-button-outline-bg': 'transparent',
  '--ds-button-outline-text': 'var(--ds-color-teal-700)',
  '--ds-button-outline-border': 'var(--ds-color-teal-700)',
  '--ds-button-outline-hover': 'var(--ds-color-teal-50)',
  '--ds-button-outline-active': 'var(--ds-color-teal-100)',
  '--ds-button-outline-disabled': 'var(--ds-color-neutral-100)',

  // 5 · Botão — ghost
  '--ds-button-ghost-bg': 'transparent',
  '--ds-button-ghost-text': 'var(--ds-color-teal-700)',
  '--ds-button-ghost-border': 'transparent',
  '--ds-button-ghost-hover': 'var(--ds-color-teal-50)',
  '--ds-button-ghost-active': 'var(--ds-color-teal-100)',
  '--ds-button-ghost-disabled': 'var(--ds-color-neutral-100)',

  // 6 · Botão — danger
  '--ds-button-danger-bg': 'var(--ds-action-danger)',
  '--ds-button-danger-text': 'var(--ds-text-color-inverse)',
  '--ds-button-danger-border': 'transparent',
  '--ds-button-danger-hover': 'var(--ds-action-danger-hover)',
  '--ds-button-danger-active': 'var(--ds-action-danger-hover)',
  '--ds-button-danger-disabled': 'var(--ds-color-neutral-100)',

  // 7b · Campo — geometria e tipografia de apoio
  '--ds-field-height': 'var(--ds-size-control)',
  '--ds-field-height-sm': 'var(--ds-size-control-compact)',
  '--ds-field-height-touch': 'var(--ds-size-control-touch)',
  '--ds-field-radius': 'var(--ds-radius-sm)',
  '--ds-field-padding-x': 'var(--ds-space-3)',
  '--ds-field-gap': 'var(--ds-space-2)',
  '--ds-field-stack-gap': 'var(--ds-space-1)',
  '--ds-field-spinner-size': '12px',

  // 7c · Campo — cores comuns
  '--ds-field-text': 'var(--ds-text-color-secondary)',
  '--ds-field-placeholder': 'var(--ds-text-color-disabled)',
  '--ds-field-label': 'var(--ds-text-color-muted)',
  '--ds-field-hint': 'var(--ds-text-color-muted)',
  '--ds-field-prefix': 'var(--ds-text-color-muted)',
  '--ds-field-required': 'var(--ds-action-danger)',

  // 7d · Campo — variantes (default congelada; demais são D31 · item 2)
  '--ds-field-default-bg': 'var(--ds-surface-default)',
  '--ds-field-default-border': 'var(--ds-border-control)',
  '--ds-field-filled-bg': 'var(--ds-color-neutral-50)',
  '--ds-field-filled-border': 'transparent',
  '--ds-field-outline-bg': 'transparent',
  '--ds-field-outline-border': 'var(--ds-border-control)',
  '--ds-field-ghost-bg': 'transparent',
  '--ds-field-ghost-border': 'transparent',

  // 7e · Campo — estados especificados na Fundação (Cap. 4)
  '--ds-field-focus-border': 'var(--ds-color-teal-700)',
  '--ds-field-focus-ring': 'var(--ds-color-teal-100)',
  '--ds-field-error-border': 'var(--ds-action-danger)',
  '--ds-field-error-text': 'var(--ds-semantic-critical-fg)',
  '--ds-field-readonly-bg': 'var(--ds-color-neutral-50)',
  '--ds-field-readonly-border': 'var(--ds-border-hairline)',
  '--ds-field-readonly-text': 'var(--ds-text-color-muted)',
  '--ds-field-disabled-bg': 'var(--ds-color-neutral-100)',
  '--ds-field-disabled-border': 'var(--ds-border-hairline)',
  '--ds-field-disabled-text': 'var(--ds-text-color-disabled)',
  '--ds-field-loading-border': 'var(--ds-border-control)',

  // 7f · Campo — estados fora da Fundação (D31 · item 3)
  '--ds-field-hover-border': 'var(--ds-color-neutral-400)',
  '--ds-field-success-border': 'var(--ds-semantic-positive-fg)',
  '--ds-field-success-text': 'var(--ds-semantic-positive-fg)',
  '--ds-field-warning-border': 'var(--ds-signal-attention)',
  '--ds-field-warning-text': 'var(--ds-semantic-attention-fg)',

  // 7f2 · Select — painel de opções (Cap. 4 · Fase 7 · ADR-DS-004).
  // O controle NÃO tem tokens próprios: lê `--ds-field-*`. Só o painel é novo.
  '--ds-select-panel-bg': 'var(--ds-surface-default)',
  '--ds-select-panel-border': 'var(--ds-border-surface)',
  '--ds-select-panel-radius': 'var(--ds-radius-sm)',
  '--ds-select-panel-shadow': 'var(--ds-shadow-overlay)',
  '--ds-select-panel-z': 'var(--ds-z-dropdown)',
  '--ds-select-panel-padding-y': 'var(--ds-space-1)',
  '--ds-select-panel-max-height': '256px',
  '--ds-select-option-height': 'var(--ds-size-row)',
  '--ds-select-option-padding-x': 'var(--ds-field-padding-x)',
  '--ds-select-option-text': 'var(--ds-field-text)',
  '--ds-select-option-description': 'var(--ds-text-color-muted)',
  '--ds-select-option-disabled-text': 'var(--ds-text-color-disabled)',
  '--ds-select-option-hover-bg': 'var(--ds-color-neutral-50)',
  '--ds-select-option-active-bg': 'var(--ds-color-neutral-100)',
  '--ds-select-option-selected-bg': 'var(--ds-color-teal-50)',
  '--ds-select-option-selected-text': 'var(--ds-color-teal-800)',
  '--ds-select-group-label': 'var(--ds-text-color-muted)',
  '--ds-select-empty-text': 'var(--ds-text-color-muted)',

  // 7f3 · Dialog — camada modal (Cap. 8 · Fase 9 · ADR-DS-006).
  // As cinco larguras são as do `BaseModal.SIZE_MAP` já em produção.
  '--ds-dialog-bg': 'var(--ds-surface-default)',
  '--ds-dialog-border': 'var(--ds-border-surface)',
  '--ds-dialog-radius': 'var(--ds-radius-md)',
  '--ds-dialog-shadow': 'var(--ds-shadow-overlay)',
  '--ds-dialog-z': 'var(--ds-z-modal)',
  '--ds-dialog-inset': 'var(--ds-space-6)',
  '--ds-dialog-header-border': 'var(--ds-border-hairline)',
  '--ds-dialog-footer-border': 'var(--ds-border-hairline)',
  '--ds-dialog-title': 'var(--ds-text-color-primary)',
  '--ds-dialog-description': 'var(--ds-text-color-muted)',
  '--ds-dialog-backdrop-bg': 'var(--ds-color-navy-900)',
  '--ds-dialog-backdrop-opacity': 'var(--ds-opacity-overlay)',
  '--ds-dialog-width-sm': '440px',
  '--ds-dialog-width-md': '600px',
  '--ds-dialog-width-lg': '720px',
  '--ds-dialog-width-xl': '900px',
  '--ds-dialog-width-2xl': '1100px',
  '--ds-dialog-max-height': '90vh',

  // 7g · Badge — caixa de estado (Cap. 7)
  '--ds-badge-height': 'var(--ds-size-badge)',
  '--ds-badge-radius': 'var(--ds-radius-xs)',
  '--ds-badge-padding-x': '7px',
  '--ds-badge-padding-y': '2px',
  '--ds-badge-positive-bg': 'var(--ds-semantic-positive-bg)',
  '--ds-badge-positive-fg': 'var(--ds-semantic-positive-fg)',
  '--ds-badge-attention-bg': 'var(--ds-semantic-attention-bg)',
  '--ds-badge-attention-fg': 'var(--ds-semantic-attention-fg)',
  '--ds-badge-critical-bg': 'var(--ds-semantic-critical-bg)',
  '--ds-badge-critical-fg': 'var(--ds-semantic-critical-fg)',
  '--ds-badge-info-bg': 'var(--ds-semantic-info-bg)',
  '--ds-badge-info-fg': 'var(--ds-semantic-info-fg)',
  '--ds-badge-neutral-bg': 'var(--ds-semantic-neutral-bg)',
  '--ds-badge-neutral-fg': 'var(--ds-semantic-neutral-fg)',
  '--ds-badge-icon-size': 'var(--ds-text-micro-size)',

  // 7g2 · Tag — rótulo de categoria (DS-006 · ADR-DS-003 · E-03)
  '--ds-tag-height': 'var(--ds-size-badge)',
  '--ds-tag-radius': 'var(--ds-radius-sm)',
  '--ds-tag-padding-x': 'var(--ds-space-2)',
  '--ds-tag-1-bg': 'var(--ds-categorical-1-bg)',
  '--ds-tag-1-fg': 'var(--ds-categorical-1-fg)',
  '--ds-tag-2-bg': 'var(--ds-categorical-2-bg)',
  '--ds-tag-2-fg': 'var(--ds-categorical-2-fg)',
  '--ds-tag-3-bg': 'var(--ds-categorical-3-bg)',
  '--ds-tag-3-fg': 'var(--ds-categorical-3-fg)',
  '--ds-tag-4-bg': 'var(--ds-categorical-4-bg)',
  '--ds-tag-4-fg': 'var(--ds-categorical-4-fg)',
  '--ds-tag-5-bg': 'var(--ds-categorical-5-bg)',
  '--ds-tag-5-fg': 'var(--ds-categorical-5-fg)',
  '--ds-tag-6-bg': 'var(--ds-categorical-6-bg)',
  '--ds-tag-6-fg': 'var(--ds-categorical-6-fg)',
  '--ds-tag-7-bg': 'var(--ds-categorical-7-bg)',
  '--ds-tag-7-fg': 'var(--ds-categorical-7-fg)',
  '--ds-tag-8-bg': 'var(--ds-categorical-8-bg)',
  '--ds-tag-8-fg': 'var(--ds-categorical-8-fg)',

  // 7h · Chip — filtro aplicado (D32 · item 2)
  '--ds-chip-height': 'var(--ds-size-chip)',
  '--ds-chip-radius': 'var(--ds-radius-sm)',
  '--ds-chip-padding-x': 'var(--ds-space-2)',
  '--ds-chip-bg': 'var(--ds-color-neutral-100)',
  '--ds-chip-text': 'var(--ds-text-color-secondary)',
  '--ds-chip-border': 'var(--ds-border-surface)',
  '--ds-chip-remove-hover-bg': 'var(--ds-color-neutral-200)',

  // 7i · Counter — contagem em navegação (D32 · item 3)
  '--ds-counter-radius': 'var(--ds-radius-full)',
  '--ds-counter-padding-x': 'var(--ds-space-2)',
  '--ds-counter-neutral-bg': 'var(--ds-color-neutral-100)',
  '--ds-counter-neutral-text': 'var(--ds-text-color-muted)',
  '--ds-counter-attention-bg': 'var(--ds-semantic-attention-bg)',
  '--ds-counter-attention-text': 'var(--ds-semantic-attention-fg)',

  // 7j · StatusDot — presença e status de sistema (D32 · item 4)
  '--ds-dot-size': '6px',
  '--ds-dot-positive': 'var(--ds-signal-ok)',
  '--ds-dot-attention': 'var(--ds-signal-attention)',
  '--ds-dot-critical': 'var(--ds-action-danger)',
  '--ds-dot-info': 'var(--ds-semantic-info-fg)',
  '--ds-dot-neutral': 'var(--ds-color-neutral-400)',

  // 7k · Card — superfície de agrupamento (Cap. 5)
  '--ds-card-bg': 'var(--ds-surface-default)',
  '--ds-card-border': 'var(--ds-border-surface)',
  '--ds-card-radius': 'var(--ds-radius-sm)',
  '--ds-card-radius-floating': 'var(--ds-radius-md)',
  '--ds-card-inset': 'var(--ds-space-4)',
  '--ds-card-header-height': 'var(--ds-size-card-header)',
  '--ds-card-header-border': 'var(--ds-border-hairline)',
  '--ds-card-footer-border': 'var(--ds-border-hairline)',
  '--ds-card-title': 'var(--ds-text-color-primary)',
  '--ds-card-text': 'var(--ds-text-color-secondary)',
  // Cabeçalho de duas linhas (Fase 6.0 · E-04)
  '--ds-card-header-stack-padding-y': 'var(--ds-space-3)',
  '--ds-card-header-description': 'var(--ds-text-color-muted)',
  '--ds-card-accent-width': '3px',
  '--ds-card-accent-attention': 'var(--ds-semantic-attention-fg)',
  '--ds-card-accent-critical': 'var(--ds-semantic-critical-fg)',
  // DS-020G (2026-08-01) — mesmo alias Camada 3→Camada 2 das duas linhas
  // acima, agora alcançando os 2 tons que faltavam (Alert Cards/Estados
  // Visuais, Wave 5).
  '--ds-card-accent-positive': 'var(--ds-semantic-positive-fg)',
  '--ds-card-accent-info': 'var(--ds-semantic-info-fg)',
  // PADRONIZAÇÃO GLOBAL DE CARDS (SDP-PO-015, 2026-08-16) — taxonomia de
  // negócio (§22 de tokens.css), dimensão distinta de severidade. Ver
  // components.css para o racional completo.
  '--ds-card-accent-recebimento': 'var(--ds-taxonomy-recebimento-fg)',
  '--ds-card-accent-pagamento': 'var(--ds-taxonomy-pagamento-fg)',
  '--ds-card-accent-documento': 'var(--ds-taxonomy-documento-fg)',
  '--ds-card-accent-assistencial': 'var(--ds-taxonomy-assistencial-fg)',
  '--ds-card-accent-conflito': 'var(--ds-taxonomy-conflito-fg)',
  // CORREÇÃO (2026-08-16, mesmo dia) — única categoria nova da correção do
  // PO ("operação/cobertura"); as demais reaproveitam attention/positive/info.
  '--ds-card-accent-operacional': 'var(--ds-taxonomy-operacional-fg)',
  // Tinta do círculo do ícone quando há contador com ocorrência — namespace
  // próprio (--ds-card-tint-*), separado da lista de acentos.
  '--ds-card-tint-recebimento': 'var(--ds-taxonomy-recebimento-bg)',
  '--ds-card-tint-pagamento': 'var(--ds-taxonomy-pagamento-bg)',
  '--ds-card-tint-documento': 'var(--ds-taxonomy-documento-bg)',
  '--ds-card-tint-assistencial': 'var(--ds-taxonomy-assistencial-bg)',
  '--ds-card-tint-conflito': 'var(--ds-taxonomy-conflito-bg)',
  '--ds-card-tint-operacional': 'var(--ds-taxonomy-operacional-bg)',
  // CORREÇÃO (2026-08-16, mesmo dia) — attention/positive/info reaproveitados
  // pela taxonomia também precisam de `tint` (fundo do círculo do ícone),
  // que antes só existia para os 5 pares de negócio. Alias do `-bg`
  // semântico já existente (Camada 2) — nenhum hex novo.
  '--ds-card-tint-attention': 'var(--ds-semantic-attention-bg)',
  '--ds-card-tint-positive': 'var(--ds-semantic-positive-bg)',
  '--ds-card-tint-info': 'var(--ds-semantic-info-bg)',
  // ACHADO (2026-08-16, validação real): `critical` não tinha `tint` —
  // nenhum card de contagem usava esse tom até `IndicatorCard` mapear
  // "negativo" para `critical` nesta correção. Ver `components.css` para o
  // relato completo (quebrava em runtime, `CARD_TINT_TONS.critical`
  // indefinido). Mesmo alias do `-bg` semântico.
  '--ds-card-tint-critical': 'var(--ds-semantic-critical-bg)',
  // Estado interativo (Wave 8b) — hover/foco por borda e fundo, nunca sombra.
  '--ds-card-interactive-border-hover': 'var(--ds-color-neutral-400)',
  '--ds-card-interactive-bg-hover': 'var(--ds-color-neutral-50)',
  '--ds-card-interactive-ring': 'var(--ds-color-teal-700)',

  // 7l · KpiCard — o dado e o sinal (Cap. 5 e 11)
  '--ds-kpi-label': 'var(--ds-text-color-muted)',
  '--ds-kpi-value': 'var(--ds-text-color-primary)',
  '--ds-kpi-context': 'var(--ds-text-color-muted)',
  '--ds-kpi-delta-positive': 'var(--ds-semantic-positive-fg)',
  '--ds-kpi-delta-critical': 'var(--ds-semantic-critical-fg)',
  '--ds-kpi-delta-neutral': 'var(--ds-text-color-muted)',
  '--ds-sparkline-line': 'var(--ds-color-neutral-300)',
  '--ds-sparkline-point': 'var(--ds-color-teal-700)',

  // 7m · EmptyCard e CardSkeleton
  '--ds-empty-bg': 'var(--ds-gradient-quiet)',
  '--ds-empty-title': 'var(--ds-text-color-primary)',
  '--ds-empty-text': 'var(--ds-text-color-muted)',
  '--ds-skeleton-bg': 'var(--ds-text-color-primary)',
  '--ds-skeleton-radius': 'var(--ds-radius-xs)',

  // 7n · Empty autônomo (Família 7, Fase Feedback) — o irmão embutível do
  // EmptyCard: mesmos tokens de título/texto acima, SEM o gradiente quiet
  // (que Card.docs.md reserva como exclusivo do EmptyCard) e com um chip de
  // ícone próprio, em dois tons (neutral/critical) reaproveitando os tokens
  // SEMÂNTICOS de camada 2 que Badge e Card já usam — nenhum tom novo.
  '--ds-empty-icon-size': '40px',
  '--ds-empty-icon-radius': 'var(--ds-radius-md)',
  '--ds-empty-icon-bg': 'var(--ds-semantic-neutral-bg)',
  '--ds-empty-icon-fg': 'var(--ds-semantic-neutral-fg)',
  '--ds-empty-icon-critical-bg': 'var(--ds-semantic-critical-bg)',
  '--ds-empty-icon-critical-fg': 'var(--ds-semantic-critical-fg)',

  // 9 · Alert (Família 9, Fase Feedback) — superfície própria (fundo, borda,
  // raio, texto), mesma convenção de toda a biblioteca: cada família tem seus
  // tokens de camada 3, mesmo quando o valor final coincide com o de outra
  // família por herdarem a mesma camada 1/2. O filete de acento de 3px NÃO
  // ganha token novo aqui — é o MESMO dispositivo do WarningCard (E-02,
  // ratificada 27/07/2026), reimportado de `--ds-card-accent-*`.
  '--ds-alert-bg': 'var(--ds-surface-default)',
  '--ds-alert-border': 'var(--ds-border-surface)',
  '--ds-alert-radius': 'var(--ds-radius-sm)',
  '--ds-alert-text': 'var(--ds-text-color-secondary)',

  // 10 · DatePicker (Família 10, Fase Data Entry Avançado) — painel flutuante
  // (mesma convenção de superfície que o painel do Select já usa: fundo,
  // borda, raio, sombra de overlay e a mesma parada de z-index) + a grade de
  // dias, com geometria e cor próprias. Dois literais autorizados (medida de
  // elemento sem parada na régua, mesma classe do --ds-dot-size): o tamanho
  // da célula e do botão de navegação de mês, ambos herdados do valor JÁ EM
  // PRODUÇÃO no `DatePicker` legado (--cell-size:1.45rem e h-6/w-6 do
  // cabeçalho).
  '--ds-datepicker-panel-bg': 'var(--ds-surface-default)',
  '--ds-datepicker-panel-border': 'var(--ds-border-surface)',
  '--ds-datepicker-panel-radius': 'var(--ds-radius-sm)',
  '--ds-datepicker-panel-shadow': 'var(--ds-shadow-overlay)',
  '--ds-datepicker-panel-z': 'var(--ds-z-dropdown)',
  '--ds-datepicker-cell-size': '1.45rem',
  '--ds-datepicker-nav-button-size': '1.5rem',
  '--ds-datepicker-day-radius': 'var(--ds-radius-sm)',
  '--ds-datepicker-day-text': 'var(--ds-field-text)',
  '--ds-datepicker-day-hover-bg': 'var(--ds-color-neutral-50)',
  '--ds-datepicker-day-outside-text': 'var(--ds-text-color-disabled)',
  '--ds-datepicker-day-today-border': 'var(--ds-brand-primary)',
  '--ds-datepicker-day-selected-bg': 'var(--ds-brand-primary)',
  '--ds-datepicker-day-selected-text': 'var(--ds-text-color-inverse)',
  '--ds-datepicker-day-disabled-text': 'var(--ds-text-color-disabled)',
  '--ds-datepicker-weekday-text': 'var(--ds-text-color-muted)',

  // 11 · Checkbox (Família 11, Fase Data Entry Avançado) — nenhum tom novo:
  // todos os quatro apontam para tokens de camada 1/2 já existentes (borda
  // de controle, marca, tinta inversa) — mesma cadeia de dependência que o
  // dia selecionado do DatePicker já usa. Dois literais autorizados: o
  // tamanho da caixa (medido do `h-4 w-4` já em produção no checkbox
  // legado) e o do ícone interno (medido para caber com folga dentro da
  // caixa de 16px).
  '--ds-checkbox-bg': 'transparent',
  '--ds-checkbox-border': 'var(--ds-border-control)',
  '--ds-checkbox-checked-bg': 'var(--ds-brand-primary)',
  '--ds-checkbox-checked-border': 'var(--ds-brand-primary)',
  '--ds-checkbox-checked-icon': 'var(--ds-text-color-inverse)',
  '--ds-checkbox-size': '1rem',
  '--ds-checkbox-icon-size': '0.625rem',

  // 12 · Radio (Família 12, Fase Data Entry Avançado) — reaproveita 100% da
  // cor do Checkbox direto (--ds-checkbox-*, ver comentário em
  // Radio.classes.js); só a geometria do ponto central é nova, porque um
  // radio não tem equivalente no Checkbox.
  '--ds-radio-dot-size': '0.4375rem',

  // 13 · Switch (Família 13, Fase Data Entry Avançado) — nenhum tom novo: os
  // três tokens de cor apontam para tokens já existentes (a mesma borda de
  // controle do Checkbox, agora como PREENCHIMENTO da trilha em vez de
  // traço; a marca; a superfície branca padrão que Card/Dialog/Alert já
  // usam para o polegar). Dois literais autorizados: largura e altura da
  // trilha, medidas do `h-5 w-9` já em produção no switch legado — o
  // tamanho do polegar NÃO é um literal novo, reaproveita
  // `--ds-checkbox-size` direto (os dois têm 16px no legado).
  '--ds-switch-track-bg': 'var(--ds-border-control)',
  '--ds-switch-track-checked-bg': 'var(--ds-brand-primary)',
  '--ds-switch-thumb-bg': 'var(--ds-surface-default)',
  '--ds-switch-track-width': '2.25rem',
  '--ds-switch-track-height': '1.25rem',

  // 7 · Botão — success
  '--ds-button-success-bg': 'var(--ds-color-teal-800)',
  '--ds-button-success-text': 'var(--ds-text-color-inverse)',
  '--ds-button-success-border': 'transparent',
  '--ds-button-success-hover': 'var(--ds-color-teal-900)',
  '--ds-button-success-active': 'var(--ds-color-teal-900)',
  '--ds-button-success-disabled': 'var(--ds-color-neutral-100)',
});

/** Variantes de botão especificadas no Cap. 3, na ordem da especificação. */
export const DS_BUTTON_VARIANTS = Object.freeze([
  'primary', 'secondary', 'outline', 'ghost', 'danger', 'success',
]);

/** Propriedades editáveis por variante — espelham os slots do Theme Global. */
export const DS_BUTTON_SLOTS = Object.freeze([
  'bg', 'text', 'border', 'hover', 'active', 'disabled',
]);

/**
 * Variantes de campo. `default` é a aparência congelada no Cap. 4; as demais
 * são Valores Institucionais Default (D31 · item 2).
 */
export const DS_FIELD_VARIANTS = Object.freeze(['default', 'filled', 'outline', 'ghost']);

/**
 * Estados de campo. Os seis primeiros vêm da tabela "Estados → token" do
 * Cap. 4; `success` e `warning` são Valores Institucionais Default
 * (D31 · item 3).
 */
export const DS_FIELD_STATES = Object.freeze([
  'default', 'error', 'readonly', 'disabled', 'loading', 'success', 'warning',
]);

/**
 * Tamanhos de campo (Fase 5.1). Duas alturas — as mesmas do sistema. `md` é o
 * padrão e mantém o comportamento anterior ao `size` existir.
 */
export const DS_FIELD_SIZES = Object.freeze(['md', 'sm']);

/**
 * Os cinco papéis semânticos, na ordem da Fundação (Cap. 2.2). São os tons
 * do `Badge` e do `StatusDot` — nunca uma lista própria da família.
 */
export const DS_TONES = Object.freeze(['positive', 'attention', 'critical', 'info', 'neutral']);

/**
 * Cinco formas, cinco significados — nunca trocados (Cap. 7 · E-03).
 * `Tag` entrou na Fase 6.0: é a única da família que classifica em vez de
 * qualificar, e por isso tem geometria própria.
 */
export const DS_BADGE_FORMS = Object.freeze(['Badge', 'Chip', 'Counter', 'StatusDot', 'Tag']);

/**
 * A escala categórica é ORDINAL — oito degraus, sem nome de matiz e sem
 * significado (DS-006 · ADR-DS-003). Não confundir com `DS_TONES`: aquilo
 * responde "o que isto significa", isto responde "a que grupo pertence".
 *
 * Oito é teto, não meta: acima disso o olho não separa mais os grupos, e a
 * resposta certa passa a ser agrupar categorias em vez de criar a nona.
 */
export const DS_CATEGORIES = Object.freeze([1, 2, 3, 4, 5, 6, 7, 8]);

/**
 * Estados do Select (Fase 7). São EXATAMENTE os do campo — um select é um
 * campo, e ter uma lista própria seria o primeiro passo para as duas
 * divergirem. Exportado como constante própria só para quem itera sobre a
 * union do Select sem precisar saber que ela vem de `DS_FIELD_STATES`.
 */
export const DS_SELECT_STATES = DS_FIELD_STATES;
