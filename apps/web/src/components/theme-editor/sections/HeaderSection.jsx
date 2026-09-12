import React from 'react';
import SectionCard from '../shared/SectionCard';
import ColorField from '../shared/ColorField';
import GradientFields from '../shared/GradientFields';
import EnumField from '../shared/EnumField';
import { HEADER_PRESETS, BG_MODE_OPTIONS } from '../shared/optionSets';
import { buildGradientCss } from '../shared/gradientCss';

/**
 * HeaderSection.jsx — "Cabeçalho do Sistema" (Fase 4, Tema Global 2.0,
 * 2026-07-25). Absorve o card PRÉ-EXISTENTE "Cor do Cabeçalho" (headerColor
 * — reaproveitado como fonte da cor sólida) + campos NOVOS (headerBgMode/
 * gradiente, cores de conteúdo: texto/ícone/breadcrumb/avatar). Botão
 * genérico/Separador ficam de fora (decisão do cliente — sem elemento
 * correspondente hoje na interface: `headerButtonColor`/
 * `headerSeparatorColor` são 2 dos 4 campos deliberadamente NÃO criados).
 */
export default function HeaderSection({ t, set, disabled }) {
  const bgMode = t.headerBgMode || 'solid';

  // Sprint 2 — Header + Navegação · UI Polish (2026-07-30, item HDR-04):
  // resolve o fundo EFETIVO do Header, mesma lógica de `Header.jsx`
  // (headerColor explícito → sidebarColor quando "Colorida" → branco/
  // escuro pelo estilo da Sidebar), só para alimentar o aviso de
  // contraste — nunca usado para pintar nada aqui. Só resolvido em modo
  // 'solid': contraste contra um GRADIENTE não tem um único valor válido,
  // então o aviso fica desligado em modo 'gradient' (nenhum falso
  // positivo/negativo — melhor não avisar do que avisar errado).
  const resolvedHeaderBg = bgMode === 'solid'
    ? (t.headerColor || (t.sidebarStyle === 'colored' ? t.sidebarColor : (t.sidebarStyle === 'dark' ? '#0F172A' : '#FFFFFF')))
    : null;

  return (
    <div className="space-y-5">
      <SectionCard title="Fundo do Cabeçalho" description="Cor sólida (padrão) ou gradiente para a barra superior do sistema">
        <div className="flex gap-2 mb-4">
          {HEADER_PRESETS.map(c => {
            const isActive = (t.headerColor || '').toUpperCase() === c.hex.toUpperCase();
            const isWhitePreset = c.hex === '#FFFFFF';
            return (
              <button
                key={c.hex}
                type="button"
                title={c.label}
                onClick={() => set('headerColor', c.hex)}
                className={`relative h-8 w-16 rounded-md transition-all hover:scale-105 hover:shadow-md border ${
                  isWhitePreset ? 'border-border' : 'border-transparent'
                } ${isActive ? 'ring-2 ring-offset-2 ring-primary scale-105 shadow-lg' : ''}`}
                style={{ background: c.hex }}
              >
                <span className="sr-only">{c.label}</span>
              </button>
            );
          })}
        </div>

        <EnumField label="Modo" options={BG_MODE_OPTIONS} value={bgMode} onChange={v => set('headerBgMode', v)} cols={2} />

        {bgMode === 'solid' && (
          <div className="mt-4 pt-4 border-t border-border">
            <ColorField
              label="Cor Sólida"
              value={t.headerColor}
              onCommit={hex => set('headerColor', hex)}
              placeholder="#FFFFFF"
              fallbackSwatch="#FFFFFF"
              emptyLabel="Seguindo barra lateral"
              disabled={disabled}
            />
          </div>
        )}
        {bgMode === 'gradient' && (
          <div className="mt-4 pt-4 border-t border-border">
            <GradientFields
              from={t.headerBgGradientFrom}
              to={t.headerBgGradientTo}
              direction={t.headerBgGradientDirection}
              onFromChange={hex => set('headerBgGradientFrom', hex)}
              onToChange={hex => set('headerBgGradientTo', hex)}
              onDirectionChange={dir => set('headerBgGradientDirection', dir)}
              disabled={disabled}
            />
            {/* headerBgGradientMid (Tema Institucional Padrão, 2026-07-25) —
                3ª parada OPCIONAL do gradiente do Header, fixa em 55% (ver
                comentário em configurationEngine.js). Campo próprio aqui em
                vez de uma prop nova em GradientFields.jsx — decisão
                documentada: GradientFields.jsx é reaproveitado por ~6 outros
                usos (Sidebar Fundo/Cabeçalho/Rodapé, Header do Sistema,
                Smart Header) que não têm parada do meio; adicionar um
                `midField` genérico ali é possível, mas arriscava esses 6
                usos existentes por um caso de uso único (só o Header tem 3
                paradas hoje) — este campo isolado tem zero risco de
                regressão nos outros consumidores. */}
            <div className="mt-4">
              <ColorField
                label="Cor do Meio (opcional)"
                value={t.headerBgGradientMid}
                onCommit={hex => set('headerBgGradientMid', hex)}
                emptyLabel="Gradiente de 2 pontos (De → Para)"
                disabled={disabled}
              />
            </div>
            {/* Prévia com a 3ª parada — GradientFields acima já mostra sua
                própria prévia de 2 pontos (De→Para); esta é a única forma de
                ver o gradiente REAL de 3 paradas (com a do meio) antes de
                salvar, já que GradientFields.jsx não conhece este campo. */}
            {t.headerBgGradientMid && (
              <div className="mt-4">
                <p className="text-xs font-medium text-muted-foreground mb-2">Prévia com a cor do meio</p>
                <div
                  className="h-10 rounded-lg border border-border"
                  style={{ backgroundImage: buildGradientCss(t.headerBgGradientDirection || 'horizontal', t.headerBgGradientFrom, t.headerBgGradientTo, t.headerBgGradientMid) }}
                />
              </div>
            )}
          </div>
        )}
      </SectionCard>

      <SectionCard title="Cores de Conteúdo" description="Texto, ícones, breadcrumb e avatar exibidos no cabeçalho">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <ColorField label="Texto" value={t.headerTextColor} onCommit={hex => set('headerTextColor', hex)} emptyLabel="Automático" disabled={disabled} contrastAgainst={resolvedHeaderBg} contrastAgainstLabel="o fundo do cabeçalho" />
          <ColorField label="Ícones" value={t.headerIconColor} onCommit={hex => set('headerIconColor', hex)} emptyLabel="Automático" disabled={disabled} contrastAgainst={resolvedHeaderBg} contrastAgainstLabel="o fundo do cabeçalho" />
          <ColorField label="Breadcrumb" value={t.headerBreadcrumbColor} onCommit={hex => set('headerBreadcrumbColor', hex)} emptyLabel="Automático" disabled={disabled} contrastAgainst={resolvedHeaderBg} contrastAgainstLabel="o fundo do cabeçalho" />
          <ColorField label="Fundo do Avatar" value={t.headerAvatarBg} onCommit={hex => set('headerAvatarBg', hex)} emptyLabel="Automático" disabled={disabled} />
          <ColorField label="Texto do Avatar" value={t.headerAvatarText} onCommit={hex => set('headerAvatarText', hex)} emptyLabel="Automático" disabled={disabled} contrastAgainst={t.headerAvatarBg || null} contrastAgainstLabel="o fundo do avatar" />
        </div>
      </SectionCard>
    </div>
  );
}
