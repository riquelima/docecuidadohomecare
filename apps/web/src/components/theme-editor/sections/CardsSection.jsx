import React from 'react';
import SectionCard from '../shared/SectionCard';
import ColorField from '../shared/ColorField';
import RadiusField from '../shared/RadiusField';
import { CARD_SHADOW_OPTIONS, RADIUS_OPTIONS_INHERIT } from '../shared/optionSets';

/**
 * CardsSection.jsx — "Cards" (Fase 4, Tema Global 2.0, 2026-07-25).
 * `cardBg`/`cardHeaderBg`/`cardFooterBg`/`radiusCards` são NOVOS.
 * `cardShadow` é PRÉ-EXISTENTE (Etapa 3, "Sombra dos Cards") — relocado
 * para cá per o texto de configurationEngine.js ("cardShadow existente
 * para sombra" no grupo Cards), já que descreve a sombra do MESMO elemento
 * (o Card) que esta seção controla — não fazia sentido deixá-lo isolado em
 * Avançado junto de shadowSidebar/Header/Modal (que são elementos
 * diferentes). Borda reaproveita `borderColor` (Branding).
 */
export default function CardsSection({ t, set, disabled }) {
  return (
    <div className="space-y-5">
      <SectionCard title="Cores" description="Fundo do card, do cabeçalho (CardHeader) e do rodapé (CardFooter)">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <ColorField label="Fundo do Card" value={t.cardBg} onCommit={hex => set('cardBg', hex)} emptyLabel="Padrão" disabled={disabled} />
          <ColorField label="Fundo do Cabeçalho" value={t.cardHeaderBg} onCommit={hex => set('cardHeaderBg', hex)} emptyLabel="Transparente" disabled={disabled} />
          <ColorField label="Fundo do Rodapé" value={t.cardFooterBg} onCommit={hex => set('cardFooterBg', hex)} emptyLabel="Transparente" disabled={disabled} />
        </div>
      </SectionCard>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <SectionCard title="Arredondamento" description="Bordas dos cards">
          <RadiusField options={RADIUS_OPTIONS_INHERIT} value={t.radiusCards} onChange={v => set('radiusCards', v)} />
        </SectionCard>

        <SectionCard title="Sombra" description="Profundidade visual dos painéis">
          <div className="space-y-3">
            {CARD_SHADOW_OPTIONS.map(s => (
              <button
                key={s.id}
                type="button"
                onClick={() => set('cardShadow', s.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg border-2 text-sm transition-all ${
                  t.cardShadow === s.id ? 'border-primary bg-primary/5 text-primary' : 'border-border hover:border-primary/30 text-muted-foreground'
                }`}
              >
                <span className="font-medium">{s.label}</span>
                <div className="h-8 w-20 bg-white rounded-md border border-gray-200" style={{ boxShadow: s.shadow, borderRadius: t.radiusCards || '0.75rem' }} />
              </button>
            ))}
          </div>
        </SectionCard>
      </div>
    </div>
  );
}
