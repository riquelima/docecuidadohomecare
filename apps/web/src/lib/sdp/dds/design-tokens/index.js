/**
 * SDP · Design Tokens — 13 famílias (06_DESIGN_TOKENS.md) · B2
 * Cláusulas: SC-DS-04 (todo valor visual é token), SC-FUND-01..02 (estruturais
 * neutros × slots de identidade), SC-VER-02 (novo token = MINOR; remoção = MAJOR).
 *
 * FONTE DA EXTRAÇÃO (06 §3, risco 3 da DDS-0): registro VIVO de
 * `layouts_documento` (css_custom de 17.290 chars, 36 variáveis --doc-* únicas,
 * lido diretamente do banco em 2026-07-14) — NUNCA as migrations. Rastreamento
 * completo token→origem em 15_HOMOLOGATION/B2_EXTRACAO_TOKENS.md.
 *
 * DESCARTES (06 §3): --doc-navy/gold/teal (± dark/soft) são IDENTIDADE da
 * implantação → viram slots sem valor (Brand Layer preenche em render — B6);
 * regras @page/@media print → comportamento de página (Print Engine — B7);
 * cabecalho/rodape HTML com logo data-URI → Brand Layer (anti-padrão migs 077/085).
 *
 * Formato: TOKENS_ESTRUTURAIS[nome] = { familia, valor | ref, origem }.
 *          SLOTS_IDENTIDADE[nome]  = { familia, tipo, preenchidoPor, origem } — SEM valor.
 * Nomenclatura: familia.papel.variante — papel, nunca aparência (06 §1.3).
 * FRONTEIRA: módulo interno do DDS (SC-ARQ-02 · CT-04).
 */

export const SDP_MODULE = Object.freeze({
  nome: 'Design Tokens',
  camada: 'dds',
  especificacao: '06_DESIGN_TOKENS.md',
  implementadoEm: 'B2',
  implementado: true,
});

export const FAMILIAS = Object.freeze([
  'Colors', 'Typography', 'Spacing', 'Radius', 'Borders', 'Elevation',
  'Shadows', 'Page', 'Header', 'Footer', 'Tables', 'Badges', 'Callouts',
]);

/** Slots de identidade: contrato de tipo, NUNCA valor no DDS (SC-FUND-02). */
export const SLOTS_IDENTIDADE = Object.freeze({
  'color.brand.primary':        { familia: 'Colors', tipo: 'cor', preenchidoPor: 'CompanyTheme.colors.primary', origem: '--doc-navy (valor da implantação descartado)' },
  'color.brand.primary.dark':   { familia: 'Colors', tipo: 'cor', preenchidoPor: 'CompanyTheme.colors.primary (tom escuro)', origem: '--doc-navy-dark (descartado)' },
  'color.brand.primary.soft':   { familia: 'Colors', tipo: 'cor', preenchidoPor: 'CompanyTheme.colors.primary (tom suave)', origem: '--doc-navy-soft (descartado)' },
  'color.brand.secondary':      { familia: 'Colors', tipo: 'cor', preenchidoPor: 'CompanyTheme.colors.secondary', origem: '--doc-gold (descartado)' },
  'color.brand.secondary.dark': { familia: 'Colors', tipo: 'cor', preenchidoPor: 'CompanyTheme.colors.secondary (tom escuro)', origem: '--doc-gold-dark (descartado)' },
  'color.brand.secondary.soft': { familia: 'Colors', tipo: 'cor', preenchidoPor: 'CompanyTheme.colors.secondary (tom suave)', origem: '--doc-gold-soft (descartado)' },
  'color.brand.accent':         { familia: 'Colors', tipo: 'cor', preenchidoPor: 'CompanyTheme.colors.accent', origem: '--doc-teal (descartado)' },
  'color.brand.accent.soft':    { familia: 'Colors', tipo: 'cor', preenchidoPor: 'CompanyTheme.colors.accent (tom suave)', origem: '--doc-teal-soft (descartado)' },
  'typography.brand.heading':   { familia: 'Typography', tipo: 'familia-tipografica', preenchidoPor: 'CompanyTheme.typography.heading (opcional — fallback estrutural typography.family.heading)', origem: '06 §2.2' },
  'typography.brand.body':      { familia: 'Typography', tipo: 'familia-tipografica', preenchidoPor: 'CompanyTheme.typography.body (opcional — fallback estrutural typography.family.body)', origem: '06 §2.2' },
});

/** Tokens estruturais: neutros, valorados, rastreáveis ao registro vivo. */
export const TOKENS_ESTRUTURAIS = Object.freeze({
  /* ── Colors ─────────────────────────────────────────────────────────── */
  'color.surface.page':        { familia: 'Colors', valor: '#FFFFFF', origem: '--doc-bg' },
  'color.surface.block':       { familia: 'Colors', valor: '#F7F8FA', origem: '--doc-bg-alt' },
  'color.text.primary':        { familia: 'Colors', valor: '#232A35', origem: '--doc-ink' },
  'color.text.secondary':      { familia: 'Colors', valor: '#5B6472', origem: '--doc-ink-soft' },
  'color.text.invertido':      { familia: 'Colors', valor: '#FFFFFF', origem: 'regra viva `table.doc-table thead th{color:#fff}`' },
  'color.border.default':      { familia: 'Colors', valor: '#D7DCE3', origem: '--doc-line' },
  'color.border.subtle':       { familia: 'Colors', valor: '#EAEDF1', origem: '--doc-line-soft' },
  'color.state.success':       { familia: 'Colors', valor: '#16A34A', origem: '--doc-success' },
  'color.state.success.soft':  { familia: 'Colors', valor: '#EAF8EF', origem: '--doc-success-soft' },
  'color.state.warning':       { familia: 'Colors', valor: '#B7791F', origem: '--doc-warning' },
  'color.state.warning.soft':  { familia: 'Colors', valor: '#FBF2E3', origem: '--doc-warning-soft' },
  'color.state.critical':      { familia: 'Colors', valor: '#C0392B', origem: '--doc-danger' },
  'color.state.critical.soft': { familia: 'Colors', valor: '#FBEAE8', origem: '--doc-danger-soft' },
  'color.state.info':          { familia: 'Colors', valor: '#0B6FA8', origem: '--doc-info' },
  'color.state.info.soft':     { familia: 'Colors', valor: '#E9F3FA', origem: '--doc-info-soft' },
  'color.state.neutral':       { familia: 'Colors', ref: 'color.text.secondary', origem: 'derivado (tom neutro de Badges)' },
  'color.state.neutral.soft':  { familia: 'Colors', ref: 'color.surface.block', origem: 'derivado' },

  /* ── Typography (estruturais; famílias de marca são slots) ──────────── */
  'typography.family.heading': { familia: 'Typography', valor: '"Nimbus Roman","Georgia","DejaVu Serif",serif', origem: '--doc-font-serif (fallback estrutural obrigatório — 06 §2.2)' },
  'typography.family.body':    { familia: 'Typography', valor: '"Nimbus Sans","Helvetica Neue","DejaVu Sans",Arial,sans-serif', origem: '--doc-font-sans' },
  'typography.size.display':   { familia: 'Typography', valor: '22pt',  origem: '--doc-fs-h1' },
  'typography.size.title':     { familia: 'Typography', valor: '10.4pt', origem: '--doc-fs-h2' },
  'typography.size.subtitle':  { familia: 'Typography', valor: '10.6pt', origem: '--doc-fs-h3 (nota: maior que h2 no registro vivo — fidelidade mantida; revisão = MINOR)' },
  'typography.size.body':      { familia: 'Typography', valor: '9.8pt', origem: '--doc-fs-body' },
  'typography.size.caption':   { familia: 'Typography', valor: '7.8pt', origem: '--doc-fs-caption' },
  'typography.size.footnote':  { familia: 'Typography', valor: '6.9pt', origem: '--doc-fs-footer' },
  'typography.size.tabular':   { familia: 'Typography', valor: '8.8pt', origem: '--doc-fs-table' },

  /* ── Spacing ────────────────────────────────────────────────────────── */
  'spacing.rhythm':        { familia: 'Spacing', valor: '5mm',   origem: '--doc-rhythm (escala modular base)' },
  'spacing.block.before':  { familia: 'Spacing', valor: '1.6mm', origem: 'regra viva `table.doc-table{margin:1.6mm 0 3.6mm 0}`' },
  'spacing.block.after':   { familia: 'Spacing', valor: '3.6mm', origem: 'idem' },
  'spacing.cell.interno':  { familia: 'Spacing', valor: '2mm 3mm', origem: 'regra viva `tbody td{padding:2mm 3mm}`' },

  /* ── Radius ─────────────────────────────────────────────────────────── */
  'radius.none':    { familia: 'Radius', valor: '0',     origem: 'estrutural (06 §2.4)' },
  'radius.default': { familia: 'Radius', valor: '2.6mm', origem: '--doc-radius' },
  'radius.pleno':   { familia: 'Radius', valor: '8mm',   origem: 'regra viva `.doc-badge{border-radius:8mm}`' },

  /* ── Borders ────────────────────────────────────────────────────────── */
  'border.width.hairline': { familia: 'Borders', valor: '0.5pt', origem: '--doc-border-soft' },
  'border.width.medium':   { familia: 'Borders', valor: '0.7pt', origem: '--doc-border-gold (espessura)' },
  'border.width.strong':   { familia: 'Borders', valor: '0.9pt', origem: '--doc-border-navy (espessura)' },
  'border.estilo.solida':  { familia: 'Borders', valor: 'solid', origem: 'registro vivo (único estilo em uso)' },
  'border.block.subtle':   { familia: 'Borders', composto: { largura: { ref: 'border.width.hairline' }, estilo: { ref: 'border.estilo.solida' }, cor: { ref: 'color.border.default' } }, origem: '--doc-border-soft' },
  'border.brand.strong':   { familia: 'Borders', composto: { largura: { ref: 'border.width.strong' }, estilo: { ref: 'border.estilo.solida' }, cor: { slot: 'color.brand.primary' } }, origem: '--doc-border-navy (cor → slot)' },
  'border.brand.accent':   { familia: 'Borders', composto: { largura: { ref: 'border.width.medium' }, estilo: { ref: 'border.estilo.solida' }, cor: { slot: 'color.brand.secondary' } }, origem: '--doc-border-gold (cor → slot)' },

  /* ── Elevation · Shadows (efeitos de tela — Print desativa; 06 §2.6-2.7) ── */
  'elevation.none': { familia: 'Elevation', valor: '0', origem: 'registro vivo documental não define elevação (níveis de tela = MINOR futuro)' },
  'shadow.none':    { familia: 'Shadows',   valor: 'none', origem: 'vinculado 1:1 a elevation.none' },

  /* ── Page (origem: bloco @page do registro vivo — geometria; comportamento → Print/B7) ── */
  'page.format':        { familia: 'Page', valor: 'A4', origem: '@page{size:A4}' },
  'page.orientation':   { familia: 'Page', valor: 'retrato', origem: 'registro vivo (paisagem = propriedade semântica de documento — 12 §2)' },
  // SDP-PO-012 (rodada visual, 2026-08-13 — ocupação da página, achado do
  // PO): 26/24mm vinham do @page do legado, que usava as MARGENS para
  // hospedar cabeçalho/rodapé; na composição atual eles são IN-FLOW
  // (thead/tfoot no Print, Header/Footer nativos no DOCX) — a reserva
  // antiga duplicava o espaço vertical e "verticalizava" os documentos.
  // 16/14mm mantêm respiro de impressão com ocupação equilibrada.
  'page.margin.top':    { familia: 'Page', valor: '16mm', origem: '@page do legado (26mm) revisado na rodada visual SDP-PO-012 — cabeçalho in-flow' },
  'page.margin.outer':  { familia: 'Page', valor: '14mm', origem: '@page{margin:26mm 14mm 24mm 14mm}' },
  'page.margin.bottom': { familia: 'Page', valor: '14mm', origem: '@page do legado (24mm) revisado na rodada visual SDP-PO-012 — rodapé in-flow' },
  'page.margin.inner':  { familia: 'Page', valor: '14mm', origem: 'idem' },
  'page.area.header':   { familia: 'Page', ref: 'page.margin.top', origem: 'área reservada superior (derivada da margem @page)' },
  'page.area.footer':   { familia: 'Page', ref: 'page.margin.bottom', origem: 'área reservada inferior (derivada)' },
  'page.sangria':       { familia: 'Page', valor: '0mm', origem: 'inexistente no legado — registro explícito' },
  // Comportamento de página (família Page já especificada em 06 §2.8;
  // completude do escopo anunciado nesta própria família — "comportamento →
  // Print/B7", comentário acima) — mínimo de linhas mantidas juntas em
  // quebra (12_PRINT_ENGINE.md §5, SC-PRT-05: "mínimo de linhas mantidas
  // juntas definido por token estrutural"). Implementado no B7, mesmo padrão
  // aditivo de B1..B6 (nenhuma mudança de versão do DDS — SC-VER-02 trata
  // como completude, não como cláusula nova).
  'page.controle.linhasMinimas': { familia: 'Page', valor: 3, origem: 'sem equivalente no registro vivo (comportamento de impressão nativa — orphans/widows CSS, 12 §5); valor neutro de plataforma' },

  /* ── Page · Watermark (DDS v1.1 — Biblioteca Documental Premium, Golden Layout 2026-07-17) ── */
  'page.watermark.opacidade': { familia: 'Page', valor: '0.08', origem: 'novo — marca d\'água discreta, nunca interfere na leitura do conteúdo' },
  'page.watermark.rotacao':   { familia: 'Page', valor: '-32deg', origem: 'novo — diagonal clássica de marca d\'água corporativa' },

  /* ── Header · Footer (geometria estrutural; conteúdo SÓ por slots) ──── */
  'header.area.height':       { familia: 'Header', ref: 'page.area.header', origem: 'derivado' },
  'footer.area.height':       { familia: 'Footer', ref: 'page.area.footer', origem: 'derivado' },
  'footer.typography.size':   { familia: 'Footer', ref: 'typography.size.footnote', origem: '--doc-fs-footer' },
  'footer.paginacao.size':    { familia: 'Footer', valor: '7pt', origem: '@bottom-right{font-size:7pt}' },
  'footer.paginacao.cor':     { familia: 'Footer', ref: 'color.text.secondary', origem: '@bottom-right{color:#5B6472}' },

  /* ── Tables (compostos por referência — 06 §1.4) ────────────────────── */
  'tables.header.surface':         { familia: 'Tables', slot: 'color.brand.primary', origem: 'regra viva `thead th{background:var(--doc-navy)}` (cor → slot)' },
  'tables.header.text':            { familia: 'Tables', ref: 'color.text.invertido', origem: 'regra viva' },
  'tables.header.typography.size': { familia: 'Tables', valor: '8pt', origem: 'regra viva `thead th{font-size:8pt}`' },
  'tables.cell.typography.size':   { familia: 'Tables', ref: 'typography.size.tabular', origem: '--doc-fs-table' },
  'tables.cell.padding':           { familia: 'Tables', ref: 'spacing.cell.interno', origem: 'regra viva' },
  'tables.zebra.surface':          { familia: 'Tables', ref: 'color.surface.block', origem: 'regra viva `tr:nth-child(even) td{background:var(--doc-bg-alt)}`' },
  'tables.borda':                  { familia: 'Tables', ref: 'border.block.subtle', origem: 'regra viva `table.doc-table{border:var(--doc-border-soft)}`' },

  /* ── Badges (mapa tom → aparência; tons fechados — 06 §2.12) ────────── */
  'badges.typography.size': { familia: 'Badges', valor: '7.2pt', origem: 'regra viva `.doc-badge{font-size:7.2pt}`' },
  'badges.radius':          { familia: 'Badges', ref: 'radius.pleno', origem: 'regra viva' },
  'badges.sucesso.surface': { familia: 'Badges', ref: 'color.state.success.soft', origem: 'mapa de estado' },
  'badges.sucesso.text':    { familia: 'Badges', ref: 'color.state.success', origem: 'idem' },
  'badges.atencao.surface': { familia: 'Badges', ref: 'color.state.warning.soft', origem: 'idem' },
  'badges.atencao.text':    { familia: 'Badges', ref: 'color.state.warning', origem: 'idem' },
  'badges.critico.surface': { familia: 'Badges', ref: 'color.state.critical.soft', origem: 'idem' },
  'badges.critico.text':    { familia: 'Badges', ref: 'color.state.critical', origem: 'idem' },
  'badges.info.surface':    { familia: 'Badges', ref: 'color.state.info.soft', origem: 'idem' },
  'badges.info.text':       { familia: 'Badges', ref: 'color.state.info', origem: 'idem' },
  'badges.neutro.surface':  { familia: 'Badges', ref: 'color.state.neutral.soft', origem: 'idem' },
  'badges.neutro.text':     { familia: 'Badges', ref: 'color.state.neutral', origem: 'idem' },
  'badges.selo.diametro':   { familia: 'Badges', valor: '6mm', origem: 'novo (DDS v1.1) — selo numerado circular de Section, extraído do Golden Layout (Ata de Reunião v3.0)' },

  /* ── Callouts (mapa tipo → aparência; tipos fechados — 06 §2.13) ────── */
  'callouts.radius':          { familia: 'Callouts', ref: 'radius.default', origem: 'regra viva `.doc-callout{border-radius:var(--doc-radius)}`' },
  'callouts.padding':         { familia: 'Callouts', valor: '2.6mm 3.6mm', origem: 'regra viva' },
  'callouts.info.surface':    { familia: 'Callouts', ref: 'color.state.info.soft', origem: 'regra viva `.doc-callout--info{background:var(--doc-info-soft)}`' },
  'callouts.info.filete':     { familia: 'Callouts', ref: 'color.state.info', origem: 'regra viva' },
  'callouts.atencao.surface': { familia: 'Callouts', ref: 'color.state.warning.soft', origem: 'mapa de estado' },
  'callouts.atencao.filete':  { familia: 'Callouts', ref: 'color.state.warning', origem: 'idem' },
  'callouts.critico.surface': { familia: 'Callouts', ref: 'color.state.critical.soft', origem: 'idem' },
  'callouts.critico.filete':  { familia: 'Callouts', ref: 'color.state.critical', origem: 'idem' },
  'callouts.nota.surface':    { familia: 'Callouts', ref: 'color.state.neutral.soft', origem: 'derivado (variante nota sem regra própria no registro vivo)' },
  'callouts.nota.filete':     { familia: 'Callouts', ref: 'color.border.default', origem: 'derivado' },
});

/**
 * Resolve um token ESTRUTURAL até o valor final (segue cadeias {ref}).
 * Slots de identidade NÃO são resolvíveis aqui: a resolução de marca é
 * exclusiva do render com CompanyTheme (B6) — pedir slot aqui é erro de uso.
 */
export function resolverTokenEstrutural(nome, visitados = new Set()) {
  if (nome in SLOTS_IDENTIDADE) {
    throw new Error(`token de identidade "${nome}" só é resolvido em render com CompanyTheme (SC-FUND-02)`);
  }
  const token = TOKENS_ESTRUTURAIS[nome];
  if (!token) throw new Error(`token desconhecido: "${nome}"`);
  if (visitados.has(nome)) throw new Error(`referência circular em "${nome}"`);
  visitados.add(nome);
  if (token.valor !== undefined) return token.valor;
  if (token.ref) return resolverTokenEstrutural(token.ref, visitados);
  if (token.slot) throw new Error(`token "${nome}" referencia slot de marca "${token.slot}" — resolução só em render (B6)`);
  if (token.composto) {
    const partes = {};
    for (const [k, v] of Object.entries(token.composto)) {
      partes[k] = v.ref ? resolverTokenEstrutural(v.ref, new Set(visitados)) : `slot:${v.slot}`;
    }
    return partes;
  }
  throw new Error(`token "${nome}" sem valor, ref, slot ou composto`);
}
