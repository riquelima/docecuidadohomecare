import React from 'react';
// Wave 3 — Button e Select do Design System.
//
// ATENÇÃO AO RAIO: este rodapé é usado por 16 telas, quase todas ainda
// bloqueadas por Table/Overlay. A troca é mecânica (altura de controle e
// select), mas muda o rodapé de todas elas de uma vez. Registrado em
// ERP_MIGRATION_WAVE3.md.
import { Button, Select } from '@/design-system';
// Padrão Oficial de Tabelas (2026-07-12): existiam DUAS implementações de
// SortIcon com contratos de prop incompatíveis (esta e
// components/ui/sort-icon.jsx). Consolidado em uma única — reexportada
// aqui apenas para não quebrar imports existentes de
// `{ TablePagination, SortIcon } from '@/components/ui/TablePagination'`.
// Toda tabela nova deve importar SortIcon de '@/components/ui/sort-icon'.
export { SortIcon } from '@/components/ui/sort-icon';

/**
 * Rodapé de paginação padronizado com numeração de páginas.
 * Props:
 *   page, totalPages, setPage, loading
 *   perPage?, setPerPage?  — se fornecidos, mostra seletor de itens por página
 *   perPageOptions?        — array de números (padrão: [10, 20, 50, 100])
 */
export const TablePagination = ({
  page,
  totalPages,
  setPage,
  loading,
  perPage,
  setPerPage,
  perPageOptions = [10, 20, 50, 100],
}) => {
  const total = totalPages || 1;

  const pageNumbers = () => {
    const pages = [];
    const delta = 2;
    const left = Math.max(2, page - delta);
    const right = Math.min(total - 1, page + delta);
    pages.push(1);
    if (left > 2) pages.push('...');
    for (let i = left; i <= right; i++) pages.push(i);
    if (right < total - 1) pages.push('...');
    if (total > 1) pages.push(total);
    return pages;
  };

  return (
    <div className="flex flex-col gap-3 p-4 border-t">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <p className="text-sm text-muted-foreground">
            Página {page} de {total}
          </p>
          {setPerPage && (
            <div className="w-32">
              <Select
                aria-label="Registros por página"
                size="sm"
                value={String(perPage)}
                onChange={v => { setPerPage(Number(v)); setPage(1); }}
              >
                {perPageOptions.map(n => (
                  <Select.Option key={n} value={String(n)}>{`${n} por página`}</Select.Option>
                ))}
              </Select>
            </div>
          )}
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="compact" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1 || loading}>
            Anterior
          </Button>
          <Button variant="outline" size="compact" onClick={() => setPage(p => Math.min(total, p + 1))} disabled={page >= total || loading}>
            Próxima
          </Button>
        </div>
      </div>
      {total > 1 && (
        <div className="flex flex-wrap gap-1 justify-center">
          {pageNumbers().map((p, i) =>
            p === '...' ? (
              <span key={`e${i}`} className="px-1 text-muted-foreground text-sm self-center">…</span>
            ) : (
              // BRAND-003 (Fase 2, H7): <button> cru (bg-primary/border-primary
              // hardcoded) trocado por Button do DS — o mesmo já importado e
              // usado 2 linhas acima para "Anterior"/"Próxima", agora com a
              // mesma altura/raio/tipografia dos botões vizinhos.
              <Button
                key={p}
                variant={page === p ? 'primary' : 'ghost'}
                size="compact"
                className="min-w-[32px]"
                onClick={() => setPage(p)}
                disabled={loading}
              >
                {p}
              </Button>
            )
          )}
        </div>
      )}
    </div>
  );
};

export default TablePagination;
