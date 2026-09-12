/**
 * configurationEngine.js
 *
 * Motor de Configuração do Salutis Care OS.
 *
 * Responsabilidades exclusivas deste módulo:
 *   • PREFERENCE_DEFAULTS — valores padrão hardcoded (último nível da cadeia)
 *   • SCHEMA_VERSION      — versão do schema de preferências (para migrações futuras)
 *   • resolveChain()      — mescla a cadeia completa: defaults ← system ← org ← profile ← user
 *   • deepMerge()         — merge profundo sem sobrescrever com null/undefined
 *   • applyThemeToDom()   — aplica variáveis CSS ao :root imediatamente
 *   • setPath()           — setter por notação de ponto ("theme.primary", "sidebar.groups")
 *   • getCached/setCached/clearCache — fachada sobre CacheManager (3 níveis: Memory+Local+PB)
 *   • migrateFromLocalStorage() — leitura única das chaves dc_* legadas
 *   • isMigrated() / markMigrated()
 *
 * REGRA: este arquivo NÃO importa PocketBase nem qualquer service.
 * Todo acesso a dados passa pelos services (settingsService, preferencesService, etc.).
 * O engine recebe os dados já carregados e os processa.
 *
 * Fase 2 do Smart Header Center (Decisão Arquitetural "Congelamento antes
 * da Fase 2"): PREFERENCE_DEFAULTS.smartHeader entra na MESMA cadeia de
 * herança de todo o resto (defaults ← organization ← profile ← user) — não
 * ganha um mecanismo próprio. O import de WidgetRegistry abaixo é de um
 * módulo puro (zero IO, zero PocketBase — mesma família de configurationEngine),
 * apenas para não duplicar a lista de ids de widget em dois lugares.
 */

// ─── CacheManager (3 níveis: Memory → Local → PocketBase) ────────────────────
import { CacheManager } from './configurationEngine/providers/index.js';
import { DEFAULT_WIDGET_TOGGLES } from './smartHeader/WidgetRegistry.js';
import { DEFAULT_ANIMATION } from './smartHeader/AnimationRegistry.js';
import { DEFAULT_PERSONALIZACAO } from './smartHeader/PersonalizationRegistry.js';
// Tema institucional padrão (2026-07-25) — módulo puro, zero IO/PocketBase
// (mesma família deste arquivo), fonte única dos hex do visual "premium"
// aprovado pelo cliente. Ver comentário completo em designTokens.js
// (INSTITUTIONAL_THEME) e no bloco "Tema Institucional Padrão" abaixo.
import { INSTITUTIONAL_THEME } from './designTokens.js';
// Ponte Theme Global ↔ Design System (ADR-DS-002 · D26). Módulo folha, sem
// imports próprios — não cria ciclo nem acopla o motor à Component Library:
// o que se importa aqui é uma TABELA de tradução, não um componente.
import { DS_BRIDGED_FIELDS, bridgeThemeField, tokensDoCampo } from '@/design-system/tokens/bridge.js';

// ─── Schema version ───────────────────────────────────────────────────────────
// Incrementar quando a estrutura de PREFERENCE_DEFAULTS mudar de forma
// incompatível. O PreferencesContext compara com user_preferences.schema_version
// para decidir se precisa migrar o registro do usuário.
export const SCHEMA_VERSION = 'v1';

// ─── Defaults hardcoded (nível 4 — último recurso da cadeia) ─────────────────
// Devem refletir o visual padrão do sistema sem nenhuma customização.
export const PREFERENCE_DEFAULTS = Object.freeze({
  theme: {
    // CORREÇÃO (2026-07-24 — auditoria "Sistema → Branding", Seção 1):
    // faltava aqui — applyThemeToDom() agora aplica theme.mode (ver comentário
    // daquela função), mas sem um default aqui o merge sempre resolvia
    // `mode` como `undefined` quando nenhum nível superior o define, e
    // `applyThemeToDom` simplesmente pulava o toggle da classe .dark/.light
    // (nem aplicava, nem removia) — o valor efetivo passava a depender de
    // qualquer classe que já estivesse presente em <html> antes do boot.
    mode:         'light',
    // BRAND-001 (2026-08-01) — "Identidade do Chrome": chaveia entre a nova
    // identidade institucional fixa (README de Branding, Camada 1 de tokens
    // — design-system/tokens/tokens.css) e o comportamento atual, 100%
    // preservado, do Tema Global (customização de cor/gradiente de Sidebar/
    // Header por admin). Decisão do PO na revisão da ETAPA 3: "novo preset
    // institucional + modo legado" — não substitui o Tema Global, convive
    // com ele. Nome deliberadamente diferente de `theme.mode` (claro/escuro,
    // acima) — são dois eixos independentes, sem relação.
    // 'institucional' | 'legado'. Default 'institucional': esta É a sprint
    // de aplicação oficial da identidade — quem não mexer em nada passa a
    // ver o novo branding. Reverter é um campo em Sistema → Tema Global.
    brandingMode: 'institucional',
    primary:      '175 78% 26%',
    radius:       '0.375rem',
    background:   '210 17% 98%',
    font:         'inter',
    fontSize:     'md',
    btnStyle:     'solid',
    cardShadow:   'subtle',
    // Tema Institucional Padrão (2026-07-25 — mudança de PRODUTO deliberada
    // e aprovada pelo cliente, não um bug): antes deste pedido, sidebarStyle/
    // sidebarColor eram 'white'/'#0F766E' (Sidebar branca, sem cor de fundo
    // própria) — o gradiente/cores "premium" abaixo só existiam depois de um
    // admin configurar algo em Sistema → Tema Global. A partir de agora o
    // sistema "nasce" com a identidade visual completa (Sidebar sólida
    // #0F5E5A, ver `sidebarColor` abaixo) — qualquer instalação nova ou
    // config vazia mostra este visual até um admin mudar algo em Sistema →
    // Tema Global. A cadeia de fallback continua a mesma de sempre
    // (resolveChain(): Config em Sistema/Empresa → default abaixo — nenhum
    // mecanismo novo), só o VALOR do último nível da cadeia mudou. Valores
    // espelham EXATAMENTE INSTITUTIONAL_THEME.sidebar (designTokens.js) —
    // fonte única, nunca hardcoded aqui como um segundo hex solto.
    sidebarStyle: 'colored',
    sidebarColor: INSTITUTIONAL_THEME.sidebar.solidColor, // '#0F5E5A'
    headerColor:  '',
    textColor:    '#0F172A',
    mutedColor:   '#64748B',
    helpIconBg:   '',
    helpIconFg:   '',
    // Tema Global — Etapa 3 (Refatoração da Personalização, 2026-07-24).
    // Valores default espelham EXATAMENTE os já hardcoded em index.css
    // (--secondary/--accent/--border), então nenhum admin que ainda não
    // salvou nada em "Sistema" vê qualquer mudança visual — só passam a ter
    // efeito quando alguém realmente edita a Tema Global.
    secondary:    '175 78% 26%',
    accent:       '175 60% 94%',
    borderColor:  '', // '' = segue o padrão do sistema (--border/--input)
    // Cabeçalho da Sidebar — Etapa 4 (Refatoração da Personalização,
    // 2026-07-24). Antes, "Doce Cuidado"/"Home Care" eram texto fixo em
    // Sidebar.jsx (COMPANY_SHORT de branding.js + string literal "Home
    // Care") — nada disso vinha do Configuration Engine. Sidebar.jsx passa
    // a ler Nome Fantasia/Subtítulo de organization_settings/company_identity
    // (ver ConfiguracoesPage.jsx) e a tipografia abaixo, resolvida pela MESMA
    // cadeia Sistema/Empresa de todo o resto de `theme` (Perfil/Usuário nunca
    // sobrescrevem — está em BRANDING_THEME_FIELDS). Defaults abaixo
    // reproduzem EXATAMENTE o visual hardcoded anterior — sidebarNameColor/
    // sidebarSubtitleColor vazios preservam a lógica de contraste automático
    // (WCAG AA) que Sidebar.jsx já calculava sozinho por tema (branco/
    // colorido/escuro); só passam a sobrescrever quando o admin definir uma
    // cor. Subtítulo não tem controles de tipografia próprios (só cor) —
    // decisão deliberada: o pedido original listava só 2 cores separadas,
    // e o restante (fonte/peso/tamanho/espaçamento/altura de linha/
    // transformação/alinhamento) como um conjunto único; dar ao subtítulo um
    // segundo conjunto completo arriscava combinações quebradas (ex.:
    // subtítulo maior que o nome) sem que ninguém tivesse pedido. O
    // subtítulo deriva um tamanho/peso proporcionalmente menores do nome
    // (ver SIDEBAR_NAME_SIZE_MAP em Sidebar.jsx), preservando a hierarquia
    // visual atual (18px/600 vs. 12px/500).
    sidebarNameColor:     '',
    sidebarSubtitleColor: '',
    sidebarNameFont:      'inherit', // 'inherit' = segue theme.font (institucional)
    sidebarNameWeight:    '600',
    sidebarNameSize:      'lg',      // sm|md|lg|xl — ver SIDEBAR_NAME_SIZE_MAP
    sidebarNameSpacing:   'normal',  // tight|normal|wide|wider
    sidebarNameLineHeight:'tight',   // tight|normal|relaxed
    sidebarNameTransform: 'none',    // none|uppercase|lowercase|capitalize
    sidebarNameAlign:     'left',    // left|center
    // Gradientes — Etapa 5 (Refatoração da Personalização, 2026-07-24).
    // Escopo: só o Nome Fantasia do cabeçalho da Sidebar (ver Etapa 4) pode
    // usar gradiente — é o único elemento tipográfico que a especificação
    // do usuário listou "Gradiente" como propriedade. sidebarNameColor
    // continua sendo a cor usada quando o modo é 'solid' (comportamento
    // Etapa 4, inalterado); os 3 campos abaixo só têm efeito quando
    // sidebarNameColorMode === 'gradient'.
    sidebarNameColorMode:      'solid',    // 'solid' | 'gradient'
    // DS-020C: valores espelham EXATAMENTE INSTITUTIONAL_THEME.sidebar.name*
    // (designTokens.js) — antes desta etapa eram um 2º hex solto aqui,
    // idêntico em valor mas sem fonte única (ver relatório DS-020C).
    sidebarNameGradientFrom:   INSTITUTIONAL_THEME.sidebar.nameGradientFrom,
    sidebarNameGradientTo:     INSTITUTIONAL_THEME.sidebar.nameGradientTo,
    sidebarNameGradientDirection: INSTITUTIONAL_THEME.sidebar.nameGradientDirection, // horizontal|vertical|diagonal|radial|angular

    // ─── Tema Global 2.0 — Reorganização Completa da Configuração Visual
    // (2026-07-25). Todos os campos abaixo seguem o MESMO contrato dos já
    // existentes acima: BRANDING (Sistema/Empresa apenas — ver
    // BRANDING_THEME_FIELDS logo abaixo, nunca Perfil/Usuário), default ''
    // (ou o modo equivalente a "sem override" de cada grupo) preservando
    // EXATAMENTE o visual/comportamento atual — nenhum admin que ainda não
    // editou nada nesta tela vê qualquer mudança, mesmo após o deploy.
    // Reorganiza Sistema → Tema Global por estrutura de interface (Sidebar/
    // Header/Botões/Cards/Inputs/Tabelas/Badges/Smart Header/Avançado) em
    // vez de tipo de propriedade, e fecha a lacuna em que campos como
    // secondary/accent já existiam mas quase nada na UI os consumia.

    // Sidebar — Fundo (reaproveita sidebarColor já existente como cor sólida).
    // DS-020C: valores espelham EXATAMENTE INSTITUTIONAL_THEME.sidebar.gradient*
    // (designTokens.js) — antes desta etapa eram um 2º hex solto aqui,
    // idêntico em valor mas sem fonte única (ver relatório DS-020C).
    sidebarBgMode:              'solid',   // 'solid' | 'gradient'
    sidebarBgGradientFrom:      INSTITUTIONAL_THEME.sidebar.gradientFrom,
    sidebarBgGradientTo:        INSTITUTIONAL_THEME.sidebar.gradientTo,
    sidebarBgGradientDirection: INSTITUTIONAL_THEME.sidebar.gradientDirection, // horizontal|vertical|diagonal|radial|angular

    // Sidebar — Header (fundo do bloco do cabeçalho + logo; tipografia do
    // Nome Fantasia já existe acima, só é realocada na navegação nova).
    // Tema Institucional Padrão (2026-07-25): mode default passa de
    // 'inherit' (sem fundo próprio, herdava o fundo sólido da Sidebar) para
    // 'gradient' — o cabeçalho da Sidebar ganha o gradiente próprio (mais
    // escuro que a Sidebar) previsto no visual institucional aprovado.
    // Valores espelham INSTITUTIONAL_THEME.sidebarHeader (designTokens.js) —
    // mesma mudança de produto documentada acima em `sidebarStyle`/
    // `sidebarColor`.
    sidebarHeaderBgMode:              'gradient', // 'inherit'|'solid'|'gradient' — inherit = sem fundo próprio, usa o da Sidebar
    sidebarHeaderBgColor:             '',
    sidebarHeaderBgGradientFrom:      INSTITUTIONAL_THEME.sidebarHeader.gradientFrom, // '#0F766E'
    sidebarHeaderBgGradientTo:        INSTITUTIONAL_THEME.sidebarHeader.gradientTo,   // '#0B5F69'
    sidebarHeaderBgGradientDirection: INSTITUTIONAL_THEME.sidebarHeader.gradientDirection, // 'diagonal'
    sidebarHeaderLogoSize:            'md',   // sm|md|lg
    sidebarHeaderLogoMarginTop:       'none', // none|sm|md|lg
    sidebarHeaderLogoMarginBottom:    'none',

    // Sidebar — Rodapé (hoje 100% hardcoded em Sidebar.jsx — primeiro
    // controle do admin sobre este bloco). Ícone/hover ficam de fora
    // (decisão do cliente — não existe elemento clicável/com ícone hoje).
    // DS-020C: valores espelham EXATAMENTE INSTITUTIONAL_THEME.sidebar.footerGradient*
    // (designTokens.js) — mesma consolidação do bloco "Sidebar — Fundo" acima.
    sidebarFooterBgMode:              'inherit', // 'inherit'|'solid'|'gradient'
    sidebarFooterBgColor:             '',
    sidebarFooterBgGradientFrom:      INSTITUTIONAL_THEME.sidebar.footerGradientFrom,
    sidebarFooterBgGradientTo:        INSTITUTIONAL_THEME.sidebar.footerGradientTo,
    sidebarFooterBgGradientDirection: INSTITUTIONAL_THEME.sidebar.footerGradientDirection,
    sidebarFooterTextColor:           '',
    sidebarFooterBorderTopColor:      '',

    // Sidebar — Menu (4 estados × Bg/Text/Icon, 12 campos). Mapeamento
    // (documentado — não há correspondência óbvia pré-existente):
    // "Ativo" = NavLink do item exato da rota atual (isActive); "Selecionado"
    // = GroupHeader do grupo que contém a rota atual mas está fechado
    // (hasActive). "Normal"/"Hover" mantêm o sentido literal em ambos.
    sidebarMenuNormalBg:     '',
    sidebarMenuNormalText:   '',
    sidebarMenuNormalIcon:   '',
    sidebarMenuHoverBg:      '',
    sidebarMenuHoverText:    '',
    sidebarMenuHoverIcon:    '',
    sidebarMenuActiveBg:     '',
    sidebarMenuActiveText:   '',
    sidebarMenuActiveIcon:   '',
    sidebarMenuSelectedBg:   '',
    sidebarMenuSelectedText: '',
    sidebarMenuSelectedIcon: '',

    // Header do Sistema (reaproveita headerColor já existente como cor
    // sólida). Botão genérico/Separador ficam de fora — sem elemento
    // correspondente hoje na interface (decisão do cliente).
    // Tema Institucional Padrão (2026-07-25): mode default passa de 'solid'
    // para 'gradient' — mudança de produto documentada em `sidebarStyle`
    // acima. Valores espelham INSTITUTIONAL_THEME.header (designTokens.js).
    headerBgMode:              'gradient', // 'solid' | 'gradient'
    headerBgGradientFrom:      INSTITUTIONAL_THEME.header.gradientFrom, // '#0F766E'
    // headerBgGradientMid (2026-07-25, campo NOVO desta etapa) — o gradiente
    // institucional do Header precisa de 3 paradas (headerBgGradientFrom/To
    // só suportavam 2 até aqui). '' = sem parada do meio → Header.jsx cai de
    // volta no gradiente de 2 pontos exatamente como já funcionava
    // (compatibilidade retroativa total para qualquer admin que já tenha
    // configurado só De/Para) — só quando preenchido é que a 3ª parada
    // entra. A POSIÇÃO da parada do meio é FIXA em 55% (hardcoded no builder
    // de Header.jsx) — deliberadamente NÃO configurável: um campo de posição
    // separado seria over-engineering para um caso de uso único (o gradiente
    // institucional). Default abaixo já vem preenchido com a cor
    // institucional (não ''), porque a mudança de produto pedida usa um
    // gradiente de 3 paradas desde o primeiro carregamento — ver
    // INSTITUTIONAL_THEME.header.gradientMid.
    headerBgGradientMid:       INSTITUTIONAL_THEME.header.gradientMid, // '#10998D'
    headerBgGradientTo:        INSTITUTIONAL_THEME.header.gradientTo, // '#0B86C7'
    headerBgGradientDirection: INSTITUTIONAL_THEME.header.gradientDirection, // 'horizontal'
    headerTextColor:           '',
    headerIconColor:           '',
    headerBreadcrumbColor:     '',
    headerAvatarBg:            '',
    headerAvatarText:          '',

    // Botões — 4 variantes (Primary/Secondary/Ghost/Outline) × 6 propriedades
    // (Bg/Text/Hover/Active/Disabled/Border), 24 campos. Radius é ÚNICO
    // (radiusButtons, em Avançado) — não duplica token por variante.
    btnPrimaryBg: '', btnPrimaryText: '', btnPrimaryHover: '', btnPrimaryActive: '', btnPrimaryDisabled: '', btnPrimaryBorder: '',
    btnSecondaryBg: '', btnSecondaryText: '', btnSecondaryHover: '', btnSecondaryActive: '', btnSecondaryDisabled: '', btnSecondaryBorder: '',
    btnGhostBg: '', btnGhostText: '', btnGhostHover: '', btnGhostActive: '', btnGhostDisabled: '', btnGhostBorder: '',
    btnOutlineBg: '', btnOutlineText: '', btnOutlineHover: '', btnOutlineActive: '', btnOutlineDisabled: '', btnOutlineBorder: '',

    // Cards (borda reaproveita borderColor já existente, sombra reaproveita
    // cardShadow já existente).
    cardBg: '', cardHeaderBg: '', cardFooterBg: '', radiusCards: '',

    // Inputs (borda reaproveita borderColor já existente).
    inputBg: '', inputText: '', inputPlaceholderColor: '', inputFocusBorderColor: '',
    inputDisabledBg: '', inputDisabledText: '', radiusInputs: '',

    // Tabelas (borda reaproveita borderColor já existente).
    tableHeaderBg: '', tableHeaderText: '', tableRowBg: '', tableRowText: '',
    tableRowHoverBg: '', tableRowSelectedBg: '',

    // Badges — só as 5 variantes semânticas do componente <Badge>
    // (Primário reaproveita `primary` já existente; Sucesso/Info/Alerta/Erro
    // abaixo). Formato HSL "H S% L%", mesmo padrão de secondary/accent — as
    // ~40 cores de status de negócio (Leads/Contratos/Escalas) ficam fora,
    // sem exceção (decisão do cliente). Um token, múltiplos consumidores:
    // <Button variant="success/warning/info"> já lê as MESMAS variáveis.
    semanticSuccessColor: '', semanticSuccessText: '',
    semanticWarningColor: '', semanticWarningText: '',
    semanticInfoColor:    '', semanticInfoText:    '',
    semanticErrorColor:   '', semanticErrorText:   '',

    // Avançado — radiusGlobal reaproveita `radius` acima (só realocado na
    // UI, sem novo campo). Sombras reaproveitam a escala --shadow-sm/md/lg
    // já definida e inerte em index.css (Sprint B1); '' = sem override.
    // transitionSpeed reaproveita --duration-fast/normal/slow (também
    // inertes) — INDEPENDENTE de animationsEnabled (conforto pessoal,
    // abaixo): animationsEnabled===false sempre vence.
    radiusButtons:   '',
    shadowSidebar:   '', // ''|none|sm|md|lg
    shadowHeader:    '', // ''|none|sm|md|lg
    shadowModal:     '', // ''|none|sm|md|lg
    transitionSpeed: '', // ''|none|smooth|normal

    // Conforto pessoal (ETAPA 8 da Refatoração da Personalização,
    // 2026-07-24) — novo campo, editado só em ComfortPreferencesEditor.jsx.
    animationsEnabled: true,
  },
  sidebar: {
    groups: {},     // { groupId: boolean } — estado de abertura por grupo
  },
  menu: {
    order: null,    // null = ordem padrão definida em menuConfig.js
  },
  // BUG-010 · Sprint 10E — schema alinhado ao uso REAL em produção.
  // Auditoria de 27/07/2026: varredura de toda chamada a
  // `useDataTableController({ module: ... })` em telas ativas. As 10 chaves
  // abaixo são exatamente as encontradas — nada declarado sem leitor, nada
  // usado sem declaração.
  //
  // REMOVIDAS (nenhuma tela as lê ou grava): `profissionais`, `financeiro`,
  // `escala`. A última era `{ view: 'week' }`, formato que nem sequer casa com
  // o dos demais módulos.
  //
  // ACRESCENTADAS (usadas em produção e ausentes do schema): `adiantamentos`,
  // `competencias`, `despesas`, `plano_assistencial`, `recebimentos`.
  //
  // NOTA sobre `documentos_gerados`/`modelos`: apareciam na lista esperada por
  // `configurationEngine.platform.test.js`, herdada de auditoria antiga que
  // contava `GestaoDocumentosPage`. Essa página **não existe mais no
  // repositório** (o comentário em `App.jsx:36` que a diz "preservada" ficou
  // desatualizado), e nenhuma tela ativa usa esses módulos. Por isso NÃO
  // entram aqui — e o teste foi corrigido junto, com a mesma evidência.
  modules: {
    adiantamentos:      { columns: null, pageSize: 20 },
    competencias:       { columns: null, pageSize: 20 },
    contratos:          { columns: null, pageSize: 20 },
    cuidadoras:         { columns: null, pageSize: 20 },
    despesas:           { columns: null, pageSize: 20 },
    leads:              { columns: null, pageSize: 20 },
    pacientes:          { columns: null, pageSize: 20 },
    plano_assistencial: { columns: null, pageSize: 20 },
    propostas:          { columns: null, pageSize: 20 },
    recebimentos:       { columns: null, pageSize: 20 },
  },
  // BUG-010 · Sprint 10E — Fase 1.6, Etapa 4: persistência do layout ativo do
  // Dashboard via Engine. A chave não existia, e por isso
  // `resolved.dashboard.layoutAtivoId` lançava TypeError em três testes.
  // `null` = usar o primeiro layout disponível do perfil (comportamento
  // pré-Fase 1.6 preservado).
  dashboard: {
    layoutAtivoId: null,
  },
  // Smart Header Center — Fase 2 (persistência), expandido na Fase 5
  // (Etapa 10). Formato espelha exatamente o que
  // `SmartHeaderEngine.montarSmartHeader()` espera em `preferencias` — ver
  // lib/smartHeader/SmartHeaderEngine.js. Continua dentro da MESMA cadeia
  // de herança de todo o resto (defaults ← organization ← profile ← user)
  // — nenhuma collection nova, nenhum mecanismo próprio.
  smartHeader: {
    enabled:   true,                          // Etapa 2 — ON/OFF global
    widgets:   { ...DEFAULT_WIDGET_TOGGLES }, // todos habilitados — mesmo default do WidgetRegistry
    hideEmpty: true,                          // Etapa 4 — oculta vazio por padrão (comportamento pré-Fase 5)
    mode:      'rotacao',
    animation: DEFAULT_ANIMATION,             // Etapa 6
    speed:     'normal',
    theme:      DEFAULT_PERSONALIZACAO.theme,       // Etapa 5
    background: DEFAULT_PERSONALIZACAO.background,
    textColor:  DEFAULT_PERSONALIZACAO.textColor,
    border:     DEFAULT_PERSONALIZACAO.border,
    shadow:     DEFAULT_PERSONALIZACAO.shadow,
    // Fase 5.2, Etapa 4 — cores independentes de ícones/separadores
    iconColorMode:      DEFAULT_PERSONALIZACAO.iconColorMode,
    iconColorHex:       DEFAULT_PERSONALIZACAO.iconColorHex,
    separatorColorMode: DEFAULT_PERSONALIZACAO.separatorColorMode,
    separatorColorHex:  DEFAULT_PERSONALIZACAO.separatorColorHex,
    // Fase 5.2, Etapa 3 — mensagens personalizadas (array; [] = nenhuma)
    customMessages: [],
  },
});

// ─── Deep merge ───────────────────────────────────────────────────────────────
// Mescla sources sobre base sem sobrescrever com null/undefined.
// Arrays são substituídos inteiros (não concatenados).
export function deepMerge(base, ...sources) {
  const result = JSON.parse(JSON.stringify(base));
  for (const source of sources) {
    if (!source || typeof source !== 'object') continue;
    for (const key of Object.keys(source)) {
      const val = source[key];
      if (
        val !== null &&
        val !== undefined &&
        typeof val === 'object' &&
        !Array.isArray(val)
      ) {
        result[key] = deepMerge(result[key] ?? {}, val);
      } else if (val !== undefined && val !== null) {
        // BUG-010 · Sprint 10E: `null` NÃO sobrescreve o valor do base.
        // O contrato documentado no cabeçalho desta função sempre foi "sem
        // sobrescrever com null/undefined", mas o código só barrava
        // `undefined` — um `null` vindo de preferência de usuário apagava o
        // default herdado. Código alinhado à própria especificação.
        result[key] = val;
      }
    }
  }
  return result;
}

// ─── Branding × Conforto (Refatoração "Sistema como única fonte de
// identidade visual", 2026-07-24) ──────────────────────────────────────────
// Antes desta refatoração, TODOS os campos de `theme` seguiam a mesma
// cadeia de herança (Usuário sobrescreve Perfil sobrescreve Sistema) — o
// que permitia que um tema Individual (ou de Perfil) mascarasse
// completamente qualquer alteração feita em "Sistema", mesmo campos que são
// identidade visual da empresa (cor primária, sidebar, header, tipografia
// institucional). Confirmado em produção: a única conta do sistema tinha um
// sidebar/header verde salvo em user_preferences.theme, e por isso NENHUMA
// alteração em "Tema Padrão do Sistema" tinha efeito visível em lugar
// nenhum — sintoma relatado como "em sistema a configuração não altera
// nada".
//
// A partir de agora `theme` é dividido em dois grupos com fontes de
// verdade EXCLUSIVAS e mutuamente independentes:
//   • BRANDING_THEME_FIELDS — identidade visual da empresa. Resolvidos
//     SOMENTE a partir de Sistema (system_settings.default_theme) e Empresa
//     (organization_settings, nível reservado para o futuro mode="company").
//     Perfil e Usuário NUNCA os sobrescrevem — mesmo que ainda tenham
//     dados antigos salvos de antes desta refatoração (não apagados do
//     banco, só deixam de ser lidos aqui; ver ETAPA 9 do pedido do
//     usuário — "preservar compatibilidade com dados já existentes").
//   • COMFORT_THEME_FIELDS — preferência pessoal de conforto (modo
//     claro/escuro, escala da interface, formato dos botões). Resolvidos
//     SOMENTE a partir de Usuário. Perfil e Sistema não participam.
// Exportadas (não só internas): ConfiguracoesPage.jsx (AbaPersonalizar) usa
// COMFORT_THEME_FIELDS para escopar o "Restaurar padrão" da tela de
// conforto pessoal só a esses campos, sem tocar em branding.
export const BRANDING_THEME_FIELDS = [
  // BRAND-001 (2026-08-01) — ver comentário completo em
  // PREFERENCE_DEFAULTS.theme.brandingMode acima.
  'brandingMode',
  'primary', 'background', 'headerColor', 'helpIconBg', 'helpIconFg',
  'sidebarStyle', 'sidebarColor', 'font', 'textColor', 'mutedColor',
  'radius', 'cardShadow',
  // Etapa 3 (Tema Global, 2026-07-24): secondary/accent/borderColor.
  'secondary', 'accent', 'borderColor',
  // Etapa 4 (Cabeçalho da Sidebar, 2026-07-24).
  'sidebarNameColor', 'sidebarSubtitleColor', 'sidebarNameFont',
  'sidebarNameWeight', 'sidebarNameSize', 'sidebarNameSpacing',
  'sidebarNameLineHeight', 'sidebarNameTransform', 'sidebarNameAlign',
  // Etapa 5 (Gradientes, 2026-07-24).
  'sidebarNameColorMode', 'sidebarNameGradientFrom', 'sidebarNameGradientTo',
  'sidebarNameGradientDirection',
  // Tema Global 2.0 (2026-07-25) — ver bloco correspondente em
  // PREFERENCE_DEFAULTS.theme acima para a documentação completa de cada grupo.
  'sidebarBgMode', 'sidebarBgGradientFrom', 'sidebarBgGradientTo', 'sidebarBgGradientDirection',
  'sidebarHeaderBgMode', 'sidebarHeaderBgColor', 'sidebarHeaderBgGradientFrom',
  'sidebarHeaderBgGradientTo', 'sidebarHeaderBgGradientDirection', 'sidebarHeaderLogoSize',
  'sidebarHeaderLogoMarginTop', 'sidebarHeaderLogoMarginBottom',
  'sidebarFooterBgMode', 'sidebarFooterBgColor', 'sidebarFooterBgGradientFrom',
  'sidebarFooterBgGradientTo', 'sidebarFooterBgGradientDirection', 'sidebarFooterTextColor',
  'sidebarFooterBorderTopColor',
  'sidebarMenuNormalBg', 'sidebarMenuNormalText', 'sidebarMenuNormalIcon',
  'sidebarMenuHoverBg', 'sidebarMenuHoverText', 'sidebarMenuHoverIcon',
  'sidebarMenuActiveBg', 'sidebarMenuActiveText', 'sidebarMenuActiveIcon',
  'sidebarMenuSelectedBg', 'sidebarMenuSelectedText', 'sidebarMenuSelectedIcon',
  // 'headerBgGradientMid' — campo NOVO (Tema Institucional Padrão, 2026-07-25,
  // ver comentário completo em PREFERENCE_DEFAULTS.theme acima).
  'headerBgMode', 'headerBgGradientFrom', 'headerBgGradientMid', 'headerBgGradientTo', 'headerBgGradientDirection',
  'headerTextColor', 'headerIconColor', 'headerBreadcrumbColor', 'headerAvatarBg', 'headerAvatarText',
  'btnPrimaryBg', 'btnPrimaryText', 'btnPrimaryHover', 'btnPrimaryActive', 'btnPrimaryDisabled', 'btnPrimaryBorder',
  'btnSecondaryBg', 'btnSecondaryText', 'btnSecondaryHover', 'btnSecondaryActive', 'btnSecondaryDisabled', 'btnSecondaryBorder',
  'btnGhostBg', 'btnGhostText', 'btnGhostHover', 'btnGhostActive', 'btnGhostDisabled', 'btnGhostBorder',
  'btnOutlineBg', 'btnOutlineText', 'btnOutlineHover', 'btnOutlineActive', 'btnOutlineDisabled', 'btnOutlineBorder',
  'cardBg', 'cardHeaderBg', 'cardFooterBg', 'radiusCards',
  'inputBg', 'inputText', 'inputPlaceholderColor', 'inputFocusBorderColor',
  'inputDisabledBg', 'inputDisabledText', 'radiusInputs',
  'tableHeaderBg', 'tableHeaderText', 'tableRowBg', 'tableRowText',
  'tableRowHoverBg', 'tableRowSelectedBg',
  'semanticSuccessColor', 'semanticSuccessText', 'semanticWarningColor', 'semanticWarningText',
  'semanticInfoColor', 'semanticInfoText', 'semanticErrorColor', 'semanticErrorText',
  'radiusButtons', 'shadowSidebar', 'shadowHeader', 'shadowModal', 'transitionSpeed',
];
export const COMFORT_THEME_FIELDS = ['mode', 'fontSize', 'btnStyle', 'animationsEnabled'];

/** Copia só as chaves de `fields` presentes (definidas) em `obj`. */
function _pickFields(obj, fields) {
  if (!obj || typeof obj !== 'object') return {};
  const out = {};
  fields.forEach(f => { if (obj[f] !== undefined) out[f] = obj[f]; });
  return out;
}

// ─── resolveChain ─────────────────────────────────────────────────────────────
// Recebe dados já carregados pelos services e resolve a cadeia de herança.
//
// Para tudo EXCETO `theme` (sidebar.groups, menu.order, modules, dashboard,
// notifications, smartHeader) a cadeia continua a mesma de sempre:
//
//   PREFERENCE_DEFAULTS  ← companyOverrides (smartHeader) ← profilePrefs ← userPrefs
//
// Para `theme`, ver BRANDING_THEME_FIELDS/COMFORT_THEME_FIELDS acima —
// Branding vem só de Sistema/Empresa, Conforto vem só de Usuário.
//
// Não conhece PocketBase. Recebe os objetos puros.
export function resolveChain(systemSettings, companySettings, profilePrefs, userPrefs) {
  const systemThemeRaw  = systemSettings?.default_theme || {};

  // ─── Nível Empresa (companyOverrides) ─────────────────────────────────────
  // theme: agora também participa da resolução de Branding (ver acima) —
  // reservado desde sempre para o roadmap de multiempresa/multi-tenant (cada
  // organization_settings com slug próprio), populado quando
  // `companySettings.theme` existir, no mesmo formato de
  // PREFERENCE_DEFAULTS.theme.
  //
  // NÃO confundir com a Brand Layer (lib/sdp/dds/brand-layer/) — aquele
  // módulo também lê organization_settings, mas resolve um CompanyTheme
  // para a IDENTIDADE VISUAL DE DOCUMENTOS GERADOS (contratos, atas...),
  // isolado por design do tema da UI (SC-BRD-02, "única ponte"). São dois
  // conceitos de "tema da empresa" deliberadamente independentes.
  //
  // smartHeader: ATIVO (Fase 2, item 3 "Company Settings" da Decisão
  // Arquitetural "Congelamento antes da Fase 2") — lê
  // `companySettings.smart_header_defaults` (organization_settings,
  // migration 150) quando presente. Escopo desta ativação é SOMENTE a
  // chave `smartHeader` — o restante do nível empresa permanece dormente
  // como descrito acima, nenhum outro namespace foi tocado.
  const companyThemeRaw = companySettings?.theme || {};
  const companyOverrides = companySettings?.smart_header_defaults
    ? { smartHeader: companySettings.smart_header_defaults }
    : {};

  // profile_preferences: remove meta-campos que não são preferências
  const profileClean = _stripMeta(profilePrefs);

  // user_preferences: remove meta-campos
  const userClean = _stripMeta(userPrefs);

  // Resolve tudo exceto `theme` do jeito de sempre — sidebar/menu/modules/
  // dashboard/notifications/smartHeader continuam Perfil → Usuário, sem
  // nenhuma mudança de comportamento nesta refatoração.
  const resolved = deepMerge(PREFERENCE_DEFAULTS, companyOverrides, profileClean, userClean);

  // `theme`: Branding (Sistema ← Empresa, nunca Perfil/Usuário) + Conforto
  // (só Usuário) — substitui o que o deepMerge genérico acima já tinha
  // calculado para `theme` (que ainda deixaria Perfil/Usuário vazarem
  // campos de branding, se algum dado antigo tiver sobrado salvo).
  const brandingTheme = {
    ..._pickFields(PREFERENCE_DEFAULTS.theme, BRANDING_THEME_FIELDS),
    ..._pickFields(systemThemeRaw,            BRANDING_THEME_FIELDS),
    ..._pickFields(companyThemeRaw,           BRANDING_THEME_FIELDS),
  };
  const comfortTheme = {
    ..._pickFields(PREFERENCE_DEFAULTS.theme, COMFORT_THEME_FIELDS),
    ..._pickFields(userClean.theme,           COMFORT_THEME_FIELDS),
  };
  resolved.theme = { ...brandingTheme, ...comfortTheme };

  return resolved;
}

/** Remove campos de metadado que não pertencem ao objeto de preferências */
function _stripMeta(obj) {
  if (!obj || typeof obj !== 'object') return {};
  // BUG-010 · Sprint 10E: `migrated_from` acrescentado — é metadado gravado
  // pela migração de schema incompatível, nunca uma preferência, e vazava
  // para o objeto resolvido.
  const { id, user_id, version, schema_version, migrated_from, created, updated,
          role, label, feature_flags, defaultPage, ...rest } = obj;
  return rest;
}

// ─── Setter por notação de ponto ──────────────────────────────────────────────
// Retorna uma NOVA cópia do objeto com o valor definido no caminho.
// Ex.: setPath(prefs, 'theme.primary', '#ff0000')
export function setPath(obj, path, value) {
  const result = JSON.parse(JSON.stringify(obj));
  const parts  = path.split('.');
  let   cursor = result;
  for (let i = 0; i < parts.length - 1; i++) {
    if (cursor[parts[i]] === undefined || typeof cursor[parts[i]] !== 'object') {
      cursor[parts[i]] = {};
    }
    cursor = cursor[parts[i]];
  }
  cursor[parts[parts.length - 1]] = value;
  return result;
}

// ─── applyThemeToDom ─────────────────────────────────────────────────────────
// Aplica as variáveis CSS do tema ao :root e atributos ao body imediatamente.
// Chamado no carregamento inicial e sempre que o tema mudar.
//
// CORREÇÃO (2026-07-24 — auditoria "Sistema → Branding", Seção 1): três
// campos de PREFERENCE_DEFAULTS.theme eram salvos normalmente mas nunca
// chegavam a produzir efeito visual num carregamento real (F5/outra sessão)
// — só funcionavam durante a prévia ao vivo do ThemeEditor (mode="user"),
// que passa por themeLivePreview.js, um caminho separado e paralelo a este:
//   1. `mode` (claro/escuro) — esta função nunca tocava a classe .dark/.light
//      de <html> (só themeLivePreview.applyMode() o fazia). Corrigido abaixo.
//   2. `sidebarStyle` — gravava o atributo `data-sidebar` no <body>, mas
//      index.css só define seletores para `[data-sidebar-style]` no
//      <html> (mesmo nome/elemento que themeLivePreview.applySidebarStyle()
//      usa). Nome e elemento agora unificados nos dois caminhos.
//   3. `font` — 'jakarta' e 'system' existem em ThemeEditor.jsx (FONT_OPTIONS)
//      e em index.css ([data-font="jakarta|system"], fonte já carregada via
//      @import no topo do arquivo), mas não existiam no fontMap abaixo nem
//      o atributo `data-font` era escrito aqui — a escolha "revertia" para
//      Inter em qualquer carregamento que não passasse pela prévia ao vivo.
export function applyThemeToDom(theme) {
  if (!theme || typeof document === 'undefined') return;

  const root = document.documentElement;

  if (theme.primary)    root.style.setProperty('--primary', theme.primary);
  if (theme.radius)     root.style.setProperty('--radius',  theme.radius);
  if (theme.background) root.style.setProperty('--background', theme.background);
  if (theme.textColor)  root.style.setProperty('--foreground', _hexToHsl(theme.textColor) || theme.textColor);
  if (theme.mutedColor) root.style.setProperty('--muted-foreground', _hexToHsl(theme.mutedColor) || theme.mutedColor);

  // Tema Global — Etapa 3 (2026-07-24): secondary/accent já eram HSL puro
  // (mesmo formato de --secondary/--accent em index.css, sem conversão).
  // borderColor é hex direto (mesmo padrão de headerColor/sidebarColor) —
  // string vazia = não sobrescreve, mantém o --border/--input do CSS.
  if (theme.secondary) root.style.setProperty('--secondary', theme.secondary);
  if (theme.accent)    root.style.setProperty('--accent', theme.accent);
  if (theme.borderColor) {
    const hsl = _hexToHsl(theme.borderColor) || theme.borderColor;
    root.style.setProperty('--border', hsl);
    root.style.setProperty('--input', hsl);
  }

  // Modo claro/escuro — mesma classe .light/.dark que themeLivePreview.applyMode()
  // usa (tailwind.config.js: darkMode:["class"]). Sem isto, um `mode` salvo em
  // perfil/sistema/usuário nunca sobrevivia a um carregamento real.
  if (theme.mode === 'dark') {
    root.classList.add('dark');
    root.classList.remove('light');
  } else if (theme.mode === 'light') {
    root.classList.add('light');
    root.classList.remove('dark');
  }

  // Font
  const fontMap = {
    inter:      "'Inter', sans-serif",
    jakarta:    "'Plus Jakarta Sans', sans-serif",
    system:     "system-ui, -apple-system, 'Segoe UI', sans-serif",
    roboto:     "'Roboto', sans-serif",
    poppins:    "'Poppins', sans-serif",
    'open-sans':"'Open Sans', sans-serif",
    nunito:     "'Nunito', sans-serif",
  };
  if (theme.font && fontMap[theme.font]) {
    root.setAttribute('data-font', theme.font);
    root.style.setProperty('--font-sans', fontMap[theme.font]);
    document.body.style.fontFamily = fontMap[theme.font];
  }

  // Font size
  const fontSizeMap = { xs: '13px', sm: '14px', md: '15px', lg: '16px', xl: '17px' };
  if (theme.fontSize && fontSizeMap[theme.fontSize]) {
    root.style.setProperty('--font-size-base', fontSizeMap[theme.fontSize]);
    document.body.style.fontSize = fontSizeMap[theme.fontSize];
  }

  // Data attributes para variantes visuais
  if (theme.btnStyle)     document.body.setAttribute('data-btn-style',    theme.btnStyle);
  if (theme.cardShadow)   document.body.setAttribute('data-card-shadow',  theme.cardShadow);
  if (theme.sidebarStyle) root.setAttribute('data-sidebar-style',         theme.sidebarStyle);
  // BRAND-001 (2026-08-01) — ver PREFERENCE_DEFAULTS.theme.brandingMode.
  // Espelhado como atributo de DOM (mesmo padrão de data-sidebar-style)
  // para qualquer regra CSS puramente cosmética; AppShell/Header/Sidebar
  // leem `preferences.theme.brandingMode` diretamente via React para a
  // geometria/estrutura (que precisa de branch em JS, não só CSS).
  // SDP-PO-013 rodada 20: modo Legado eliminado — atributo sempre
  // institucional (valores antigos persistidos são ignorados).
  root.setAttribute('data-branding-mode', 'institucional');

  // Animações (ETAPA 8 — conforto pessoal, 2026-07-24): index.css usa
  // [data-animations="off"] para zerar transition/animation globalmente.
  if (theme.animationsEnabled !== undefined) {
    root.setAttribute('data-animations', theme.animationsEnabled ? 'on' : 'off');
  }

  // ─── Tema Global 2.0 (2026-07-25) — variáveis CSS globais ────────────────
  // Só os campos que primitivas de UI (Button/Card/Input/Table) e Badge
  // realmente consomem via `var(--x, <fallback-atual>)` (Fase 2 do plano)
  // precisam de setProperty aqui. Sidebar/Header (fundo, rodapé, menu,
  // conteúdo) são aplicados pelos próprios componentes lendo `theme.*`
  // diretamente (lógica de contraste/gradiente/hover já é JS, não CSS
  // puro) — não passam por `applyThemeToDom`. Campo vazio ('') = não seta a
  // variável = CSS usa o fallback = zero mudança sem override explícito.

  // Botões — 4 variantes × 6 propriedades (Bg/Text/Hover/Active/Disabled/Border).
  const BTN_VARIANTS = ['primary', 'secondary', 'ghost', 'outline'];
  const BTN_PROPS = ['Bg', 'Text', 'Hover', 'Active', 'Disabled', 'Border'];
  BTN_VARIANTS.forEach((variant) => {
    const cap = variant.charAt(0).toUpperCase() + variant.slice(1);
    BTN_PROPS.forEach((prop) => {
      const field = `btn${cap}${prop}`;
      if (theme[field]) {
        root.style.setProperty(`--button-${variant}-${prop.toLowerCase()}`, theme[field]);
      }
    });
  });

  // Cards
  if (theme.cardBg)       root.style.setProperty('--card-bg', theme.cardBg);
  if (theme.cardHeaderBg) root.style.setProperty('--card-header-bg', theme.cardHeaderBg);
  if (theme.cardFooterBg) root.style.setProperty('--card-footer-bg', theme.cardFooterBg);

  // Inputs
  if (theme.inputBg)               root.style.setProperty('--input-bg', theme.inputBg);
  if (theme.inputText)             root.style.setProperty('--input-text', theme.inputText);
  if (theme.inputPlaceholderColor) root.style.setProperty('--input-placeholder-color', theme.inputPlaceholderColor);
  if (theme.inputFocusBorderColor) root.style.setProperty('--input-focus-border-color', theme.inputFocusBorderColor);
  if (theme.inputDisabledBg)       root.style.setProperty('--input-disabled-bg', theme.inputDisabledBg);
  if (theme.inputDisabledText)     root.style.setProperty('--input-disabled-text', theme.inputDisabledText);

  // Tabelas
  if (theme.tableHeaderBg)      root.style.setProperty('--table-header-bg', theme.tableHeaderBg);
  if (theme.tableHeaderText)    root.style.setProperty('--table-header-text', theme.tableHeaderText);
  if (theme.tableRowBg)         root.style.setProperty('--table-row-bg', theme.tableRowBg);
  if (theme.tableRowText)       root.style.setProperty('--table-row-text', theme.tableRowText);
  if (theme.tableRowHoverBg)    root.style.setProperty('--table-row-hover-bg', theme.tableRowHoverBg);
  if (theme.tableRowSelectedBg) root.style.setProperty('--table-row-selected-bg', theme.tableRowSelectedBg);

  // Radius por elemento (Avançado) — radiusGlobal reaproveita --radius
  // (já aplicado no topo desta função via theme.radius).
  if (theme.radiusButtons) root.style.setProperty('--button-radius', theme.radiusButtons);
  if (theme.radiusCards)   root.style.setProperty('--card-radius', theme.radiusCards);
  if (theme.radiusInputs)  root.style.setProperty('--input-radius', theme.radiusInputs);

  // Badges semânticos — drivam as MESMAS variáveis já lidas por
  // Badge/Button (success/warning/info/destructive) — um token, múltiplos
  // consumidores, nunca duplicado.
  if (theme.semanticSuccessColor) root.style.setProperty('--success', theme.semanticSuccessColor);
  if (theme.semanticSuccessText)  root.style.setProperty('--success-foreground', theme.semanticSuccessText);
  if (theme.semanticWarningColor) root.style.setProperty('--warning', theme.semanticWarningColor);
  if (theme.semanticWarningText)  root.style.setProperty('--warning-foreground', theme.semanticWarningText);
  if (theme.semanticInfoColor)    root.style.setProperty('--info', theme.semanticInfoColor);
  if (theme.semanticInfoText)     root.style.setProperty('--info-foreground', theme.semanticInfoText);
  if (theme.semanticErrorColor)   root.style.setProperty('--destructive', theme.semanticErrorColor);
  if (theme.semanticErrorText)    root.style.setProperty('--destructive-foreground', theme.semanticErrorText);

  // Sombras (Avançado) — reaproveita a escala --shadow-sm/md/lg já definida
  // e inerte em index.css (Sprint B1). '' (default) = não seta = elemento
  // continua com a sombra que já tinha (shadow-sm do Tailwind, por exemplo).
  const SHADOW_VAR_MAP = { none: 'none', sm: 'var(--shadow-sm)', md: 'var(--shadow-md)', lg: 'var(--shadow-lg)' };
  if (theme.shadowSidebar && SHADOW_VAR_MAP[theme.shadowSidebar]) {
    root.style.setProperty('--shadow-sidebar', SHADOW_VAR_MAP[theme.shadowSidebar]);
  }
  if (theme.shadowHeader && SHADOW_VAR_MAP[theme.shadowHeader]) {
    root.style.setProperty('--shadow-header', SHADOW_VAR_MAP[theme.shadowHeader]);
  }
  if (theme.shadowModal && SHADOW_VAR_MAP[theme.shadowModal]) {
    root.style.setProperty('--shadow-modal', SHADOW_VAR_MAP[theme.shadowModal]);
  }

  // Velocidade de transição (Avançado) — reaproveita --duration-normal/slow
  // (também inertes até aqui). INDEPENDENTE de animationsEnabled (conforto
  // pessoal, acima): quando animationsEnabled===false, [data-animations="off"]
  // em index.css já zera transition/animation globalmente, então
  // --duration-active nunca chega a ter efeito — precedência documentada.
  const DURATION_VAR_MAP = { none: '0ms', smooth: 'var(--duration-slow)', normal: 'var(--duration-normal)' };
  if (theme.transitionSpeed && DURATION_VAR_MAP[theme.transitionSpeed]) {
    root.style.setProperty('--duration-active', DURATION_VAR_MAP[theme.transitionSpeed]);
  }

  // ─── Ponte com o Design System (ADR-DS-002 · D26) ────────────────────────
  // O Theme Global deixa de ser um editor de dois vocabulários: o MESMO campo
  // que já pinta o componente legado passa a escrever também o token da
  // camada 3 do Design System. Nenhum campo novo no editor, nenhuma alteração
  // no que já existia acima — a migração é transparente para quem usa.
  //
  // O mapa campo→token vive em `design-system/tokens/bridge.js` (fonte única,
  // testada por contrato); aqui só se percorre e aplica.
  //
  // DIFERENÇA DELIBERADA para os blocos legados acima: quando o campo está
  // vazio, o token DS é REMOVIDO em vez de simplesmente não ser escrito. Como
  // todo token da camada 3 tem valor institucional declarado em
  // `components.css`, remover a propriedade inline devolve a identidade
  // congelada na hora — é o que faz "Restaurar Tema Oficial" funcionar sem
  // reload. Nos tokens legados esse comportamento não existe (nunca existiu),
  // e NÃO foi alterado: mexer neles mudaria telas em produção.
  // Um campo pode governar MAIS DE UM token: `borderColor` pinta `--border` e
  // `--input` no legado, que na camada 3 são a borda do card e a do campo
  // (P10, Fase 5.2). Por isso a iteração é sobre `tokensDoCampo()`, e não
  // sobre um destino único.
  DS_BRIDGED_FIELDS.forEach((campo) => {
    const escrita = bridgeThemeField(campo, theme[campo]);
    tokensDoCampo(campo).forEach((token) => {
      if (escrita) root.style.setProperty(token, escrita.value);
      else root.style.removeProperty(token);
    });
  });
}

/** Converte hex (#RRGGBB) em string HSL "H S% L%" para CSS variables */
function _hexToHsl(hex) {
  if (!hex || !hex.startsWith('#') || hex.length < 7) return null;
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h, s;
  const l = (max + min) / 2;
  if (max === min) {
    h = s = 0;
  } else {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
      case g: h = ((b - r) / d + 2) / 6; break;
      default: h = ((r - g) / d + 4) / 6;
    }
  }
  return `${Math.round(h * 360)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;
}

// ─── Cache — fachada sobre CacheManager (3 níveis) ───────────────────────────
// getCached / setCached / clearCache são as únicas funções de cache expostas
// pelo engine. Internamente delegam ao CacheManager que coordena:
//   Nível 1 — MemoryCacheProvider  (Map, 5 min, por sessão)
//   Nível 2 — LocalCacheProvider   (localStorage, 30 min, entre refreshes)
//   Nível 3 — PocketBase           (fonte de verdade — gerenciado pelos services)
//
// A chave de cache inclui o userId para isolamento por usuário.

const CACHE_KEY = (userId) => `user_${userId}`;

export function getCached(userId) {
  try {
    return CacheManager.get(CACHE_KEY(userId));
  } catch {
    return null;
  }
}

export function setCached(userId, prefs) {
  try {
    CacheManager.set(CACHE_KEY(userId), prefs);
  } catch { /* noop — cache nunca bloqueia o fluxo */ }
}

export function clearCache(userId) {
  try {
    CacheManager.del(CACHE_KEY(userId));
  } catch { /* noop */ }
}

// ─── Migração única de localStorage → PocketBase ─────────────────────────────
// Lê todas as chaves dc_* legadas (escritas antes da migration 062) e retorna
// o objeto no formato do schema de preferências v1.
// Chamado pelo PreferencesContext na primeira sessão pós-deploy da migration 064.

const MIGRATION_FLAG_V2 = 'dc_pref_migrated_v2';

export function isMigrated() {
  try { return !!localStorage.getItem(MIGRATION_FLAG_V2); } catch { return true; }
}

export function markMigrated() {
  try { localStorage.setItem(MIGRATION_FLAG_V2, '1'); } catch { /* ignorar */ }
}

// CORREÇÃO (2026-07-24 — "depois que aperto Resetar tudo as configurações
// de tema não são aplicadas / continua sem conseguir aplicar as
// configurações"): `sidebar`/`menu`/`modules` abaixo eram SEMPRE incluídos
// no retorno, mesmo sem nenhuma chave legada `dc_sidebar_groups`/
// `dc_menu_order`/`dc_profissionais_colunas` presente — diferente de
// `theme` (linha `if (Object.keys(theme).length > 0) result.theme = theme`),
// que só entra no retorno quando há dado real. Isso não seria grave na
// migração única (primeira sessão pós-deploy), mas `PreferencesContext.jsx`
// (`syncFromLocalStorage`, disparado por QUALQUER alteração ao vivo de
// cor de sidebar/header/ícone de ajuda, e também pelo próprio "Resetar
// tudo") chama esta função de novo, TODA VEZ, fora do fluxo de migração —
// e faz `merged = { ...existente, ...legado }`. Com `sidebar`/`menu`/
// `modules` sempre presentes (mesmo como `{groups:{}}`/`{order:null}`/
// `{cuidadoras:{columns:null}}`, o "estado vazio" default), esse merge
// SEMPRE apagava a ordem do menu salva e o estado aberto/fechado dos
// grupos da sidebar — o sintoma "resetar não aplica" (o valor volta a
// aparecer errado pouco depois) era este apagamento acontecendo ~1,2s
// após o clique, sobrescrevendo o que `updatePreference` acabara de gravar
// corretamente. Corrigido para o MESMO padrão já usado em `theme`: só
// incluir cada bloco quando existe dado legado real para migrar.
export function migrateFromLocalStorage() {
  try {
    const ls    = localStorage;
    const theme = {};

    const pick = (key, dest) => { const v = ls.getItem(key); if (v) theme[dest] = v; };
    pick('dc_primary',       'primary');
    pick('dc_radius',        'radius');
    pick('dc_background',    'background');
    pick('dc_font',          'font');
    pick('dc_font_size',     'fontSize');
    pick('dc_btn_style',     'btnStyle');
    pick('dc_card_shadow',   'cardShadow');
    pick('dc_sidebar_style', 'sidebarStyle');
    pick('dc_sidebar_color', 'sidebarColor');
    pick('dc_header_color',  'headerColor');
    pick('dc_text_color',    'textColor');
    pick('dc_muted_color',   'mutedColor');
    pick('dc_help_icon_bg',  'helpIconBg');
    pick('dc_help_icon_fg',  'helpIconFg');

    const result = {};
    if (Object.keys(theme).length > 0) result.theme = theme;

    const rawGroups = ls.getItem('dc_sidebar_groups');
    if (rawGroups) result.sidebar = { groups: _tryParse(rawGroups, {}) };

    const rawMenu = ls.getItem('dc_menu_order');
    if (rawMenu) result.menu = { order: _tryParse(rawMenu, null) };

    const rawCols = ls.getItem('dc_profissionais_colunas');
    if (rawCols) result.modules = { cuidadoras: { columns: _tryParse(rawCols, null) } };

    return result;
  } catch {
    return {};
  }
}

function _tryParse(str, fallback) {
  try { return JSON.parse(str); } catch { return fallback; }
}
