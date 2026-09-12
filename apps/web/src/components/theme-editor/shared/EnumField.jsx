import React from 'react';
import OptionButton from './OptionButton';

// SDP-PO-013 rodada 20 (ajuste pós-homologação, print do PO em zoom 100%):
// as grades de N colunas FIXAS cortavam o texto dos chips quando a coluna
// da seção ficava estreita (ex.: "Automático" em "Cor do Texto", célula de
// ~250px ÷ 3 chips ≈ 76px). Trocadas por auto-ajuste: cada chip tem um
// mínimo legível (MIN_CHIP_PX cobre o maior rótulo de uma palavra,
// "Transparente") e a grade cria quantas colunas couberem — em telas largas
// o visual é o MESMO de antes (N itens = N colunas); em células estreitas
// os chips quebram de linha em vez de cortar o texto. A prop `cols` é
// mantida na assinatura por compatibilidade de chamada (24 usos), mas o
// número real de colunas passa a ser responsivo.
const MIN_CHIP_PX = 100;

/**
 * EnumField.jsx
 *
 * Grade de OptionButton para campos de valor único a partir de uma lista
 * fechada de opções ({id,label}) — extraído do padrão repetido ~15x em
 * ThemeEditor.jsx (Fase 4, Tema Global 2.0, 2026-07-25). Não fazia parte da
 * lista de componentes obrigatórios do plano (só ColorField/GradientFields),
 * mas o mesmo bloco (grid de OptionButton comparando `value === id`) se
 * repete em praticamente toda seção nova — extraído para não duplicar de
 * novo o que a Fase 4 já se propôs a eliminar.
 */
export default function EnumField({ label, description, options, value, onChange, cols = 3 }) { // eslint-disable-line no-unused-vars -- `cols` mantido por compatibilidade (ver comentário acima)
  return (
    <div>
      {label && <p className="text-xs font-medium text-muted-foreground mb-2">{label}</p>}
      {description && <p className="text-[11px] text-muted-foreground/80 mb-2">{description}</p>}
      <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(auto-fit, minmax(${MIN_CHIP_PX}px, 1fr))` }}>
        {options.map(o => (
          <OptionButton key={o.id} active={value === o.id} onClick={() => onChange(o.id)} className="!py-2 !text-[11px]">
            <span>{o.label}</span>
          </OptionButton>
        ))}
      </div>
    </div>
  );
}
