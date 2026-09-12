/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ["class"],
  content: [
    "./pages/**/*.{js,jsx}",
    "./components/**/*.{js,jsx}",
    "./app/**/*.{js,jsx}",
    "./src/**/*.{js,jsx}",
  ],
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        // Sprint B2 (2026-07-21): tokens semânticos que faltavam para os
        // primitivos (Button/Badge) oferecerem variantes success/warning/
        // info consumindo designTokens.js em vez de classes Tailwind brutas
        // (bg-green-600 etc.) espalhadas pelos consumidores. `danger` não
        // ganha entrada nova — já existe como `destructive` acima (mesmo
        // valor de COLORS.danger).
        success: {
          DEFAULT: "hsl(var(--success))",
          foreground: "hsl(var(--success-foreground))",
        },
        warning: {
          DEFAULT: "hsl(var(--warning))",
          foreground: "hsl(var(--warning-foreground))",
        },
        info: {
          DEFAULT: "hsl(var(--info))",
          foreground: "hsl(var(--info-foreground))",
        },
        // Sprint B1 (2026-07-21): bloco Tailwind `sidebar.*` órfão removido.
        // Referenciava --sidebar-background/--sidebar-foreground/
        // --sidebar-primary/--sidebar-accent/--sidebar-ring, nenhuma das
        // quais é declarada em index.css (que usa --sidebar-bg/--sidebar-fg/
        // --sidebar-border/--sidebar-active-bg/--sidebar-active-fg/
        // --sidebar-hover-bg/--sidebar-hover-fg/--sidebar-logo-fg). Confirmado
        // via DAR-001 (grep completo) que a classe utilitária `bg-sidebar`
        // (ou qualquer `[prop]-sidebar-*`) gerada por este bloco tem ZERO
        // usos reais — Sidebar.jsx sempre usou a classe `.dc-sidebar` (CSS
        // puro) + `hsl(var(--sidebar-*))` inline, nunca as classes Tailwind
        // deste bloco. Remoção é segura: nenhuma regressão visual possível
        // em uma classe nunca referenciada.

        // ── Design System v1.0 — ADR-DS-001 · D3 ────────────────────────────
        // Namespace ADITIVO `ds-*`. É PROIBIDO sobrescrever escala nativa do
        // Tailwind: medido na auditoria, redefinir `border` quebraria as 130
        // ocorrências de `border-border` (shadcn), e redefinir borderRadius
        // sm/md mudaria o raio de 149 elementos de telas já em produção.
        // Toda entrada aqui resolve para custom property — nunca hex — para
        // que o Tema Global continue funcionando em runtime.
        "ds-brand": "var(--ds-brand-primary)",
        "ds-teal": {
          50: "var(--ds-color-teal-50)",
          100: "var(--ds-color-teal-100)",
          200: "var(--ds-color-teal-200)",
          300: "var(--ds-color-teal-300)",
          400: "var(--ds-color-teal-400)",
          500: "var(--ds-color-teal-500)",
          600: "var(--ds-color-teal-600)",
          700: "var(--ds-color-teal-700)",
          800: "var(--ds-color-teal-800)",
          900: "var(--ds-color-teal-900)",
        },
        "ds-navy": {
          300: "var(--ds-color-navy-300)",
          400: "var(--ds-color-navy-400)",
          500: "var(--ds-color-navy-500)",
          600: "var(--ds-color-navy-600)",
          700: "var(--ds-color-navy-700)",
          900: "var(--ds-color-navy-900)",
        },
        "ds-neutral": {
          50: "var(--ds-color-neutral-50)",
          100: "var(--ds-color-neutral-100)",
          200: "var(--ds-color-neutral-200)",
          300: "var(--ds-color-neutral-300)",
          400: "var(--ds-color-neutral-400)",
          500: "var(--ds-color-neutral-500)",
          700: "var(--ds-color-neutral-700)",
          900: "var(--ds-color-neutral-900)",
        },
        "ds-border": {
          hairline: "var(--ds-border-hairline)",
          surface: "var(--ds-border-surface)",
          control: "var(--ds-border-control)",
        },
        // BRAND-001 — fundo da área de conteúdo (atrás dos cards), distinto
        // de "ds-surface" (fundo do card em si, branco).
        "ds-bg-content": "var(--ds-bg-content)",
        "ds-text-color": {
          primary: "var(--ds-text-color-primary)",
          secondary: "var(--ds-text-color-secondary)",
          muted: "var(--ds-text-color-muted)",
          disabled: "var(--ds-text-color-disabled)",
          inverse: "var(--ds-text-color-inverse)",
        },
        "ds-semantic": {
          "positive-bg": "var(--ds-semantic-positive-bg)",
          "positive-fg": "var(--ds-semantic-positive-fg)",
          "attention-bg": "var(--ds-semantic-attention-bg)",
          "attention-fg": "var(--ds-semantic-attention-fg)",
          "critical-bg": "var(--ds-semantic-critical-bg)",
          "critical-fg": "var(--ds-semantic-critical-fg)",
          "info-bg": "var(--ds-semantic-info-bg)",
          "info-fg": "var(--ds-semantic-info-fg)",
          "neutral-bg": "var(--ds-semantic-neutral-bg)",
          "neutral-fg": "var(--ds-semantic-neutral-fg)",
        },
        "ds-action": {
          danger: "var(--ds-action-danger)",
          "danger-hover": "var(--ds-action-danger-hover)",
        },
        "ds-signal": {
          attention: "var(--ds-signal-attention)",
          ok: "var(--ds-signal-ok)",
        },

        // ── Camada 3 · tokens de componente — ADR-DS-001 · D23 ──────────────
        // Superfície que o Theme Global escreve para personalizar componente
        // sem tocar na anatomia (D22). Cada entrada aponta para um token da
        // camada 3, que por sua vez referencia camada 1 ou 2 — nunca literal.
        "ds-surface": {
          DEFAULT: "var(--ds-surface-default)",
        },
        "ds-button": {
          ring: "var(--ds-button-ring)",
          "ring-on-navy": "var(--ds-button-ring-on-navy)",
          "disabled-text": "var(--ds-button-disabled-text)",
          "primary-bg": "var(--ds-button-primary-bg)",
          "primary-text": "var(--ds-button-primary-text)",
          "primary-border": "var(--ds-button-primary-border)",
          "primary-hover": "var(--ds-button-primary-hover)",
          "primary-active": "var(--ds-button-primary-active)",
          "primary-disabled": "var(--ds-button-primary-disabled)",
          "secondary-bg": "var(--ds-button-secondary-bg)",
          "secondary-text": "var(--ds-button-secondary-text)",
          "secondary-border": "var(--ds-button-secondary-border)",
          "secondary-hover": "var(--ds-button-secondary-hover)",
          "secondary-active": "var(--ds-button-secondary-active)",
          "secondary-disabled": "var(--ds-button-secondary-disabled)",
          "outline-bg": "var(--ds-button-outline-bg)",
          "outline-text": "var(--ds-button-outline-text)",
          "outline-border": "var(--ds-button-outline-border)",
          "outline-hover": "var(--ds-button-outline-hover)",
          "outline-active": "var(--ds-button-outline-active)",
          "outline-disabled": "var(--ds-button-outline-disabled)",
          "ghost-bg": "var(--ds-button-ghost-bg)",
          "ghost-text": "var(--ds-button-ghost-text)",
          "ghost-border": "var(--ds-button-ghost-border)",
          "ghost-hover": "var(--ds-button-ghost-hover)",
          "ghost-active": "var(--ds-button-ghost-active)",
          "ghost-disabled": "var(--ds-button-ghost-disabled)",
          "danger-bg": "var(--ds-button-danger-bg)",
          "danger-text": "var(--ds-button-danger-text)",
          "danger-border": "var(--ds-button-danger-border)",
          "danger-hover": "var(--ds-button-danger-hover)",
          "danger-active": "var(--ds-button-danger-active)",
          "danger-disabled": "var(--ds-button-danger-disabled)",
          "success-bg": "var(--ds-button-success-bg)",
          "success-text": "var(--ds-button-success-text)",
          "success-border": "var(--ds-button-success-border)",
          "success-hover": "var(--ds-button-success-hover)",
          "success-active": "var(--ds-button-success-active)",
          "success-disabled": "var(--ds-button-success-disabled)",
        },
        "ds-field": {
          text: "var(--ds-field-text)",
          placeholder: "var(--ds-field-placeholder)",
          label: "var(--ds-field-label)",
          hint: "var(--ds-field-hint)",
          prefix: "var(--ds-field-prefix)",
          required: "var(--ds-field-required)",
          "default-bg": "var(--ds-field-default-bg)",
          "default-border": "var(--ds-field-default-border)",
          "filled-bg": "var(--ds-field-filled-bg)",
          "filled-border": "var(--ds-field-filled-border)",
          "outline-bg": "var(--ds-field-outline-bg)",
          "outline-border": "var(--ds-field-outline-border)",
          "ghost-bg": "var(--ds-field-ghost-bg)",
          "ghost-border": "var(--ds-field-ghost-border)",
          "hover-border": "var(--ds-field-hover-border)",
          "focus-border": "var(--ds-field-focus-border)",
          "focus-ring": "var(--ds-field-focus-ring)",
          "error-border": "var(--ds-field-error-border)",
          "error-text": "var(--ds-field-error-text)",
          "success-border": "var(--ds-field-success-border)",
          "success-text": "var(--ds-field-success-text)",
          "warning-border": "var(--ds-field-warning-border)",
          "warning-text": "var(--ds-field-warning-text)",
          "readonly-bg": "var(--ds-field-readonly-bg)",
          "readonly-border": "var(--ds-field-readonly-border)",
          "readonly-text": "var(--ds-field-readonly-text)",
          "disabled-bg": "var(--ds-field-disabled-bg)",
          "disabled-border": "var(--ds-field-disabled-border)",
          "disabled-text": "var(--ds-field-disabled-text)",
          "loading-border": "var(--ds-field-loading-border)",
        },
        // Fase 7 — só o PAINEL do Select tem cor própria. O controle lê
        // `ds-field-*`, porque um select é um campo.
        "ds-dialog": {
          bg: "var(--ds-dialog-bg)",
          border: "var(--ds-dialog-border)",
          title: "var(--ds-dialog-title)",
          description: "var(--ds-dialog-description)",
          "header-border": "var(--ds-dialog-header-border)",
          "footer-border": "var(--ds-dialog-footer-border)",
          backdrop: "var(--ds-dialog-backdrop-bg)",
        },
        "ds-select": {
          "panel-bg": "var(--ds-select-panel-bg)",
          "panel-border": "var(--ds-select-panel-border)",
          "option-text": "var(--ds-select-option-text)",
          "option-description": "var(--ds-select-option-description)",
          "option-disabled-text": "var(--ds-select-option-disabled-text)",
          "option-hover-bg": "var(--ds-select-option-hover-bg)",
          "option-active-bg": "var(--ds-select-option-active-bg)",
          "option-selected-bg": "var(--ds-select-option-selected-bg)",
          "option-selected-text": "var(--ds-select-option-selected-text)",
          "group-label": "var(--ds-select-group-label)",
          "empty-text": "var(--ds-select-empty-text)",
        },
        "ds-badge": {
          "positive-bg": "var(--ds-badge-positive-bg)",
          "positive-fg": "var(--ds-badge-positive-fg)",
          "attention-bg": "var(--ds-badge-attention-bg)",
          "attention-fg": "var(--ds-badge-attention-fg)",
          "critical-bg": "var(--ds-badge-critical-bg)",
          "critical-fg": "var(--ds-badge-critical-fg)",
          "info-bg": "var(--ds-badge-info-bg)",
          "info-fg": "var(--ds-badge-info-fg)",
          "neutral-bg": "var(--ds-badge-neutral-bg)",
          "neutral-fg": "var(--ds-badge-neutral-fg)",
        },
        // DS-006 — escala categórica. Ordinal de propósito: o número é o
        // nome, para que repintar o token não transforme o nome em mentira.
        "ds-tag": {
          "1-bg": "var(--ds-tag-1-bg)",
          "1-fg": "var(--ds-tag-1-fg)",
          "2-bg": "var(--ds-tag-2-bg)",
          "2-fg": "var(--ds-tag-2-fg)",
          "3-bg": "var(--ds-tag-3-bg)",
          "3-fg": "var(--ds-tag-3-fg)",
          "4-bg": "var(--ds-tag-4-bg)",
          "4-fg": "var(--ds-tag-4-fg)",
          "5-bg": "var(--ds-tag-5-bg)",
          "5-fg": "var(--ds-tag-5-fg)",
          "6-bg": "var(--ds-tag-6-bg)",
          "6-fg": "var(--ds-tag-6-fg)",
          "7-bg": "var(--ds-tag-7-bg)",
          "7-fg": "var(--ds-tag-7-fg)",
          "8-bg": "var(--ds-tag-8-bg)",
          "8-fg": "var(--ds-tag-8-fg)",
        },
        "ds-chip": {
          bg: "var(--ds-chip-bg)",
          text: "var(--ds-chip-text)",
          border: "var(--ds-chip-border)",
          "remove-hover": "var(--ds-chip-remove-hover-bg)",
        },
        "ds-counter": {
          "neutral-bg": "var(--ds-counter-neutral-bg)",
          "neutral-text": "var(--ds-counter-neutral-text)",
          "attention-bg": "var(--ds-counter-attention-bg)",
          "attention-text": "var(--ds-counter-attention-text)",
        },
        "ds-card": {
          bg: "var(--ds-card-bg)",
          border: "var(--ds-card-border)",
          "header-border": "var(--ds-card-header-border)",
          "footer-border": "var(--ds-card-footer-border)",
          title: "var(--ds-card-title)",
          text: "var(--ds-card-text)",
          description: "var(--ds-card-header-description)",
          "accent-attention": "var(--ds-card-accent-attention)",
          "accent-critical": "var(--ds-card-accent-critical)",
          "accent-positive": "var(--ds-card-accent-positive)",
          "accent-info": "var(--ds-card-accent-info)",
          // SDP-PO-015 (2026-08-16) — Padronização Global de Cards. Taxonomia
          // de negócio do filete (a qual DOMÍNIO o card pertence), dimensão
          // distinta dos 4 tons de severidade acima. Ver Card.classes.js.
          "accent-recebimento": "var(--ds-card-accent-recebimento)",
          "accent-pagamento": "var(--ds-card-accent-pagamento)",
          "accent-documento": "var(--ds-card-accent-documento)",
          "accent-assistencial": "var(--ds-card-accent-assistencial)",
          "accent-conflito": "var(--ds-card-accent-conflito)",
          // CORREÇÃO (2026-08-16, mesmo dia) — "operação/cobertura" ganhou
          // cor própria; as demais categorias que a correção introduziu
          // reaproveitam accent-attention/-positive/-info acima.
          "accent-operacional": "var(--ds-card-accent-operacional)",
          // Tinta do círculo do ícone quando o card tem contador com
          // ocorrência — mesmo par fundo/traço que a Central de Alertas usa.
          "tint-recebimento": "var(--ds-card-tint-recebimento)",
          "tint-pagamento": "var(--ds-card-tint-pagamento)",
          "tint-documento": "var(--ds-card-tint-documento)",
          "tint-assistencial": "var(--ds-card-tint-assistencial)",
          "tint-conflito": "var(--ds-card-tint-conflito)",
          "tint-operacional": "var(--ds-card-tint-operacional)",
          "tint-attention": "var(--ds-card-tint-attention)",
          "tint-positive": "var(--ds-card-tint-positive)",
          "tint-info": "var(--ds-card-tint-info)",
          // ACHADO (2026-08-16, validação real): `critical` não tinha tint —
          // ver `components.css`/`Card.classes.js` para o relato completo
          // (quebrava em runtime num card de contagem crítico com ícone).
          "tint-critical": "var(--ds-card-tint-critical)",
          "interactive-border-hover": "var(--ds-card-interactive-border-hover)",
          "interactive-bg-hover": "var(--ds-card-interactive-bg-hover)",
          "interactive-ring": "var(--ds-card-interactive-ring)",
        },
        "ds-kpi": {
          label: "var(--ds-kpi-label)",
          value: "var(--ds-kpi-value)",
          context: "var(--ds-kpi-context)",
          "delta-positive": "var(--ds-kpi-delta-positive)",
          "delta-critical": "var(--ds-kpi-delta-critical)",
          "delta-neutral": "var(--ds-kpi-delta-neutral)",
        },
        "ds-empty": {
          title: "var(--ds-empty-title)",
          text: "var(--ds-empty-text)",
          // Família 7 (Fase Feedback) — chip do ícone do `Empty` autônomo.
          // Reaproveita os tokens SEMÂNTICOS (camada 2) que Badge/Card já
          // usam para neutral/critical — nenhum tom novo no produto.
          "icon-bg": "var(--ds-empty-icon-bg)",
          "icon-fg": "var(--ds-empty-icon-fg)",
          "icon-critical-bg": "var(--ds-empty-icon-critical-bg)",
          "icon-critical-fg": "var(--ds-empty-icon-critical-fg)",
        },
        "ds-skeleton": {
          DEFAULT: "var(--ds-skeleton-bg)",
        },
        // Família 9 (Fase Feedback) — superfície própria do Alert. O acento
        // de 3px (E-02) não entra aqui: usa `ds-card-accent-*`, já existente.
        "ds-alert": {
          bg: "var(--ds-alert-bg)",
          border: "var(--ds-alert-border)",
          text: "var(--ds-alert-text)",
        },
        // Família 10 (Fase Data Entry Avançado) — painel flutuante do
        // DatePicker, mesma convenção do painel do Select, e a grade de dias.
        "ds-datepicker": {
          "panel-bg": "var(--ds-datepicker-panel-bg)",
          "panel-border": "var(--ds-datepicker-panel-border)",
          "day-text": "var(--ds-datepicker-day-text)",
          "day-hover-bg": "var(--ds-datepicker-day-hover-bg)",
          "day-outside-text": "var(--ds-datepicker-day-outside-text)",
          "day-today-border": "var(--ds-datepicker-day-today-border)",
          "day-selected-bg": "var(--ds-datepicker-day-selected-bg)",
          "day-selected-text": "var(--ds-datepicker-day-selected-text)",
          "day-disabled-text": "var(--ds-datepicker-day-disabled-text)",
          "weekday-text": "var(--ds-datepicker-weekday-text)",
        },
        // Família 11 (Fase Data Entry Avançado) — caixa do Checkbox.
        "ds-checkbox": {
          bg: "var(--ds-checkbox-bg)",
          border: "var(--ds-checkbox-border)",
          "checked-bg": "var(--ds-checkbox-checked-bg)",
          "checked-border": "var(--ds-checkbox-checked-border)",
          "checked-icon": "var(--ds-checkbox-checked-icon)",
        },
        // Família 13 (Fase Data Entry Avançado) — trilha e polegar do Switch.
        "ds-switch": {
          "track-bg": "var(--ds-switch-track-bg)",
          "track-checked-bg": "var(--ds-switch-track-checked-bg)",
          "thumb-bg": "var(--ds-switch-thumb-bg)",
        },
        "ds-sparkline": {
          line: "var(--ds-sparkline-line)",
          point: "var(--ds-sparkline-point)",
        },
        "ds-dot": {
          positive: "var(--ds-dot-positive)",
          attention: "var(--ds-dot-attention)",
          critical: "var(--ds-dot-critical)",
          info: "var(--ds-dot-info)",
          neutral: "var(--ds-dot-neutral)",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
        // Design System v1.0 — aditivo, não substitui sm/md/lg acima.
        "ds-xs": "var(--ds-radius-xs)",
        "ds-sm": "var(--ds-radius-sm)",
        "ds-md": "var(--ds-radius-md)",
        "ds-shell": "var(--ds-radius-shell)",
        "ds-full": "var(--ds-radius-full)",
        // Camada 3 — raio do botão, editável pelo Theme Global (radiusButtons).
        "ds-button": "var(--ds-button-radius)",
        "ds-field": "var(--ds-field-radius)",
        "ds-badge": "var(--ds-badge-radius)",
        "ds-tag": "var(--ds-tag-radius)",
        "ds-select-panel": "var(--ds-select-panel-radius)",
        "ds-dialog": "var(--ds-dialog-radius)",
        "ds-chip": "var(--ds-chip-radius)",
        "ds-counter": "var(--ds-counter-radius)",
        "ds-card": "var(--ds-card-radius)",
        "ds-card-floating": "var(--ds-card-radius-floating)",
        "ds-skeleton": "var(--ds-skeleton-radius)",
        "ds-empty-icon": "var(--ds-empty-icon-radius)",
        "ds-alert": "var(--ds-alert-radius)",
        "ds-datepicker-panel": "var(--ds-datepicker-panel-radius)",
        "ds-datepicker-day": "var(--ds-datepicker-day-radius)",
      },
      borderWidth: {
        // Filete de acento lateral — EMENDAS_FUNDACAO.md · E-02.
        "ds-accent": "var(--ds-card-accent-width)",
      },
      ringWidth: {
        // Halo de foco do campo: 3px, conforme Cap. 4.
        "ds-field": "3px",
      },
      // Sprint B2 — aliases de duration que apontam para os tokens de Motion
      // (--duration-fast/normal/slow, criados na Sprint B1). Aditivo: as
      // classes numéricas nativas do Tailwind (duration-200, duration-300...)
      // continuam funcionando normalmente; estas são novas classes extras
      // (`duration-fast`/`duration-normal`/`duration-slow`) para quem quiser
      // consumir o token em vez de um número mágico.
      transitionDuration: {
        fast: "var(--duration-fast)",
        normal: "var(--duration-normal)",
        slow: "var(--duration-slow)",
        // Design System v1.0 — nomes próprios. `fast` acima NÃO é
        // redefinido: pertence à camada Sprint B1 e tem 10 usos em telas
        // existentes que continuam apontando para --duration-fast.
        "ds-press": "var(--ds-motion-press)",
        "ds-fast": "var(--ds-motion-fast)",
        "ds-base": "var(--ds-motion-base)",
        "ds-shell": "var(--ds-motion-shell)",
      },
      transitionTimingFunction: {
        standard: "var(--easing-standard)",
        emphasized: "var(--easing-emphasized)",
        decelerate: "var(--easing-decelerate)",
        accelerate: "var(--easing-accelerate)",
        "ds-out": "var(--ds-ease-out)",
        "ds-shell": "var(--ds-ease-shell)",
      },
      keyframes: {
        "accordion-down": {
          from: {
            height: "0",
          },
          to: {
            height: "var(--radix-accordion-content-height)",
          },
        },
        "accordion-up": {
          from: {
            height: "var(--radix-accordion-content-height)",
          },
          to: {
            height: "0",
          },
        },
        // Design System — pulso do skeleton, com os dois extremos em token.
        "ds-skeleton": {
          "0%, 100%": { opacity: "var(--ds-opacity-skeleton)" },
          "50%": { opacity: "var(--ds-opacity-skeleton-peak)" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        // Design System — spinner do Cap. 12: 800ms, linear, infinito.
        // Reaproveita o keyframe `spin` nativo do Tailwind; a duração vem do
        // token, para que o Theme Global possa ajustá-la em runtime.
        "ds-spin": "spin var(--ds-motion-spinner) linear infinite",
        // Skeleton do Cap. 12: 1200ms, ease-in-out, infinito, opacidade
        // 0,08 → 0,16. Sem varredura brilhante — pulso e nada mais.
        "ds-skeleton": "ds-skeleton var(--ds-motion-skeleton) ease-in-out infinite",
      },

      // ══ Design System v1.0 — ADR-DS-001 · D3 ═══════════════════════════
      // Chaves inéditas na config (não existiam antes desta fase), todas
      // sob o prefixo `ds-`. Nenhuma escala nativa do Tailwind é substituída:
      // `p-4`, `h-8`, `z-50` e afins continuam valendo exatamente o que
      // valiam. A régua de espaço do DS coincide numericamente com o default
      // do Tailwind, e por isso `spacing` NÃO foi sobrescrito — a
      // conformidade com os sete degraus é garantida pelo contrato
      // CT-DS-01, não por remoção de utilitário.
      fontFamily: {
        "ds-sans": "var(--ds-font-sans)",
        "ds-mono": "var(--ds-font-mono)",
      },
      // Cada nível entrega as quatro propriedades decompostas (D2).
      fontSize: {
        "ds-display": ["var(--ds-text-display-size)", { lineHeight: "var(--ds-text-display-lh)", fontWeight: "var(--ds-text-display-weight)", letterSpacing: "var(--ds-text-display-ls)" }],
        "ds-h1": ["var(--ds-text-h1-size)", { lineHeight: "var(--ds-text-h1-lh)", fontWeight: "var(--ds-text-h1-weight)", letterSpacing: "var(--ds-text-h1-ls)" }],
        "ds-h2": ["var(--ds-text-h2-size)", { lineHeight: "var(--ds-text-h2-lh)", fontWeight: "var(--ds-text-h2-weight)", letterSpacing: "var(--ds-text-h2-ls)" }],
        "ds-h3": ["var(--ds-text-h3-size)", { lineHeight: "var(--ds-text-h3-lh)", fontWeight: "var(--ds-text-h3-weight)", letterSpacing: "var(--ds-text-h3-ls)" }],
        "ds-body": ["var(--ds-text-body-size)", { lineHeight: "var(--ds-text-body-lh)", fontWeight: "var(--ds-text-body-weight)", letterSpacing: "var(--ds-text-body-ls)" }],
        "ds-body-strong": ["var(--ds-text-body-strong-size)", { lineHeight: "var(--ds-text-body-strong-lh)", fontWeight: "var(--ds-text-body-strong-weight)", letterSpacing: "var(--ds-text-body-strong-ls)" }],
        "ds-table": ["var(--ds-text-table-size)", { lineHeight: "var(--ds-text-table-lh)", fontWeight: "var(--ds-text-table-weight)", letterSpacing: "var(--ds-text-table-ls)" }],
        "ds-small": ["var(--ds-text-small-size)", { lineHeight: "var(--ds-text-small-lh)", fontWeight: "var(--ds-text-small-weight)", letterSpacing: "var(--ds-text-small-ls)" }],
        "ds-numeric": ["var(--ds-text-numeric-size)", { lineHeight: "var(--ds-text-numeric-lh)", fontWeight: "var(--ds-text-numeric-weight)", letterSpacing: "var(--ds-text-numeric-ls)" }],
        "ds-kpi": ["var(--ds-text-kpi-size)", { lineHeight: "var(--ds-text-kpi-lh)", fontWeight: "var(--ds-text-kpi-weight)", letterSpacing: "var(--ds-text-kpi-ls)" }],
        "ds-micro": ["var(--ds-text-micro-size)", { lineHeight: "var(--ds-text-micro-lh)", fontWeight: "var(--ds-text-micro-weight)", letterSpacing: "var(--ds-text-micro-ls)" }],
        // Rodapés (Sidebar institucional + AppFooter global) — 2026-08-02,
        // ver comentário completo em tokens.css junto às variáveis
        // `--ds-text-footer-*`. Usado por `AppFooter.classes.js`
        // (`text-ds-footer`); o rodapé da Sidebar aplica os mesmos tokens
        // via style inline (`var(--ds-text-footer-size)`), não via classe.
        "ds-footer": ["var(--ds-text-footer-size)", { lineHeight: "var(--ds-text-footer-lh)", fontWeight: "var(--ds-text-footer-weight)", letterSpacing: "var(--ds-text-footer-ls)" }],
      },
      spacing: {
        // Camada 3 — geometria do campo, editável pelo Theme Global.
        "ds-field-x": "var(--ds-field-padding-x)",
        "ds-field-gap": "var(--ds-field-gap)",
        "ds-field-stack": "var(--ds-field-stack-gap)",
        "ds-card": "var(--ds-card-inset)",
        "ds-dialog": "var(--ds-dialog-inset)",
        "ds-select-option-x": "var(--ds-select-option-padding-x)",
        "ds-select-panel-y": "var(--ds-select-panel-padding-y)",
        "ds-badge-x": "var(--ds-badge-padding-x)",
        "ds-badge-y": "var(--ds-badge-padding-y)",
        "ds-tag-x": "var(--ds-tag-padding-x)",
        "ds-card-header-y": "var(--ds-card-header-stack-padding-y)",
        "ds-chip-x": "var(--ds-chip-padding-x)",
        "ds-counter-x": "var(--ds-counter-padding-x)",
        "ds-1": "var(--ds-space-1)",
        "ds-2": "var(--ds-space-2)",
        "ds-3": "var(--ds-space-3)",
        "ds-4": "var(--ds-space-4)",
        "ds-6": "var(--ds-space-6)",
        "ds-8": "var(--ds-space-8)",
        "ds-12": "var(--ds-space-12)",
      },
      boxShadow: {
        "ds-control": "var(--ds-shadow-control)",
        // O painel flutua sobre conteúdo — a única situação em que a
        // Fundação 2.7 autoriza sombra (o card se delimita por borda).
        "ds-select-panel": "var(--ds-select-panel-shadow)",
        "ds-dialog": "var(--ds-dialog-shadow)",
        "ds-overlay": "var(--ds-shadow-overlay)",
        "ds-datepicker-panel": "var(--ds-datepicker-panel-shadow)",
      },
      height: {
        "ds-control-compact": "var(--ds-size-control-compact)",
        "ds-control": "var(--ds-size-control)",
        "ds-control-touch": "var(--ds-size-control-touch)",
        "ds-row": "var(--ds-size-row)",
        "ds-row-header": "var(--ds-size-row-header)",
        "ds-toolbar": "var(--ds-size-toolbar)",
        "ds-card-header": "var(--ds-size-card-header)",
        "ds-chrome": "var(--ds-size-chrome)",
        "ds-badge": "var(--ds-size-badge)",
        "ds-chip": "var(--ds-size-chip)",
        "ds-icon": "var(--ds-size-icon)",
        "ds-button-spinner": "var(--ds-button-spinner-size)",
        "ds-field": "var(--ds-field-height)",
        "ds-field-sm": "var(--ds-field-height-sm)",
        "ds-field-touch": "var(--ds-field-height-touch)",
        "ds-field-spinner": "var(--ds-field-spinner-size)",
        "ds-badge": "var(--ds-badge-height)",
        "ds-tag": "var(--ds-tag-height)",
        "ds-select-option": "var(--ds-select-option-height)",
        "ds-badge-icon": "var(--ds-badge-icon-size)",
        "ds-chip": "var(--ds-chip-height)",
        "ds-dot": "var(--ds-dot-size)",
        "ds-card-header": "var(--ds-card-header-height)",
        "ds-empty-icon": "var(--ds-empty-icon-size)",
        "ds-datepicker-cell": "var(--ds-datepicker-cell-size)",
        "ds-datepicker-nav": "var(--ds-datepicker-nav-button-size)",
        "ds-checkbox": "var(--ds-checkbox-size)",
        "ds-checkbox-icon": "var(--ds-checkbox-icon-size)",
        "ds-radio-dot": "var(--ds-radio-dot-size)",
        "ds-switch-track": "var(--ds-switch-track-height)",
      },
      minHeight: {
        // A opção usa altura MÍNIMA, não fixa: com `description` ela cresce
        // para duas linhas sem que a lista perca o ritmo de 32.
        "ds-select-option": "var(--ds-select-option-height)",
        "ds-control-compact": "var(--ds-size-control-compact)",
        "ds-control": "var(--ds-size-control)",
        "ds-control-touch": "var(--ds-size-control-touch)",
        "ds-row": "var(--ds-size-row)",
      },
      width: {
        "ds-sidebar": "var(--ds-size-sidebar)",
        "ds-sidebar-collapsed": "var(--ds-size-sidebar-collapsed)",
        "ds-icon": "var(--ds-size-icon)",
        "ds-control": "var(--ds-size-control)",
        "ds-control-compact": "var(--ds-size-control-compact)",
        "ds-control-touch": "var(--ds-size-control-touch)",
        "ds-button-spinner": "var(--ds-button-spinner-size)",
        "ds-field-spinner": "var(--ds-field-spinner-size)",
        "ds-badge-icon": "var(--ds-badge-icon-size)",
        "ds-dot": "var(--ds-dot-size)",
        "ds-empty-icon": "var(--ds-empty-icon-size)",
        "ds-datepicker-cell": "var(--ds-datepicker-cell-size)",
        "ds-datepicker-nav": "var(--ds-datepicker-nav-button-size)",
        "ds-checkbox": "var(--ds-checkbox-size)",
        "ds-checkbox-icon": "var(--ds-checkbox-icon-size)",
        "ds-radio-dot": "var(--ds-radio-dot-size)",
        "ds-switch-track": "var(--ds-switch-track-width)",
      },
      maxHeight: {
        "ds-select-panel": "var(--ds-select-panel-max-height)",
        "ds-dialog": "var(--ds-dialog-max-height)",
      },
      maxWidth: {
        "ds-content": "var(--ds-content-max)",
        // As cinco larguras do padrão de modal já em produção.
        "ds-dialog-sm": "var(--ds-dialog-width-sm)",
        "ds-dialog-md": "var(--ds-dialog-width-md)",
        "ds-dialog-lg": "var(--ds-dialog-width-lg)",
        "ds-dialog-xl": "var(--ds-dialog-width-xl)",
        "ds-dialog-2xl": "var(--ds-dialog-width-2xl)",
      },
      backgroundImage: {
        "ds-gradient-chrome": "var(--ds-gradient-chrome)",
        "ds-gradient-brand": "var(--ds-gradient-brand)",
        "ds-gradient-quiet": "var(--ds-gradient-quiet)",
        // Empty state — a única aparição autorizada de gradiente em área de
        // conteúdo. Aponta para o token de componente, não para o gradiente
        // direto, para que o Theme Global possa ajustá-lo sem tocar no
        // gradiente institucional.
        "ds-empty": "var(--ds-empty-bg)",
      },
      zIndex: {
        "ds-base": "var(--ds-z-base)",
        "ds-sticky": "var(--ds-z-sticky)",
        "ds-chrome": "var(--ds-z-chrome)",
        "ds-dropdown": "var(--ds-z-dropdown)",
        // Camada 3 — o painel do Select aponta para a parada de dropdown.
        "ds-select-panel": "var(--ds-select-panel-z)",
        "ds-datepicker-panel": "var(--ds-datepicker-panel-z)",
        "ds-dialog": "var(--ds-dialog-z)",
        "ds-drawer": "var(--ds-z-drawer)",
        "ds-modal": "var(--ds-z-modal)",
        "ds-toast": "var(--ds-z-toast)",
        "ds-tooltip": "var(--ds-z-tooltip)",
      },
      opacity: {
        "ds-disabled": "var(--ds-opacity-disabled)",
        "ds-overlay": "var(--ds-opacity-overlay)",
        "ds-dialog-backdrop": "var(--ds-dialog-backdrop-opacity)",
        "ds-skeleton": "var(--ds-opacity-skeleton)",
      },
      // Único lugar do sistema autorizado a repetir os números dos
      // breakpoints: CSS não resolve custom property dentro de @media.
      // Os mesmos valores existem como token (--ds-breakpoint-*) para
      // consumo em JS e para documentação, e o contrato de paridade vigia
      // os dois lados. Aditivo — `md:`, `lg:` e `xl:` nativos seguem
      // intactos, com os valores de sempre.
      screens: {
        "ds-sm": "640px",
        "ds-md": "1024px",
        "ds-lg": "1280px",
        "ds-xl": "1600px",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};