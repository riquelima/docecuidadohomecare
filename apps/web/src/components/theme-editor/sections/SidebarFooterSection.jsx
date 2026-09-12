import React from 'react';
import SectionCard from '../shared/SectionCard';
import ColorField from '../shared/ColorField';
import GradientFields from '../shared/GradientFields';
import EnumField from '../shared/EnumField';
import { BG_MODE_INHERIT_OPTIONS } from '../shared/optionSets';

/**
 * SidebarFooterSection.jsx — "Barra Lateral: Rodapé" (Fase 4, Tema Global
 * 2.0, 2026-07-25). Bloco 100% hardcoded em Sidebar.jsx até esta fase —
 * primeiro controle do admin sobre ele. Ícone/hover ficam de fora
 * (decisão do cliente — não existe elemento clicável/com ícone hoje no
 * rodapé, ver `sidebarFooterIconColor`/`sidebarFooterHoverColor`, os 2 dos
 * 4 campos deliberadamente NÃO criados nesta entrega).
 */
export default function SidebarFooterSection({ t, set, disabled }) {
  const bgMode = t.sidebarFooterBgMode || 'inherit';
  // Sprint 2 — Header + Navegação · UI Polish (2026-07-30, item HDR-04):
  // mesma regra de SidebarHeaderSection.jsx — só compara contra um fundo
  // PRÓPRIO explícito ('solid' + cor preenchida); "Padrão"/'gradient' não
  // têm um único hex conhecido para o aviso.
  const resolvedFooterBg = bgMode === 'solid' ? (t.sidebarFooterBgColor || null) : null;

  return (
    <div className="space-y-5">
      <SectionCard title="Fundo do Rodapé" description="'Padrão' herda o fundo da Sidebar (comportamento atual, sem override)">
        <EnumField options={BG_MODE_INHERIT_OPTIONS} value={bgMode} onChange={v => set('sidebarFooterBgMode', v)} cols={3} />
        {bgMode === 'solid' && (
          <div className="mt-4 pt-4 border-t border-border">
            <ColorField
              label="Cor de Fundo"
              value={t.sidebarFooterBgColor}
              onCommit={hex => set('sidebarFooterBgColor', hex)}
              emptyLabel="Sem fundo próprio"
              disabled={disabled}
            />
          </div>
        )}
        {bgMode === 'gradient' && (
          <div className="mt-4 pt-4 border-t border-border">
            <GradientFields
              from={t.sidebarFooterBgGradientFrom}
              to={t.sidebarFooterBgGradientTo}
              direction={t.sidebarFooterBgGradientDirection}
              onFromChange={hex => set('sidebarFooterBgGradientFrom', hex)}
              onToChange={hex => set('sidebarFooterBgGradientTo', hex)}
              onDirectionChange={dir => set('sidebarFooterBgGradientDirection', dir)}
              disabled={disabled}
            />
          </div>
        )}
      </SectionCard>

      <SectionCard title="Texto e Borda" description="Cor do texto do rodapé e da linha divisória no topo do bloco">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <ColorField
            label="Cor do Texto"
            value={t.sidebarFooterTextColor}
            onCommit={hex => set('sidebarFooterTextColor', hex)}
            emptyLabel="Automático"
            disabled={disabled}
            contrastAgainst={resolvedFooterBg}
            contrastAgainstLabel="o fundo do rodapé"
          />
          <ColorField
            label="Borda Superior"
            value={t.sidebarFooterBorderTopColor}
            onCommit={hex => set('sidebarFooterBorderTopColor', hex)}
            emptyLabel="Padrão do sistema"
            fallbackSwatch="#E2E8F0"
            disabled={disabled}
          />
        </div>
      </SectionCard>
    </div>
  );
}
