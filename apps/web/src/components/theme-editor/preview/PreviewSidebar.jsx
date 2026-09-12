import React from 'react';
import { LayoutDashboard, Users, Calendar, ChevronRight } from 'lucide-react';
import { SYSTEM_THEME } from '@/lib/designTokens';
import { PLATFORM_VERSION } from '@/lib/branding';
import logoSalutisHeader from '@/assets/logo-salutis-header.png';

/**
 * PreviewSidebar.jsx
 *
 * SDP-PO-013 rodada 20 (decisão do PO, 13/08/2026) — REESCRITO: a miniatura
 * anterior (Fase 5, Tema Global 2.0) espelhava a lógica de pintura do modo
 * LEGADO (sidebarStyle/sidebarColor/gradientes/12 campos de menu do
 * `theme`). Com o modo Legado eliminado (AppShell.jsx fixa
 * `brandingMode: 'institucional'`), aquela lógica deixou de corresponder a
 * qualquer tela real — a prévia mostrava a Sidebar teal (#0F5E5A) do preset
 * legado enquanto a Sidebar REAL é o chrome institucional BRAND-001 (aside
 * navy-900 sólido + plano de gradiente do AppShell nos 56px do topo).
 * Constatado pelo próprio PO na homologação da rodada ("prévia continua
 * mostrando o tema legado").
 *
 * Este componente agora espelha o chrome INSTITUCIONAL fixo, pelas MESMAS
 * fontes únicas dos componentes reais (nenhum hex inventado):
 *   · corpo: `var(--ds-color-navy-900)` (tokens.css — mesmo valor de
 *     `finalAsideStyle` em Sidebar.jsx);
 *   · bloco de marca (56px reais → miniatura): chip radial branco→navy
 *     (`LOGO_CHIP_BG` de Sidebar.jsx, mesma composição) + wordmark branco
 *     com brightness(0.75) + subtítulo mono navy-400 — mesmo bloco
 *     `{institucional && (...)}` de Sidebar.jsx;
 *   · rótulo de grupo: mono, uppercase, tracking 0.12em, navy-400
 *     (GroupHeaderInstitucional);
 *   · itens de menu: SYSTEM_THEME.sidebar (activeBg/hoverBg) + navy-300/
 *     navy-500/teal-300/teal-500 — mesmos 3 estados de NavLinkInstitucional
 *     (Normal/Hover/Ativo; o 4º estado "Selecionado" do modo Legado NÃO
 *     existe no chrome institucional — GroupHeaderInstitucional não tem
 *     realce hasActive);
 *   · rodapé: PLATFORM_VERSION em mono navy-400, sem borda (mesmo bloco
 *     institucional de Sidebar.jsx).
 *
 * O `theme` NÃO é mais lido aqui — o chrome não é configurável (rodada 20:
 * logos/favicon persistidos sob demanda do PO). As personalizações
 * disponíveis (cores base, tipografia, botões, inputs, tabelas, badges)
 * continuam ao vivo em PreviewContent.
 *
 * ISOLAMENTO (garantia preservada): nunca escreve em
 * `document.documentElement`, CSS custom properties globais ou
 * localStorage. `var(--ds-*)` em estilo INLINE apenas LÊ os tokens da
 * Camada 1 (identidade fixa — tokens.css), exatamente como Sidebar.jsx.
 */

// Mesmo LOGO_CHIP_BG de Sidebar.jsx (radial branco → cor do corpo navy) —
// aqui com o token do aside navy-900 como parada final, que é o fundo real
// sobre o qual o chip institucional é pintado.
const LOGO_CHIP_BG = 'radial-gradient(circle, #ffffff 0%, var(--ds-color-navy-900) 100%)';
const LOGO_CHIP_RING = '0 0 0 1px rgba(255, 255, 255, 0.20)';
const WORDMARK_BRIGHTNESS = 0.75; // mesma constante de Sidebar.jsx

const MENU_ICONS = [LayoutDashboard, Users, Calendar];
// 3 estados reais do NavLinkInstitucional (README §4): Normal/Hover/Ativo.
const MENU_STATES = ['Normal', 'Hover', 'Active'];
const MENU_LABELS = { Normal: 'Normal', Hover: 'Hover', Active: 'Ativo' };

export default function PreviewSidebar({ companyName = 'Empresa', companySubtitle = 'Subtítulo', logoUrl = '' }) {
  const s = SYSTEM_THEME.sidebar;

  // Mesma cadeia do chrome real (BRAND-005): logo do cliente quando
  // cadastrada, senão o recorte dedicado da logo do produto; `alt` descreve
  // a imagem realmente exibida (Sidebar.jsx, `sidebarHeaderLogoAlt`).
  const logoSrc = logoUrl || logoSalutisHeader;

  const menuVisual = {
    Normal: {
      bg: 'transparent', text: 'var(--ds-color-navy-300)', icon: 'var(--ds-color-navy-500)',
      boxShadow: 'none', fontWeight: 400,
    },
    Hover: {
      bg: s.hoverBg, text: '#ffffff', icon: '#ffffff',
      boxShadow: 'none', fontWeight: 400,
    },
    Active: {
      bg: s.activeBg, text: '#ffffff', icon: 'var(--ds-color-teal-300)',
      boxShadow: 'inset 2px 0 0 var(--ds-color-teal-500)', fontWeight: 500,
    },
  };

  return (
    <div
      data-testid="preview-sidebar"
      style={{
        width: '92px', flexShrink: 0, display: 'flex', flexDirection: 'column',
        backgroundColor: 'var(--ds-color-navy-900)', position: 'relative', zIndex: 1,
      }}
    >
      {/* Bloco de marca — miniatura dos 56px do SidebarBrand institucional */}
      <div style={{ height: 26, display: 'flex', alignItems: 'center', gap: 4, padding: '0 6px', flexShrink: 0 }}>
        <div style={{ background: LOGO_CHIP_BG, boxShadow: LOGO_CHIP_RING, borderRadius: 3, padding: 2, lineHeight: 0, flexShrink: 0 }}>
          <img
            src={logoSrc}
            alt={logoUrl ? companyName : 'Salutis Care OS'}
            data-testid={logoUrl ? 'preview-sidebar-logo' : 'preview-sidebar-logo-produto'}
            className="object-contain"
            style={{ width: 9, height: 9, display: 'block' }}
          />
        </div>
        <div style={{ minWidth: 0 }}>
          <p className="truncate" style={{ fontSize: 8, fontWeight: 600, lineHeight: 1.2, color: '#ffffff', filter: `brightness(${WORDMARK_BRIGHTNESS})` }}>{companyName}</p>
          <p className="truncate" style={{ fontFamily: 'var(--ds-font-mono)', fontSize: 6, color: 'var(--ds-color-navy-400)', marginTop: '-1px' }}>{companySubtitle}</p>
        </div>
      </div>

      {/* Rótulo de grupo — GroupHeaderInstitucional em miniatura */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 3, padding: '6px 7px 2px' }}>
        <span
          className="flex-1 truncate text-left"
          style={{ fontFamily: 'var(--ds-font-mono)', fontSize: 6, fontWeight: 500, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ds-color-navy-400)' }}
        >
          Comercial
        </span>
        <ChevronRight style={{ width: 6, height: 6, color: 'var(--ds-color-navy-400)', transform: 'rotate(90deg)', flexShrink: 0 }} />
      </div>

      {/* Menu — 3 estados reais do NavLinkInstitucional */}
      <div style={{ padding: '2px 4px 6px', display: 'flex', flexDirection: 'column', gap: 3, flex: 1 }}>
        {MENU_STATES.map((state, i) => {
          const v = menuVisual[state];
          const Icon = MENU_ICONS[i];
          return (
            <div
              key={state}
              data-testid={`preview-menu-${state.toLowerCase()}`}
              style={{
                display: 'flex', alignItems: 'center', gap: 4, fontSize: 7,
                color: v.text, background: v.bg, boxShadow: v.boxShadow,
                fontWeight: v.fontWeight, borderRadius: s.itemRadiusPx, padding: '3px 5px',
              }}
            >
              <Icon style={{ width: 8, height: 8, color: v.icon, flexShrink: 0 }} strokeWidth={s.iconStrokeWidth} />
              <span className="truncate">{MENU_LABELS[state]}</span>
            </div>
          );
        })}
      </div>

      {/* Rodapé institucional — versão em mono navy-400, sem borda */}
      <div style={{ padding: '4px 6px', textAlign: 'center', flexShrink: 0 }}>
        <p className="truncate" style={{ fontFamily: 'var(--ds-font-mono)', fontSize: 6, color: 'var(--ds-color-navy-400)' }}>{PLATFORM_VERSION}</p>
      </div>
    </div>
  );
}
