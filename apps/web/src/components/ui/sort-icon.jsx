import React from 'react';
import { ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react';

/**
 * SortIcon — ícone único de ordenação de coluna, compartilhado por todas as
 * tabelas do sistema (Sprint "Padronização Global de Filtros/Tabelas",
 * 2026-07-09). Extraído da implementação original de RecebimentosPage
 * (idêntica em todos os lugares que já tinham ordenação) — nenhuma mudança
 * visual, só elimina duplicação.
 *
 * Uso: `<TableHead onClick={() => handleSort('campo')}>Rótulo <SortIcon field="campo" sortField={sortField} sortDir={sortDir} /></TableHead>`
 *
 * @param {string} field — identificador da coluna que este ícone representa
 * @param {string} sortField — campo atualmente ordenado (estado da página)
 * @param {'asc'|'desc'} sortDir — direção atual da ordenação
 */
// BRAND-003 (Fase 2, H8): h-3 w-3 (12px, literal) → h-4 w-4 (16px, bate com
// --ds-size-icon, tokens.css §15). text-primary (Tema Global 2.0) →
// text-ds-teal-700 (mesma cor de marca, --ds-color-teal-700 = alias de
// --ds-brand-primary). opacity-40 (literal) → opacity-ds-disabled (classe
// já existente, resolve para --ds-opacity-disabled: 0.45).
export const SortIcon = ({ field, sortField, sortDir }) => {
  if (sortField !== field) return <ArrowUpDown className="inline h-4 w-4 ml-1 opacity-ds-disabled" />;
  return sortDir === 'asc'
    ? <ArrowUp className="inline h-4 w-4 ml-1 text-ds-teal-700" />
    : <ArrowDown className="inline h-4 w-4 ml-1 text-ds-teal-700" />;
};

export default SortIcon;
