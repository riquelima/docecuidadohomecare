/**
 * clickable-row.jsx — Infraestrutura de UI, Sprint "Refatoração Arquitetural"
 * (2026-07-12).
 *
 * Extrai o padrão repetido em ~10 listas do sistema (Pacientes, Cuidadoras,
 * Leads, Contratos, Propostas, Adiantamentos, Despesas, Plano Assistencial,
 * Escala, Documentos):
 *
 *   <TableRow onClick={() => handleView(row)} className="... cursor-pointer">
 *     ...células...
 *     <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
 *       ...botões de ação...
 *     </TableCell>
 *   </TableRow>
 *
 * Nenhuma mudança de comportamento em relação ao padrão já implementado —
 * apenas centraliza a repetição em dois componentes reutilizáveis:
 *
 *   <ClickableRow record={row} onView={handleView} className="...">
 *     ...células...
 *     <RowActionsCell>
 *       ...botões de ação...
 *     </RowActionsCell>
 *   </ClickableRow>
 *
 * `ClickableRow` compõe o `TableRow` já existente (components/ui/table.jsx)
 * — não o substitui — para que toda a estilização/base (hover, borda,
 * data-state etc.) continue vindo de um único lugar.
 *
 * Extensibilidade (para evoluções futuras, sem exigir novo refactor):
 * - Qualquer prop nativa de <tr> (role, tabIndex, onKeyDown, aria-*) pode ser
 *   passada via `...props` sem alterar este arquivo.
 * - `onView` é opcional: se omitido, a linha não fica clicável (fallback
 *   seguro para eventuais listas sem modo de visualização).
 */

import * as React from 'react';
import { TableRow, TableCell } from '@/components/ui/table';
import { cn } from '@/lib/utils';

const ClickableRow = React.forwardRef(
  ({ record, onView, className, onClick, ...props }, ref) => (
    <TableRow
      ref={ref}
      onClick={
        onClick ??
        (onView ? () => onView(record) : undefined)
      }
      className={cn(onView && 'cursor-pointer', className)}
      {...props}
    />
  )
);
ClickableRow.displayName = 'ClickableRow';

/**
 * Célula de ações dentro de uma ClickableRow — isola os botões (Editar,
 * Excluir, etc.) do clique de visualização da linha via stopPropagation.
 */
const RowActionsCell = React.forwardRef(
  ({ className, onClick, ...props }, ref) => (
    <TableCell
      ref={ref}
      onClick={(e) => {
        e.stopPropagation();
        onClick?.(e);
      }}
      className={cn('text-right', className)}
      {...props}
    />
  )
);
RowActionsCell.displayName = 'RowActionsCell';

/**
 * TableActions — Família Table (C7), Etapa 2.2 (2026-07-30). Nome oficial
 * de `RowActionsCell` dentro da Família Table (ver
 * docs/design/FAMILIA_TABLE_AUDITORIA.md §4 — decisão "Adotar por alias"):
 * o problema identificado pela auditoria não era a ausência deste
 * componente, e sim a adoção inconsistente (6 dos 32 arquivos reimplementam
 * manualmente o mesmo botão-com-`stopPropagation`). `RowActionsCell`
 * continua exportado com o mesmo nome, pelo mesmo motivo — retrocompatível
 * com os 20 arquivos que já o importam assim; `TableActions` é o MESMO
 * componente, sem nenhuma mudança de comportamento, disponível para quem
 * adota a nomenclatura nova da família a partir de agora.
 */
export { ClickableRow, RowActionsCell, RowActionsCell as TableActions };
