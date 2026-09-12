/**
 * themeLivePreview.js
 *
 * Conversões de cor e aplicação AO VIVO do tema no DOM/localStorage do
 * navegador atual — extraído de ConfiguracoesPage.jsx (AbaPersonalizar) na
 * consolidação do ThemeEditor (Fechamento da Hierarquia de Temas, 2026-07-19).
 *
 * IMPORTANTE — o que este arquivo é e o que NÃO é:
 *   • Não faz parte do Configuration Engine (configurationEngine.js). Não
 *     participa de resolveChain/deepMerge/applyThemeToDom nem é consumido
 *     por PreferencesContext. Aqueles seguem sendo a fonte de verdade do
 *     tema RESOLVIDO (defaults ← sistema ← perfil ← usuário).
 *   • Isto é só a camada de PRÉVIA instantânea: escreve CSS custom
 *     properties em document.documentElement e espelha em localStorage
 *     (chaves legadas `dc_*`, lidas por Header/Sidebar/HelpTitleButton para
 *     reatividade imediata) para o usuário ver o resultado enquanto ainda
 *     está arrastando um slider de cor — antes mesmo da escrita otimista
 *     em PreferencesContext (updatePreference) terminar.
 *   • Uso exclusivo do modo `mode="user"` do ThemeEditor (ver
 *     components/ThemeEditor.jsx), via a prop `livePreview`. Os modos
 *     `profile` e `system` NUNCA devem chamar estas funções — editar o
 *     tema de outro perfil ou do sistema não pode mudar visualmente a tela
 *     de quem está editando. Ver ADR-001, seção "Exceções temporárias".
 *
 * REGRA: assim como o restante do Configuration Engine, este módulo não
 * importa PocketBase nem services — é I/O local puro (DOM + localStorage).
 */

// ─── Conversões de cor ──────────────────────────────────────────────────────

/** Converte hex ("#RRGGBB") para string HSL "H S% L%" (formato usado em theme.primary/theme.background). */
export const hexToHslString = (hex) => {
  let r = parseInt(hex.slice(1, 3), 16) / 255;
  let g = parseInt(hex.slice(3, 5), 16) / 255;
  let b = parseInt(hex.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0, l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = ((g - b) / d + (g < b ? 6 : 0)); break;
      case g: h = ((b - r) / d + 2); break;
      case b: h = ((r - g) / d + 4); break;
    }
    h /= 6;
  }
  return `${Math.round(h * 360)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;
};

/** Converte string HSL "H S% L%" de volta para hex ("#RRGGBB"). */
export const hslStringToHex = (hslStr) => {
  try {
    const parts = hslStr.replace(/%/g, '').split(' ').map(Number);
    const [h, s, l] = [parts[0], parts[1] / 100, parts[2] / 100];
    const c = (1 - Math.abs(2 * l - 1)) * s;
    const x = c * (1 - Math.abs((h / 60) % 2 - 1));
    const m = l - c / 2;
    let r = 0, g = 0, bv = 0;
    if (h < 60) { r = c; g = x; } else if (h < 120) { r = x; g = c; }
    else if (h < 180) { g = c; bv = x; } else if (h < 240) { g = x; bv = c; }
    else if (h < 300) { r = x; bv = c; } else { r = c; bv = x; }
    const toH = (v) => Math.round((v + m) * 255).toString(16).padStart(2, '0');
    return `#${toH(r)}${toH(g)}${toH(bv)}`;
  } catch { return '#0F766E'; }
};

export const isValidHex = (h) => /^#[0-9A-Fa-f]{6}$/.test(h);

// ─── Aplicadores individuais (um por campo de PREFERENCE_DEFAULTS.theme) ───
// Cada um espelha o valor em CSS custom property e/ou atributo do <html>,
// mais a chave localStorage `dc_*` correspondente (lida por Header/Sidebar/
// HelpTitleButton para reatividade instantânea via CustomEvent).

export const applyPrimary = (hsl) => {
  document.documentElement.style.setProperty('--primary', hsl);
  document.documentElement.style.setProperty('--ring', hsl);
  localStorage.setItem('dc_primary', hsl);
};
export const applyRadius = (value) => {
  document.documentElement.style.setProperty('--radius', value);
  localStorage.setItem('dc_radius', value);
};
export const applyBackground = (hsl) => {
  document.documentElement.style.setProperty('--background', hsl);
  localStorage.setItem('dc_background', hsl);
};
export const applySidebarStyle = (style) => {
  document.documentElement.setAttribute('data-sidebar-style', style);
  localStorage.setItem('dc_sidebar_style', style);
  window.dispatchEvent(new CustomEvent('dc_sidebar_changed'));
};
export const applyFont = (font) => {
  document.documentElement.setAttribute('data-font', font);
  localStorage.setItem('dc_font', font);
};
export const applyBtnStyle = (style) => {
  document.documentElement.setAttribute('data-btn-style', style);
  localStorage.setItem('dc_btn_style', style);
};
export const applyCardShadow = (shadow) => {
  document.documentElement.setAttribute('data-card-shadow', shadow);
  localStorage.setItem('dc_card_shadow', shadow);
};
export const applySidebarColor = (hex) => {
  localStorage.setItem('dc_sidebar_color', hex);
  window.dispatchEvent(new CustomEvent('dc_sidebar_changed'));
};
export const applyHeaderColor = (hex) => {
  if (hex) {
    localStorage.setItem('dc_header_color', hex);
  } else {
    localStorage.removeItem('dc_header_color');
  }
  window.dispatchEvent(new CustomEvent('dc_header_changed'));
};
// Ícone "?" de Ajuda (HelpTitleButton, ao lado do título de cada página) —
// mesmo mecanismo de personalização de cor do Header/Sidebar: hex em
// localStorage + evento para todo botão já montado atualizar ao vivo.
export const applyHelpIconBg = (hex) => {
  if (hex) localStorage.setItem('dc_help_icon_bg', hex); else localStorage.removeItem('dc_help_icon_bg');
  window.dispatchEvent(new CustomEvent('dc_help_icon_changed'));
};
export const applyHelpIconFg = (hex) => {
  if (hex) localStorage.setItem('dc_help_icon_fg', hex); else localStorage.removeItem('dc_help_icon_fg');
  window.dispatchEvent(new CustomEvent('dc_help_icon_changed'));
};
export const applyFontSize = (size) => {
  document.documentElement.setAttribute('data-font-size', size);
  localStorage.setItem('dc_font_size', size);
};
export const applyTextColor = (hex) => {
  if (!isValidHex(hex)) return;
  const hsl = hexToHslString(hex);
  document.documentElement.style.setProperty('--foreground', hsl);
  document.documentElement.style.setProperty('--card-foreground', hsl);
  document.documentElement.style.setProperty('--popover-foreground', hsl);
  localStorage.setItem('dc_text_color', hex);
};
export const applyMutedColor = (hex) => {
  if (!isValidHex(hex)) return;
  const hsl = hexToHslString(hex);
  document.documentElement.style.setProperty('--muted-foreground', hsl);
  localStorage.setItem('dc_muted_color', hex);
};

// Tema Global — Etapa 3 (Refatoração da Personalização, 2026-07-24).
// secondary/accent são armazenados como HSL puro (mesmo formato de
// theme.primary/theme.background) — vão direto para a CSS custom property,
// sem conversão. borderColor é hex direto (mesmo padrão de headerColor):
// string vazia = "segue o padrão do sistema", remove o override.
export const applySecondary = (hsl) => {
  document.documentElement.style.setProperty('--secondary', hsl);
  localStorage.setItem('dc_secondary', hsl);
};
export const applyAccent = (hsl) => {
  document.documentElement.style.setProperty('--accent', hsl);
  localStorage.setItem('dc_accent', hsl);
};
export const applyBorderColor = (hex) => {
  const root = document.documentElement;
  if (hex && isValidHex(hex)) {
    const hsl = hexToHslString(hex);
    root.style.setProperty('--border', hsl);
    root.style.setProperty('--input', hsl);
    localStorage.setItem('dc_border_color', hex);
  } else {
    root.style.removeProperty('--border');
    root.style.removeProperty('--input');
    localStorage.removeItem('dc_border_color');
  }
};

// Modo claro/escuro — Fase 1.6: substitui next-themes. Alterna a mesma classe
// .light/.dark em <html> que applyThemeToDom() usa (mesmo mecanismo, dois
// pontos de entrada: aqui para prévia instantânea do ThemeEditor, lá para o
// tema já resolvido no boot). dc_mode espelha a escolha para FOUC prevention
// (loadSavedAppearance, abaixo) e o evento avisa Sonner (sonner.jsx), que não
// pode usar usePreferences() por renderizar fora do PreferencesProvider.
export const applyMode = (mode) => {
  const root = document.documentElement;
  if (mode === 'dark') {
    root.classList.add('dark');
    root.classList.remove('light');
  } else {
    root.classList.add('light');
    root.classList.remove('dark');
  }
  localStorage.setItem('dc_mode', mode === 'dark' ? 'dark' : 'light');
  window.dispatchEvent(new CustomEvent('dc_mode_changed', { detail: { mode } }));
};

// Animações — ETAPA 8 (conforto pessoal, Refatoração da Personalização,
// 2026-07-24). index.css usa [data-animations="off"] para zerar
// transition/animation globalmente quando desativado.
export const applyAnimationsEnabled = (enabled) => {
  document.documentElement.setAttribute('data-animations', enabled ? 'on' : 'off');
  localStorage.setItem('dc_animations_enabled', enabled ? '1' : '0');
};

/**
 * Mapa campo (de PREFERENCE_DEFAULTS.theme) → aplicador correspondente.
 * Usado por ThemeEditor/ComfortPreferencesEditor para despachar a prévia ao
 * vivo campo a campo, sem precisar de um switch/if por controle.
 */
export const THEME_FIELD_APPLIERS = {
  primary:      applyPrimary,
  radius:       applyRadius,
  background:   applyBackground,
  sidebarStyle: applySidebarStyle,
  sidebarColor: applySidebarColor,
  font:         applyFont,
  fontSize:     applyFontSize,
  btnStyle:     applyBtnStyle,
  cardShadow:   applyCardShadow,
  headerColor:  applyHeaderColor,
  textColor:    applyTextColor,
  mutedColor:   applyMutedColor,
  helpIconBg:   applyHelpIconBg,
  helpIconFg:   applyHelpIconFg,
  mode:         applyMode,
  animationsEnabled: applyAnimationsEnabled,
  secondary:    applySecondary,
  accent:       applyAccent,
  borderColor:  applyBorderColor,
};

/**
 * Aplica um objeto de tema COMPLETO (mesma forma de PREFERENCE_DEFAULTS.theme)
 * de uma vez, chamando cada aplicador individual. Usado no "Restaurar padrão"
 * do ThemeEditor em modo `user` e no "Resetar tudo" da AbaPersonalizar —
 * substitui o que antes era uma sequência manual de 14 chamadas.
 */
export function applyFullTheme(theme) {
  if (!theme) return;
  Object.entries(THEME_FIELD_APPLIERS).forEach(([field, applier]) => {
    if (theme[field] !== undefined) applier(theme[field]);
  });
}

/**
 * Bootstrap de prévia: lê as chaves `dc_*` legadas do localStorage (cache do
 * navegador atual) e aplica ao DOM antes mesmo do PreferencesContext resolver
 * a cadeia completa via PocketBase — evita flash visual no primeiro paint.
 * Mantido exatamente como estava em ConfiguracoesPage.jsx; chamado 1x no
 * import do módulo (efeito colateral no nível do módulo, como antes).
 */
export const loadSavedAppearance = () => {
  const p    = localStorage.getItem('dc_primary');
  const r    = localStorage.getItem('dc_radius');
  const bg   = localStorage.getItem('dc_background');
  const font = localStorage.getItem('dc_font');
  const fs   = localStorage.getItem('dc_font_size');
  const btn  = localStorage.getItem('dc_btn_style');
  const cs   = localStorage.getItem('dc_card_shadow');
  const sb   = localStorage.getItem('dc_sidebar_style');
  const tc   = localStorage.getItem('dc_text_color');
  const mc   = localStorage.getItem('dc_muted_color');
  const md   = localStorage.getItem('dc_mode');
  const an   = localStorage.getItem('dc_animations_enabled');
  const sec  = localStorage.getItem('dc_secondary');
  const acc  = localStorage.getItem('dc_accent');
  const bc   = localStorage.getItem('dc_border_color');
  if (md)   document.documentElement.classList.add(md === 'dark' ? 'dark' : 'light');
  if (an)   document.documentElement.setAttribute('data-animations', an === '1' ? 'on' : 'off');
  if (p)    document.documentElement.style.setProperty('--primary', p);
  if (r)    document.documentElement.style.setProperty('--radius', r);
  if (bg)   document.documentElement.style.setProperty('--background', bg);
  if (font) document.documentElement.setAttribute('data-font', font);
  if (fs)   document.documentElement.setAttribute('data-font-size', fs);
  if (btn)  document.documentElement.setAttribute('data-btn-style', btn);
  if (cs)   document.documentElement.setAttribute('data-card-shadow', cs);
  if (sb)   document.documentElement.setAttribute('data-sidebar-style', sb);
  // dc_sidebar_color é lido diretamente pelo Sidebar/Header no mount via useState
  if (tc)   { const h = hexToHslString(tc); document.documentElement.style.setProperty('--foreground', h); document.documentElement.style.setProperty('--card-foreground', h); }
  if (mc)   { const h = hexToHslString(mc); document.documentElement.style.setProperty('--muted-foreground', h); }
  if (sec)  document.documentElement.style.setProperty('--secondary', sec);
  if (acc)  document.documentElement.style.setProperty('--accent', acc);
  if (bc)   { const h = hexToHslString(bc); document.documentElement.style.setProperty('--border', h); document.documentElement.style.setProperty('--input', h); }
};
