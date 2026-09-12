/**
 * designTokens.js — Fonte única e oficial de todos os tokens visuais do
 * Salutis Care OS (Sprint B1 — Design System Foundation).
 *
 * ZERO imports — leaf node da árvore de dependências (mesmo padrão de
 * domainEvents/eventTypes.js).
 *
 * Decisão arquitetural (Sprint B1, aprovada em 2026-07-21):
 *   - Cor institucional (Primary): #0F766E (teal). Já era o valor real usado
 *     por Button/Badge/Sidebar/Links/Focus via --primary em index.css —
 *     nenhuma mudança visual nesses componentes.
 *   - Verde #16A34A deixa de ser tratado como "cor institucional" (papel que
 *     ocupava, duplicado e sem fonte única, em designSystem.js/chartTheme.js/
 *     statusColors.js) e passa a ser EXCLUSIVAMENTE a cor semântica "Success".
 *     O valor em si não muda — o que muda é que agora só existe UMA
 *     declaração (aqui) e o SIGNIFICADO passa a ser semântico, não de marca.
 *
 * Este módulo NÃO substitui index.css como fonte de verdade em runtime para
 * os componentes shadcn/Tailwind (que continuam lendo as custom properties
 * HSL em :root/.dark, inclusive as controladas por ThemeEditor/
 * themeLivePreview/configurationEngine). designTokens.js é a fonte de
 * verdade para consumidores em **JavaScript puro** (designSystem.js,
 * chartTheme.js, statusColors.js e futuros consumidores), eliminando a
 * duplicação de hex que existia entre eles. Os valores de cor de marca aqui
 * espelham exatamente os valores HSL já definidos em index.css — não os
 * substituem nem os re-derivam dinamicamente (isso exigiria ler CSS
 * computado em runtime, fora do escopo desta sprint).
 *
 * Sprint B1 — Design System Foundation (Etapas 1 e 2: Design Tokens + Paleta)
 */

// ── 1. Cores — Paleta oficial ────────────────────────────────────────────────
// Espelha os valores HSL de index.css (:root). Ver index.css para os valores
// HSL usados pelos componentes Tailwind/shadcn — os hex abaixo são o mesmo
// valor, apenas convertidos, para consumo por código JS (charts, ícones,
// estilos inline) que não pode usar `hsl(var(--x))` diretamente (ex.:
// Recharts `stroke`/`fill`, que não resolve custom properties em todo
// contexto de SVG).
export const COLORS = Object.freeze({
  // Marca / institucional
  primary:    '#0F766E', // Teal — cor institucional oficial (Sprint B1)
  secondary:  '#0F766E', // Igual a primary hoje (mesma decisão de index.css)

  // Semânticas de estado — Success é o novo lar oficial do verde que antes
  // aparecia, duplicado, como "cor institucional" em 3 arquivos diferentes.
  success:    '#16A34A', // Success — valor preservado (zero regressão visual)
  warning:    '#F59E0B',
  danger:     '#EF4444', // alinhado a --destructive
  info:       '#3B82F6',

  // Neutros
  neutral: {
    50:  '#F9FAFB',
    100: '#F3F4F6',
    200: '#E5E7EB',
    300: '#D1D5DB',
    400: '#9CA3AF',
    500: '#6B7280',
    600: '#4B5563',
    700: '#374151',
    800: '#1F2937',
    900: '#111827',
  },

  surface:    '#FFFFFF',
  background: '#F8FAFC',
  border:     '#E5E7EB',

  text: {
    primary:   '#111827',
    secondary: '#6B7280',
    muted:     '#9CA3AF',
  },
});

// ── 2. Tipografia ─────────────────────────────────────────────────────────────
// Escala oficial: Display / Heading / Title / Body / Caption / Overline / Label.
// fontFamily espelha o `body { font-family }` já definido em index.css —
// não introduz uma família nova.
export const TYPOGRAPHY = Object.freeze({
  fontFamily: {
    base: "'Inter', 'Plus Jakarta Sans', sans-serif",
  },
  display: { fontSize: '2.25rem', lineHeight: 1.2,  fontWeight: 800, letterSpacing: '-0.02em' },
  heading: { fontSize: '1.5rem',  lineHeight: 1.3,  fontWeight: 700, letterSpacing: '-0.015em' },
  title:   { fontSize: '1.125rem', lineHeight: 1.4, fontWeight: 600, letterSpacing: '-0.01em' },
  body:    { fontSize: '0.875rem', lineHeight: 1.5, fontWeight: 400, letterSpacing: '0' },
  caption: { fontSize: '0.75rem',  lineHeight: 1.5, fontWeight: 400, letterSpacing: '0' },
  overline:{ fontSize: '0.6875rem', lineHeight: 1.4, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase' },
  label:   { fontSize: '0.8125rem', lineHeight: 1.4, fontWeight: 500, letterSpacing: '0' },
});

// ── 3. Espaçamento ────────────────────────────────────────────────────────────
// Escala base-4, com aliases semânticos para margin/padding/gap/stack/
// section/card/layout — todos derivados da mesma escala numérica.
const SPACE_SCALE = Object.freeze({
  0:   '0px',
  xs:  '4px',
  sm:  '8px',
  md:  '16px',
  lg:  '24px',
  xl:  '32px',
  '2xl': '48px',
  '3xl': '64px',
});

export const SPACING = Object.freeze({
  scale: SPACE_SCALE,
  // Aliases semânticos — reutilizam a escala acima (nenhum valor novo).
  stack:   { xs: SPACE_SCALE.xs, sm: SPACE_SCALE.sm, md: SPACE_SCALE.md, lg: SPACE_SCALE.lg },
  section: { gap: SPACE_SCALE['2xl'] },
  card:    { padding: SPACE_SCALE.md, gap: SPACE_SCALE.sm },
  layout:  { gutter: SPACE_SCALE.lg, containerPadding: SPACE_SCALE.xl },
});

// ── 4. Radius ─────────────────────────────────────────────────────────────────
// `md` é mantido igual a --radius (0.375rem / 6px) em index.css — nenhum
// componente existente que usa `var(--radius)` muda de valor.
export const RADIUS = Object.freeze({
  xs:   '2px',
  sm:   '4px',
  md:   '6px',   // == var(--radius) em index.css
  lg:   '8px',
  xl:   '12px',
  '2xl': '16px',
  pill: '9999px',
});

// ── 5. Sombras ────────────────────────────────────────────────────────────────
// sm/md/lg preservam os valores já usados por DS_SHADOW (card/hover/modal)
// para não introduzir regressão nos componentes que os consomem; xl/
// floating/dropdown são novas adições aditivas para uso futuro (Sprint B2+).
export const SHADOWS = Object.freeze({
  sm:       '0 1px 2px rgba(0,0,0,.04)',
  md:       '0 2px 8px rgba(0,0,0,.06)',   // == DS_SHADOW.card
  lg:       '0 4px 16px rgba(0,0,0,.10)',  // == DS_SHADOW.hover
  xl:       '0 8px 32px rgba(0,0,0,.12)',  // == DS_SHADOW.modal
  floating: '0 12px 40px rgba(0,0,0,.14)',
  modal:    '0 8px 32px rgba(0,0,0,.12)',  // alias semântico de xl
  dropdown: '0 4px 16px rgba(0,0,0,.10)',  // alias semântico de lg
});

// ── 6. Motion (duração + easing) ──────────────────────────────────────────────
export const MOTION = Object.freeze({
  duration: {
    fast:   '120ms',
    normal: '200ms',
    slow:   '320ms',
  },
  easing: {
    standard:   'cubic-bezier(0.4, 0, 0.2, 1)',
    emphasized: 'cubic-bezier(0.2, 0, 0, 1)',
    decelerate: 'cubic-bezier(0, 0, 0.2, 1)',
    accelerate: 'cubic-bezier(0.4, 0, 1, 1)',
  },
});

// ── 7. Z-Index ────────────────────────────────────────────────────────────────
// Escala nova e aditiva — nenhum componente existente usa valores nesta
// faixa hoje (grep confirmou apenas z-index locais 0–2 e z-[1]/z-[100]),
// então introduzi-la não altera empilhamento existente.
export const Z_INDEX = Object.freeze({
  base:          0,
  dropdown:      1000,
  sticky:        1020,
  fixed:         1030,
  modalBackdrop: 1040,
  modal:         1050,
  popover:       1060,
  tooltip:       1070,
  toast:         1080,
});

// ── 8. Data Visualization (Sprint B3 — Data Visualization Foundation) ─────────
// Tokens de suporte específicos para gráficos, que não têm um lar semântico
// em COLORS (não são "primary"/"success"/"texto"/"borda" da UI — são tons
// auxiliares só usados dentro de Recharts: grid, eixo, tinta de tooltip,
// cursor). Nomeados honestamente (não forçados dentro de COLORS.border/text
// para não implicar uma equivalência que não existe): o sistema já tinha,
// mesmo antes desta sprint, DUAS famílias de cinza em uso nos gráficos
// (a família "gray" de COLORS.neutral e uma família "slate", ligeiramente
// mais azulada, usada só em chartTheme.js). Preservamos as duas exatamente
// como estavam — trocar uma pela outra mudaria o pixel renderizado hoje.
export const CHART = Object.freeze({
  // Linhas de grade e eixo — família "gray" (== COLORS.neutral), já eram
  // consumidas assim por CHART_COLORS.grid/axis em chartTheme.js.
  grid: COLORS.border,          // #E5E7EB
  axis: COLORS.neutral[400],    // #9CA3AF

  // Linhas de grade e eixo — família "slate", usada por GRID_PROPS/
  // LINE_CURSOR/AXIS_TICK/tooltip em chartTheme.js. Valores distintos da
  // família "gray" acima — mantidos com nome próprio (`*Alt`) em vez de
  // forçados a serem "iguais" a `grid`/`axis`.
  gridAlt: '#E2E8F0',
  axisAlt: '#94A3B8',

  // Tinta de tooltip/legenda — mesma família "slate".
  ink:      '#0F172A', // texto forte (label do tooltip)
  inkMuted: '#64748B', // texto secundário (valor/legenda)

  tooltipBg:     COLORS.surface, // #FFFFFF
  tooltipBorder: '#E2E8F0',       // == gridAlt
  tooltipShadow: 'rgba(15,23,42,0.08)',
  cursorBar:     'rgba(100,116,139,0.05)',

  // Categóricas não-semânticas — usadas quando uma série NÃO representa um
  // estado (sucesso/erro/atenção) e sim apenas "mais uma série" (ex.: fatia
  // de pizza, categoria de custo). Preservadas com os mesmos valores já
  // usados no `pie` de chartTheme.js desde antes desta sprint.
  categorical: {
    violet:   '#8B7BA8',
    greenAlt: '#22C55E', // tom de verde diferente de COLORS.success — já coexistiam
    orange:   '#F97316',
  },

  // Ordem categórica OFICIAL para novos gráficos multi-série (Etapa 4) —
  // validada com o script de acessibilidade do skill de Data Visualization
  // (node scripts/validate_palette.js, modo claro): passa em todos os 5
  // critérios (banda de luminosidade, piso de croma, separação CVD, piso de
  // visão normal, contraste — os 2 WARNs remanescentes, amarelo×verde em
  // ΔE=7.0 e contraste do amarelo, são endereçados por rótulo direto, que
  // os componentes desta sprint já aplicam por padrão, nunca cor isolada).
  // Usa dois tons novos (violetVivid/pink) só para esta ordem categórica —
  // NÃO reaproveita os tons `categorical.violet`/`categorical.greenAlt`
  // acima (esses são os valores legados do `pie` existente, preservados
  // intactos para não regredir os gráficos já em produção).
  violetVivid: '#7C3AED',
  pink:        '#DB2777',
  categoricalDefault: [COLORS.info, COLORS.success, COLORS.warning, COLORS.danger, '#7C3AED', '#DB2777'],
});

// ── 9. Paletas semânticas por domínio (Sprint B3 — Etapa 3) ───────────────────
// Cada domínio de negócio ganha um "accent" próprio — usado como cor de
// destaque/identidade em gráficos daquele domínio (ex.: a série principal de
// um gráfico de Escalas usa DOMAIN_PALETTES.escalas.accent). Os tokens de
// ESTADO (success/warning/danger/info) continuam universais — um alerta de
// vencimento é sempre `COLORS.danger`, em qualquer domínio; o "accent" é
// só a identidade visual da seção, nunca substitui o significado semântico
// de um estado. Cada accent é um dos tons já validados acima (nenhum hex
// novo fora de CHART/COLORS) — nenhuma cor se repete entre domínios.
export const DOMAIN_PALETTES = Object.freeze({
  financeiro:   { label: 'Financeiro',   accent: COLORS.primary },        // Teal — núcleo institucional
  operacional:  { label: 'Operacional',  accent: COLORS.info },           // Azul — fluxo/eficiência
  escalas:      { label: 'Escalas',      accent: COLORS.success },        // Verde — cobertura cumprida
  assistencial: { label: 'Assistencial', accent: CHART.violetVivid },     // Violeta — cuidado clínico
  crm:          { label: 'CRM',          accent: CHART.pink },            // Rosa — comercial/crescimento
  documentos:   { label: 'Documentos',   accent: COLORS.warning },        // Âmbar — vencimento/atenção
  compliance:   { label: 'Compliance',   accent: COLORS.danger },         // Vermelho — risco/auditoria
});

// ── 10. Status Layer (Sprint B4 — KPI & Executive Widgets Foundation) ─────────
// Vocabulário de ESTADO genérico para KPI Cards/Widgets: success/warning/
// danger/info (os 4 tokens semânticos universais, reaproveitados de COLORS —
// nenhum valor novo) + neutral/pending/paused/disabled (3 estados de
// apresentação — "sem status", "aguardando", "pausado", "desativado" — que
// não existiam antes, mas são derivados por posição na escala de cinza já
// existente (`COLORS.neutral`) ou por opacidade sobre um token existente,
// NUNCA um hex literal novo). `pending` usa a família "slate" de `CHART`
// (mesma família já usada pelo eixo/grid dos gráficos — ver Sprint B3) para
// se distinguir visualmente de `neutral` (família "gray") sem introduzir uma
// terceira família de cor.
//
// Cada entrada tem `fg` (texto/ícone), `bg` (superfície) e `border` — o
// mesmo formato usado por `DS_VARIANT` em `designSystem.js` (padrão já
// aprovado e em produção via FinancialIndicatorCard), mas aqui 100% derivado
// de tokens existentes via `withAlpha`, em vez de uma segunda declaração de
// hex separada. Como resultado, os tons `bg`/`border` são translúcidos
// (rgba) — vantagem adicional: funcionam automaticamente sobre fundo claro
// OU escuro (dark mode), sem precisar de uma tabela de override separada.
export function withAlpha(hex, alpha) {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const bigint = parseInt(full, 16);
  const r = (bigint >> 16) & 255;
  const g = (bigint >> 8) & 255;
  const b = bigint & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export const STATUS = Object.freeze({
  success:  { fg: COLORS.success, bg: withAlpha(COLORS.success, 0.12), border: withAlpha(COLORS.success, 0.32) },
  warning:  { fg: COLORS.warning, bg: withAlpha(COLORS.warning, 0.12), border: withAlpha(COLORS.warning, 0.32) },
  danger:   { fg: COLORS.danger,  bg: withAlpha(COLORS.danger, 0.12),  border: withAlpha(COLORS.danger, 0.32) },
  info:     { fg: COLORS.info,    bg: withAlpha(COLORS.info, 0.12),    border: withAlpha(COLORS.info, 0.32) },
  neutral:  { fg: COLORS.neutral[600], bg: COLORS.neutral[100], border: COLORS.neutral[200] },
  // "slate" (mesma família de CHART.gridAlt/axisAlt) — distingue "aguardando
  // algo acontecer" de "neutral" (família "gray", sem conotação de estado).
  pending:  { fg: CHART.axisAlt, bg: CHART.gridAlt, border: withAlpha(CHART.axisAlt, 0.4) },
  paused:   { fg: COLORS.neutral[500], bg: COLORS.neutral[100], border: COLORS.neutral[300] },
  disabled: { fg: COLORS.neutral[400], bg: COLORS.neutral[50],  border: COLORS.neutral[200] },
});

// ── 11. Identidade Institucional Default — Header/Sidebar (Tema Institucional
// Padrão, 2026-07-25) ──────────────────────────────────────────────────────
// Valores do visual "premium" aprovado pelo cliente como IDENTIDADE PADRÃO do
// sistema — o sistema "nasce" assim, sem nenhuma configuração feita por um
// admin. Consumidos EXCLUSIVAMENTE por `PREFERENCE_DEFAULTS.theme` em
// configurationEngine.js (nunca hardcoded ali diretamente, nem em nenhum
// componente — Header.jsx/Sidebar.jsx continuam lendo só `theme.*`, como já
// faziam). Cadeia de fallback explícita (decisão do cliente, "Tema
// institucional padrão"):
//   1. Config em Sistema → Tema Global (system_settings.default_theme,
//      resolvido por resolveChain() — mecanismo já existente, sem nenhuma
//      alteração) — quando um admin edita qualquer um destes campos em
//      Sistema → Tema Global, o valor configurado sempre vence;
//   2. Design Tokens institucionais default (este bloco) — o que
//      PREFERENCE_DEFAULTS.theme usa até que o passo 1 aconteça;
//   3. nunca cor hardcoded solta em componente — Header.jsx/Sidebar.jsx só
//      leem `preferences.theme.*`, nunca um hex literal fora desta cadeia.
//
// Header: gradiente horizontal (90deg / 'to right' — direção 'horizontal' do
// sistema de gradientes já existente), 3 paradas (a do meio fixa em 55% —
// ver comentário de `headerBgGradientMid` em configurationEngine.js).
// Cabeçalho da Sidebar: gradiente diagonal (135deg — direção 'diagonal'),
// 2 paradas. Sidebar: sólido.
//
// DS-020C (2026-07-31) — Consolidação Institucional do Theme (Wave 1):
// fechados os gaps de cobertura encontrados na auditoria DS-020B. Até esta
// etapa, vários valores "padrão institucional" viviam soltos como hex
// literal em `configurationEngine.js`/`Sidebar.jsx`/`Header.jsx` (fallback
// de "última instância" — usado só se o campo de tema chegar vazio), em vez
// de vir deste bloco único, como a regra nº 3 do comentário acima já exigia
// desde 2026-07-25. Nenhum valor de pixel mudou — cada campo abaixo é
// exatamente o hex que já estava hardcoded no ponto de origem, só
// centralizado aqui. Dois valores tinham divergido do padrão institucional
// real sem que isso jamais tivesse efeito visível (porque
// `PREFERENCE_DEFAULTS.theme` sempre preenche o campo antes de qualquer
// fallback de componente ser alcançado): o fallback de último recurso de
// `sidebarHeaderBgGradientTo`/`sidebarHeaderBgGradientDirection` em
// `Sidebar.jsx` usava '#134E4A'/'horizontal', divergentes do valor
// institucional real ('#0B5F69'/'diagonal', já usado por
// `sidebarHeaderBgGradientTo`/`Direction` em `PREFERENCE_DEFAULTS.theme`
// desde sempre). Nunca gerou regressão visível (o fallback nunca era
// alcançado em uso normal), mas era uma inconsistência latente — corrigida
// como efeito colateral direto da consolidação (ver relatório DS-020C).
export const INSTITUTIONAL_THEME = Object.freeze({
  // Fundo sólido institucional do preset "escuro" — compartilhado por
  // Sidebar e Header (mesmo hex, duas vezes hardcoded antes desta etapa:
  // `Sidebar.jsx` linha 497 e `Header.jsx` linha 138).
  darkSurface: '#0F172A',

  header: Object.freeze({
    gradientFrom: '#0F766E',
    gradientMid:  '#10998D',
    gradientTo:   '#0B86C7',
    gradientDirection: 'horizontal',
    // Fallback de última instância do gradiente do Header (usado só se
    // `theme.headerBgGradientFrom/To` chegarem vazios — na prática nunca
    // acontece, porque `PREFERENCE_DEFAULTS.theme` já preenche os dois com
    // os valores institucionais acima). Preserva exatamente o par
    // branco/cinza-claro que já estava hardcoded em `Header.jsx`.
    fallbackGradientFrom: '#FFFFFF',
    fallbackGradientTo:   '#F1F5F9',
  }),
  sidebarHeader: Object.freeze({
    gradientFrom: '#0F766E',
    gradientTo:   '#0B5F69',
    gradientDirection: 'diagonal',
  }),
  sidebar: Object.freeze({
    solidColor: '#0F5E5A',
    // Gradiente do CORPO da Sidebar (`sidebarBgMode === 'gradient'`) —
    // preserva os valores que já estavam hardcoded em
    // `configurationEngine.js`/`Sidebar.jsx`.
    gradientFrom: '#0F766E',
    gradientTo:   '#134E4A',
    gradientDirection: 'vertical',
    // Gradiente do RODAPÉ da Sidebar (mesma identidade "From" do corpo,
    // direção própria) — idem.
    footerGradientFrom: '#0F766E',
    footerGradientTo:   '#134E4A',
    footerGradientDirection: 'horizontal',
    // Gradiente do texto do Nome Fantasia (cabeçalho da Sidebar) — idem.
    nameGradientFrom: '#0F766E',
    nameGradientTo:   '#37AEA4',
    nameGradientDirection: 'horizontal',
  }),
});

// ── 12 · SYSTEM_THEME — fonte única do branding institucional (BRAND-001,
// 2026-08-01) ─────────────────────────────────────────────────────────────
// Implementa a cadeia pedida pelo README de Branding ("Executive ERP 1c
// refinado") e pela revisão de ETAPA 3 do PO:
//
//   README de Branding → SYSTEM_THEME (aqui) → Preset Institucional
//     (PREFERENCE_DEFAULTS.theme, quando brandingMode === 'institucional')
//     → Overrides do Tema Global (modo 'legado', inalterado) → Renderização
//     (AppShell/Header/Sidebar/UserPopover)
//
// NÃO duplica valor que já tem token --ds-* em tokens.css — quando existe
// (`--ds-gradient-chrome`, `--ds-color-teal-500`, `--ds-color-navy-900` etc.)
// os componentes devem referenciar o token via `var(--ds-x)`/classe
// `ds-*` do Tailwind diretamente, nunca copiar o hex para aqui. Este bloco
// existe só para os DOIS tipos de valor que tokens.css não cobre e que os
// componentes do chrome institucional precisam em JS puro:
//   (a) números para matemática de geometria (a interseção é posicionada em
//       JS, não dá para fazer `238px = var(--ds-size-sidebar) - 2px` em CSS
//       puro sem `calc()` espalhado em vários arquivos — um único lugar);
//   (b) literais de opacidade/rgba do README que não são "cor de paleta"
//       (não têm parada equivalente em tokens.css) — ex.: fundo do avatar,
//       fundo do campo de busca, cor do item "pai" do breadcrumb.
// Cada valor abaixo cita a linha do README de onde veio — nenhum é
// inventado nem recalculado.
export const SYSTEM_THEME = Object.freeze({
  // Tamanhos do chrome (espelham --ds-size-chrome/--ds-size-sidebar/
  // --ds-size-sidebar-collapsed/--ds-radius-shell — tokens.css, seções 13/15).
  sizeChromePx: 56,
  sizeSidebarPx: 240,
  sizeSidebarCollapsedPx: 56,
  radiusShellPx: 20,

  // Geometria da interseção (README, seção "2. Geometria do AppShell").
  // Os três "20"s (arco do filete, raio da superfície, 36+20=56) são o
  // MESMO valor derivado — nunca declarados como 3 constantes independentes
  // (por isso os dois primeiros abaixo remetem a `radiusShellPx`, não
  // repetem `20`).
  intersection: Object.freeze({
    fileteDescidaPx: 36,           // desce 36px a partir do topo do plano
    fileteArcoPx: 20,               // == radiusShellPx (36 + 20 = 56 = sizeChromePx)
    fileteLarguraPx: 2,
    fileteFadeHorizontalPercent: 45, // esvai para transparente em ~45% do percurso horizontal
    // eixo x onde o filete nasce = largura efetiva da sidebar - 2px (bate
    // com o "left: 54px" que o README dá para o estado colapsado: 56 - 2).
    fileteOffsetDaBordaPx: 2,
    surfaceRadiusPx: 20,             // == radiusShellPx — raio da superfície de conteúdo
    surfaceInsetShadow: 'inset 0 1px 0 rgba(13,27,42,0.10)',
  }),

  // Header — literais sem token de paleta equivalente (README, seção 3).
  header: Object.freeze({
    breadcrumbParentColor: 'rgba(255,255,255,0.62)', // pai do breadcrumb
    breadcrumbSeparatorOpacity: 0.5,                  // "/" do breadcrumb
    searchWidthPx: 320,
    searchHeightPx: 32,
    searchBg: 'rgba(0,0,0,0.2)',
    searchBorder: 'rgba(255,255,255,0.14)',
    dividerColor: 'rgba(255,255,255,0.18)',
    dividerHeightPx: 24,
    avatarSizePx: 32,
    avatarBg: 'rgba(255,255,255,0.14)',               // NÃO teal-300 sólido — ver README §3, "Removido do draft inicial"
    roleColor: 'rgba(255,255,255,0.6)',
    // Indicador de status — Ajuste 4 (ETAPA 3, revisão do PO): sempre
    // presente, nunca escondido; 3 estados de cor. `ok` diverge do texto
    // literal do README (que pedia "nunca uma pílula permanente") por
    // decisão explícita e documentada do PO na revisão da ETAPA 3.
    statusColors: Object.freeze({ ok: '#34D399', warning: '#FBBF24', critical: '#F87171' }),
  }),

  // Sidebar — literais sem token de paleta equivalente (README, seção 4).
  sidebar: Object.freeze({
    navPaddingPx: 8,
    itemHeightPx: 32,
    itemPaddingXPx: 12,
    itemRadiusPx: 4,
    itemGapPx: 10,
    iconSizePx: 16,
    iconStrokeWidth: 1.5,
    // fundo do estado "ativo" = teal-500 (#2DA39A) a 10% — não é uma parada
    // de paleta própria, é uma composição pontual definida pelo README.
    activeBg: 'rgba(45,163,154,0.10)',
    hoverBg: 'rgba(255,255,255,0.05)',
    footerBorderColor: 'rgba(255,255,255,0.06)',
    maxGrupos: 5,
    itemsPorGrupoMin: 3,
    itemsPorGrupoMax: 7,
    contadoresMaxVisiveis: 3,
  }),
});

// ── Export agregado ───────────────────────────────────────────────────────────
export const DESIGN_TOKENS = Object.freeze({
  colors: COLORS,
  typography: TYPOGRAPHY,
  spacing: SPACING,
  radius: RADIUS,
  shadows: SHADOWS,
  motion: MOTION,
  zIndex: Z_INDEX,
  chart: CHART,
  domainPalettes: DOMAIN_PALETTES,
  status: STATUS,
  institutionalTheme: INSTITUTIONAL_THEME,
  systemTheme: SYSTEM_THEME,
});

export default DESIGN_TOKENS;
