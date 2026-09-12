/**
 * TableToolbar.jsx — Família Table (C7), Etapa 2.2 (2026-07-30).
 * DS-020F (2026-07-31) — Evolução aditiva: prop `columns` (Wave 4, ver
 * relatório DS-020F).
 *
 * Hoje cada um dos ~20 arquivos que têm busca+filtros+"Limpar Filtros"
 * acima da tabela (ver docs/design/FAMILIA_TABLE_AUDITORIA.md §4) constrói
 * manualmente o mesmo layout flex de barra de ferramentas. `TableToolbar`
 * formaliza esse layout — não reimplementa `SearchInput`, `Select`,
 * `DatePicker`, `Field` ou `Button`, que continuam sendo os controles reais
 * passados como filhos.
 *
 * Decisão do Product Owner (Etapa 2.2): "TableToolbar deve utilizar
 * composição. Aceitar children/slots. Não criar API baseada em dezenas de
 * props específicas." Uso esperado, exatamente como especificado:
 *
 *   <TableToolbar>
 *     <SearchInput />
 *     <DatePicker />
 *     <Select />
 *     <Button />
 *   </TableToolbar>
 *
 * `TableToolbar.Filters` / `TableToolbar.Actions` são slots NOMEADOS
 * opcionais — mesmo espírito de `Card.Header`/`Card.Body` — para quando o
 * chamador quer separar visualmente "controles de filtro" (que devem
 * encolher/quebrar linha primeiro) de "ações" (que devem ficar sempre
 * visíveis, alinhadas à direita). Um `TableToolbar` simples (children
 * soltos, sem os slots) continua sendo a forma mais comum e totalmente
 * válida — os slots são opt-in, não obrigatórios.
 *
 * Esta é a decisão de "dobrar `TableFilters` em `TableToolbar`" registrada
 * na auditoria (§4): nenhum consumidor real precisa de um componente de
 * filtros estruturalmente distinto da toolbar — filtros já são só
 * `Field`/`Select`/`DatePicker`/`SearchInput` dentro dela.
 *
 * DS-020F — por que `columns` existe:
 * A DS-020E encontrou o motivo pelo qual `TableToolbar` (só `flex flex-
 * wrap`) nunca conseguiu substituir as toolbars artesanais de ~23 páginas:
 * a maioria delas usa `grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-N gap-3`
 * — não flex — porque `Field`/`Select` do Design System são `w-full` por
 * padrão (preenchem o pai). Dentro de um `flex flex-wrap`, `width:100%` faz
 * cada campo ocupar a linha inteira sozinho (empilha). Dentro de um grid, a
 * largura de cada campo já é dada pela coluna — funciona.
 *
 * `columns` é 100% opt-in e aditivo: omitido, `TableToolbar` continua
 * byte-a-byte o `flex flex-wrap items-center gap-3` de sempre — nenhum
 * consumidor existente muda. Quando informado, troca para o MESMO padrão de
 * grid que já era usado manualmente em cada uma dessas páginas (`grid grid-
 * cols-1 sm:grid-cols-2 lg:grid-cols-{4,5,6} gap-3`) — os únicos 3 valores
 * de coluna encontrados na varredura da DS-020F que seguem exatamente esse
 * padrão (ver relatório, §1). Uma página com um grid que NÃO segue esse
 * padrão exato (breakpoint diferente, gap diferente, template de coluna
 * assimétrico) não é "totalmente compatível" — fica documentada como
 * pendente (relatório DS-020F §6), não forçada a mudar de aparência.
 */
import * as React from 'react';
import { cn } from '@/lib/utils';

/**
 * Únicos 3 valores de `columns` suportados — os 3 encontrados em uso real
 * na varredura da DS-020F (`grid-cols-4/5/6` em `lg:`), sempre com a MESMA
 * base `grid-cols-1 sm:grid-cols-2` abaixo do breakpoint `lg`. Classes
 * completas e estáticas (não interpoladas) de propósito — o Tailwind só
 * gera CSS para classes que aparecem como string literal no código-fonte;
 * `` `lg:grid-cols-${n}` `` nunca funcionaria.
 */
const GRID_COLUNAS = Object.freeze({
  4: 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4',
  5: 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5',
  6: 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6',
});

/**
 * `TableToolbar` — wrapper de layout (flex ou grid, gap, quebra de linha).
 * Não tem nenhuma lógica própria de busca/filtro/ação — só organiza o que
 * recebe como `children`.
 *
 * @param {4|5|6} [columns] — opt-in: muda o layout de `flex flex-wrap` (o
 *   padrão de sempre, usado quando `columns` não é informado) para o grid
 *   responsivo `grid-cols-1 sm:grid-cols-2 lg:grid-cols-{columns}`. Um
 *   valor fora de {4,5,6} é ignorado (cai no flex padrão) — nunca lança.
 */
const TableToolbar = React.forwardRef(function TableToolbar({ className, children, columns, ...props }, ref) {
  const layoutClass = GRID_COLUNAS[columns] ?? 'flex flex-wrap items-center';
  return (
    <div ref={ref} className={cn(layoutClass, 'gap-3', className)} {...props}>
      {children}
    </div>
  );
});
TableToolbar.displayName = 'TableToolbar';

/**
 * `TableToolbar.Filters` — slot opcional para os controles de filtro.
 * `flex-1` + `min-w-0` para que eles ocupem o espaço disponível e quebrem
 * linha antes das ações, quando o espaço aperta.
 */
const TableToolbarFilters = React.forwardRef(function TableToolbarFilters({ className, children, ...props }, ref) {
  return (
    <div ref={ref} className={cn('flex min-w-0 flex-1 flex-wrap items-center gap-2', className)} {...props}>
      {children}
    </div>
  );
});
TableToolbarFilters.displayName = 'TableToolbar.Filters';

/**
 * `TableToolbar.Actions` — slot opcional para botões de ação (ex.: "Novo",
 * exportar). `shrink-0` para nunca perder espaço para os filtros.
 */
const TableToolbarActions = React.forwardRef(function TableToolbarActions({ className, children, ...props }, ref) {
  return (
    <div ref={ref} className={cn('flex shrink-0 items-center gap-2', className)} {...props}>
      {children}
    </div>
  );
});
TableToolbarActions.displayName = 'TableToolbar.Actions';

TableToolbar.Filters = TableToolbarFilters;
TableToolbar.Actions = TableToolbarActions;

export { TableToolbar };
export default TableToolbar;
