import React from 'react';
import SectionCard from '../shared/SectionCard';
import OptionButton from '../shared/OptionButton';
import ColorField from '../shared/ColorField';
import GradientFields from '../shared/GradientFields';
import { BG_MODE_OPTIONS } from '../shared/optionSets';

/**
 * SidebarBackgroundSection.jsx — "Barra Lateral: Fundo" (Fase 4, Tema
 * Global 2.0, 2026-07-25).
 *
 * DECISÃO DE ARQUITETURA: absorve, além dos campos NOVOS (sidebarBgMode +
 * gradiente), o controle "Barra Lateral" PRÉ-EXISTENTE (estilo Branco/
 * Colorida/Escura + sidebarColor) que já vivia em ThemeEditor.jsx — os dois
 * controlam o MESMO elemento visual (o fundo do <aside>), e
 * `sidebarBgGradientFrom/To` explicitamente "reaproveita sidebarColor
 * existente como cor sólida" (ver configurationEngine.js) — mantê-los
 * juntos evita partir um único conceito ("fundo da Sidebar") em duas
 * seções de navegação diferentes, o que contrariaria o objetivo desta fase
 * (reorganizar por elemento de interface, não por tipo de propriedade).
 */
export default function SidebarBackgroundSection({ t, set, disabled }) {
  const bgMode = t.sidebarBgMode || 'solid';

  return (
    <div className="space-y-5">
      <SectionCard title="Estilo da Barra Lateral" description="Estilo visual do menu lateral">
        <div className="grid grid-cols-3 gap-3">
          <OptionButton active={t.sidebarStyle === 'white'} onClick={() => set('sidebarStyle', 'white')}>
            <div className="w-full h-16 rounded-md overflow-hidden border border-border flex">
              <div className="w-8 bg-white border-r border-gray-200 flex flex-col gap-1 p-1">
                <div className="h-1.5 rounded-full bg-gray-300 w-full" />
                <div className="h-1.5 rounded-full" style={{ background: `hsl(${t.primary})` }} />
                <div className="h-1.5 rounded-full bg-gray-200 w-full" />
                <div className="h-1.5 rounded-full bg-gray-200 w-full" />
              </div>
              <div className="flex-1 bg-gray-50" />
            </div>
            <span>Branco</span>
          </OptionButton>
          <OptionButton active={t.sidebarStyle === 'colored'} onClick={() => set('sidebarStyle', 'colored')}>
            <div className="w-full h-16 rounded-md overflow-hidden border border-border flex">
              <div className="w-8 flex flex-col gap-1 p-1" style={{ background: t.sidebarColor }}>
                <div className="h-1.5 rounded-full bg-white/30 w-full" />
                <div className="h-1.5 rounded-full bg-white/80 w-full" />
                <div className="h-1.5 rounded-full bg-white/30 w-full" />
                <div className="h-1.5 rounded-full bg-white/30 w-full" />
              </div>
              <div className="flex-1 bg-gray-50" />
            </div>
            <span>Colorida</span>
          </OptionButton>
          <OptionButton active={t.sidebarStyle === 'dark'} onClick={() => set('sidebarStyle', 'dark')}>
            <div className="w-full h-16 rounded-md overflow-hidden border border-border flex">
              <div className="w-8 bg-[#0F172A] flex flex-col gap-1 p-1">
                <div className="h-1.5 rounded-full bg-white/20 w-full" />
                <div className="h-1.5 rounded-full" style={{ background: `hsl(${t.primary})` }} />
                <div className="h-1.5 rounded-full bg-white/20 w-full" />
                <div className="h-1.5 rounded-full bg-white/20 w-full" />
              </div>
              <div className="flex-1 bg-gray-50" />
            </div>
            <span>Escura</span>
          </OptionButton>
        </div>

        {t.sidebarStyle === 'colored' && (
          <div className="mt-4 pt-4 border-t border-border">
            <ColorField
              label="Cor da Barra Lateral"
              value={t.sidebarColor}
              onCommit={hex => set('sidebarColor', hex)}
              placeholder="#0F172A"
              disabled={disabled}
            />
            <p className="text-xs text-muted-foreground mt-1">Independente da cor primária</p>
          </div>
        )}
      </SectionCard>

      <SectionCard title="Modo do Fundo" description="Cor sólida (padrão) ou gradiente para o fundo inteiro da barra lateral">
        <div className="grid grid-cols-2 gap-2 max-w-xs mb-4">
          {BG_MODE_OPTIONS.map(o => (
            <OptionButton key={o.id} active={bgMode === o.id} onClick={() => set('sidebarBgMode', o.id)} className="!py-2 !text-[11px]">
              <span>{o.label}</span>
            </OptionButton>
          ))}
        </div>

        {bgMode === 'gradient' && (
          <GradientFields
            from={t.sidebarBgGradientFrom}
            to={t.sidebarBgGradientTo}
            direction={t.sidebarBgGradientDirection}
            onFromChange={hex => set('sidebarBgGradientFrom', hex)}
            onToChange={hex => set('sidebarBgGradientTo', hex)}
            onDirectionChange={dir => set('sidebarBgGradientDirection', dir)}
            disabled={disabled}
          />
        )}
        {bgMode !== 'gradient' && (
          <p className="text-xs text-muted-foreground">Usando a cor sólida definida em "Estilo da Barra Lateral" acima (estilo "Colorida") ou o preset Branco/Escura.</p>
        )}
      </SectionCard>
    </div>
  );
}
