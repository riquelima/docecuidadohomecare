/**
 * TableSelection.jsx — Família Table (C7), Etapa 2.2 (2026-07-30).
 *
 * Maior gap real identificado pela auditoria (ver
 * docs/design/FAMILIA_TABLE_AUDITORIA.md §2/§4): só 2 implementações de
 * seleção em massa existem hoje (`DocumentCenterList.jsx`, via `Checkbox`
 * do DS com estado tri-state manual; `EscalaPage.jsx`, via checkboxes +
 * barra flutuante de ação em massa), cada uma com sua própria lógica de
 * `Set` de ids. `useTableSelection` generaliza exatamente esse padrão —
 * sem tocar a lógica de negócio das ações em massa em si (excluir,
 * exportar, etc.), que continua específica de cada consumidor.
 *
 * `TableSelectionCell`/`TableSelectionHeaderCell` compõem `TableCell`/
 * `TableHead` do primitivo já existente (`components/ui/table.jsx`) +
 * `Checkbox` do Design System — mesmo padrão de composição de
 * `RowActionsCell` (`clickable-row.jsx`), incluindo o `stopPropagation` na
 * célula de linha, para não disparar o clique-para-ver quando a linha
 * também usa `ClickableRow`.
 */
import * as React from 'react';
import { TableHead, TableCell } from '@/components/ui/table';
import { Checkbox } from '@/design-system';
import { cn } from '@/lib/utils';

/**
 * `useTableSelection` — estado de seleção em massa (`Set` de ids) + toggle
 * individual + toggle-all + indeterminado. Não acopla a nenhuma ação de
 * negócio — só o estado de "quais ids estão marcados".
 *
 * @param {Array<any>} [items] — itens visíveis nesta página/lista (usados
 *   para `toggleAll`, `isAllSelected` e `isIndeterminate`; a seleção em si
 *   pode conter ids fora deste array, ex. de outras páginas, se o
 *   consumidor optar por seleção persistente entre páginas)
 * @param {object} [options]
 * @param {(item: any) => string} [options.getId] — extrai o id de um item
 *   (padrão: `item.id`)
 * @returns {{
 *   selectedIds: Set<string>,
 *   selectedCount: number,
 *   isSelected: (id: string) => boolean,
 *   isAllSelected: boolean,
 *   isIndeterminate: boolean,
 *   toggle: (id: string) => void,
 *   toggleAll: () => void,
 *   clear: () => void,
 *   setSelectedIds: React.Dispatch<React.SetStateAction<Set<string>>>,
 * }}
 */
function useTableSelection(items = [], options = {}) {
  const { getId = (item) => item.id } = options;
  const [selectedIds, setSelectedIds] = React.useState(() => new Set());

  const ids = React.useMemo(() => items.map(getId), [items, getId]);

  const isSelected = React.useCallback((id) => selectedIds.has(id), [selectedIds]);

  const toggle = React.useCallback((id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const isAllSelected = ids.length > 0 && ids.every((id) => selectedIds.has(id));
  const isIndeterminate = !isAllSelected && ids.some((id) => selectedIds.has(id));

  const toggleAll = React.useCallback(() => {
    setSelectedIds((prev) => {
      const allSelected = ids.length > 0 && ids.every((id) => prev.has(id));
      return allSelected ? new Set() : new Set(ids);
    });
  }, [ids]);

  const clear = React.useCallback(() => setSelectedIds(new Set()), []);

  return {
    selectedIds,
    selectedCount: selectedIds.size,
    isSelected,
    isAllSelected,
    isIndeterminate,
    toggle,
    toggleAll,
    clear,
    setSelectedIds,
  };
}

/**
 * `TableSelectionHeaderCell` — checkbox de "selecionar tudo" no cabeçalho.
 * `checked` segue o mesmo contrato tri-state do `Checkbox` do DS
 * (`true | false | 'indeterminate'`) — o chamador decide o valor, tipicamente:
 *
 *   checked={isAllSelected ? true : isIndeterminate ? 'indeterminate' : false}
 *
 * (idêntico ao padrão já usado em `EscalaPage.jsx`/`CuidadorasTable.jsx`).
 */
const TableSelectionHeaderCell = React.forwardRef(function TableSelectionHeaderCell(
  { checked, onCheckedChange, className, ...props },
  ref,
) {
  return (
    <TableHead ref={ref} className={cn('w-10', className)} {...props}>
      <Checkbox checked={checked} onCheckedChange={onCheckedChange} aria-label="Selecionar todos" />
    </TableHead>
  );
});
TableSelectionHeaderCell.displayName = 'TableSelectionHeaderCell';

/**
 * `TableSelectionCell` — checkbox de linha individual. Isola o clique do
 * clique-para-ver da linha via `stopPropagation`, mesmo padrão de
 * `RowActionsCell` (`clickable-row.jsx`) — necessário quando a linha também
 * usa `ClickableRow`/`onView`.
 */
const TableSelectionCell = React.forwardRef(function TableSelectionCell(
  { checked, onCheckedChange, className, onClick, ...props },
  ref,
) {
  return (
    <TableCell
      ref={ref}
      onClick={(e) => {
        e.stopPropagation();
        onClick?.(e);
      }}
      className={className}
      {...props}
    >
      <Checkbox checked={checked} onCheckedChange={onCheckedChange} aria-label="Selecionar linha" />
    </TableCell>
  );
});
TableSelectionCell.displayName = 'TableSelectionCell';

export { useTableSelection, TableSelectionHeaderCell, TableSelectionCell };
