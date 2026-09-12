/**
 * TableEmptyState.jsx — Família Table (C7), Etapa 2.2 (2026-07-30).
 *
 * Hoje 24 dos 32 arquivos auditados têm empty state, cada um com sua
 * própria marcação — texto simples em `<p>`, `<TableRow><TableCell
 * colSpan>` manual, ou (corretamente) o `Empty` do Design System em
 * `RecebimentosPage`/`DocumentCenterList` (ver
 * docs/design/FAMILIA_TABLE_AUDITORIA.md §4). `TableEmptyState` formaliza
 * um único wrapper sobre o `Empty` do DS já existente — não reimplementa
 * nada de `Empty`, só especializa o local onde ele é montado.
 *
 * Duas formas, escolhidas por `as`:
 *   - `as="row"` (padrão): uma única `TableRow`/`TableCell colSpan` dentro
 *     do `<tbody>`, para quando a tabela (cabeçalho incluso) continua
 *     visível e só o corpo está vazio.
 *   - `as="block"`: um `<div>` autônomo, para quando a tabela inteira fica
 *     oculta e o empty state ocupa o lugar dela.
 */
import * as React from 'react';
import { Empty } from '@/design-system';
import { TableRow, TableCell } from '@/components/ui/table';
import { cn } from '@/lib/utils';

const TableEmptyState = React.forwardRef(function TableEmptyState(
  { as = 'row', colSpan = 1, className, title, description, icon, action, tone, ...props },
  ref,
) {
  const content = (
    <Empty
      icon={icon}
      title={title}
      description={description}
      action={action}
      tone={tone}
      className={as === 'row' ? cn('py-10', className) : className}
    />
  );

  if (as === 'block') {
    return (
      <div ref={ref} {...props}>
        {content}
      </div>
    );
  }

  return (
    <TableRow ref={ref} {...props}>
      <TableCell colSpan={colSpan} className="text-center">
        {content}
      </TableCell>
    </TableRow>
  );
});
TableEmptyState.displayName = 'TableEmptyState';

export { TableEmptyState };
export default TableEmptyState;
