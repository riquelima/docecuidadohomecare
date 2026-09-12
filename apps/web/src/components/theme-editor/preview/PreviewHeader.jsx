import React from 'react';
import { Home } from 'lucide-react';
import { SYSTEM_THEME } from '@/lib/designTokens';

/**
 * PreviewHeader.jsx
 *
 * SDP-PO-013 rodada 20 (decisão do PO, 13/08/2026) — REESCRITO: a versão
 * anterior (Fase 5, Tema Global 2.0 + HDR-03) espelhava o cálculo de
 * contraste/fundo do Header do modo LEGADO (headerColor/headerBgMode/
 * gradientes do `theme`). Com o modo Legado eliminado, o Header REAL é o
 * chrome institucional BRAND-001: ele NÃO pinta fundo próprio — os 56px do
 * topo são o plano de gradiente `var(--ds-gradient-chrome)` pintado pelo
 * AppShell, atravessando Sidebar e Header. Na miniatura, esse plano é
 * pintado por SystemThemePreview.jsx (mesma arquitetura de "dono único do
 * gradiente"); este componente fica TRANSPARENTE sobre ele, como o Header
 * real.
 *
 * Conteúdo (mesmas 3 regiões reais de Header.jsx, grid `auto 1fr auto`,
 * mantidas da correção HDR-03): breadcrumb (Home + "Hoje", cor do pai
 * SYSTEM_THEME.header.breadcrumbParentColor), faixa neutra representando o
 * Smart Header, e chip de perfil (fundo SYSTEM_THEME.header.avatarBg,
 * cargo SYSTEM_THEME.header.roleColor) — literais do README institucional,
 * fonte única em designTokens.js, nenhum valor inventado.
 *
 * O `theme` NÃO é mais lido aqui — o chrome não é configurável (rodada 20).
 *
 * ISOLAMENTO (garantia preservada): nunca escreve em
 * `document.documentElement`, CSS custom properties globais ou localStorage.
 */

export default function PreviewHeader() {
  const h = SYSTEM_THEME.header;

  return (
    <div
      data-testid="preview-header"
      style={{
        height: '26px', display: 'grid', gridTemplateColumns: 'auto 1fr auto',
        alignItems: 'center', gap: 6, padding: '0 8px', flexShrink: 0,
        background: 'transparent', // o gradiente vem do plano pintado por SystemThemePreview
      }}
    >
      {/* Região 1 — Breadcrumb (Home + "Hoje", como RouteBreadcrumb.jsx) */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 4, minWidth: 0 }}>
        <Home style={{ width: 9, height: 9, color: h.breadcrumbParentColor, flexShrink: 0 }} />
        <span style={{ fontSize: 7, color: '#ffffff' }} className="truncate">Hoje</span>
      </div>
      {/* Região 2 — Smart Header (faixa neutra: "há conteúdo aqui") */}
      <div style={{ minWidth: 0, display: 'flex', alignItems: 'center' }}>
        <span style={{ width: '32%', minWidth: 10, height: 3, borderRadius: 2, background: '#ffffff', opacity: 0.35 }} />
      </div>
      {/* Região 3 — Perfil (chip com fundo institucional + nome/cargo) */}
      <div
        style={{
          display: 'flex', flexDirection: 'column', justifyContent: 'center', lineHeight: 1.1,
          flexShrink: 0, minWidth: 0, background: h.avatarBg, borderRadius: 4, padding: '1px 4px',
        }}
      >
        <span style={{ fontSize: 6, fontWeight: 500, color: '#ffffff' }} className="truncate">Usuário</span>
        <span style={{ fontSize: 5, color: h.roleColor }} className="truncate">Administrador</span>
      </div>
    </div>
  );
}
