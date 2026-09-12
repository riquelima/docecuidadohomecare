import React from 'react';
import SectionCard from '../shared/SectionCard';
import RadiusField from '../shared/RadiusField';
import EnumField from '../shared/EnumField';
import { RADIUS_OPTIONS, SHADOW_ELEMENT_OPTIONS, TRANSITION_SPEED_OPTIONS } from '../shared/optionSets';

/**
 * AdvancedSection.jsx — "Avançado" (Fase 4, Tema Global 2.0, 2026-07-25).
 *   - radiusGlobal = `theme.radius` — PRÉ-EXISTENTE ("Arredondamento" do
 *     ThemeEditor.jsx original), só REALOCADO aqui, sem novo campo.
 *   - radiusButtons — NOVO, único (não duplicado por variante de botão).
 *   - shadowSidebar/shadowHeader/shadowModal — NOVOS, reaproveitam a escala
 *     --shadow-sm/md/lg já definida em index.css.
 *   - transitionSpeed — NOVO, INDEPENDENTE de `animationsEnabled` (conforto
 *     pessoal, editado em ComfortPreferencesEditor.jsx — não aqui, Branding
 *     nunca edita conforto). Precedência documentada: animationsEnabled
 *     ===false sempre vence, independente de transitionSpeed (ver
 *     applyThemeToDom() em configurationEngine.js).
 */
export default function AdvancedSection({ t, set, disabled }) {
  return (
    <div className="space-y-5">
      <SectionCard title="Arredondamento Global" description="Radius padrão do sistema (cards/botões herdam daqui quando não têm valor próprio)">
        <RadiusField options={RADIUS_OPTIONS} value={t.radius} onChange={v => set('radius', v)} />
      </SectionCard>

      <SectionCard title="Arredondamento dos Botões" description="Radius único para todas as variantes de botão">
        <RadiusField options={[{ id: 'inherit', label: 'Padrão (usa o Global)', value: '' }, ...RADIUS_OPTIONS]} value={t.radiusButtons} onChange={v => set('radiusButtons', v)} />
      </SectionCard>

      <SectionCard title="Sombras" description="Profundidade visual de Sidebar, Cabeçalho e Modais">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <EnumField label="Barra Lateral" options={SHADOW_ELEMENT_OPTIONS} value={t.shadowSidebar || ''} onChange={v => set('shadowSidebar', v)} cols={2} />
          <EnumField label="Cabeçalho" options={SHADOW_ELEMENT_OPTIONS} value={t.shadowHeader || ''} onChange={v => set('shadowHeader', v)} cols={2} />
          <EnumField label="Modais" options={SHADOW_ELEMENT_OPTIONS} value={t.shadowModal || ''} onChange={v => set('shadowModal', v)} cols={2} />
        </div>
      </SectionCard>

      <SectionCard title="Velocidade de Transição" description="Duração das transições/animações de UI — independente de Animações (conforto pessoal, aba Personalizar)">
        <EnumField options={TRANSITION_SPEED_OPTIONS} value={t.transitionSpeed || ''} onChange={v => set('transitionSpeed', v)} cols={4} />
      </SectionCard>
    </div>
  );
}
