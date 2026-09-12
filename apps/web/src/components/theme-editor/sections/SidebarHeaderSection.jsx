import React from 'react';
import SectionCard from '../shared/SectionCard';
import OptionButton from '../shared/OptionButton';
import ColorField from '../shared/ColorField';
import GradientFields from '../shared/GradientFields';
import EnumField from '../shared/EnumField';
import {
  BG_MODE_INHERIT_OPTIONS, LOGO_SIZE_OPTIONS, LOGO_MARGIN_OPTIONS,
  SIDEBAR_NAME_COLOR_MODE_OPTIONS, SIDEBAR_NAME_FONT_OPTIONS, SIDEBAR_NAME_WEIGHT_OPTIONS,
  SIDEBAR_NAME_SIZE_OPTIONS, SIDEBAR_NAME_SPACING_OPTIONS, SIDEBAR_NAME_LINE_HEIGHT_OPTIONS,
  SIDEBAR_NAME_TRANSFORM_OPTIONS, SIDEBAR_NAME_ALIGN_OPTIONS,
} from '../shared/optionSets';
import { buildGradientCss } from '../shared/gradientCss';

/**
 * SidebarHeaderSection.jsx — "Barra Lateral: Cabeçalho" (Fase 4, Tema
 * Global 2.0, 2026-07-25).
 *
 * Fundo do bloco + logo (company_identity.logoSidebar) são campos NOVOS.
 * Tipografia do Nome Fantasia/Subtítulo (cor, fonte, peso, tamanho,
 * espaçamento, altura de linha, transformação, alinhamento, gradiente) já
 * existia em ThemeEditor.jsx (Etapas 4/5 da Refatoração da Personalização)
 * — RELOCADA aqui verbatim, era a única seção que já vivia "solta" no
 * arquivo antigo sob o nome "Cabeçalho da Sidebar".
 */
export default function SidebarHeaderSection({ t, set, disabled }) {
  const bgMode = t.sidebarHeaderBgMode || 'inherit';
  const nameColorMode = t.sidebarNameColorMode || 'solid';
  // Sprint 2 — Header + Navegação · UI Polish (2026-07-30, item HDR-04):
  // só resolve um fundo conhecido quando o bloco tem fundo PRÓPRIO
  // explícito ('solid' + cor preenchida) — "Padrão" herda o fundo da
  // Sidebar (resolvido em outra seção, não duplicado aqui) e 'gradient'
  // não tem um único hex válido para comparar.
  const resolvedHeaderBg = bgMode === 'solid' ? (t.sidebarHeaderBgColor || null) : null;

  return (
    <div className="space-y-5">
      <SectionCard title="Fundo do Cabeçalho" description="Fundo próprio do bloco do topo da barra lateral (Nome Fantasia + Logo) — 'Padrão' herda o fundo da Sidebar">
        <EnumField options={BG_MODE_INHERIT_OPTIONS} value={bgMode} onChange={v => set('sidebarHeaderBgMode', v)} cols={3} />
        {bgMode === 'solid' && (
          <div className="mt-4 pt-4 border-t border-border">
            <ColorField
              label="Cor de Fundo"
              value={t.sidebarHeaderBgColor}
              onCommit={hex => set('sidebarHeaderBgColor', hex)}
              emptyLabel="Sem fundo próprio"
              disabled={disabled}
            />
          </div>
        )}
        {bgMode === 'gradient' && (
          <div className="mt-4 pt-4 border-t border-border">
            <GradientFields
              from={t.sidebarHeaderBgGradientFrom}
              to={t.sidebarHeaderBgGradientTo}
              direction={t.sidebarHeaderBgGradientDirection}
              onFromChange={hex => set('sidebarHeaderBgGradientFrom', hex)}
              onToChange={hex => set('sidebarHeaderBgGradientTo', hex)}
              onDirectionChange={dir => set('sidebarHeaderBgGradientDirection', dir)}
              disabled={disabled}
            />
          </div>
        )}
      </SectionCard>

      <SectionCard title="Logo do Cabeçalho" description="Tamanho e margens da logo — só renderiza quando a Logo Sidebar (aba Identidade da Empresa) está preenchida">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <EnumField label="Tamanho" options={LOGO_SIZE_OPTIONS} value={t.sidebarHeaderLogoSize || 'md'} onChange={v => set('sidebarHeaderLogoSize', v)} cols={3} />
          <EnumField label="Margem Superior" options={LOGO_MARGIN_OPTIONS} value={t.sidebarHeaderLogoMarginTop || 'none'} onChange={v => set('sidebarHeaderLogoMarginTop', v)} cols={4} />
          <EnumField label="Margem Inferior" options={LOGO_MARGIN_OPTIONS} value={t.sidebarHeaderLogoMarginBottom || 'none'} onChange={v => set('sidebarHeaderLogoMarginBottom', v)} cols={4} />
        </div>
      </SectionCard>

      <SectionCard title="Tipografia do Nome Fantasia + Subtítulo" description="Nome Fantasia/Subtítulo em si são editados em Identidade da Empresa — aqui só a tipografia">
        <div className="mb-4">
          <p className="text-xs font-medium text-muted-foreground mb-2">Cor do Nome — Modo</p>
          <div className="grid grid-cols-2 gap-2 max-w-xs">
            {SIDEBAR_NAME_COLOR_MODE_OPTIONS.map(o => (
              <OptionButton key={o.id} active={nameColorMode === o.id} onClick={() => set('sidebarNameColorMode', o.id)} className="!py-2 !text-[11px]">
                <span>{o.label}</span>
              </OptionButton>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-4">
          {nameColorMode === 'solid' ? (
            <ColorField
              label="Cor do Nome"
              value={t.sidebarNameColor}
              onCommit={hex => set('sidebarNameColor', hex)}
              fallbackSwatch="#0F172A"
              emptyLabel="Automático"
              disabled={disabled}
              contrastAgainst={resolvedHeaderBg}
              contrastAgainstLabel="o fundo do cabeçalho da Sidebar"
            />
          ) : (
            <div className="sm:col-span-2">
              <GradientFields
                from={t.sidebarNameGradientFrom}
                to={t.sidebarNameGradientTo}
                direction={t.sidebarNameGradientDirection}
                onFromChange={hex => set('sidebarNameGradientFrom', hex)}
                onToChange={hex => set('sidebarNameGradientTo', hex)}
                onDirectionChange={dir => set('sidebarNameGradientDirection', dir)}
                disabled={disabled}
              />
            </div>
          )}
          <ColorField
            label="Cor do Subtítulo"
            value={t.sidebarSubtitleColor}
            onCommit={hex => set('sidebarSubtitleColor', hex)}
            fallbackSwatch="#64748B"
            emptyLabel="Automático"
            disabled={disabled}
            contrastAgainst={resolvedHeaderBg}
            contrastAgainstLabel="o fundo do cabeçalho da Sidebar"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
          <EnumField label="Fonte" options={SIDEBAR_NAME_FONT_OPTIONS} value={t.sidebarNameFont || 'inherit'} onChange={v => set('sidebarNameFont', v)} cols={2} />
          <EnumField label="Peso" options={SIDEBAR_NAME_WEIGHT_OPTIONS} value={t.sidebarNameWeight || '600'} onChange={v => set('sidebarNameWeight', v)} cols={2} />
          <EnumField label="Tamanho" options={SIDEBAR_NAME_SIZE_OPTIONS} value={t.sidebarNameSize || 'lg'} onChange={v => set('sidebarNameSize', v)} cols={4} />
          <EnumField label="Espaçamento" options={SIDEBAR_NAME_SPACING_OPTIONS} value={t.sidebarNameSpacing || 'normal'} onChange={v => set('sidebarNameSpacing', v)} cols={2} />
          <EnumField label="Altura da Linha" options={SIDEBAR_NAME_LINE_HEIGHT_OPTIONS} value={t.sidebarNameLineHeight || 'tight'} onChange={v => set('sidebarNameLineHeight', v)} cols={3} />
          <EnumField label="Transformação" options={SIDEBAR_NAME_TRANSFORM_OPTIONS} value={t.sidebarNameTransform || 'none'} onChange={v => set('sidebarNameTransform', v)} cols={2} />
          <EnumField label="Alinhamento" options={SIDEBAR_NAME_ALIGN_OPTIONS} value={t.sidebarNameAlign || 'left'} onChange={v => set('sidebarNameAlign', v)} cols={2} />
        </div>

        <div className="pt-3 border-t border-border">
          <p className="text-xs text-muted-foreground mb-2">Prévia (aproximada — cores reais dependem do estilo da Barra Lateral)</p>
          <div className="rounded-lg border bg-muted/10 px-4 py-3" style={{ textAlign: t.sidebarNameAlign || 'left' }}>
            <p style={{
              fontSize: { sm: '16px', md: '17px', lg: '18px', xl: '20px' }[t.sidebarNameSize || 'lg'],
              fontWeight: Number(t.sidebarNameWeight) || 600,
              letterSpacing: { tight: '-0.01em', normal: 'normal', wide: '0.02em', wider: '0.04em' }[t.sidebarNameSpacing || 'normal'],
              lineHeight: { tight: 1.1, normal: 1.3, relaxed: 1.5 }[t.sidebarNameLineHeight || 'tight'],
              textTransform: t.sidebarNameTransform || 'none',
              ...(nameColorMode === 'gradient' ? {
                backgroundImage: buildGradientCss(t.sidebarNameGradientDirection || 'horizontal', t.sidebarNameGradientFrom || '#0F766E', t.sidebarNameGradientTo || '#37AEA4'),
                WebkitBackgroundClip: 'text', backgroundClip: 'text', WebkitTextFillColor: 'transparent', color: 'transparent',
              } : { color: t.sidebarNameColor || '#0F172A' }),
            }}>
              Nome Fantasia
            </p>
            <p style={{
              fontSize: { sm: '11px', md: '11px', lg: '12px', xl: '13px' }[t.sidebarNameSize || 'lg'],
              fontWeight: Math.max(400, (Number(t.sidebarNameWeight) || 600) - 100),
              letterSpacing: { tight: '-0.01em', normal: 'normal', wide: '0.02em', wider: '0.04em' }[t.sidebarNameSpacing || 'normal'],
              lineHeight: { tight: 1.1, normal: 1.3, relaxed: 1.5 }[t.sidebarNameLineHeight || 'tight'],
              textTransform: t.sidebarNameTransform || 'none',
              color: t.sidebarSubtitleColor || '#64748B',
              marginTop: '1px',
            }}>
              Subtítulo
            </p>
          </div>
        </div>
      </SectionCard>
    </div>
  );
}
