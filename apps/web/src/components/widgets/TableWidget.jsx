import React from 'react';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { WidgetContainer } from './WidgetContainer';

/**
 * TableWidget — moldura de widget para uma tabela simples (Sprint B4,
 * Etapa 7). Reaproveita os primitivos shadcn `Table*` (já token-compliant,
 * pré-existentes) — não recria `<table>`/`<tr>`/`<td>`.
 *
 * Puramente apresentação: recebe `columns`/`rows` já prontos (ou `children`
 * para uma tabela totalmente customizada) — nunca busca dado, nunca pagina
 * sozinho (ver `ui/TablePagination.jsx`, existente, para isso se necessário
 * no consumidor).
 *
 * @param {Array<{key:string, label:string, align?:'left'|'right'|'center'}>} [columns]
 * @param {Array<object>} [rows] — cada linha é indexada pelas `key`s de `columns`
 * @param {(row:object, rowIndex:number) => string} [rowKey]
 */
export const TableWidget = React.memo(function TableWidget({
  title,
  subtitle,
  actions,
  footer,
  columns,
  rows,
  rowKey,
  loading,
  empty,
  error,
  emptyTitle = 'Sem registros',
  emptyDescription,
  className,
  children,
}) {
  const isEmptyRows = !children && (!rows || rows.length === 0);

  return (
    <WidgetContainer
      title={title}
      subtitle={subtitle}
      actions={actions}
      footer={footer}
      loading={loading}
      empty={empty ?? isEmptyRows}
      error={error}
      emptyTitle={emptyTitle}
      emptyDescription={emptyDescription}
      bodyClassName="px-0 pb-0"
      className={className}
    >
      {children ?? (
        <Table>
          <TableHeader>
            <TableRow>
              {columns.map((col) => (
                <TableHead key={col.key} className={col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : undefined}>
                  {col.label}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row, i) => (
              <TableRow key={rowKey ? rowKey(row, i) : i}>
                {columns.map((col) => (
                  <TableCell key={col.key} className={col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : undefined}>
                    {row[col.key]}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </WidgetContainer>
  );
});

export default TableWidget;
