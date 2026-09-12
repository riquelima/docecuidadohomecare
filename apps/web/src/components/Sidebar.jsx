
import React, { useState, useEffect, useMemo } from 'react';
import { PLATFORM_NAME, PLATFORM_SUBTITLE, PLATFORM_VERSION } from '@/lib/branding';
import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, Users, UserCheck, Calendar, CreditCard, DollarSign, Bell, FileText,
  Wallet, Receipt, History, ShieldCheck, Settings, Palette, Landmark, ClipboardList,
  ClipboardPlus, ClipboardCheck, Briefcase, Activity, BarChart2, BarChart3, ChevronRight, TrendingUp,
  UserCog, HardDrive, FolderOpen, Stethoscope, CalendarCheck, FilePlus2, Layers, Users2, FileSignature, Library,
  Paperclip, Sparkles, Files,
  // ACADEMIA-001 — ícones do grupo "Academia" (menuConfig.js).
  GraduationCap, Award,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { usePreferences } from '@/contexts/PreferencesContext';
import { podeAcessar, ROLES } from '@/lib/roles';
import { MENU_GROUPS } from '@/lib/menuConfig';
import { useBadgeContext } from '@/contexts/BadgeContext';
import logoSalutis from '@/assets/logo-salutis.png';
// Ajuste 2026-08-02 (a pedido do usuário — "pintar a cruz dentro do logo de
// branco igual o branco do escrito Salutis Care OS"): variante derivada,
// usada SÓ no chip do cabeçalho institucional (ver `logoSalutisHeader` nos
// 2 usos abaixo). É uma cópia de `logo-salutis.png` com apenas a cruz (que
// já é um elemento isolado/sem contato com o traço do símbolo) repintada —
// o restante do desenho (o traço azul→verde) não foi alterado em nenhum
// pixel. O arquivo `logo-salutis.png` original permanece intocado e
// continua sendo a logo oficial para qualquer outro uso futuro (rodapé
// Legado, login, etc. — nenhum deles foi tocado em nenhuma rodada).
//
// Ajuste 2026-08-04 (pedido direto do usuário — "colorir a cruz no meio do
// logo com o mesmo verde que aparece no início do S do logo"): a cruz
// SUBSTITUIU o branco (#ffffff, da rodada acima) pelo verde
// `#66C57D`/`rgb(102,197,125)` — amostrado por pixel diretamente do próprio
// arquivo (mediana de ~1.560 pixels de opacidade plena no segmento verde da
// cauda/início do "S", a extremidade horizontal inferior do traço). A cruz
// é pintada como cor sólida (RGB uniforme) com toda a suavização de borda
// feita só pelo canal alpha (fração de opacidade), então a substituição de
// cor foi 1:1 por pixel (RGB antigo `255,255,255` → RGB novo do verde
// amostrado), preservando o alpha de cada pixel exatamente como estava —
// resultado confirmado por diff pixel-a-pixel: exatamente os 1.293 pixels
// da cruz mudaram, todos dentro do seu bounding box, nenhum pixel do traço
// do símbolo (azul→verde) foi tocado.
//
// Ajuste 2026-08-04, rodada seguinte (pedido direto do usuário — "aumentar
// a cruz em 1 px e pintar de preto"): a cruz cresceu 1px (dilatação
// morfológica do canal alpha — filtro de máximo 3×3 aplicado só à máscara
// da cruz, que expande a forma em 1px em todas as direções preservando a
// suavização de borda original) e teve a cor trocada do verde da rodada
// anterior para preto (`#000000`). Bounding box da cruz confirmado por
// script: de 54×54px (x:66–119, y:100–153) para 56×56px (x:65–120,
// y:99–154) — exatamente +1px por lado. O traço do símbolo (azul→verde)
// não foi tocado (a dilatação foi restrita à máscara da própria cruz, não
// ao canal alpha da imagem inteira).
import logoSalutisHeader from '@/assets/logo-salutis-header.png';
// DS-020C — Consolidação Institucional do Theme: os fallbacks de última
// instância abaixo (usados só quando `preferences.theme.*` chega vazio)
// passam a ler direto de INSTITUTIONAL_THEME em vez de um 2º hex hardcoded
// aqui. Não é o cálculo de contraste (isDarkBg/getLuminance/hexToRgba, que
// continua exatamente como estava) — é só a origem dos valores padrão.
import { INSTITUTIONAL_THEME } from '@/lib/designTokens';
// BRAND-001 (2026-08-01) — import separado (não `{ INSTITUTIONAL_THEME, SYSTEM_THEME }`
// na mesma linha) de propósito: institutionalTheme.consolidation.test.js exige, via
// regex, um import contendo EXCLUSIVAMENTE `INSTITUTIONAL_THEME` vindo de
// '@/lib/designTokens' em Sidebar.jsx/Header.jsx. Gera um warning de lint
// `import/no-duplicates` (não falha `npm run lint --quiet`, que só reporta erros).
import { SYSTEM_THEME } from '@/lib/designTokens';

// ── Resolução de ícones por string ────────────────────────────────────────────
const ICON_MAP = {
  LayoutDashboard, Users, UserCheck, Calendar, CreditCard, DollarSign, Bell, FileText,
  Wallet, Receipt, History, Settings, Palette, Landmark, ClipboardList, ClipboardPlus,
  ClipboardCheck, Briefcase, Activity, BarChart2, BarChart3, ChevronRight, TrendingUp,
  UserCog, HardDrive, FolderOpen, Stethoscope, CalendarCheck, FilePlus2, Layers, Users2, FileSignature, Library,
  Paperclip, Sparkles, Files,
  GraduationCap, Award,
};
const resolveIcon = (name) => ICON_MAP[name] ?? FileText;

// ── Cabeçalho da Sidebar — tipografia configurável (Etapa 4, 2026-07-24) ────
// Mapas de preset → valor CSS real. Om mesmo padrão de RADIUS_OPTIONS/
// FONT_SIZE_OPTIONS em ThemeEditor.jsx: o `theme` guarda o id do preset
// ('sm'|'md'...), não o valor CSS cru — Sidebar.jsx converte aqui.
// SIDEBAR_NAME_SIZE_MAP também define o tamanho do SUBTÍTULO, proporcional
// ao do nome (ver decisão documentada em configurationEngine.js — o
// subtítulo não tem controles de tipografia próprios, só cor).
const SIDEBAR_NAME_SIZE_MAP = {
  sm: { name: '16px', sub: '11px' },
  md: { name: '17px', sub: '11px' },
  lg: { name: '18px', sub: '12px' }, // default — idêntico ao valor hardcoded anterior
  xl: { name: '20px', sub: '13px' },
};
const SIDEBAR_NAME_SPACING_MAP = { tight: '-0.01em', normal: 'normal', wide: '0.02em', wider: '0.04em' };
const SIDEBAR_NAME_LINE_HEIGHT_MAP = { tight: 1.1, normal: 1.3, relaxed: 1.5 };
const SIDEBAR_NAME_FONT_MAP = {
  inter:      "'Inter', sans-serif",
  jakarta:    "'Plus Jakarta Sans', sans-serif",
  system:     "system-ui, -apple-system, 'Segoe UI', sans-serif",
  roboto:     "'Roboto', sans-serif",
  poppins:    "'Poppins', sans-serif",
};

// Gradiente do Nome Fantasia (Etapa 5, 2026-07-24) — só o nome, não o
// subtítulo (ver comentário em configurationEngine.js). `direction` já vem
// validado do Configuration Engine (um dos 5 ids abaixo); fallback
// 'horizontal' cobre um valor desconhecido/futuro sem quebrar o render.
const buildSidebarNameGradientCss = (direction, from, to) => {
  switch (direction) {
    case 'vertical': return `linear-gradient(to bottom, ${from}, ${to})`;
    case 'diagonal': return `linear-gradient(135deg, ${from}, ${to})`;
    case 'radial':   return `radial-gradient(circle at left, ${from}, ${to})`;
    case 'angular':  return `conic-gradient(from 0deg, ${from}, ${to})`;
    case 'horizontal':
    default:          return `linear-gradient(to right, ${from}, ${to})`;
  }
};

// ── Tema Global 2.0 — Fundo (Sidebar/Cabeçalho/Rodapé) — helpers puros ──────
// (Reorganização Completa da Configuração Visual, 2026-07-25). Mesmo mapa
// direção→CSS de buildSidebarNameGradientCss acima (reaproveitado
// internamente), mas devolvem um objeto de style pronto pra spread
// (`background`/`backgroundColor`), não só a string do gradiente — cada
// bloco tem sua própria combinação de modo/cor/gradiente.

// Fundo da Sidebar inteira. mode 'solid' (default) ou vazio preserva 100% a
// lógica atual — `solidColorFallback` é o valor que o chamador já calculava
// (branco → {}, escuro → INSTITUTIONAL_THEME.darkSurface, colorido → sidebarColor).
const buildSidebarBgCss = (mode, gradientFrom, gradientTo, direction, solidColorFallback) => {
  if (mode === 'gradient') {
    return { background: buildSidebarNameGradientCss(direction, gradientFrom, gradientTo) };
  }
  return solidColorFallback ? { backgroundColor: solidColorFallback } : {};
};

// Cabeçalho da Sidebar — 'inherit' (default) = sem fundo próprio, o bloco
// continua sem nenhum style de fundo (herda visualmente o fundo do <aside>
// atrás dele, comportamento atual). 'solid'/'gradient' dão um fundo PRÓPRIO
// ao bloco do cabeçalho, distinto do resto da Sidebar.
const buildSidebarHeaderBgStyle = (mode, color, gradientFrom, gradientTo, direction) => {
  if (mode === 'gradient') {
    return { background: buildSidebarNameGradientCss(direction, gradientFrom, gradientTo) };
  }
  if (mode === 'solid') {
    return color ? { backgroundColor: color } : {};
  }
  return {}; // 'inherit' (default) ou valor desconhecido/futuro
};

// Rodapé da Sidebar — mesma lógica de 3 modos do cabeçalho acima (hoje o
// rodapé é 100% hardcoded, este é o primeiro controle do admin sobre ele).
const buildSidebarFooterBgStyle = (mode, color, gradientFrom, gradientTo, direction) => {
  if (mode === 'gradient') {
    return { background: buildSidebarNameGradientCss(direction, gradientFrom, gradientTo) };
  }
  if (mode === 'solid') {
    return color ? { backgroundColor: color } : {};
  }
  return {};
};

// Logo do cabeçalho da Sidebar (company_identity.logoSidebar) — tamanho e
// margens configuráveis. Só têm efeito quando a logo está de fato
// preenchida (ver Sidebar() abaixo); valores proporcionais aos ícones já
// existentes na Sidebar (ex.: NavLink usa 18px, GroupHeader usa 14px).
const SIDEBAR_HEADER_LOGO_SIZE_MAP = { sm: 24, md: 32, lg: 40 };
const SIDEBAR_HEADER_LOGO_MARGIN_MAP = { none: 0, sm: 4, md: 8, lg: 16 };

// ── Hex → rgba (para fundos "suaves" do item ativo, mantendo a cor da marca) ──
const hexToRgba = (hex, alpha) => {
  const clean = String(hex).replace('#', '');
  if (clean.length !== 6) return hex;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

// ── Contraste WCAG ────────────────────────────────────────────────────────────
const getLuminance = (hex) => {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return 0.5;
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const toLinear = (c) => c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
};

// ── NavLink ───────────────────────────────────────────────────────────────────
// React.memo: a Sidebar re-renderiza a cada atualização de badges (contadores
// via BadgeContext, em polling) — sem memo, todo item do menu re-renderizava
// mesmo quando só o badge de UM item mudava.
//
// Sprint 2 — Header + Navegação · UI Polish (2026-07-30, item NAV-02):
// `aria-current="page"` adicionado ao `<Link>` de cada item ativo (ambos os
// ramos — branco e colorido/escuro, abaixo). Hoje o item ativo já é indicado
// visualmente (barra lateral + cor/peso da fonte, `isActive` de sempre) mas
// não havia nenhum sinal programático — leitor de tela não anunciava "página
// atual" ao navegar pela lista de links. `aria-current` é o atributo
// semanticamente correto para isso (distinto de `aria-selected`, que é de
// widgets de seleção tipo aba/opção, não de navegação). Puramente aditivo:
// não muda classe, estilo, rota ou nenhum comportamento de clique.
const NavLink = React.memo(({ path, label, icon: Icon, badge, location, isDarkBg, sidebarColor, menuColors }) => {
  const isActive = location.pathname === path;

  // Tema Global 2.0 — Sidebar → Menu (2026-07-25): cada um dos 12 campos (4
  // estados × Bg/Text/Icon), quando vazio, cai EXATAMENTE nos mesmos
  // literais que esta função já calculava sozinha antes desta etapa — só
  // movidos para dentro do fallback `||`. Zero mudança visual sem override
  // do admin. "Ativo" (aqui) = NavLink do item exato da rota atual.
  const activeBg   = menuColors.active.bg   || (isDarkBg ? 'rgba(255,255,255,0.14)' : hexToRgba(sidebarColor, 0.14));
  const activeText = menuColors.active.text || (isDarkBg ? '#ffffff' : sidebarColor);
  const activeIcon = menuColors.active.icon || activeText;

  const normalText = menuColors.normal.text || (isDarkBg ? 'rgba(255,255,255,0.72)' : 'rgba(255,255,255,0.75)');
  const normalIcon = menuColors.normal.icon || normalText;
  const normalBg   = menuColors.normal.bg   || undefined;

  const hoverBg   = menuColors.hover.bg   || 'rgba(255,255,255,0.10)';
  const hoverText = menuColors.hover.text || normalText;
  const hoverIcon = menuColors.hover.icon || hoverText;

  // Fundo "suave" (translúcido) em vez do preenchimento sólido anterior —
  // a identificação do item ativo passa a ser a barra lateral (abaixo) +
  // esse tingimento leve, padrão mais próximo de ERPs corporativos
  // (HubSpot/Salesforce/Pipefy) do que um bloco cheio.
  const barColor = isDarkBg ? 'rgba(255,255,255,0.9)' : sidebarColor;
  const iconColor = isActive ? activeIcon : normalIcon;

  const whiteActive   = 'bg-primary/10 text-primary font-semibold';
  const whiteInactive = 'text-muted-foreground hover:bg-muted/70 hover:text-foreground';

  const badgeEl = badge > 0 ? (
    <span
      className="ml-auto text-[10px] font-bold rounded-full px-1.5 leading-5 min-w-[20px] text-center"
      style={{
        background: sidebarColor === 'white'
          ? 'hsl(var(--primary))'
          : 'rgba(255,255,255,0.25)',
        color: '#fff',
      }}
    >
      {badge > 99 ? '99+' : badge}
    </span>
  ) : null;

  if (sidebarColor === 'white') {
    // Tema branco: classes Tailwind ligadas a variáveis CSS globais
    // (--primary/--muted-foreground), hover via CSS puro (`hover:`).
    // Decisão desta etapa: os 12 campos de Tema Global 2.0 (Sidebar — Menu)
    // NÃO se aplicam aqui — o escopo pedido é só os literais hardcoded do
    // ramo "colorido/escuro" abaixo.
    return (
      <Link
        to={path}
        aria-current={isActive ? 'page' : undefined}
        className={`relative flex items-center gap-3 rounded-lg pl-3.5 pr-3 py-2 text-sm font-medium transition-colors duration-200 ${isActive ? whiteActive : whiteInactive}`}
      >
        {isActive && <span className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-full bg-primary" aria-hidden="true" />}
        <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={1.75} />
        <span className="truncate flex-1">{label}</span>
        {badgeEl}
      </Link>
    );
  }

  // Sprint 2 — Header + Navegação · UI Polish (2026-07-30, item HDR-06):
  // este ramo ("colorido/escuro") mutava `style` via JS em
  // onMouseEnter/onMouseLeave — mecanismo diferente do ramo "branco" acima
  // (que já era CSS puro), citado explicitamente pela auditoria como
  // "mecanismo totalmente diferente". Unificado para CSS puro: as cores de
  // hover (dinâmicas, configuráveis pelo admin — não dá pra virar classe
  // Tailwind fixa em tempo de build) viram custom properties CSS
  // (`--sb-*`), lidas por classes utilitárias de valor arbitrário
  // (`hover:[...]`/`group-hover:[...]`) — mesma técnica já usada em
  // `design-system/primitives/Button/button.jsx` (`--button-*`) para o
  // mesmo problema (cor em runtime + Tailwind). `:hover`/`group-hover`
  // resolvem sozinhos o "restaurar ao sair do hover" que antes precisava
  // do `onMouseLeave` — elimina também a classe de bug em potencial de um
  // estado imperativo ficar dessincronizado (ex.: trocar de rota com o
  // mouse ainda em cima do item).
  const navStyle = {
    '--sb-bg': isActive ? activeBg : (normalBg || 'transparent'),
    '--sb-text': isActive ? activeText : normalText,
    '--sb-icon': iconColor,
    ...(!isActive && { '--sb-hover-bg': hoverBg, '--sb-hover-text': hoverText, '--sb-hover-icon': hoverIcon }),
  };

  return (
    <Link
      to={path}
      aria-current={isActive ? 'page' : undefined}
      className={`group relative flex items-center gap-3 rounded-lg pl-3.5 pr-3 py-2 text-sm font-medium transition-colors duration-200 [background:var(--sb-bg)] [color:var(--sb-text)] ${isActive ? 'font-semibold' : 'hover:[background:var(--sb-hover-bg)] hover:[color:var(--sb-hover-text)]'}`}
      style={navStyle}
    >
      {isActive && <span className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-full" style={{ background: barColor }} aria-hidden="true" />}
      <Icon
        className={`h-[18px] w-[18px] shrink-0 [color:var(--sb-icon)] ${isActive ? '' : 'group-hover:[color:var(--sb-hover-icon)]'}`}
        strokeWidth={1.75}
      />
      <span className="truncate flex-1">{label}</span>
      {badgeEl}
    </Link>
  );
});
NavLink.displayName = 'NavLink';

// ── GroupHeader ───────────────────────────────────────────────────────────────
const GroupHeader = React.memo(({ label, icon: Icon, isOpen, hasActive, onToggle, isDarkBg, sidebarColor, menuColors }) => {
  const isWhite = sidebarColor === 'white';

  // Tema Global 2.0 — Sidebar → Menu (2026-07-25): GroupHeader consome os
  // estados Normal/Hover/Selecionado (nunca "Ativo" — esse é exclusivo do
  // NavLink, ver comentário em configurationEngine.js). "Selecionado" =
  // hasActive (grupo contém a rota atual mas está fechado/colapsado). Cada
  // campo, vazio, cai EXATAMENTE nos mesmos literais que esta função já
  // calculava sozinha antes desta etapa (colorActive/colorInactive/hover).
  const normalText = menuColors.normal.text || (isWhite ? 'hsl(var(--muted-foreground))' : (isDarkBg ? 'rgba(255,255,255,0.45)' : 'rgba(15,23,42,0.45)'));
  const normalIcon = menuColors.normal.icon || normalText;
  const normalBg   = menuColors.normal.bg   || 'transparent';

  const selectedText = menuColors.selected.text || (isWhite ? 'hsl(var(--primary))' : (isDarkBg ? '#ffffff' : '#0F172A'));
  const selectedIcon = menuColors.selected.icon || selectedText;
  const selectedBg   = menuColors.selected.bg   || 'transparent';

  const hoverBg   = menuColors.hover.bg   || (isWhite ? 'hsl(var(--muted))' : 'rgba(255,255,255,0.07)');
  const hoverText = menuColors.hover.text || (hasActive ? selectedText : normalText);
  const hoverIcon = menuColors.hover.icon || hoverText;

  const textColor = hasActive ? selectedText : normalText;
  const iconColor = hasActive ? selectedIcon : normalIcon;
  const bgColor   = hasActive ? selectedBg   : normalBg;

  // DS-021 (2026-08-01, AppShell Institucional): mutava `style` via JS em
  // onMouseEnter/onMouseLeave (3 refs — botão, label, ícone/chevron) —
  // mecanismo diferente do ramo "colorido/escuro" do NavLink acima, já
  // migrado para CSS puro no Sprint 2 (HDR-06). Mesma unificação aplicada
  // aqui: as cores dinâmicas (configuráveis pelo admin) viram custom
  // properties CSS (`--gh-*`), lidas por `hover:`/`group-hover:` — sem
  // `onMouseLeave` para "restaurar", sem risco de estado imperativo
  // dessincronizar (ex.: trocar de rota com o mouse ainda em cima do item).
  // Puramente mecânico: nenhuma cor, contraste ou comportamento de clique
  // mudou.
  const groupStyle = {
    '--gh-bg': bgColor,
    '--gh-text': textColor,
    '--gh-icon': iconColor,
    '--gh-hover-bg': hoverBg,
    '--gh-hover-text': hoverText,
    '--gh-hover-icon': hoverIcon,
  };

  return (
    <button
      onClick={onToggle}
      className="group flex w-full items-center gap-2 rounded-md px-2 py-1.5 mb-0.5 transition-colors duration-200 [background:var(--gh-bg)] hover:[background:var(--gh-hover-bg)]"
      style={groupStyle}
    >
      {Icon && (
        <Icon
          className="h-3.5 w-3.5 shrink-0 [color:var(--gh-icon)] group-hover:[color:var(--gh-hover-icon)]"
          strokeWidth={1.75}
        />
      )}
      <span className="flex-1 text-left text-[11px] font-semibold uppercase tracking-widest truncate [color:var(--gh-text)] group-hover:[color:var(--gh-hover-text)]">
        {label}
      </span>
      <ChevronRight
        className="h-3 w-3 shrink-0 transition-transform duration-200 [color:var(--gh-icon)] group-hover:[color:var(--gh-hover-icon)]"
        style={{ transform: isOpen ? 'rotate(90deg)' : 'rotate(0deg)' }}
      />
    </button>
  );
});
GroupHeader.displayName = 'GroupHeader';

// ── BRAND-001 (2026-08-01) — NavLink/GroupHeader institucionais ────────────
// Componentes NOVOS e SEPARADOS dos dois acima (não uma reescrita deles) —
// decisão deliberada: NavLink/GroupHeader existentes carregam toda a lógica
// de customização por admin (12 campos de Tema Global, 3 estilos de
// Sidebar) que simplesmente NÃO SE APLICA no modo Institucional (paleta
// fixa, README §4). Misturar as duas coisas num único componente exigiria
// bifurcar quase toda a função por dentro; dois componentes pequenos e
// sem estado de customização é mais simples de auditar e zero risco para
// o comportamento Legado (NavLink/GroupHeader acima permanecem intocados).
// Isto é a variação de "componentes específicos do chrome" prevista no
// Ajuste 1 da revisão de ETAPA 3 — a ÁRVORE (Sidebar, grupos, itens, estado
// de abertura, permissões) continua a mesma, só a "pele" do item muda.
//
// Estados (README §4, tabela) — EXATAMENTE 2 sinais no "ativo": fundo +
// barra lateral (inset box-shadow). Texto/ícone não são um "3º sinal": o
// texto fica branco tanto no hover quanto no ativo (não distingue os dois
// estados sozinho), e o ícone teal-300 é parte da MESMA composição
// fundo+barra, não um sinal independente adicional.
const NavLinkInstitucional = React.memo(({ path, label, icon: Icon, badge, location, collapsed }) => {
  const isActive = location.pathname === path;
  const s = SYSTEM_THEME.sidebar;
  const style = {
    '--sb2-bg': isActive ? s.activeBg : 'transparent',
    '--sb2-text': isActive ? '#ffffff' : 'var(--ds-color-navy-300)',
    '--sb2-icon': isActive ? 'var(--ds-color-teal-300)' : 'var(--ds-color-navy-500)',
    ...(!isActive && { '--sb2-hover-bg': s.hoverBg, '--sb2-hover-text': '#ffffff', '--sb2-hover-icon': '#ffffff' }),
    height: s.itemHeightPx,
    paddingLeft: collapsed ? 0 : s.itemPaddingXPx,
    paddingRight: collapsed ? 0 : s.itemPaddingXPx,
    borderRadius: s.itemRadiusPx,
    gap: collapsed ? 0 : s.itemGapPx,
    boxShadow: isActive ? 'inset 2px 0 0 var(--ds-color-teal-500)' : 'none',
  };
  return (
    <Link
      to={path}
      aria-current={isActive ? 'page' : undefined}
      title={collapsed ? label : undefined}
      className={`group relative flex items-center transition-colors duration-ds-fast [background:var(--sb2-bg)] [color:var(--sb2-text)] ${collapsed ? 'justify-center' : ''} ${isActive ? '' : 'hover:[background:var(--sb2-hover-bg)] hover:[color:var(--sb2-hover-text)]'}`}
      style={style}
    >
      <Icon
        style={{ width: s.iconSizePx, height: s.iconSizePx }}
        strokeWidth={s.iconStrokeWidth}
        className={`shrink-0 [color:var(--sb2-icon)] ${isActive ? '' : 'group-hover:[color:var(--sb2-hover-icon)]'}`}
      />
      {!collapsed && <span className="truncate flex-1" style={{ fontSize: 13, fontWeight: isActive ? 500 : 400 }}>{label}</span>}
      {!collapsed && badge > 0 && (
        <span
          className="ml-auto text-[10px] font-bold rounded-full px-1.5 leading-5 min-w-[20px] text-center shrink-0"
          style={{ background: 'rgba(255,255,255,0.12)', color: 'var(--ds-color-navy-300)' }}
        >
          {badge > 99 ? '99+' : badge}
        </span>
      )}
    </Link>
  );
});
NavLinkInstitucional.displayName = 'NavLinkInstitucional';

const GroupHeaderInstitucional = React.memo(({ label, icon: Icon, isOpen, onToggle, collapsed }) => {
  // Colapsada: rótulo de grupo não cabe em 56px — sem cabeçalho próprio,
  // só os itens (ícone-only) do grupo, sempre abertos (ver Sidebar()).
  if (collapsed) return null;
  return (
    <button
      type="button"
      onClick={onToggle}
      className="group flex w-full items-center gap-2 rounded transition-colors duration-ds-fast hover:[background:rgba(255,255,255,0.05)]"
      style={{ paddingLeft: 12, paddingRight: 12, paddingTop: 12, paddingBottom: 4 }}
    >
      {Icon && <Icon className="h-3 w-3 shrink-0" style={{ color: 'var(--ds-color-navy-400)' }} strokeWidth={1.5} />}
      <span
        className="flex-1 text-left truncate"
        style={{
          fontFamily: 'var(--ds-font-mono)', fontSize: 10, fontWeight: 500,
          letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ds-color-navy-400)',
        }}
      >
        {label}
      </span>
      <ChevronRight
        className="h-3 w-3 shrink-0 transition-transform duration-ds-fast"
        style={{ color: 'var(--ds-color-navy-400)', transform: isOpen ? 'rotate(90deg)' : 'rotate(0deg)' }}
      />
    </button>
  );
});
GroupHeaderInstitucional.displayName = 'GroupHeaderInstitucional';

// ── Sidebar ───────────────────────────────────────────────────────────────────
// BRAND-001 (2026-08-01) — o default do PARÂMETRO é 'legado' (não
// 'institucional'), de propósito: o default de PRODUTO (o que o usuário
// real vê) vem de `PREFERENCE_DEFAULTS.theme.brandingMode` em
// configurationEngine.js e é sempre passado explicitamente por AppShell.jsx
// — este default aqui só existe como rede de segurança para quem monta
// `<Sidebar />` isolado (ex.: testes/Storybook) sem passar a prop, e nesse
// caso preservar o comportamento pré-BRAND-001 (Legado) é o que garante
// zero regressão nos testes já existentes, que nunca conheceram o modo
// Institucional.
const Sidebar = ({ brandingMode = 'legado', collapsed = false, onToggleCollapsed }) => {
  const institucional = brandingMode === 'institucional';
  const location = useLocation();
  const { role } = useAuth();
  const { preferences, updatePreference, companyIdentity } = usePreferences();
  const { counts } = useBadgeContext();

  // Ajuste 2026-07-20 (a pedido do usuário — remoção da data do header da
  // Sidebar): o estado `currentDate`/`setCurrentDate` e o timer de 60s que
  // o atualizava existiam só para alimentar a linha de data removida abaixo
  // (único consumidor). Sem mais nenhum uso no arquivo, foram removidos
  // junto — nenhum outro elemento dependia deles.

  // Lidos do contexto de preferências — sincronizados entre dispositivos
  const sidebarStyle = preferences.theme.sidebarStyle;
  const sidebarColor = preferences.theme.sidebarColor;

  // ── Ordem personalizada do menu — persiste em preferences.menu.order ──────
  // BUGFIX-001 (CLEAN-002, achado #1): a aba Configurações → Personalizar já
  // gravava a ordem escolhida pelo usuário (via updatePreference('menu.order',
  // ...) — mecanismo oficial, declarado em PREFERENCE_DEFAULTS.menu.order,
  // configurationEngine.js), mas nada aqui a lia — o drag-and-drop "salvava"
  // sem nenhum efeito visível. `menuOrder` é uma lista FLAT de paths (a UI de
  // Personalizar não tem conceito de grupo); aplicada como critério de
  // ordenação DENTRO de cada grupo de MENU_GROUPS — a ordem/composição dos
  // grupos em si não muda, só a posição relativa dos itens que o usuário
  // arrastou. Itens ausentes da lista salva (ex.: adicionados a MENU_GROUPS
  // depois do usuário ter salvo uma ordem) mantêm sua posição relativa
  // original, ao final (sort é estável).
  const menuOrder = preferences.menu?.order;

  // ── Grupos visíveis filtrados por role ─────────────────────────────────────
  // podeAcessar() já trata 'admin' (acesso total) e role vazio (nega).
  // Não é necessário verificar admin ou role vazio antes de chamar podeAcessar.
  const visibleGroups = useMemo(() => {
    return MENU_GROUPS
      .map(group => {
        const items = group.items
          .filter(item => podeAcessar(role, item.path))
          // SDP-CLEANUP-001 (2026-08-02) — ETAPA 2/3: oculta um item quando
          // `hiddenWhenAlsoHas` aponta para outra rota que o papel também
          // acessa (hoje só "Publicações" → "/document-studio", ver
          // comentário em `lib/menuConfig.js`). Puramente de apresentação —
          // não altera `podeAcessar`/RBAC nem a rota em si, que continua
          // acessível por link direto para quem tem permissão.
          .filter(item => !(item.hiddenWhenAlsoHas && podeAcessar(role, item.hiddenWhenAlsoHas)))
          .map(item => {
            // Aplicar roleVariants (ex: Configurações → Personalizar para coordenação)
            const variant = item.roleVariants?.[role];
            return variant ? { ...item, ...variant } : item;
          });
        const itemsOrdenados = (Array.isArray(menuOrder) && menuOrder.length > 0)
          ? [...items].sort((a, b) => {
              const ia = menuOrder.indexOf(a.path);
              const ib = menuOrder.indexOf(b.path);
              if (ia === -1 && ib === -1) return 0; // preserva ordem original (sort estável)
              if (ia === -1) return 1;  // item não personalizado vai para o fim
              if (ib === -1) return -1;
              return ia - ib;
            })
          : items;
        return { ...group, items: itemsOrdenados };
      })
      .filter(g => g.items.length > 0);
  }, [role, menuOrder]);

  // ── Estado de abertura dos grupos — persiste no contexto de preferências ──
  const savedGroups  = preferences.sidebar.groups || {};
  const [openGroups, setOpenGroups] = useState(() => {
    // Usa preferências persistidas se disponíveis; senão abre o grupo ativo
    if (savedGroups && Object.keys(savedGroups).length > 0) return savedGroups;
    const activePath = window.location.pathname;
    const initial = {};
    MENU_GROUPS.forEach(g => {
      initial[g.id] = g.items.some(item => item.path === activePath);
    });
    return initial;
  });

  // Sincroniza openGroups quando as preferências carregam do PocketBase
  useEffect(() => {
    if (savedGroups && Object.keys(savedGroups).length > 0) {
      setOpenGroups(savedGroups);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preferences.sidebar.groups]);

  const toggleGroup = (id) => {
    setOpenGroups(prev => {
      const next = { ...prev, [id]: !prev[id] };
      updatePreference('sidebar.groups', next);
      return next;
    });
  };

  // ── Auto-abre o grupo quando a rota muda ──────────────────────────────────
  useEffect(() => {
    const activeGroup = visibleGroups.find(g =>
      g.items.some(item => item.path === location.pathname)
    );
    if (activeGroup && !openGroups[activeGroup.id]) {
      setOpenGroups(prev => {
        const next = { ...prev, [activeGroup.id]: true };
        updatePreference('sidebar.groups', next);
        return next;
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  // ── Lógica de contraste automático (WCAG AA) ──────────────────────────────
  const isWhite = sidebarStyle === 'white';
  const isDark  = sidebarStyle === 'dark';
  const coloredLuminance = sidebarStyle === 'colored' ? getLuminance(sidebarColor) : 0;
  const isDarkBg = isDark || (sidebarStyle === 'colored' && coloredLuminance < 0.35);
  const isAlt    = !isWhite;

  const textColor     = isAlt ? (isDarkBg ? '#ffffff'                 : '#0F172A')             : undefined;
  const textMuted     = isAlt ? (isDarkBg ? 'rgba(255,255,255,0.65)' : 'rgba(15,23,42,0.55)') : undefined;
  const textVeryMuted = isAlt ? (isDarkBg ? 'rgba(255,255,255,0.45)' : 'rgba(15,23,42,0.40)') : undefined;
  const badgeBg       = isAlt ? (isDarkBg ? 'rgba(255,255,255,0.15)' : 'rgba(15,23,42,0.10)') : undefined;
  // DS-021 (2026-08-01, AppShell Institucional) — corrige a marca d'água
  // (rede neural, abaixo do menu) que era `fill/stroke="white"` fixo e
  // ficava invisível no tema "branco" (fundo também branco). Aplica-se aos
  // 3 estilos de Sidebar (branco/colorido/escuro), não só ao "alt".
  const watermarkColor = isDarkBg ? '#ffffff' : '#0F172A';

  // ── Hierarquia tipográfica do bloco institucional (2026-07-17, a pedido
  // do usuário) — tons de opacidade específicos para "Doce Cuidado" /
  // "Home Care", distintos dos tons já usados no resto da Sidebar
  // (textColor/textMuted/textVeryMuted, que servem a outros elementos):
  //   companyPrimary   (.92) — "Doce Cuidado"
  //   companySecondary (.68) — "Home Care"
  // Ajuste 2026-07-20 (a pedido do usuário — remoção da data do header):
  // `companyFaint` (.58, usado só na linha de data) foi removido por ficar
  // sem nenhum consumidor no arquivo.
  const companyPrimary = isAlt
    ? (isDarkBg ? 'rgba(255,255,255,0.92)' : 'rgba(15,23,42,0.92)')
    : 'hsl(var(--foreground))';
  const companySecondary = isAlt
    ? (isDarkBg ? 'rgba(255,255,255,0.68)' : 'rgba(15,23,42,0.68)')
    : 'hsl(var(--muted-foreground))';

  // ── Cabeçalho da Sidebar — identidade + tipografia configuráveis
  // (Etapa 4, Refatoração da Personalização, 2026-07-24) ────────────────────
  // Nome Fantasia/Subtítulo: antes hardcoded (COMPANY_SHORT de branding.js +
  // string literal "Home Care"). Agora vêm de organization_settings.trade_name
  // /system_settings.company_identity.subtitle (ver ConfiguracoesPage.jsx →
  // AbaConfigSistema → "Identidade da Empresa"), com fallback para os valores
  // antigos enquanto o admin não preencher nada — zero regressão visual.
  // "Salutis Care OS" (produto) permanece intocado no rodapé abaixo — só a
  // identidade da EMPRESA muda aqui (Etapa 10 — Produto × Empresa).
  // BRAND-005 (2026-08-01, reaplicado 2026-08-02 — a mesma correção havia
  // sido revertida por outra sessão, causando a Identidade da Empresa
  // exibir "Salutis Care OS" nas 2 linhas do cabeçalho Institucional quando
  // o admin usa "Restaurar padrão": o fallback abaixo é o "padrão do
  // sistema" real (nome/subtítulo do PRODUTO), não mais os valores fixos
  // desta instalação (COMPANY_SHORT="Doce Cuidado"/'Home Care').
  // SDP-PO-013 rodadas 17-18 (decisão final do PO — Produto × Empresa): o
  // cabeçalho da Sidebar exibe o NOME DO SISTEMA, que é FIXO — é o nome do
  // produto (PLATFORM_NAME, fonte única em branding.js), não um dado
  // configurável. O Nome Fantasia (trade_name) é identidade da EMPRESA e
  // pertence exclusivamente aos documentos (propostas/contratos) — nunca
  // mais alimenta este cabeçalho. (A rodada 17 chegou a criar um campo
  // system_name configurável; o PO decidiu que não precisa: rodada 18
  // fixa no código e remove campo/coluna — migration 198.)
  const sidebarBrandName     = PLATFORM_NAME;
  // SDP-PO-013 rodada 19 (decisão do PO — mesma régua do nome): o subtítulo
  // do cabeçalho da Sidebar também é identidade do PRODUTO e é FIXO
  // (PLATFORM_SUBTITLE, fonte única em branding.js) — não é dado
  // configurável.
  const sidebarBrandSubtitle = PLATFORM_SUBTITLE;

  // Tema Global 2.0 — Cabeçalho da Sidebar (2026-07-25): fundo próprio
  // opcional (default 'inherit' = sem fundo, comportamento atual) + logo
  // (só renderiza quando company_identity.logoSidebar está preenchida —
  // "logoSidebar" já persistido desde a Etapa 2, exposto cru pelo
  // PreferencesContext em `companyIdentity`, ver comentário da Etapa 4
  // acima sobre esse mesmo objeto).
  // BRAND-005: cadeia de fallback estendida — Logo Sidebar → Logo Compacta →
  // Logo Principal (antes só olhava Logo Sidebar). Sem nenhuma logo do
  // cliente configurada, cai para a logo do produto (`logoSalutis`) nos
  // pontos onde este valor é usado.
  const sidebarHeaderLogoUrl = companyIdentity?.logoSidebar || companyIdentity?.logoCompact || companyIdentity?.logo || '';
  const sidebarHeaderLogoAlt = sidebarHeaderLogoUrl ? sidebarBrandName : PLATFORM_NAME;
  // Melhoria 2 + ajustes 2026-08-02 (a pedido do usuário — "o logo está um
  // pouco escondido com o perfil de layout adotado pelo DS"): histórico
  // resumido de 4 rodadas SÓ com `filter` no <img> (halo verde-água → não
  // separava por ser da mesma família de cor do gradiente do cabeçalho;
  // brightness/contrast/saturate → melhorou pouco, limite antes de virar
  // recoloração; contorno branco com blur → sempre fica com uma transição
  // suave, "sombreado", por ser um blur gaussiano; contorno "duro" via 8
  // cópias deslocadas → revertido, ficou pior). A pedido do usuário
  // ("fundo de destaque atrás do logo"), a solução passou a ser um CHIP
  // atrás só do símbolo — mesmo padrão JÁ usado neste arquivo no rodapé
  // Legado (variante `isAlt`, ver mais abaixo: `rounded-md` + `boxShadow` de
  // anel sutil) — não é um conceito novo no Design System. Resolve pela raiz
  // (contraste de FUNDO, não do próprio ícone) e funciona em qualquer tema
  // escuro, já que o chip não depende do gradiente do cabeçalho para existir.
  // Ajuste seguinte (mesmo dia, a pedido do usuário — "ao invés de ser
  // branco o fundo, faz uma pintura gradiente invertida de baixo pra cima"):
  // o chip deixou de ser branco sólido e passou a ser um gradiente vertical
  // que vai clareando até branco no topo, exatamente onde fica o elemento
  // mais escuro do ícone (o traço azul-marinho), dando contraste só onde
  // ele é necessário. `logoContrastFilter` (brightness/contrast) mantido só
  // como um leve reforço adicional; o contorno (`logoHaloFilter`) não é
  // mais necessário com o chip e foi removido do `filter` do <img> (ver uso
  // abaixo).
  // Ajuste seguinte (mesmo dia, a pedido do usuário — "aumentar a
  // tonalidade do fundo do logo, iniciar com a cor do próprio sidebar"):
  // a base do gradiente deixou de usar a cor do HEADER
  // (`sidebarHeaderBgGradientFrom`, um teal mais claro) e passou a usar a
  // cor do próprio corpo da SIDEBAR — `INSTITUTIONAL_THEME.darkSurface`
  // ('#0F172A'), o mesmo navy-900 (`var(--ds-color-navy-900)`) aplicado
  // como `backgroundColor` do `<aside>` institucional (ver
  // `finalAsideStyle` mais abaixo) — um tom bem mais profundo/saturado,
  // dando mais "tonalidade" à base do chip. Não existe uma variável de
  // tema (`preferences.theme.*`) para a cor do corpo da Sidebar em modo
  // Institucional (ela é fixa, ver `finalAsideStyle`), então não há cadeia
  // de fallback aqui — é o próprio valor institucional fixo.
  const logoChipBottomColor = INSTITUTIONAL_THEME.darkSurface;
  // Ajuste 2026-08-04 (2ª rodada, pedido direto do usuário — "o fundo do
  // logo que hoje é gradiente de baixo pra cima, onde embaixo começa com a
  // cor do proprio header do sidebar, fazer no estilo o gradiente do meio
  // para as extremidades, para destacar mais o logo"): o chip deixou de
  // ser um gradiente LINEAR vertical (`to top`, escuro embaixo → branco em
  // cima) e passou a ser um gradiente RADIAL, claro no CENTRO (onde o
  // símbolo da logo fica) esvaindo para a cor do corpo da Sidebar
  // (`logoChipBottomColor`) nas extremidades, em todas as direções — um
  // "spotlight" atrás do símbolo, não mais um degradê de cima a baixo.
  // Resultado: o miolo do chip (atrás do traço navy do símbolo) fica mais
  // claro que antes (era só o topo), aumentando o contraste exatamente no
  // centro onde o logo está, e as bordas se fundem com o chrome escuro ao
  // redor por todos os lados (não só embaixo).
  const LOGO_CHIP_BG = `radial-gradient(circle, #ffffff 0%, ${logoChipBottomColor} 100%)`;
  const LOGO_CHIP_RING = '0 0 0 1px rgba(255, 255, 255, 0.20)'; // mesmo anel sutil do rodapé Legado isAlt
  // Ajuste 2026-08-04 (1ª rodada, pedido direto do usuário — "reduzir o
  // brilho do logo e do escrito Salutis Care OS, somente desses dois
  // itens, o powered by ISA não mexer"): `LOGO_BRIGHTNESS` era um REFORÇO
  // de contraste (1.15, > 100%) e foi trocado para 0.75 (< 100%, escurece).
  // Ajuste 2026-08-04 (2ª rodada, pedido direto do usuário, na mesma
  // mensagem do ajuste do gradiente acima — "voltar o brilho apenas do
  // logo, não do fundo, apenas o logo"): `LOGO_BRIGHTNESS` REVERTIDO de
  // volta a `1.15` — desfaz só a redução de brilho do PNG da logo (usado
  // nos 2 `<img>` abaixo, colapsado e expandido — mesma constante). O
  // "fundo" (chip, `LOGO_CHIP_BG` acima) não tem — e nunca teve — nenhum
  // filtro de brilho aplicado a ele; é só cor de gradiente, então "não
  // mexer no fundo" já era automaticamente respeitado, e o pedido explícito
  // reforça que a mudança de estilo do gradiente (linear → radial, acima)
  // não deve vir acompanhada de nenhum tratamento de `filter` no chip.
  // `LOGO_CONTRAST` não foi tocado (fora do pedido, nunca mudou). O texto
  // "Salutis Care OS" (`sidebarBrandName`) mantém `WORDMARK_BRIGHTNESS`
  // reduzido (0.75, da 1ª rodada) — o pedido de "voltar o brilho" desta 2ª
  // rodada é explicitamente "apenas o logo", não o escrito. O subtítulo
  // "powered by ISA" continua intocado (exigência das duas rodadas).
  const LOGO_BRIGHTNESS = 1.15;
  const LOGO_CONTRAST = 1.10;
  const logoContrastFilter = `brightness(${LOGO_BRIGHTNESS}) contrast(${LOGO_CONTRAST})`;
  const WORDMARK_BRIGHTNESS = 0.75;
  const sidebarHeaderBgStyle = buildSidebarHeaderBgStyle(
    preferences.theme.sidebarHeaderBgMode || 'inherit',
    preferences.theme.sidebarHeaderBgColor,
    preferences.theme.sidebarHeaderBgGradientFrom || INSTITUTIONAL_THEME.sidebarHeader.gradientFrom,
    preferences.theme.sidebarHeaderBgGradientTo   || INSTITUTIONAL_THEME.sidebarHeader.gradientTo,
    preferences.theme.sidebarHeaderBgGradientDirection || INSTITUTIONAL_THEME.sidebarHeader.gradientDirection,
  );
  const sidebarHeaderLogoSizePx = SIDEBAR_HEADER_LOGO_SIZE_MAP[preferences.theme.sidebarHeaderLogoSize] || SIDEBAR_HEADER_LOGO_SIZE_MAP.md;
  const sidebarHeaderLogoMarginTop    = SIDEBAR_HEADER_LOGO_MARGIN_MAP[preferences.theme.sidebarHeaderLogoMarginTop] ?? 0;
  const sidebarHeaderLogoMarginBottom = SIDEBAR_HEADER_LOGO_MARGIN_MAP[preferences.theme.sidebarHeaderLogoMarginBottom] ?? 0;

  const nameSizes = SIDEBAR_NAME_SIZE_MAP[preferences.theme.sidebarNameSize] || SIDEBAR_NAME_SIZE_MAP.lg;
  const nameColor     = preferences.theme.sidebarNameColor     || companyPrimary;
  const subtitleColor = preferences.theme.sidebarSubtitleColor || companySecondary;
  const nameFontFamily = preferences.theme.sidebarNameFont && preferences.theme.sidebarNameFont !== 'inherit'
    ? SIDEBAR_NAME_FONT_MAP[preferences.theme.sidebarNameFont]
    : undefined; // 'inherit' (default) — segue a fonte institucional do body (theme.font)
  const nameWeight       = Number(preferences.theme.sidebarNameWeight) || 600;
  const nameLetterSpacing = SIDEBAR_NAME_SPACING_MAP[preferences.theme.sidebarNameSpacing] || 'normal';
  const nameLineHeight    = SIDEBAR_NAME_LINE_HEIGHT_MAP[preferences.theme.sidebarNameLineHeight] ?? 1.1;
  const nameTransform     = preferences.theme.sidebarNameTransform || 'none';
  const nameAlign         = preferences.theme.sidebarNameAlign || 'left';

  // Etapa 5 — Gradiente do Nome Fantasia (só o nome; subtítulo permanece
  // cor sólida, ver decisão em configurationEngine.js). Quando ativo,
  // sobrepõe `nameColor` com um recorte de texto (background-clip: text) —
  // técnica padrão de CSS para texto em gradiente, sem depender de SVG.
  const nameIsGradient = preferences.theme.sidebarNameColorMode === 'gradient';
  const nameGradientStyle = nameIsGradient ? {
    backgroundImage: buildSidebarNameGradientCss(
      preferences.theme.sidebarNameGradientDirection || INSTITUTIONAL_THEME.sidebar.nameGradientDirection,
      preferences.theme.sidebarNameGradientFrom || INSTITUTIONAL_THEME.sidebar.nameGradientFrom,
      preferences.theme.sidebarNameGradientTo   || INSTITUTIONAL_THEME.sidebar.nameGradientTo,
    ),
    WebkitBackgroundClip: 'text',
    backgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    color: 'transparent',
  } : {};

  // Tema Global 2.0 — Fundo da Sidebar (2026-07-25): mode 'solid' (default,
  // sidebarBgMode vazio também cai aqui) preserva 100% o cálculo atual
  // (branco → {}, escuro → INSTITUTIONAL_THEME.darkSurface, colorido →
  // sidebarColor); só 'gradient' muda o fundo.
  // DS-020C: `INSTITUTIONAL_THEME.darkSurface` substitui o hex '#0F172A' que
  // estava hardcoded aqui (mesmo valor usado, sem mudança de aparência).
  const sidebarBgMode = preferences.theme.sidebarBgMode || 'solid';
  const solidAsideBg = isWhite ? undefined : (isDark ? INSTITUTIONAL_THEME.darkSurface : sidebarColor);
  const asideStyle = buildSidebarBgCss(
    sidebarBgMode,
    preferences.theme.sidebarBgGradientFrom || INSTITUTIONAL_THEME.sidebar.gradientFrom,
    preferences.theme.sidebarBgGradientTo   || INSTITUTIONAL_THEME.sidebar.gradientTo,
    preferences.theme.sidebarBgGradientDirection || INSTITUTIONAL_THEME.sidebar.gradientDirection,
    solidAsideBg,
  );

  // Ajuste 2026-07-20 (a pedido do usuário): removida a linha divisória
  // vertical entre a Sidebar e o conteúdo principal (border-r em todos os
  // temas) — o contraste de fundo entre Sidebar e conteúdo já faz essa
  // separação visual, a borda ficava redundante. Nada mais neste bloco
  // (bg-white do tema Branco, espaçamentos, largura, cores, Header) foi
  // alterado.
  const asideClass = isWhite ? 'bg-white' : '';

  const navSidebarColor = isWhite ? 'white' : sidebarColor;

  // Tema Global 2.0 — Rodapé da Sidebar (2026-07-25): primeiro controle do
  // admin sobre este bloco (hoje 100% hardcoded). Ícone/hover ficam de fora
  // (decisão do cliente — não existe elemento clicável/com ícone hoje).
  const sidebarFooterBgStyle = buildSidebarFooterBgStyle(
    preferences.theme.sidebarFooterBgMode || 'inherit',
    preferences.theme.sidebarFooterBgColor,
    preferences.theme.sidebarFooterBgGradientFrom || INSTITUTIONAL_THEME.sidebar.footerGradientFrom,
    preferences.theme.sidebarFooterBgGradientTo   || INSTITUTIONAL_THEME.sidebar.footerGradientTo,
    preferences.theme.sidebarFooterBgGradientDirection || INSTITUTIONAL_THEME.sidebar.footerGradientDirection,
  );
  const sidebarFooterTextColorOverride = preferences.theme.sidebarFooterTextColor || '';
  const sidebarFooterBorderTopColor    = preferences.theme.sidebarFooterBorderTopColor || '';

  // Tema Global 2.0 — Menu (4 estados × Bg/Text/Icon, 12 campos). Pré-
  // computado UMA vez aqui (não recalculado por item da lista) — ver
  // NavLink/GroupHeader acima para como cada campo, vazio, cai no cálculo
  // de cor que cada um já fazia sozinho antes desta etapa.
  const menuColors = useMemo(() => ({
    normal:   { bg: preferences.theme.sidebarMenuNormalBg,   text: preferences.theme.sidebarMenuNormalText,   icon: preferences.theme.sidebarMenuNormalIcon },
    hover:    { bg: preferences.theme.sidebarMenuHoverBg,    text: preferences.theme.sidebarMenuHoverText,    icon: preferences.theme.sidebarMenuHoverIcon },
    active:   { bg: preferences.theme.sidebarMenuActiveBg,   text: preferences.theme.sidebarMenuActiveText,   icon: preferences.theme.sidebarMenuActiveIcon },
    selected: { bg: preferences.theme.sidebarMenuSelectedBg, text: preferences.theme.sidebarMenuSelectedText, icon: preferences.theme.sidebarMenuSelectedIcon },
  }), [
    preferences.theme.sidebarMenuNormalBg, preferences.theme.sidebarMenuNormalText, preferences.theme.sidebarMenuNormalIcon,
    preferences.theme.sidebarMenuHoverBg, preferences.theme.sidebarMenuHoverText, preferences.theme.sidebarMenuHoverIcon,
    preferences.theme.sidebarMenuActiveBg, preferences.theme.sidebarMenuActiveText, preferences.theme.sidebarMenuActiveIcon,
    preferences.theme.sidebarMenuSelectedBg, preferences.theme.sidebarMenuSelectedText, preferences.theme.sidebarMenuSelectedIcon,
  ]);

  // BRAND-001 (2026-08-01) — modo Institucional: fundo sólido navy-900 fixo
  // (README §4: "não gradiente — o gradiente só existe nos 56px do topo",
  // que é pintado pelo AppShell, não pela Sidebar), largura EXATA 240/56px
  // (--ds-size-sidebar/--ds-size-sidebar-collapsed, não mais
  // `calc(15rem - 0.4mm)`), `zIndex: 1` para ficar acima do plano de
  // gradiente absolutamente posicionado que o AppShell pinta atrás dela.
  // Em `brandingMode === 'legado'`, `asideStyle`/`asideClass`/a largura em
  // `calc()` acima permanecem 100% intocados.
  const finalAsideStyle = institucional
    ? { backgroundColor: 'var(--ds-color-navy-900)', width: collapsed ? SYSTEM_THEME.sizeSidebarCollapsedPx : SYSTEM_THEME.sizeSidebarPx, position: 'relative', overflow: 'hidden', zIndex: 1 }
    : { ...asideStyle, width: 'calc(15rem - 0.4mm)', position: 'relative', overflow: 'hidden' };
  const finalAsideClass = institucional ? '' : asideClass;

  return (
    <aside className={`dc-sidebar flex h-screen flex-col ${finalAsideClass}`} style={finalAsideStyle}>

      {/* ── Cabeçalho da Sidebar — identidade institucional da empresa ──
          Refinamento 2026-07-17 (a pedido do usuário): "Doce Cuidado Home
          Care" virou uma composição tipográfica em 2 linhas, sem logotipo,
          alinhada à esquerda. A altura deixou de ser fixa (h-16 = 64px) —
          cresce com o conteúdo; a altura do Header principal (Header.jsx)
          não foi tocada.
          Ajuste 2026-07-20 (a pedido do usuário, mesma identidade do
          rodapé): linha divisória inferior (border-b/dividerColor) removida
          por completo. A separação visual para o primeiro grupo do menu
          passa a vir só do padding do próprio bloco + padding superior do
          <nav> (`p-3` abaixo) — sem nenhuma linha.
          Ajuste 2026-07-20 (mesmo dia, refinamento de hierarquia — "a
          hierarquia está um pouco forte"): "Doce Cuidado" 16px/600, "Home
          Care" 11px/500 (cor companySecondary, já mais discreta) — tamanhos
          finais preservados nesta rodada, conforme pedido do usuário.
          Ajuste 2026-07-20 (mesmo dia, pedido mais recente — "transformar o
          header da Sidebar em um bloco exclusivamente institucional"): a
          linha de data (ícone Calendar + formatDateCompact) foi removida —
          informações dinâmicas/temporais agora ficam só no Smart Header,
          que já representa o contexto do dia. Sem a 3ª linha, o padding
          vertical do container tinha virado simétrico (py-3) para
          centralizar o bloco de 2 linhas.
          Ajuste 2026-07-20 (mesmo dia, refinamento fino de eixo visual —
          "o bloco da empresa ficou alguns pixels mais à esquerda do que o
          início do Smart Header/ícone Home; alinhar os dois cria um eixo
          visual mais agradável"): padding esquerdo do bloco aumentado de
          20px (px-5) para 22px (pl-[22px], pr-5 mantém 20px à direita) —
          alinha o início de "Doce Cuidado" com o início visual do ícone
          Home no Header principal (24px de padding do Header — `px-6` em
          Header.jsx — menos ~2px de overflow do ícone de 19px centralizado
          numa caixa de 15px, ver RouteBreadcrumb.jsx). Padding vertical
          py-3 (12px/12px, simétrico) trocado por pt-[15px]/pb-[9px]
          (mesma soma, 24px — altura do bloco inalterada): desce o centro
          óptico do texto ~3px, dentro da faixa pedida (2–4px), para
          compensar a ilusão de ótica do line-height que fazia o bloco
          parecer "alto demais" mesmo com padding numericamente simétrico.
          Espaçamento entre "Doce Cuidado" e "Home Care" reduzido de 2px
          para 1px (marginTop), deixando o conjunto ligeiramente mais
          compacto, dentro da faixa pedida (1–2px). Tamanhos de fonte,
          pesos, cores e alinhamento à esquerda continuam exatamente como
          estavam — só os 4 valores de espaçamento acima (pl, pt, pb,
          marginTop entre linhas) mudaram.
          Ajuste 2026-07-21 (a pedido do usuário — "aumentar a fonte das
          palavras no header de Doce Cuidado em 10% e do Home Care em 7%"):
          "Doce Cuidado" 16px→18px (16×1,10=17,6, arredondado para o pixel
          inteiro mais próximo). "Home Care" 11px→12px (11×1,07=11,77,
          arredondado para o pixel inteiro mais próximo). Peso, cor,
          line-height, alinhamento e todo o resto deste bloco (padding,
          posição) continuam exatamente como estavam — só os 2 valores de
          fontSize mudaram.
          Etapa 4 (Refatoração da Personalização, 2026-07-24): texto e
          tipografia deixam de ser hardcoded e passam a vir de Sistema →
          Identidade da Empresa / Tema Global (ver bloco de variáveis
          `sidebarBrand*`/`name*` acima, no corpo do componente) — com
          fallback para os valores fixos anteriores, então nada muda
          visualmente até o admin editar algo. Logo Sidebar (já persistido
          desde a Etapa 2 em company_identity.logoSidebar) NÃO foi inserida
          neste bloco naquela rodada (Etapa 4) — decisão revertida na Tema
          Global 2.0 (2026-07-25, ver `sidebarHeaderLogoUrl`/`sidebarHeader
          Logo*` acima): a logo agora renderiza aqui, mas só quando
          `company_identity.logoSidebar` está de fato preenchida — sem logo
          cadastrada, o bloco continua pixel-a-pixel idêntico a antes
          (mesmo padding pl-[22px] etc., sem nenhum wrapper extra visível).
          Tamanho/margens da logo vêm de sidebarHeaderLogoSize/Margin*
          (default sm/md/lg → 24/32/40px, default 'none' → 0 de margem). */}
      {/* BRAND-001 (2026-08-01) — SidebarBrand institucional: README §2/§4
          pede um bloco compacto, dentro dos MESMOS 56px de altura do plano
          do AppShell (logo + nome do tenant + nome do produto em mono
          pequeno + botão de colapso) — bem menor que o cabeçalho de
          identidade abaixo (tipografia grande/configurável + logo maior),
          que fica reservado ao modo Legado. Decisão do PO (revisão de
          ETAPA 3, pergunta 2): substituir pelo padrão do README, não manter
          o bloco atual em paralelo neste modo. Fundo TRANSPARENTE — o
          gradiente destes 56px vem do plano que o AppShell pinta atrás. */}
      {institucional && (
        <div
          className="shrink-0 flex items-center"
          style={{ height: SYSTEM_THEME.sizeChromePx, padding: '0 12px', gap: 8, justifyContent: collapsed ? 'center' : 'flex-start' }}
        >
          {collapsed ? (
            <button
              type="button"
              onClick={onToggleCollapsed}
              aria-label="Expandir barra lateral"
              className="shrink-0 rounded p-1.5 transition-colors duration-ds-fast hover:[background:rgba(255,255,255,0.08)]"
            >
              {/* BRAND-005: logo do cliente (com fallback em cascata, ver
                  `sidebarHeaderLogoUrl` acima) — antes sempre a do produto. */}
              {/* Melhoria 2 + ajustes 2026-08-02 (5ª/6ª rodadas): chip de
                  fundo em gradiente vertical (`LOGO_CHIP_BG`/`LOGO_CHIP_RING`,
                  ver declaração acima) — base no formato do rodapé Legado
                  isAlt, cor evoluída de branco sólido para gradiente. Só o
                  wrapper abaixo é novo; height/width/className do <img>
                  continuam exatamente como estavam. */}
              <div className="rounded-md p-1" style={{ background: LOGO_CHIP_BG, lineHeight: 0, boxShadow: LOGO_CHIP_RING }}>
                <img src={sidebarHeaderLogoUrl || logoSalutisHeader} alt={sidebarHeaderLogoAlt} className="object-contain" style={{ height: 22, width: 22, display: 'block', filter: logoContrastFilter }} />
              </div>
            </button>
          ) : (
            <>
              {/* Melhoria 2 + ajustes 2026-08-02 (5ª/6ª rodadas): chip de
                  fundo em gradiente vertical (`LOGO_CHIP_BG`/`LOGO_CHIP_RING`,
                  ver declaração acima) — base no formato do rodapé Legado
                  isAlt, cor evoluída de branco sólido para gradiente.
                  Ajuste 2026-08-02 (7ª rodada — a pedido do usuário: "ajustar
                  a altura do logo... para ficar na altura do escrito Salutis
                  Care OS e terminando no powered by ISA... ajustar o fundo e
                  o logo para equalizar a altura"): antes o chip (24px de
                  logo + 4px de padding por lado = 32px de altura total)
                  ultrapassava o bloco de texto ao lado (nome 13px/lineHeight
                  1.2 + subtítulo 10px, ~22,6px de altura real — medido, não
                  estimado), sobrando por cima e por baixo do texto. Reduzido
                  proporcionalmente (mesma razão logo:padding de antes,
                  0,75): logo 24px→17px, padding 4px→3px (via `padding` no
                  `style` — Tailwind não tem uma classe padrão para 3px —
                  removido `p-1` do className), chip final 23px. Alinhamento
                  vertical do chip com o texto (ambos dentro do MESMO `flex
                  items-center` do cabeçalho) confirmado por medição de
                  bounding box: topo e base do chip ficam a 0,2px do topo/base
                  real do bloco de texto — diferença imperceptível. Nada no
                  bloco de texto foi tocado (fonte, peso, cor, espaçamento —
                  tudo exatamente como estava). */}
              {/* Ajuste 2026-08-02 (8ª rodada — a pedido do usuário: "aumentar
                  2px somente o lado de cima do fundo e do logo"): a base fica
                  do MESMO tamanho de antes (23px), só que agora 2px MAIOR — o
                  crescimento inteiro concentrado em cima; a base de baixo
                  (já alinhada com "powered by ISA" na rodada anterior)
                  permanece exatamente no mesmo lugar. Logo cresce junto (17px
                  → 19px, mantido quadrado — sem distorcer a imagem). Como o
                  chip é filho direto de um flex `items-center`, ele cresce
                  simetricamente (1px em cima + 1px embaixo) só por aumentar a
                  altura — por isso o `marginTop: -2` (não -1): desloca o chip
                  inteiro 2px para cima, cancelando o 1px que a base "ganhou"
                  sozinha e ainda puxando o topo 1px além disso. Confirmado por
                  medição de bounding box: base do chip não se moveu 1 pixel
                  (permanece nos mesmos 39,5px de antes), topo subiu exatamente
                  2px. */}
              <div className="rounded-md shrink-0" style={{ background: LOGO_CHIP_BG, lineHeight: 0, boxShadow: LOGO_CHIP_RING, padding: 3, marginTop: -2 }}>
                <img src={sidebarHeaderLogoUrl || logoSalutisHeader} alt={sidebarHeaderLogoAlt} className="object-contain" style={{ height: 19, width: 19, display: 'block', filter: logoContrastFilter }} />
              </div>
              <div className="min-w-0 flex-1">
                {/* Ajuste 2026-08-02 (análise do print + pedido do usuário):
                    a 1ª linha NÃO recebe marginTop — um `marginTop` positivo
                    aqui não colapsa com o pai (é filho de um flex item),
                    então aumentava a altura do bloco de texto todo e
                    desalinhava o topo do bloco em relação ao logo (24px).
                    Manter o topo estável aqui e aproximar as linhas só
                    "puxando" a de baixo (ver próximo comentário) preserva o
                    eixo vertical com o logo. Fonte, peso, cor e alinhamento
                    continuam exatamente como estavam. */}
                {/* Ajuste 2026-08-04 (ver comentário completo em
                    `WORDMARK_BRIGHTNESS`, acima, junto de `LOGO_BRIGHTNESS`):
                    `filter: brightness(...)` acrescentado — mesma técnica do
                    logo ao lado, mesmo valor (0.75) — a pedido explícito do
                    usuário ("reduzir o brilho... do escrito Salutis Care
                    OS"). `color: white`/fonte/peso/tamanho continuam
                    exatamente os mesmos; só o brilho mudou. */}
                <p className="truncate text-white" style={{ fontSize: 13, fontWeight: 600, lineHeight: 1.2, filter: `brightness(${WORDMARK_BRIGHTNESS})` }}>{sidebarBrandName}</p>
                {/* BRAND-005: 2ª linha volta a ler o Subtítulo configurado em
                    Identidade da Empresa — antes era `PLATFORM_NAME` fixo,
                    o que fazia as 2 linhas coincidirem sempre que Nome
                    Fantasia também fosse "Salutis Care OS" (ex.: logo após
                    "Restaurar padrão").
                    Ajuste 2026-08-02 (a pedido do usuário — "reduzir o
                    espaço vertical entre Salutis Care OS e powered by
                    ISA" / "subir o powered by ISA"): `marginTop: -4px`
                    aproxima esta linha da anterior sem mexer no topo do
                    bloco (ver comentário acima) — mantém o eixo vertical
                    com o logo enquanto aperta o par. Fonte, peso, cor e
                    alinhamento continuam exatamente como estavam. */}
                <p className="truncate" style={{ fontFamily: 'var(--ds-font-mono)', fontSize: 10, color: 'var(--ds-color-navy-400)', marginTop: '-4px' }}>{sidebarBrandSubtitle}</p>
              </div>
              {onToggleCollapsed && (
                <button
                  type="button"
                  onClick={onToggleCollapsed}
                  aria-label="Colapsar barra lateral"
                  className="shrink-0 rounded p-1 transition-colors duration-ds-fast hover:[background:rgba(255,255,255,0.08)]"
                >
                  <ChevronRight className="h-3.5 w-3.5" style={{ color: 'var(--ds-color-navy-400)', transform: 'rotate(180deg)' }} />
                </button>
              )}
            </>
          )}
        </div>
      )}

      {!institucional && (
      <div
        className="shrink-0 pl-[22px] pr-5 pt-[15px] pb-[9px]"
        style={sidebarHeaderBgStyle}
      >
        {(() => {
          const brandTextBlock = (
            <div className="min-w-0">
              <p className="truncate" style={{
                fontSize: nameSizes.name,
                fontWeight: nameWeight,
                lineHeight: nameLineHeight,
                color: nameColor,
                fontFamily: nameFontFamily,
                letterSpacing: nameLetterSpacing,
                textTransform: nameTransform,
                ...nameGradientStyle,
                textAlign: nameAlign,
              }}>
                {sidebarBrandName}
              </p>
              <p className="truncate" style={{
                fontSize: nameSizes.sub,
                fontWeight: Math.max(400, nameWeight - 100),
                lineHeight: nameLineHeight,
                marginTop: '1px',
                color: subtitleColor,
                fontFamily: nameFontFamily,
                letterSpacing: nameLetterSpacing,
                textTransform: nameTransform,
                textAlign: nameAlign,
              }}>
                {sidebarBrandSubtitle}
              </p>
            </div>
          );

          if (!sidebarHeaderLogoUrl) return brandTextBlock;

          return (
            <div className="flex items-center gap-2">
              <img
                src={sidebarHeaderLogoUrl}
                alt={sidebarBrandName}
                className="object-contain shrink-0"
                style={{
                  width: `${sidebarHeaderLogoSizePx}px`,
                  height: `${sidebarHeaderLogoSizePx}px`,
                  marginTop: `${sidebarHeaderLogoMarginTop}px`,
                  marginBottom: `${sidebarHeaderLogoMarginBottom}px`,
                }}
              />
              {brandTextBlock}
            </div>
          );
        })()}
      </div>
      )}

      {/* ── Navegação em grupos ── */}
      <nav
        className="flex-1 overflow-y-auto space-y-3 min-h-0"
        style={{ padding: institucional ? SYSTEM_THEME.sidebar.navPaddingPx : 12 }}
      >
        {visibleGroups.map((group, idx) => {
          const isOpen   = institucional && collapsed ? true : !!openGroups[group.id];
          const GroupIcon = resolveIcon(group.icon);
          const hasActive = group.items.some(item => item.path === location.pathname);
          // max-height calculado pelo número de itens. Institucional: item de
          // 32px (SYSTEM_THEME.sidebar.itemHeightPx) + 2px de gap
          // (space-y-0.5) ≈ 34px/item. Legado: ≈40px/item (preservado).
          const maxH = institucional
            ? `${group.items.length * (SYSTEM_THEME.sidebar.itemHeightPx + 2) + 4}px`
            : `${group.items.length * 40 + 4}px`;

          return (
            <React.Fragment key={group.id}>
              {/* Reorganização do menu lateral (2026-07-23, pedido explícito
                  do usuário): divisor visual puramente decorativo, renderizado
                  quando `group.separatorBefore` está marcado em menuConfig.js
                  (hoje: grupos Financeiro e Administração). Não afeta
                  ícones/rotas/submenus/RBAC/lógica de abertura dos grupos —
                  só insere uma linha fina acima do grupo.

                  UX-002 (UX-P0-01, 2026-08-01): no modo colapsado
                  institucional, `GroupHeaderInstitucional` retorna null (não
                  cabe rótulo em 56px) — os grupos viravam uma coluna única de
                  ícones sem nenhuma fronteira, hoje o modo FORÇADO abaixo de
                  1024px (AppShell.jsx). Reaproveita o MESMO divisor decorativo
                  já existente, agora também entre todos os grupos (nunca
                  antes do 1º) quando `collapsed && institucional` — só uma
                  condição adicional, nenhum elemento/token/componente novo. O
                  comportamento no modo expandido (só antes de Financeiro/
                  Administração) continua idêntico a antes. */}
              {((group.separatorBefore && !collapsed) || (collapsed && institucional && idx > 0)) && (
                <div
                  aria-hidden="true"
                  data-testid="sidebar-group-separator"
                  data-before-group={group.id}
                  style={{
                    height: '1px',
                    margin: collapsed ? '4px 10px 8px' : '2px 6px 10px',
                    background: institucional ? 'rgba(255,255,255,0.06)' : (isDarkBg ? 'rgba(255,255,255,0.14)' : 'rgba(15,23,42,0.10)'),
                  }}
                />
              )}
              <div>
                {institucional ? (
                  <GroupHeaderInstitucional
                    label={group.label}
                    icon={GroupIcon}
                    isOpen={isOpen}
                    onToggle={() => toggleGroup(group.id)}
                    collapsed={collapsed}
                  />
                ) : (
                  <GroupHeader
                    label={group.label}
                    icon={GroupIcon}
                    isOpen={isOpen}
                    hasActive={hasActive}
                    onToggle={() => toggleGroup(group.id)}
                    isDarkBg={isDarkBg}
                    sidebarColor={navSidebarColor}
                    menuColors={menuColors}
                  />
                )}
                <div
                  style={{
                    maxHeight: isOpen ? maxH : '0px',
                    overflow: 'hidden',
                    transition: 'max-height 0.22s ease',
                  }}
                >
                  <div className="space-y-0.5 pb-1 pl-1">
                    {group.items.map(item => {
                      const ItemIcon = resolveIcon(item.icon);
                      const badge = counts?.[item.path] ?? 0;
                      return institucional ? (
                        <NavLinkInstitucional
                          key={item.path}
                          path={item.path}
                          label={item.label}
                          icon={ItemIcon}
                          badge={badge}
                          location={location}
                          collapsed={collapsed}
                        />
                      ) : (
                        <NavLink
                          key={item.path}
                          path={item.path}
                          label={item.label}
                          icon={ItemIcon}
                          badge={badge}
                          location={location}
                          isDarkBg={isDarkBg}
                          sidebarColor={navSidebarColor}
                          menuColors={menuColors}
                        />
                      );
                    })}
                  </div>
                </div>
              </div>
            </React.Fragment>
          );
        })}
      </nav>

      {/* ── Marca d'água — rede neural, 35–40% inferior ──
          DS-021 (2026-08-01, AppShell Institucional): a cor era `white` fixo
          — invisível no tema "branco" da Sidebar (fundo também branco).
          `watermarkColor` (mesmo par isDarkBg ? '#ffffff' : '#0F172A' já
          usado em `textColor` acima) garante contraste nos dois casos, com a
          mesma opacity de 0.04 do container — puramente visual, geometria e
          proporção do desenho intocadas. */}
      {/* BRAND-001 (2026-08-01) — marca d'água fora do escopo do README
          (Sidebar institucional, §4, não a menciona) — só no modo Legado. */}
      {!institucional && (
      <svg
        aria-hidden="true"
        style={{
          position: 'absolute', bottom: 0, left: 0,
          width: '100%', height: '38%',
          opacity: 0.04, pointerEvents: 'none', zIndex: 0,
        }}
        viewBox="0 0 256 200" fill="none" xmlns="http://www.w3.org/2000/svg"
      >
        <circle cx="32"  cy="185" r="4.5" fill={watermarkColor}/>
        <circle cx="80"  cy="160" r="4.5" fill={watermarkColor}/>
        <circle cx="140" cy="175" r="4.5" fill={watermarkColor}/>
        <circle cx="200" cy="158" r="4.5" fill={watermarkColor}/>
        <circle cx="50"  cy="130" r="4"   fill={watermarkColor}/>
        <circle cx="115" cy="115" r="5.5" fill={watermarkColor}/>
        <circle cx="175" cy="128" r="4"   fill={watermarkColor}/>
        <circle cx="230" cy="118" r="4"   fill={watermarkColor}/>
        <circle cx="28"  cy="88"  r="3.5" fill={watermarkColor}/>
        <circle cx="90"  cy="72"  r="4.5" fill={watermarkColor}/>
        <circle cx="155" cy="80"  r="3.5" fill={watermarkColor}/>
        <circle cx="215" cy="68"  r="4"   fill={watermarkColor}/>
        <circle cx="70"  cy="35"  r="3.5" fill={watermarkColor}/>
        <circle cx="135" cy="20"  r="5"   fill={watermarkColor}/>
        <circle cx="195" cy="32"  r="3.5" fill={watermarkColor}/>
        <line x1="32"  y1="185" x2="80"  y2="160" stroke={watermarkColor} strokeWidth="0.8"/>
        <line x1="80"  y1="160" x2="140" y2="175" stroke={watermarkColor} strokeWidth="0.8"/>
        <line x1="140" y1="175" x2="200" y2="158" stroke={watermarkColor} strokeWidth="0.8"/>
        <line x1="32"  y1="185" x2="50"  y2="130" stroke={watermarkColor} strokeWidth="0.8"/>
        <line x1="80"  y1="160" x2="115" y2="115" stroke={watermarkColor} strokeWidth="0.8"/>
        <line x1="140" y1="175" x2="175" y2="128" stroke={watermarkColor} strokeWidth="0.8"/>
        <line x1="200" y1="158" x2="230" y2="118" stroke={watermarkColor} strokeWidth="0.8"/>
        <line x1="50"  y1="130" x2="115" y2="115" stroke={watermarkColor} strokeWidth="0.8"/>
        <line x1="115" y1="115" x2="175" y2="128" stroke={watermarkColor} strokeWidth="0.8"/>
        <line x1="175" y1="128" x2="230" y2="118" stroke={watermarkColor} strokeWidth="0.8"/>
        <line x1="50"  y1="130" x2="28"  y2="88"  stroke={watermarkColor} strokeWidth="0.8"/>
        <line x1="115" y1="115" x2="90"  y2="72"  stroke={watermarkColor} strokeWidth="0.8"/>
        <line x1="115" y1="115" x2="155" y2="80"  stroke={watermarkColor} strokeWidth="0.8"/>
        <line x1="175" y1="128" x2="215" y2="68"  stroke={watermarkColor} strokeWidth="0.8"/>
        <line x1="28"  y1="88"  x2="90"  y2="72"  stroke={watermarkColor} strokeWidth="0.8"/>
        <line x1="90"  y1="72"  x2="155" y2="80"  stroke={watermarkColor} strokeWidth="0.8"/>
        <line x1="155" y1="80"  x2="215" y2="68"  stroke={watermarkColor} strokeWidth="0.8"/>
        <line x1="90"  y1="72"  x2="70"  y2="35"  stroke={watermarkColor} strokeWidth="0.8"/>
        <line x1="90"  y1="72"  x2="135" y2="20"  stroke={watermarkColor} strokeWidth="0.8"/>
        <line x1="155" y1="80"  x2="195" y2="32"  stroke={watermarkColor} strokeWidth="0.8"/>
        <line x1="70"  y1="35"  x2="135" y2="20"  stroke={watermarkColor} strokeWidth="0.8"/>
        <line x1="135" y1="20"  x2="195" y2="32"  stroke={watermarkColor} strokeWidth="0.8"/>
      </svg>
      )}

      {/* BRAND-001 (2026-08-01) — Rodapé institucional (README §4): um único
          item fixo "Sistema", mesmo padrão visual dos demais itens de
          navegação, separado por `border-top: 1px solid rgba(255,255,255,
          0.06)`. Substitui o bloco de identidade do produto abaixo (modo
          Legado) — decisão do PO na revisão de ETAPA 3 (mesma pergunta 2:
          "substituir pelo padrão do README").
          Ajuste 2026-08-01 (a pedido do usuário): o item "Sistema" apontava
          para /configuracoes — mesmo destino do item "Configurações" do
          menu principal (duplicidade já sinalizada na Auditoria UX-001,
          achado UX-P2-02). Removido daqui; o acesso a Configurações
          continua disponível pelo menu. Em seu lugar, texto de versão do
          sistema (PLATFORM_VERSION, `lib/branding.js`), com a MESMA
          tipografia/formatação do "powered by ISA" que aparece no
          cabeçalho da Sidebar institucional (linha `{PLATFORM_NAME}` acima:
          fontFamily var(--ds-font-mono), fontSize 10, color
          var(--ds-color-navy-400)) — nenhum token/cor novo foi criado, só
          reaplicado. Altura do rodapé reduzida em 50% (padding vertical
          8px→4px): antes, o bloco tinha padding 8 + item de 32px
          (itemHeightPx) = 48px de altura total; agora, padding 4 + uma
          única linha de texto de 10px ≈ metade disso. Em modo colapsado, o
          texto some (mesmo padrão do cabeçalho, que também só mantém o
          ícone/logo quando colapsado) — a faixa do rodapé permanece, só
          sem conteúdo, para não cortar texto num espaço de ~56px.
          2º ajuste (mesmo dia, a pedido do usuário: "centralizar a versão
          e aumentar a altura do rodapé em 15%"): texto passa de alinhado
          à esquerda (paddingLeft = itemPaddingXPx, acompanhando o recuo
          dos itens do menu) para centralizado — `justify-content: center`
          fixo, em vez de alternar com `flex-start` no modo expandido
          (o modo colapsado já centralizava). Altura: o bloco anterior
          (padding 4 + linha de 10px, considerando line-height ≈ 14px, o
          valor padrão de leitura confortável já usado em outras legendas
          pequenas deste arquivo) somava ≈ 22px. +15% = 22 × 1,15 = 25,3,
          arredondado para 25px — trocado de altura implícita (padding +
          conteúdo) para `height: 25` explícito, com o texto centralizado
          vertical e horizontalmente via flex, para o número virar uma
          medida exata e não uma estimativa dependente de fonte/navegador.
          Cor, tipografia e o texto da versão em si não mudaram.
          3º ajuste (2026-08-01, a pedido do usuário: "deixar o rodapé do
          sidebar na mesma altura do rodapé principal, com a letra do
          mesmo tamanho"). "Rodapé principal" é o `AppFooter` do AppShell
          (UX-FOOTER-001) — sua altura hoje é `h-ds-control-compact`
          (`--ds-size-control-compact` = 28px) e seu texto é `text-ds-micro`
          (`--ds-text-micro-size` = 10px). Os dois valores abaixo trocam de
          NÚMERO LITERAL para `var(--ds-size-control-compact)`/
          `var(--ds-text-micro-size)` — os MESMOS tokens que o `AppFooter`
          usa (não uma coincidência de dois números iguais escritos em dois
          lugares: se o token mudar, os dois rodapés acompanham juntos,
          por construção). fontSize já era 10 (coincidia por acaso com
          `ds-micro`); height passa de 25 (fixo, calculado à mão numa wave
          anterior) para 28 (o valor real do token). Cor/fonte/texto da
          versão continuam os mesmos.
          4º ajuste (2026-08-01, mesmo dia, dois pedidos diretos do usuário
          juntos: "colocar a letra do rodapé do sidebar igual a letra do
          rodapé principal, mesma letra" + "aumentar a letra... para
          11px" nos dois rodapés). `--ds-text-micro-size` (10px) foi
          substituido por um token novo, `--ds-text-footer-size` (11px,
          `tokens.css`) - o MESMO token que `AppFooter.classes.js` passou a
          usar via `text-ds-footer`. `fontFamily` deixa de ser
          `var(--ds-font-mono)` (herdado do "powered by ISA" do cabecalho,
          linha acima) e passa a ser `var(--ds-text-footer-family)` -
          tambem um token novo, mas que aponta para `var(--ds-font-sans)`
          (a familia que o `AppFooter` sempre usou, nunca mono). Os dois
          rodapes agora leem os mesmos DOIS tokens de tipografia (tamanho E
          familia), nao so o de altura - nao podem mais divergir de letra
          por engano numa edicao futura. Cor (`--ds-color-navy-400`) e o
          texto da versao em si nao mudaram. */}
      {institucional && (
        <div
          className="shrink-0 flex items-center justify-center"
          style={{
            // Ajuste 2026-08-02 (a pedido do usuário — "excluir essa linha
            // que separa o rodapé do sidebar com o menu do sidebar"):
            // `borderTop` removido. Nada mais deste bloco (altura, texto,
            // tipografia, centralização) foi alterado.
            height: 'var(--ds-size-control-compact)',
            marginTop: 'auto',
          }}
        >
          {!collapsed && (
            <p
              className="truncate"
              style={{
                fontFamily: 'var(--ds-text-footer-family)',
                fontSize: 'var(--ds-text-footer-size)',
                color: 'var(--ds-color-navy-400)',
              }}
            >
              {PLATFORM_VERSION}
            </p>
          )}
        </div>
      )}

      {!institucional && (
      <>
      {/* ── Rodapé institucional — identidade do PRODUTO + versão ──
          Ajuste 2026-07-20 (a pedido do usuário): bloco ancorado no fundo
          real da Sidebar via marginTop: 'auto' (o <nav> acima já é flex-1,
          então isso é redundante com ele hoje — mas é a garantia correta e
          explícita, independente do <nav> mudar de tamanho/flex no
          futuro). Sem linha divisória — "v1.0.0" vive DENTRO do mesmo
          <div> de texto de nome/subtítulo, centralizada em relação a esse
          bloco de texto (não à largura toda da Sidebar).
          Compactação (mesmo dia, 2º ajuste a pedido do usuário): h-16→h-11,
          gap-2.5→gap-2, marginTop da versão 3px→2px, pb-4→pb-2 — reduz os
          espaçamentos internos e desce o bloco o mais perto possível da
          borda inferior, mantendo só um padding inferior padrão (8px).
          Nada de cor/tipografia/logo/animação foi alterado — só medidas de
          espaçamento deste bloco.
          3º ajuste (mesmo dia, a pedido do usuário): pt-2 (8px) adicionado
          ao container — respiro entre o último item do menu (<nav> rolado
          até o fim) e este bloco, sem alterar nada mais (tamanhos,
          alinhamentos, cores, tipografia ou o restante da Sidebar).
          4º ajuste (mesmo dia, "diminuir a altura do rodapé em 30%"):
          altura total do bloco (linha h-11 + paddings pt-2/pb-2) era
          44+8+8=60px. Reduzida para h-10 (40px) + pt-0.5/pb-0.5 (2px cada)
          = 44px (~27% menor) — o mais próximo dos 30% pedidos mantendo
          uma folga segura acima do maior conteúdo do bloco (o logo com
          moldura branca do tema colorido/escuro mede 30px + 2×4px de
          padding = 38px de altura; h-10=40px ainda cobre isso sem cortar
          nada). Reduzir os 30% exatos exigiria zerar o padding inferior
          (encostando o texto na borda da Sidebar) ou diminuir o próprio
          logo — nenhum dos dois foi feito sem confirmação, para não
          alterar tamanho/proporção do logo nem remover todo o respiro da
          borda. Cor, tipografia, logo e animação continuam intocados — só
          estas 3 medidas de espaçamento/altura mudaram.
          5º ajuste (mesmo dia, "reduzir o logo e o nome em 30%"): logo do
          tema colorido/escuro 30px→21px (30×0,7=21, exato); logo dos
          demais temas 34px→24px (34×0,7=23,8, arredondado para o pixel
          inteiro mais próximo). Nome do produto ("Salutis Care OS")
          15px→11px (15×0,7=10,5, arredondado para o pixel inteiro mais
          próximo — ponto de atenção: fica com o mesmo tamanho do subtítulo
          "powered by ISA" (11px, não alterado nesta rodada), reduzindo a
          diferença de hierarquia entre as duas linhas; o peso da fonte
          (font-bold vs. normal) e a cor ainda os distinguem). Nenhuma
          outra medida (padding, altura do container, alinhamento, cor,
          animação) foi tocada.
          zIndex: 2 — acima da marca d'água.
          Tema Global 2.0 (2026-07-25): fundo próprio opcional
          (sidebarFooterBgStyle, default 'inherit' = sem fundo, igual a
          antes) + borda superior opcional (sidebarFooterBorderTopColor,
          default vazio = sem borda, igual a antes) + cor de texto
          (sidebarFooterTextColorOverride — um único campo, aplicado às
          2 linhas quando definido; vazio preserva os 2 tons
          isAlt/textColor/textMuted distintos que já existiam). Ícone/logo
          e mecanismo de hover ficam de fora (decisão do cliente — não há
          elemento clicável/com ícone separado hoje neste bloco). */}
      <div
        data-testid="sidebar-footer"
        className="shrink-0 px-5 pb-0.5 pt-0.5"
        style={{
          ...sidebarFooterBgStyle,
          ...(sidebarFooterBorderTopColor ? { borderTop: `1px solid ${sidebarFooterBorderTopColor}` } : {}),
          position: 'relative', zIndex: 2, marginTop: 'auto',
        }}
      >
        <div className="h-10 flex items-center gap-2">
          {isAlt ? (
            <div className="rounded-md p-1 shrink-0" style={{ background: '#fff', lineHeight: 0, boxShadow: '0 0 0 1px rgba(255,255,255,0.20)' }}>
              <img src={logoSalutis} alt={PLATFORM_NAME} className="object-contain" style={{ height: '21px', width: '21px' }} />
            </div>
          ) : (
            <img src={logoSalutis} alt={PLATFORM_NAME} className="object-contain shrink-0" style={{ height: '24px', width: '24px' }} />
          )}
          <div className="flex flex-col justify-center min-w-0">
            <p
              className="font-bold leading-tight tracking-wide truncate"
              style={{ fontSize: '11px', color: sidebarFooterTextColorOverride || (isAlt ? textColor : 'hsl(var(--foreground))') }}
            >
              {PLATFORM_NAME}
            </p>
            {/* Ajuste 2026-07-20 (mesmo dia, a pedido do usuário — "a versão já
                não agrega muito valor visual e aumenta a altura do bloco"):
                linha "v1.0.0" removida. Com só 2 linhas agora, o bloco de
                texto fica mais baixo que antes — como o container pai (a
                linha `h-11 flex items-center gap-2` logo acima) já usa
                `items-center`, o bloco de texto passa a ficar centralizado
                verticalmente em relação ao logo automaticamente, sem
                precisar de nenhum ajuste extra de alinhamento. */}
            <p
              className="leading-tight truncate"
              style={{ fontSize: '11px', color: sidebarFooterTextColorOverride || (isAlt ? textMuted : 'hsl(var(--muted-foreground))') }}
            >
              {PLATFORM_SUBTITLE}
            </p>
          </div>
        </div>
      </div>
      </>
      )}

    </aside>
  );
};

export default Sidebar;
