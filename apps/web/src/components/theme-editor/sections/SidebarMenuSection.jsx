import React from 'react';
import SectionCard from '../shared/SectionCard';
import ColorField from '../shared/ColorField';
import { SIDEBAR_MENU_STATES } from '../shared/optionSets';

/**
 * SidebarMenuSection.jsx — "Barra Lateral: Menu" (Fase 4, Tema Global 2.0,
 * 2026-07-25). Grade de 4 estados × 3 propriedades (Bg/Text/Icon) = 12
 * campos `sidebarMenu{Estado}{Propriedade}`.
 *
 * Mapeamento (documentado em configurationEngine.js e repetido aqui — não
 * havia correspondência óbvia pré-existente): "Ativo" = NavLink do item
 * exato da rota atual (isActive); "Selecionado" = GroupHeader do grupo que
 * contém a rota atual mas está fechado (hasActive). "Normal"/"Hover"
 * mantêm o sentido literal em ambos (NavLink e GroupHeader).
 */
export default function SidebarMenuSection({ t, set, disabled }) {
  return (
    <div className="space-y-5">
      {SIDEBAR_MENU_STATES.map(state => {
        // Sprint 2 — Header + Navegação · UI Polish (2026-07-30, item
        // HDR-04): par autocontido por estado — Texto/Ícone vs. o Fundo do
        // MESMO estado. Só ativa o aviso quando o Fundo também está
        // explícito (não "Automático") — sem isso não há um hex conhecido
        // para comparar, e `contrastAgainst={null}` já desliga o cálculo.
        const bg = t[`sidebarMenu${state.id}Bg`] || null;
        return (
          <SectionCard key={state.id} title={`Menu — ${state.label}`}>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              <ColorField
                label="Fundo"
                value={t[`sidebarMenu${state.id}Bg`]}
                onCommit={hex => set(`sidebarMenu${state.id}Bg`, hex)}
                emptyLabel="Automático"
                disabled={disabled}
              />
              <ColorField
                label="Texto"
                value={t[`sidebarMenu${state.id}Text`]}
                onCommit={hex => set(`sidebarMenu${state.id}Text`, hex)}
                emptyLabel="Automático"
                disabled={disabled}
                contrastAgainst={bg}
                contrastAgainstLabel="o fundo deste estado"
              />
              <ColorField
                label="Ícone"
                value={t[`sidebarMenu${state.id}Icon`]}
                onCommit={hex => set(`sidebarMenu${state.id}Icon`, hex)}
                emptyLabel="Automático"
                disabled={disabled}
                contrastAgainst={bg}
                contrastAgainstLabel="o fundo deste estado"
              />
            </div>
          </SectionCard>
        );
      })}
    </div>
  );
}
