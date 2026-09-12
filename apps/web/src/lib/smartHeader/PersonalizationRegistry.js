/**
 * PersonalizationRegistry.js
 *
 * Fase 5 do Smart Header Center (Etapa 5 — "Personalização visual").
 * Catálogo declarativo + resolvedor PURO (zero IO, zero React, zero DOM) —
 * mesma família de `WidgetRegistry.js`/`AnimationRegistry.js`. Recebe as
 * preferências de personalização já resolvidas (mesma cadeia de herança de
 * `configurationEngine.resolveChain()`) e devolve className/estilo prontos
 * para a camada visual (`SmartHeader.jsx`) aplicar — nenhuma opção fica só
 * "visual" sem efeito: cada combinação produz um resultado concreto.
 *
 * Reaproveita as variáveis CSS shadcn já existentes no projeto
 * (`--primary`, `--secondary`, `--accent`, `--muted`, `--border`, ver
 * `src/index.css`) — nenhuma variável nova, nenhum hex hardcoded aqui.
 * O tema "Escuro" reaproveita a classe `.dark` já definida em index.css
 * (hoje só usada estaticamente) aplicando-a como wrapper isolado ao redor
 * do painel — nunca no `<body>`/`:root` (não altera o tema do resto do
 * app, "Não alterar Providers públicos"/tema global).
 *
 * FASE 5.2, ETAPA 4 ("Cor das letras") — decisão tomada com o usuário: o
 * pedido original listava 4 elementos independentes (texto principal,
 * ícones, separadores, widgets). "Texto principal" já tinha personalização
 * independente desde a Fase 5 (`textColor`, automático/claro/escuro) — não
 * alterada aqui. "Widgets" não corresponde a nenhum elemento visual
 * distinto de "ícones" na arquitetura atual (um widget não tem
 * background/moldura própria, só ícone + texto) — por isso os dois pedidos
 * foram consolidados num único controle "Ícones dos widgets", documentado
 * na entrega. Adicionados 2 controles novos, cada um com o modelo pedido
 * Automático/Tema/Personalizado:
 *   • iconColorMode/iconColorHex   — cor dos ícones dos widgets
 *   • separatorColorMode/separatorColorHex — cor dos separadores "•"/"·"
 *     do ticker (Bloomberg/Marquee — nos demais modos não há separador
 *     visível, o controle fica sem efeito visual, mesmo padrão já usado
 *     para "Animação" ficar desabilitada em modo Estático).
 * "Tema" = `hsl(var(--primary))` (mesma variável já usada por
 * `background: 'primaria'` acima — nenhuma variável nova). "Personalizado"
 * = hex literal escolhido pelo usuário, validado antes de aplicar (hex
 * inválido/incompleto cai em "Automático" em vez de quebrar o render).
 */

export const THEME_OPTIONS   = Object.freeze(['automatico', 'claro', 'escuro', 'sistema']);
// Tema Global 2.0 (2026-07-25) — 'gradiente' adicionado ao final da lista
// (nunca reordenar as existentes: preserva compatibilidade com qualquer
// índice/comparação já salva). Ver resolverEstiloPainel() abaixo para o
// branch que resolve este modo em backgroundImage.
export const BACKGROUND_OPTIONS = Object.freeze(['heranca', 'primaria', 'secundaria', 'destaque', 'transparente', 'gradiente']);
export const TEXT_COLOR_OPTIONS = Object.freeze(['automatico', 'claro', 'escuro']);
export const BORDER_OPTIONS  = Object.freeze(['nenhuma', 'suave', 'completa', 'arredondado']);
export const SHADOW_OPTIONS  = Object.freeze(['nenhuma', 'leve', 'media', 'forte']);
// Fase 5.2, Etapa 4 — modelo dos 2 controles novos (ícones/separadores).
export const COLOR_MODE_OPTIONS = Object.freeze(['automatico', 'tema', 'personalizado']);

export const DEFAULT_PERSONALIZACAO = Object.freeze({
  theme: 'automatico',
  background: 'heranca',
  textColor: 'automatico',
  border: 'nenhuma',
  shadow: 'nenhuma',
  // Fase 5.2, Etapa 4
  iconColorMode: 'automatico',
  iconColorHex: '',
  separatorColorMode: 'automatico',
  separatorColorHex: '',
  // Tema Global 2.0 (2026-07-25) — seção "Smart Header" (aparência global,
  // organization_settings.smart_header_defaults). Só têm efeito quando
  // background==='gradiente' (De/Para/Direção) ou quando o admin define
  // uma tipografia explícita (fontFamily/Weight/Size) — vazio = herda o
  // que o painel já calculava antes (mesma convenção `''`="sem override"
  // do resto do Tema Global). Merge sempre defensivo (`?? DEFAULT_*.campo`)
  // — registros salvos antes desta mudança continuam funcionando sem eles.
  backgroundGradientFrom:      '#0F766E',
  backgroundGradientTo:        '#134E4A',
  backgroundGradientDirection: 'horizontal', // horizontal|vertical|diagonal|radial|angular
  fontFamily: '',
  fontWeight: '',
  fontSize:   '',
});

const HEX_VALIDO = /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/;

/** Resolve um dos 2 controles novos (ícones/separadores) para uma cor CSS
 *  concreta, ou `null` quando deve usar o cálculo padrão do chamador
 *  (modo "automático", ou "personalizado" com hex ainda inválido/vazio —
 *  nunca quebra o render por causa de um hex incompleto sendo digitado). */
export function resolverCorElemento(mode, hex) {
  if (mode === 'tema') return 'hsl(var(--primary))';
  if (mode === 'personalizado' && HEX_VALIDO.test(hex || '')) return hex;
  return null;
}

/**
 * HOTFIX (2026-07-20) — "Cores personalizadas": causa raiz do bug relatado
 * ("selecionar Personalizado preenche o campo, mas o valor não pode ser
 * editado / a cor não é aplicada / continua na cor padrão").
 *
 * Auditoria da cadeia Modal → Estado React → Persistência → Renderização:
 * `CampoCor` (`SmartHeaderPersonalizationSection.jsx`) já era um input
 * controlado corretamente ligado a `form.iconColorHex`/`separatorColorHex`
 * — digitar de fato atualiza o estado React a cada tecla (confirmado por
 * simulação de digitação real, não só leitura de código), e a persistência
 * (`persistenceSchema.js`/`smartHeaderService.js`) grava e devolve esses 2
 * campos sem nenhuma perda. A CAUSA RAIZ real está aqui, em
 * `resolverCorElemento()`: `HEX_VALIDO` exige o formato EXATO `#RRGGBB`/
 * `#RGB` — qualquer desvio (usuário esquecer o "#" inicial, digitar um
 * caractere não-hexadecimal, ou mesmo o hex ainda estar incompleto no meio
 * da digitação) faz a função devolver `null` SEM NENHUM aviso visual,
 * então o painel volta a usar a cor padrão silenciosamente. Do ponto de
 * vista do usuário isso parece exatamente "a cor não é aplicada" e, se o
 * hex nunca chega a ficar válido (ex.: sempre faltando o "#"), parece
 * "nunca consigo editar essa cor" — mesmo o campo em si sendo 100%
 * editável.
 *
 * CORREÇÃO (sem alterar `HEX_VALIDO`/`resolverCorElemento` — nenhuma
 * mudança de arquitetura): normalizar o texto DIGITADO antes de guardá-lo
 * no estado, garantindo que qualquer entrada razoável do usuário vire um
 * hex válido assim que os dígitos suficientes forem digitados — nunca mais
 * silenciosamente inválido por faltar o "#" ou por um caractere estranho.
 * Usada por `CampoCor` a cada tecla digitada no campo de texto.
 */
export function normalizarHexDigitado(valorDigitado) {
  const semHash = (valorDigitado || '').replace(/^#+/, ''); // nunca duplica o "#"
  const apenasHex = semHash.replace(/[^0-9A-Fa-f]/g, '').slice(0, 6); // só dígitos hex, até 6
  return apenasHex ? `#${apenasHex}` : '';
}

const BACKGROUND_CSS = Object.freeze({
  heranca:      null, // sem override — herda a cor do Header (comportamento pré-Fase 5)
  primaria:     'hsl(var(--primary))',
  secundaria:   'hsl(var(--secondary))',
  destaque:     'hsl(var(--accent))',
  transparente: 'transparent',
});

const TEXT_COLOR_CSS = Object.freeze({
  automatico: null, // sem override — usa textColor/mutedColor calculados pelo Header (contraste automático)
  claro:      '#FFFFFF',
  escuro:     '#0F172A',
});

const BORDER_CLASS = Object.freeze({
  nenhuma:      '',
  suave:        'border border-black/10',
  completa:     'border border-[hsl(var(--border))]',
  arredondado:  'rounded-xl',
});

const SHADOW_CLASS = Object.freeze({
  nenhuma: '',
  leve:    'shadow-sm',
  media:   'shadow-md',
  forte:   'shadow-lg',
});

// Tema Global 2.0 (2026-07-25) — builder de gradiente PRÓPRIO deste módulo
// (não importa gradientCss.js de components/theme-editor/shared/ — este
// arquivo é deliberadamente puro/sem dependências de camada visual, mesma
// família de WidgetRegistry.js/AnimationRegistry.js). Mesma convenção de
// direção já usada por sidebarNameGradientDirection (configurationEngine.js).
const GRADIENT_DIRECTION_CSS = Object.freeze({
  horizontal: 'to right',
  vertical:   'to bottom',
  diagonal:   '135deg',
  angular:    '45deg',
  // 'radial' tratado à parte abaixo (radial-gradient, não linear-gradient).
});

function _construirGradiente(from, to, direction) {
  if (!from || !to) return null;
  if (direction === 'radial') return `radial-gradient(circle, ${from}, ${to})`;
  const dir = GRADIENT_DIRECTION_CSS[direction] || GRADIENT_DIRECTION_CSS.horizontal;
  return `linear-gradient(${dir}, ${from}, ${to})`;
}

/** Resolve se o wrapper deve ganhar a classe `dark` (variáveis CSS .dark
 *  aplicadas SÓ dentro do painel) — 'sistema' consulta prefers-color-scheme
 *  em runtime (a camada visual passa `sistemaEhEscuro`, calculado 1x por
 *  render via matchMedia; este módulo continua puro, não acessa `window`). */
function resolverTemaEscuro(theme, sistemaEhEscuro) {
  if (theme === 'escuro') return true;
  if (theme === 'sistema') return !!sistemaEhEscuro;
  return false; // 'automatico' | 'claro'
}

/**
 * @param {object} personalizacao — { theme, background, textColor, border, shadow }
 * @param {{sistemaEhEscuro?: boolean}} [contexto]
 * @returns {{
 *   wrapperClassName: string,
 *   wrapperStyle: {backgroundColor?: string},
 *   textColorOverride: string|null,
 * }}
 */
export function resolverEstiloPainel(personalizacao = {}, { sistemaEhEscuro = false } = {}) {
  const p = { ...DEFAULT_PERSONALIZACAO, ...personalizacao };

  const escuro = resolverTemaEscuro(p.theme, sistemaEhEscuro);
  const bg     = BACKGROUND_CSS[p.background] ?? BACKGROUND_CSS.heranca;
  const border = BORDER_CLASS[p.border] ?? '';
  const shadow = SHADOW_CLASS[p.shadow] ?? '';

  const classes = ['rounded-md', 'px-2', 'transition-colors'];
  if (escuro) classes.push('dark');
  if (border) classes.push(border);
  if (shadow) classes.push(shadow);

  // Tema Global 2.0 (2026-07-25) — modo 'gradiente' produz backgroundImage
  // em vez de backgroundColor; gradiente incompleto (from/to ainda vazios,
  // ex.: registro salvo antes desta mudança) cai em {} — mesmo
  // comportamento seguro de "sem override" do resto do módulo.
  let wrapperStyle;
  if (p.background === 'gradiente') {
    const gradiente = _construirGradiente(p.backgroundGradientFrom, p.backgroundGradientTo, p.backgroundGradientDirection);
    wrapperStyle = gradiente ? { backgroundImage: gradiente } : {};
  } else {
    wrapperStyle = bg ? { backgroundColor: bg } : {};
  }
  if (p.fontFamily) wrapperStyle.fontFamily = p.fontFamily;
  if (p.fontWeight) wrapperStyle.fontWeight = p.fontWeight;
  if (p.fontSize)   wrapperStyle.fontSize   = p.fontSize;

  return {
    wrapperClassName: classes.filter(Boolean).join(' '),
    wrapperStyle,
    textColorOverride: TEXT_COLOR_CSS[p.textColor] ?? null,
    // Fase 5.2, Etapa 4
    iconColorOverride: resolverCorElemento(p.iconColorMode, p.iconColorHex),
    separatorColorOverride: resolverCorElemento(p.separatorColorMode, p.separatorColorHex),
  };
}
