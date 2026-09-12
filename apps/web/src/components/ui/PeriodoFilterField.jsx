import React from 'react';
import { Field, Select, DatePicker } from '@/design-system';
import { PRESETS_PERIODO } from '@/hooks/usePeriodoFiltro';

/**
 * PeriodoFilterField — campo de filtro de período com presets (2026-08-23),
 * compartilhado por Leads/Propostas/Contratos (ver `hooks/usePeriodoFiltro.js`
 * pro porquê e a convenção de datas). Sempre 1 célula no grid de filtros —
 * quando `preset==='personalizado'`, os 2 DatePickers aparecem logo abaixo,
 * dentro da mesma célula (não reflow do grid inteiro).
 *
 * Controlado externamente (mesmo padrão dos outros filtros destas páginas —
 * nenhum estado próprio aqui, só apresentação):
 * @param {string} preset — um dos `PRESETS_PERIODO[].id`.
 * @param {(id:string) => void} onPresetChange
 * @param {string} inicio — `yyyy-MM-dd`, só usado/editável quando `personalizado`.
 * @param {(v:string) => void} onInicioChange
 * @param {string} fim — `yyyy-MM-dd`, só usado/editável quando `personalizado`.
 * @param {(v:string) => void} onFimChange
 * @param {string} [label='Período']
 */
export const PeriodoFilterField = ({
  preset, onPresetChange, inicio, onInicioChange, fim, onFimChange, label = 'Período',
}) => (
  <div className="space-y-2">
    <Field label={label}>
      <Select value={preset} onChange={onPresetChange}>
        {PRESETS_PERIODO.map(p => <Select.Option key={p.id} value={p.id}>{p.label}</Select.Option>)}
      </Select>
    </Field>
    {preset === 'personalizado' && (
      <div className="grid grid-cols-2 gap-2">
        <DatePicker value={inicio} onChange={onInicioChange} placeholder="De" />
        <DatePicker value={fim} onChange={onFimChange} placeholder="Até" />
      </div>
    )}
  </div>
);

export default PeriodoFilterField;
