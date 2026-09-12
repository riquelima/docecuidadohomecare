/**
 * tokens.js — Espelho JS da fundação de tokens · Salutis Care OS
 * ============================================================================
 * DS v1.0.0 · Espelho de `tokens.css`. Decisões: ADR-DS-001 (D1–D8, D21).
 *
 * PARA QUE SERVE: consumidores em JavaScript puro que não conseguem resolver
 * custom property no contexto em que rodam — Recharts (`stroke`/`fill` em
 * SVG), canvas, geração de imagem, cálculo de cor. Mesmo papel que
 * `src/lib/designTokens.js` cumpre para a camada legada.
 *
 * PARA QUE NÃO SERVE: componente React da biblioteca. Componente consome o
 * token via classe Tailwind `ds-*` ou `var(--ds-*)` — nunca importa daqui.
 * Importar valor daqui para estilizar componente é valor compilado, e quebra
 * o Tema Global (regra 5 do handoff).
 *
 * SINCRONIA: `tokens.css` é a fonte de verdade. Este arquivo repete os
 * mesmos pares nome→valor, e `tokens.parity.test.js` falha se um dos dois
 * divergir do outro — em nome, valor ou quantidade. Não há caminho suportado
 * para importar valores de CSS em JS no Vite sem plugin novo (proibido pela
 * regra 7), por isso a duplicação é intencional e vigiada por teste.
 */

/**
 * Todos os tokens do bloco `:root` de tokens.css, na mesma ordem.
 * Valores são a string CSS crua — inclusive referências `var(...)`.
 * Para obter o valor final resolvido, use `resolveDsToken()`.
 */
export const DS_TOKENS = Object.freeze({
  // 0 · Versão
  '--ds-version': '"1.0.0"',

  // 1 · Marca
  '--ds-brand-primary': '#0f766e',

  // 2 · Cor — escala institucional
  '--ds-color-teal-50': '#f0fdfa',
  '--ds-color-teal-100': '#ccfbf1',
  '--ds-color-teal-200': '#99f6e4',
  '--ds-color-teal-300': '#5eead4',
  '--ds-color-teal-400': '#3fbfb2',
  '--ds-color-teal-500': '#2da39a',
  '--ds-color-teal-600': '#14867e',
  '--ds-color-teal-700': 'var(--ds-brand-primary)',
  '--ds-color-teal-800': '#115e59',
  '--ds-color-teal-900': '#134e4a',

  // 3 · Cor — chrome (navy)
  '--ds-color-navy-300': '#c3d0dc',
  '--ds-color-navy-400': '#8fa3b5',
  '--ds-color-navy-500': '#5a7285',
  '--ds-color-navy-600': '#334155',
  '--ds-color-navy-700': '#16293d',
  '--ds-color-navy-900': '#0d1b2a',

  // 4 · Cor — conteúdo (neutros)
  '--ds-color-neutral-50': '#f8fafc',
  '--ds-color-neutral-100': '#f1f5f9',
  '--ds-color-neutral-200': '#dde3ea',
  '--ds-color-neutral-300': '#c9d2dc',
  '--ds-color-neutral-400': '#8296a8',
  '--ds-color-neutral-500': '#5a6b7d',
  '--ds-color-neutral-700': '#334155',
  '--ds-color-neutral-900': '#0d1b2a',

  // 5 · Estruturais
  '--ds-border-hairline': '#eef2f6',
  '--ds-border-surface': 'var(--ds-color-neutral-200)',
  '--ds-border-control': 'var(--ds-color-neutral-300)',
  // BRAND-001 (2026-08-01) — mirror de --ds-bg-content (tokens.css, seção 5).
  // Ver comentário completo lá; aqui só o espelho exigido por
  // tokens.parity.test.js (mesmo nome/valor/posição relativa).
  '--ds-bg-content': '#f4f6f8',

  // 6 · Cor de texto (D1)
  '--ds-text-color-primary': 'var(--ds-color-neutral-900)',
  '--ds-text-color-secondary': 'var(--ds-color-neutral-700)',
  '--ds-text-color-muted': 'var(--ds-color-neutral-500)',
  '--ds-text-color-disabled': '#94a3b8',
  '--ds-text-color-inverse': '#ffffff',

  // 7 · Cor semântica
  '--ds-semantic-positive-bg': 'var(--ds-color-teal-100)',
  '--ds-semantic-positive-fg': 'var(--ds-color-teal-800)',
  '--ds-semantic-attention-bg': '#fef3c7',
  '--ds-semantic-attention-fg': '#92400e',
  '--ds-semantic-critical-bg': '#ffe4e6',
  '--ds-semantic-critical-fg': '#9f1239',
  '--ds-semantic-info-bg': '#e0eaf5',
  '--ds-semantic-info-fg': '#1e40af',
  '--ds-semantic-neutral-bg': '#eef2f6',
  '--ds-semantic-neutral-fg': 'var(--ds-color-neutral-500)',

  // 8 · Ações e sinais
  '--ds-action-danger': '#e11d48',
  '--ds-action-danger-hover': '#9f1239',
  '--ds-signal-attention': '#fbbf24',
  '--ds-signal-ok': '#34d399',

  // 9 · Gradientes
  '--ds-gradient-chrome': 'linear-gradient(96deg, #0d1b2a 0%, #123f3e 52%, #115e59 100%)',
  '--ds-gradient-brand': 'linear-gradient(115deg, #16293d 0%, #0f766e 62%, #2da39a 100%)',
  '--ds-gradient-quiet': 'linear-gradient(180deg, #f0fdfa 0%, #ffffff 100%)',

  // 10 · Tipografia — famílias
  '--ds-font-sans': '"IBM Plex Sans", system-ui, sans-serif',
  '--ds-font-mono': '"IBM Plex Mono", monospace',

  // 11 · Tipografia — escala (D2)
  '--ds-text-display-size': '32px',
  '--ds-text-display-weight': '700',
  '--ds-text-display-lh': '1.15',
  '--ds-text-display-ls': '-0.025em',

  '--ds-text-h1-size': '20px',
  '--ds-text-h1-weight': '600',
  '--ds-text-h1-lh': '1.25',
  '--ds-text-h1-ls': '-0.02em',

  '--ds-text-h2-size': '16px',
  '--ds-text-h2-weight': '600',
  '--ds-text-h2-lh': '1.3',
  '--ds-text-h2-ls': '0em',

  '--ds-text-h3-size': '14px',
  '--ds-text-h3-weight': '600',
  '--ds-text-h3-lh': '1.35',
  '--ds-text-h3-ls': '0em',

  '--ds-text-body-size': '13px',
  '--ds-text-body-weight': '400',
  '--ds-text-body-lh': '1.5',
  '--ds-text-body-ls': '0em',

  '--ds-text-body-strong-size': '13px',
  '--ds-text-body-strong-weight': '600',
  '--ds-text-body-strong-lh': '1.5',
  '--ds-text-body-strong-ls': '0em',

  '--ds-text-table-size': '13px',
  '--ds-text-table-weight': '400',
  '--ds-text-table-lh': '1.35',
  '--ds-text-table-ls': '0em',

  '--ds-text-small-size': '12px',
  '--ds-text-small-weight': '400',
  '--ds-text-small-lh': '1.45',
  '--ds-text-small-ls': '0em',

  '--ds-text-numeric-size': '13px',
  '--ds-text-numeric-weight': '500',
  '--ds-text-numeric-lh': '1.35',
  '--ds-text-numeric-ls': '0em',
  '--ds-text-numeric-family': 'var(--ds-font-mono)',

  '--ds-text-kpi-size': '24px',
  '--ds-text-kpi-weight': '600',
  '--ds-text-kpi-lh': '1.25',
  '--ds-text-kpi-ls': '0em',
  '--ds-text-kpi-family': 'var(--ds-font-mono)',

  '--ds-text-micro-size': '10px',
  '--ds-text-micro-weight': '500',
  '--ds-text-micro-lh': '1.2',
  '--ds-text-micro-ls': '0.12em',
  '--ds-text-micro-family': 'var(--ds-font-mono)',

  // Rodapés (Sidebar institucional + AppFooter global) — 2026-08-02.
  // AUDITORIA DE TESTES (2026-08-02): espelho JS que faltava desde que este
  // bloco foi criado em tokens.css (ver comentário lá) — causa raiz de
  // tokens.parity.test.js falhando (176 vars em tokens.css vs 171 aqui).
  // Valores copiados literalmente de tokens.css, mesma posição/ordem.
  '--ds-text-footer-size': '11px',
  '--ds-text-footer-weight': '500',
  '--ds-text-footer-lh': '1.2',
  '--ds-text-footer-ls': '0.12em',
  '--ds-text-footer-family': 'var(--ds-font-sans)',

  // 12 · Espaço
  '--ds-space-1': '4px',
  '--ds-space-2': '8px',
  '--ds-space-3': '12px',
  '--ds-space-4': '16px',
  '--ds-space-6': '24px',
  '--ds-space-8': '32px',
  '--ds-space-12': '48px',

  // 13 · Raio
  '--ds-radius-xs': '2px',
  '--ds-radius-sm': '4px',
  '--ds-radius-md': '6px',
  '--ds-radius-shell': '20px',
  '--ds-radius-full': '9999px',

  // 14 · Sombra
  '--ds-shadow-control': '0 1px 2px rgba(13, 27, 42, 0.05)',
  '--ds-shadow-overlay': '0 8px 24px rgba(13, 27, 42, 0.1)',

  // 15 · Tamanhos de controle
  '--ds-size-control-compact': '28px',
  '--ds-size-control': '32px',
  '--ds-size-control-touch': '44px',
  '--ds-size-row': '32px',
  '--ds-size-row-header': '32px',
  '--ds-size-toolbar': '36px',
  '--ds-size-card-header': '36px',
  '--ds-size-chrome': '56px',
  '--ds-size-sidebar': '240px',
  '--ds-size-sidebar-collapsed': '56px',
  '--ds-size-badge': '20px',
  '--ds-size-chip': '24px',
  '--ds-size-icon': '16px',

  // 16 · Motion
  '--ds-motion-press': '80ms',
  '--ds-motion-fast': '120ms',
  '--ds-motion-base': '180ms',
  '--ds-motion-shell': '240ms',
  '--ds-ease-out': 'cubic-bezier(0, 0, 0.2, 1)',
  '--ds-ease-shell': 'cubic-bezier(0.2, 0.8, 0.2, 1)',
  '--ds-motion-spinner': '800ms',
  '--ds-motion-skeleton': '1200ms',

  // 17 · Z-index — WAVE 4.5 (2026-07-28): dropdown subiu de 30 para 55
  // (entre modal e toast). Motivo completo em tokens.css e ADR-DS-005
  // (adendo): dropdown é quase sempre a camada mais interna de um
  // aninhamento (Select dentro de Dialog, ~50 telas via BaseModal) — a
  // ordem antiga deixava o palco do Dialog por cima do painel do Select,
  // aceitando visual mas não clique. Mesma ordem em tokens.css — os dois
  // arquivos são a MESMA fonte, nunca divergir um do outro.
  '--ds-z-base': '0',
  '--ds-z-sticky': '10',
  '--ds-z-chrome': '20',
  '--ds-z-drawer': '40',
  '--ds-z-modal': '50',
  '--ds-z-dropdown': '55',
  '--ds-z-toast': '60',
  '--ds-z-tooltip': '70',

  // 18 · Opacidade
  '--ds-opacity-disabled': '0.45',
  '--ds-opacity-overlay': '0.5',
  '--ds-opacity-skeleton': '0.08',
  '--ds-opacity-skeleton-peak': '0.16',

  // 19 · Grade
  '--ds-grid-columns': '12',
  '--ds-grid-gutter': 'var(--ds-space-4)',
  '--ds-grid-margin': 'var(--ds-space-6)',
  '--ds-content-max': '1680px',

  // 20 · Breakpoints
  '--ds-breakpoint-sm': '640px',
  '--ds-breakpoint-md': '1024px',
  '--ds-breakpoint-lg': '1280px',
  '--ds-breakpoint-xl': '1600px',

  // 21 · Escala categórica — DS-006 (ADR-DS-003). Rótulo de conjunto, sem
  // carga semântica. Ordinal de propósito: sobrevive à repintura.
  '--ds-categorical-1-bg': '#ede9fe',
  '--ds-categorical-1-fg': '#5b21b6',
  '--ds-categorical-2-bg': '#cffafe',
  '--ds-categorical-2-fg': '#155e75',
  '--ds-categorical-3-bg': '#ecfccb',
  '--ds-categorical-3-fg': '#3f6212',
  '--ds-categorical-4-bg': '#ffedd5',
  '--ds-categorical-4-fg': '#9a3412',
  '--ds-categorical-5-bg': '#fce7f3',
  '--ds-categorical-5-fg': '#9d174d',
  '--ds-categorical-6-bg': '#e0e7ff',
  '--ds-categorical-6-fg': '#3730a3',
  '--ds-categorical-7-bg': '#f0e6dd',
  '--ds-categorical-7-fg': '#78503c',
  '--ds-categorical-8-bg': '#dbe4ec',
  '--ds-categorical-8-fg': '#3d5266',

  // 22 · Taxonomia de negócio — filete do Card (E-02 ampliação · SDP-PO-015,
  // 2026-08-16). Ver tokens.css para o racional completo (por que é um
  // prefixo próprio, distinto de --ds-semantic-/--ds-categorical-/
  // DOMAIN_PALETTES). Valores idênticos, byte a byte, a ALERTA_TIPO_CORES
  // (lib/statusColors.js), que os introduziu horas antes só para a Central
  // de Alertas.
  '--ds-taxonomy-recebimento-fg': '#1b6b52',
  '--ds-taxonomy-recebimento-bg': '#dff0e8',
  '--ds-taxonomy-pagamento-fg': '#9f2b2b',
  '--ds-taxonomy-pagamento-bg': '#f7e4e2',
  '--ds-taxonomy-documento-fg': '#755a2e',
  '--ds-taxonomy-documento-bg': '#f3ebdc',
  '--ds-taxonomy-assistencial-fg': '#9a4526',
  '--ds-taxonomy-assistencial-bg': '#fae7de',
  '--ds-taxonomy-conflito-fg': '#7b3a5e',
  '--ds-taxonomy-conflito-bg': '#f3e3ec',
  // CORREÇÃO (2026-08-16, mesmo dia) — ver tokens.css: "operação/cobertura"
  // ganhou cor própria (teal institucional, = --ds-brand-primary); as outras
  // categorias que a correção acrescentou reaproveitam attention/positive/
  // info, que já existiam.
  '--ds-taxonomy-operacional-fg': '#0f766e',
  '--ds-taxonomy-operacional-bg': '#ecfdf7',
});

/**
 * Tokens redefinidos no MODO WHITE-LABEL (`[data-ds-tenant="derived"]`).
 * O produto padrão nunca opera neste modo — ver ADR-DS-001 · D6.
 * Espelha o segundo bloco de tokens.css; os nomes são necessariamente um
 * subconjunto de DS_TOKENS (modo derivado nunca cria token novo).
 */
export const DS_TOKENS_DERIVED = Object.freeze({
  '--ds-color-teal-50': 'color-mix(in srgb, var(--ds-brand-primary) 4%, #ffffff)',
  '--ds-color-teal-100': 'color-mix(in srgb, var(--ds-brand-primary) 12%, #ffffff)',
  '--ds-color-teal-500': 'color-mix(in srgb, var(--ds-brand-primary) 76%, #ffffff)',
  '--ds-color-teal-600': 'color-mix(in srgb, var(--ds-brand-primary) 90%, #ffffff)',
  '--ds-color-teal-800': 'color-mix(in srgb, var(--ds-brand-primary) 88%, #000000)',
  '--ds-color-teal-900': 'color-mix(in srgb, var(--ds-brand-primary) 76%, #000000)',
  '--ds-gradient-chrome':
    'linear-gradient( 96deg, var(--ds-color-navy-900) 0%, color-mix(in srgb, var(--ds-color-navy-900) 50%, var(--ds-brand-primary)) 52%, var(--ds-color-teal-800) 100% )',
  '--ds-gradient-brand':
    'linear-gradient( 115deg, var(--ds-color-navy-700) 0%, var(--ds-brand-primary) 62%, var(--ds-color-teal-500) 100% )',
  '--ds-gradient-quiet':
    'linear-gradient(180deg, var(--ds-color-teal-50) 0%, #ffffff 100%)',
});

/** Versão da fundação. Congelada por ADR-DS-001 · D21. */
export const DS_VERSION = '1.0.0';

const VAR_REF = /^var\(\s*(--[a-z0-9-]+)\s*\)$/i;

/**
 * Monta a tabela de resolução conforme o modo e a camada pedidos.
 * `extra` recebe a camada 3 (tokens de componente), que vive em
 * `components.js` — invertido para não criar ciclo de importação.
 */
function tabela(options) {
  return {
    ...DS_TOKENS,
    ...(options.derived ? DS_TOKENS_DERIVED : {}),
    ...(options.extra || {}),
  };
}

/**
 * Resolve um token seguindo a cadeia de `var(...)` até o valor final.
 *
 * Usar só onde custom property não funciona (SVG de gráfico, canvas). Em
 * componente, consuma `var(--ds-*)` ou a classe Tailwind `ds-*`.
 *
 * @param {string} name Nome do token, com os dois hífens (`--ds-space-4`).
 * @param {{ derived?: boolean, extra?: object }} [options] `derived: true`
 *   resolve no modo white-label — o produto padrão nunca passa esta flag.
 *   `extra` acrescenta uma camada (ver `resolveDsComponentToken`).
 * @returns {string} Valor final, ou string vazia se o token não existir.
 */
export function resolveDsToken(name, options = {}) {
  const table = tabela(options);
  let current = table[name];
  // A cadeia real tem no máximo 2 saltos; o teto evita laço infinito caso
  // uma edição futura introduza referência circular (o teste de contrato
  // também cobre esse caso).
  for (let hops = 0; hops < 10; hops += 1) {
    if (typeof current !== 'string') return '';
    const match = VAR_REF.exec(current.trim());
    if (!match) return current;
    current = table[match[1]];
  }
  return '';
}

/**
 * Lista os tokens de que um token depende, direta ou transitivamente.
 * Usado pelo teste de Tema Global para provar que a cadeia chega (ou não
 * chega) a `--ds-brand-primary` em cada modo.
 *
 * @param {string} name
 * @param {{ derived?: boolean, extra?: object }} [options]
 * @returns {string[]}
 */
export function dsTokenDependencies(name, options = {}) {
  const table = tabela(options);
  const found = new Set();
  const walk = (token, depth) => {
    if (depth > 10) return;
    const value = table[token];
    if (typeof value !== 'string') return;
    const refs = value.match(/var\(\s*(--[a-z0-9-]+)/gi) || [];
    refs.forEach((raw) => {
      const ref = raw.replace(/var\(\s*/i, '');
      if (found.has(ref)) return;
      found.add(ref);
      walk(ref, depth + 1);
    });
  };
  walk(name, 0);
  return [...found];
}
