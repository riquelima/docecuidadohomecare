/**
 * TableLoading.jsx — Família Table (C7), Etapa 2.2 (2026-07-30).
 *
 * Hoje repetido 15+ vezes como `Array(N).fill(0).map(...)` gerando linhas
 * de `Skeleton` do DS com pequenas variações de coluna. `TableLoading`
 * recebe `rows`/`columns` e gera o mesmo padrão uma única vez — não
 * reimplementa `Skeleton`, só formaliza a repetição em linhas/colunas de
 * tabela (ver docs/design/FAMILIA_TABLE_AUDITORIA.md §4).
 *
 * `delay={0}` é passado ao `Skeleton` por padrão porque, quando
 * `TableLoading` é renderizado, o chamador já decidiu `loading === true`
 * — o debounce de 200ms do `Skeleton` (BUG-024) existe para o caso em que
 * ele mesmo precisa decidir se o fetch foi rápido demais para valer a pena
 * mostrar; aqui esse gate já foi resolvido por fora, então mostrar de
 * imediato é o comportamento correto (mesmo racional documentado em
 * `Skeleton.jsx` para o `BaseKPICardSkeleton`).
 *
 * Não é uma API declarativa de colunas — `columnClassNames` é só largura
 * do skeleton por coluna (ex.: coluna de ações mais estreita), não render
 * de conteúdo. A decisão de não construir uma API de colunas genérica está
 * registrada em `FAMILIA_TABLE_AUDITORIA.md` §4 ("Decisão detalhada: por
 * que não `TableColumn`") e continua valendo aqui.
 */
import { TableRow, TableCell } from '@/components/ui/table';
import { Skeleton } from '@/design-system';
import { cn } from '@/lib/utils';

/**
 * @param {number} [rows=5] — quantidade de linhas de esqueleto
 * @param {number} [columns=4] — quantidade de colunas de esqueleto
 * @param {string} [cellClassName='h-4 w-full'] — classe do skeleton em
 *   cada célula (largura/altura padrão)
 * @param {string[]} [columnClassNames] — sobrescreve `cellClassName` por
 *   índice de coluna, quando algumas colunas precisam ser visualmente mais
 *   estreitas (ex.: coluna de ações à direita)
 */
function TableLoading({ rows = 5, columns = 4, cellClassName = 'h-4 w-full', columnClassNames }) {
  return (
    <>
      {Array.from({ length: rows }).map((_, rowIndex) => (
        <TableRow key={rowIndex}>
          {Array.from({ length: columns }).map((__, colIndex) => (
            <TableCell key={colIndex}>
              <Skeleton delay={0} className={cn(columnClassNames?.[colIndex] ?? cellClassName)} />
            </TableCell>
          ))}
        </TableRow>
      ))}
    </>
  );
}
TableLoading.displayName = 'TableLoading';

export { TableLoading };
export default TableLoading;
