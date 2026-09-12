/**
 * bridge.js — Ponte Theme Global (legado) ↔ Design System · D26
 * ============================================================================
 * DS v1.0.0 · ADR-DS-001 · Emendas D22–D28.
 *
 * PROBLEMA QUE RESOLVE
 * Enquanto `components/ui/` e `design-system/` coexistem, o administrador não
 * pode ter de configurar a mesma coisa duas vezes. Um campo do Theme Global
 * precisa pintar os dois mundos, sem campo novo na interface (D27) e sem que
 * o usuário perceba a migração (D26).
 *
 * POR QUE NÃO É UM FALLBACK DE CSS
 * A forma `--ds-button-primary-bg: var(--button-primary-bg, <padrão DS>)` foi
 * avaliada e rejeitada. Os tokens legados estão SEMPRE declarados em
 * `index.css` (bloco "Tema Global 2.0"), então o fallback nunca seria
 * alcançado e o padrão do Design System nunca valeria. Pior: três variantes
 * herdariam a cor errada — `--button-secondary-bg` vale `hsl(var(--secondary))`
 * (teal), enquanto a secundária do DS é branca com borda; `--button-outline-bg`
 * vale `hsl(var(--background))`, enquanto a do DS é transparente.
 *
 * COMO FUNCIONA
 * A ponte é uma tabela: campo do Theme Global → token DS. Na Etapa 1.1,
 * `applyThemeToDom()` passa a percorrer esta tabela e escrever também o token
 * DS quando o campo tiver valor. Enquanto o campo estiver vazio — o padrão de
 * fábrica de todos os campos do Tema Global 2.0 — nada é escrito e o Design
 * System renderiza com sua identidade congelada.
 *
 * ESTE ARQUIVO NÃO APLICA NADA. É a declaração, testada por contrato, para
 * que a Etapa 1.1 seja uma ligação e não uma reinterpretação.
 */

/**
 * @typedef {object} BridgeEntry
 * @property {string} token      Token DS de destino (camada 3, ou camada 1
 *                               quando o campo é de marca).
 * @property {string[]} [tokensAdicionais] Outros destinos do MESMO campo.
 *                               Existe porque um campo legado pode governar
 *                               mais de um papel: `borderColor` pinta
 *                               `--border` e `--input` no legado, ou seja, a
 *                               borda do container E a do campo.
 * @property {'raw'|'hsl'} format Como o valor do campo chega: `raw` é cor
 *                               direta (hex/rgb); `hsl` é tripla HSL sem
 *                               função, do padrão shadcn ("175 78% 26%"),
 *                               que precisa ser embrulhada em `hsl()`.
 * @property {string} nota       Por que este mapeamento existe.
 */

/**
 * Mapa oficial. Chave = campo de `BRANDING_THEME_FIELDS`
 * (`lib/configurationEngine.js`). Valor = destino no Design System.
 *
 * @type {Readonly<Record<string, BridgeEntry>>}
 */
export const DS_THEME_BRIDGE = Object.freeze({
  // ── Marca ────────────────────────────────────────────────────────────────
  // O campo que já controla a cor institucional passa a alimentar o token de
  // entrada do white-label. Um campo, a cadeia inteira: ação primária, link,
  // foco e — no modo derivado — escala e gradientes.
  primary: {
    token: '--ds-brand-primary',
    format: 'hsl',
    nota: 'Cor institucional. Origem da escala no modo white-label (D6).',
  },

  // ── Botões · primary ─────────────────────────────────────────────────────
  btnPrimaryBg: { token: '--ds-button-primary-bg', format: 'raw', nota: 'Slot equivalente ao legado --button-primary-bg.' },
  btnPrimaryText: { token: '--ds-button-primary-text', format: 'raw', nota: 'Slot equivalente ao legado --button-primary-text.' },
  btnPrimaryHover: { token: '--ds-button-primary-hover', format: 'raw', nota: 'Slot equivalente ao legado --button-primary-hover.' },
  btnPrimaryActive: { token: '--ds-button-primary-active', format: 'raw', nota: 'Slot equivalente ao legado --button-primary-active.' },
  btnPrimaryDisabled: { token: '--ds-button-primary-disabled', format: 'raw', nota: 'Slot equivalente ao legado --button-primary-disabled.' },
  btnPrimaryBorder: { token: '--ds-button-primary-border', format: 'raw', nota: 'Slot equivalente ao legado --button-primary-border.' },

  // ── Botões · secondary ───────────────────────────────────────────────────
  btnSecondaryBg: { token: '--ds-button-secondary-bg', format: 'raw', nota: 'Slot equivalente ao legado --button-secondary-bg.' },
  btnSecondaryText: { token: '--ds-button-secondary-text', format: 'raw', nota: 'Slot equivalente ao legado --button-secondary-text.' },
  btnSecondaryHover: { token: '--ds-button-secondary-hover', format: 'raw', nota: 'Slot equivalente ao legado --button-secondary-hover.' },
  btnSecondaryActive: { token: '--ds-button-secondary-active', format: 'raw', nota: 'Slot equivalente ao legado --button-secondary-active.' },
  btnSecondaryDisabled: { token: '--ds-button-secondary-disabled', format: 'raw', nota: 'Slot equivalente ao legado --button-secondary-disabled.' },
  btnSecondaryBorder: { token: '--ds-button-secondary-border', format: 'raw', nota: 'Slot equivalente ao legado --button-secondary-border.' },

  // ── Botões · outline ─────────────────────────────────────────────────────
  btnOutlineBg: { token: '--ds-button-outline-bg', format: 'raw', nota: 'Slot equivalente ao legado --button-outline-bg.' },
  btnOutlineText: { token: '--ds-button-outline-text', format: 'raw', nota: 'Slot equivalente ao legado --button-outline-text.' },
  btnOutlineHover: { token: '--ds-button-outline-hover', format: 'raw', nota: 'Slot equivalente ao legado --button-outline-hover.' },
  btnOutlineActive: { token: '--ds-button-outline-active', format: 'raw', nota: 'Slot equivalente ao legado --button-outline-active.' },
  btnOutlineDisabled: { token: '--ds-button-outline-disabled', format: 'raw', nota: 'Slot equivalente ao legado --button-outline-disabled.' },
  btnOutlineBorder: { token: '--ds-button-outline-border', format: 'raw', nota: 'Slot equivalente ao legado --button-outline-border.' },

  // ── Botões · ghost ───────────────────────────────────────────────────────
  btnGhostBg: { token: '--ds-button-ghost-bg', format: 'raw', nota: 'Slot equivalente ao legado --button-ghost-bg.' },
  btnGhostText: { token: '--ds-button-ghost-text', format: 'raw', nota: 'Slot equivalente ao legado --button-ghost-text.' },
  btnGhostHover: { token: '--ds-button-ghost-hover', format: 'raw', nota: 'Slot equivalente ao legado --button-ghost-hover.' },
  btnGhostActive: { token: '--ds-button-ghost-active', format: 'raw', nota: 'Slot equivalente ao legado --button-ghost-active.' },
  btnGhostDisabled: { token: '--ds-button-ghost-disabled', format: 'raw', nota: 'Slot equivalente ao legado --button-ghost-disabled.' },
  btnGhostBorder: { token: '--ds-button-ghost-border', format: 'raw', nota: 'Slot equivalente ao legado --button-ghost-border.' },

  // ── Botões · danger e success — D27, sem campo novo ──────────────────────
  // O Theme Global não tem seção para estas duas variantes. Em vez de criar
  // campo, elas reutilizam os campos semânticos que já existem: quem muda a
  // cor de erro do sistema muda o botão destrutivo, que é o comportamento
  // esperado e o que impede dois vermelhos diferentes no mesmo produto.
  semanticErrorColor: { token: '--ds-button-danger-bg', format: 'raw', nota: 'D27 — reaproveita o campo semântico de erro; nenhum campo novo.' },
  semanticErrorText: { token: '--ds-button-danger-text', format: 'raw', nota: 'D27 — tinta do botão destrutivo.' },
  semanticSuccessColor: { token: '--ds-button-success-bg', format: 'raw', nota: 'D27 — reaproveita o campo semântico de sucesso.' },
  semanticSuccessText: { token: '--ds-button-success-text', format: 'raw', nota: 'D27 — tinta do botão de sucesso.' },

  // ── Campos (P3, aprovada em 2026-07-26) ──────────────────────────────────
  // O Theme Global tem UM conjunto de campos de input; o Design System tem
  // quatro variantes. O mapeamento aponta para `default`, que é a aparência
  // congelada do Cap. 4 e a única com equivalente no legado. `filled`,
  // `outline` e `ghost` são variantes exclusivas do DS (D31) e permanecem nos
  // seus Valores Institucionais Default — não há campo no editor que as
  // descreva, e inventar um contrariaria D27.
  inputBg: { token: '--ds-field-default-bg', format: 'raw', nota: 'Slot equivalente ao legado --input-bg.' },
  inputText: { token: '--ds-field-text', format: 'raw', nota: 'Slot equivalente ao legado --input-text.' },
  inputPlaceholderColor: { token: '--ds-field-placeholder', format: 'raw', nota: 'Slot equivalente ao legado --input-placeholder-color.' },
  inputFocusBorderColor: { token: '--ds-field-focus-border', format: 'raw', nota: 'Slot equivalente ao legado --input-focus-border-color.' },
  inputDisabledBg: { token: '--ds-field-disabled-bg', format: 'raw', nota: 'Slot equivalente ao legado --input-disabled-bg.' },
  inputDisabledText: { token: '--ds-field-disabled-text', format: 'raw', nota: 'Slot equivalente ao legado --input-disabled-text.' },
  // `borderColor` alimenta `--border` E `--input` no legado — ou seja, a
  // borda do container e a do campo, com o mesmo valor. Na camada 3 isso são
  // dois tokens, e o campo governa os dois (P10, Fase 5.2).
  borderColor: {
    token: '--ds-field-default-border',
    tokensAdicionais: ['--ds-card-border'],
    format: 'raw',
    nota: 'Legado --border (container/card) + --input (campo): um campo, dois papéis.',
  },

  // ── Cards (P10, Fase 5.2) ────────────────────────────────────────────────
  // `cardHeaderBg` e `cardFooterBg` NÃO entram: no Design System o cabeçalho
  // e o rodapé do card são transparentes por anatomia — o que os separa é o
  // hairline, não um fundo (Cap. 5). Criar token de fundo para eles mudaria a
  // anatomia congelada, e anatomia não é configurável (D22).
  cardBg: { token: '--ds-card-bg', format: 'raw', nota: 'Slot equivalente ao legado --card-bg.' },

  // ── Geometria ────────────────────────────────────────────────────────────
  radiusButtons: { token: '--ds-button-radius', format: 'raw', nota: 'Slot equivalente ao legado --button-radius.' },
  radiusInputs: { token: '--ds-field-radius', format: 'raw', nota: 'Slot equivalente ao legado --input-radius.' },
  radiusCards: { token: '--ds-card-radius', format: 'raw', nota: 'Slot equivalente ao legado --card-radius.' },
});

/**
 * Campos do Theme Global que a ponte cobre. Ordem estável para o contrato.
 * @type {string[]}
 */
export const DS_BRIDGED_FIELDS = Object.freeze(Object.keys(DS_THEME_BRIDGE));

/**
 * Todos os tokens DS que um campo do Theme Global governa.
 *
 * A maioria governa um só. `borderColor` governa dois, porque no legado ele
 * pinta `--border` e `--input` com o mesmo valor — e na camada 3 esses são
 * papéis distintos (borda de card e borda de campo).
 *
 * @param {string} field
 * @returns {string[]} vazio quando o campo não é coberto pela ponte.
 */
export function tokensDoCampo(field) {
  const entry = DS_THEME_BRIDGE[field];
  if (!entry) return [];
  return [entry.token, ...(entry.tokensAdicionais ?? [])];
}

/**
 * Converte o valor de um campo do Theme Global no valor CSS a gravar nos
 * tokens DS correspondentes. Função pura — `applyThemeToDom()` a chama sem
 * duplicar regra.
 *
 * @param {string} field Nome do campo em BRANDING_THEME_FIELDS.
 * @param {string} value Valor bruto vindo das preferências.
 * @returns {{ token: string, tokens: string[], value: string } | null} `null`
 *   quando o campo não é coberto pela ponte ou está vazio — e campo vazio
 *   significa "sem override", que é o padrão de fábrica.
 */
export function bridgeThemeField(field, value) {
  const entry = DS_THEME_BRIDGE[field];
  if (!entry) return null;
  if (value === undefined || value === null || value === '') return null;
  return {
    // `token` permanece por retrocompatibilidade: é o destino principal, e
    // era a forma única antes de a ponte precisar governar dois papéis.
    token: entry.token,
    tokens: tokensDoCampo(field),
    value: entry.format === 'hsl' ? `hsl(${value})` : value,
  };
}
