# Família Table — Componentes

**Criado em:** 2026-07-30

**Natureza deste documento:** referência da API de cada componente da Família
Table: `BaseTable`, `TableToolbar`, `TableEmptyState`, `TableLoading` e
`TableSelection` (`useTableSelection`/`TableSelectionCell`/
`TableSelectionHeaderCell`), mais `TableActions`, que é o alias oficial de
`RowActionsCell` — mesma referência de função, nenhum comportamento próprio.

`TablePagination`, `SortIcon` e `ClickableRow` pertencem à mesma família e são
documentados em §7. Os padrões de tela que esses componentes servem estão em
[`UI_TABLE_PATTERNS.md`](UI_TABLE_PATTERNS.md) e
[`DATATABLE_DESIGN_SYSTEM.md`](DATATABLE_DESIGN_SYSTEM.md).

---

## 1. `BaseTable`

**Arquivo:** `apps/web/src/components/ui/BaseTable.jsx`

Composição recomendada sobre os primitivos já existentes de
`components/ui/table.jsx` (`Table`/`TableHeader`/`TableBody`/`TableRow`/
`TableHead`/`TableCell`/`TableFooter`/`TableCaption`) — que continuam
existindo e exportáveis individualmente, sem nenhuma alteração.
`BaseTable` resolve só duas coisas hoje copiadas manualmente em cada
consumidor: o wrapper de container (borda/raio/fundo/scroll) e o padrão
de cabeçalho fixo.

### API

| Prop | Tipo | Padrão | Descrição |
|---|---|---|---|
| `stickyHeader` | `boolean` | `false` | Envolve a tabela num scroller vertical (`overflow-auto`, altura limitada por `maxHeight`). Use junto com `<BaseTable.Header sticky>` para o cabeçalho fixo de fato. |
| `maxHeight` | `string` | `'calc(100vh - 380px)'` | Altura do scroller quando `stickyHeader` está ativo (mesmo valor hoje usado artesanalmente em `EscalaPage.jsx`). |
| `bare` | `boolean` | `false` | Pula o wrapper de container inteiro — só o `<table>` (via `Table`, que já tem seu próprio `<div className="relative w-full overflow-auto">`). Uso: telas que não devem adotar o container padrão, ex. documentos de impressão. |
| `containerClassName` | `string` | — | Classes extras no wrapper externo (div de borda/raio). |
| `className` | `string` | — | Classes extras no `<table>` (repassado para `Table`). |

`BaseTable.Header`, `.Body`, `.Row`, `.Head`, `.Cell`, `.Footer`,
`.Caption` são exportados como propriedades estáticas. Todos, exceto
`.Header`, são exatamente os primitivos originais (mesma referência de
função). `BaseTable.Header` aceita uma prop extra
`sticky` (`boolean`, padrão `false`) que aplica `sticky top-0 z-10 bg-card`
— sem Context implícito com o `stickyHeader` de `BaseTable`, por decisão
explícita de manter cada peça independentemente legível.

### Uso

```jsx
<BaseTable stickyHeader maxHeight="60vh">
 <BaseTable.Header sticky>
 <BaseTable.Row>
 <BaseTable.Head>Nome</BaseTable.Head>
 </BaseTable.Row>
 </BaseTable.Header>
 <BaseTable.Body>
 {dados.map((linha) => (
 <BaseTable.Row key={linha.id}>
 <BaseTable.Cell>{linha.nome}</BaseTable.Cell>
 </BaseTable.Row>
))}
 </BaseTable.Body>
</BaseTable>
```

---

## 2. `TableToolbar`

**Arquivo:** `apps/web/src/components/ui/TableToolbar.jsx`

Wrapper de layout (flex, gap, quebra de linha) para a barra de
busca+filtros+ações que hoje ~20 arquivos constroem manualmente. Não
reimplementa nenhum controle — `SearchInput`, `Select`, `DatePicker`,
`Field`, `Button` continuam sendo os controles reais.

### API

Composição por `children` — sem props específicas por controle, por
decisão explícita do Product Owner ("Não criar API baseada em dezenas de
props específicas"). `className` disponível para ajuste pontual.

`TableToolbar.Filters` e `TableToolbar.Actions` são slots NOMEADOS
opcionais (mesmo espírito de `Card.Header`/`Card.Body`): `.Filters`
(`flex-1 min-w-0`) para os controles de filtro, `.Actions` (`shrink-0`)
para botões que nunca devem perder espaço. Ambos opt-in — um
`TableToolbar` com filhos soltos, sem os slots, continua sendo a forma
mais comum e totalmente válida.

### Uso

```jsx
<TableToolbar>
 <SearchInput placeholder="Buscar..." />
 <DatePicker />
 <Select>...</Select>
 <Button>Novo</Button>
</TableToolbar>

/* ou, separando filtros de ações: */
<TableToolbar>
 <TableToolbar.Filters>
 <SearchInput placeholder="Buscar..." />
 <Select>...</Select>
 </TableToolbar.Filters>
 <TableToolbar.Actions>
 <Button>Novo</Button>
 </TableToolbar.Actions>
</TableToolbar>
```

---

## 3. `TableEmptyState`

**Arquivo:** `apps/web/src/components/ui/TableEmptyState.jsx`

Wrapper sobre o `Empty` do Design System (`@/design-system`) —
especializado para o contexto de tabela. Não reimplementa nenhuma lógica
de título/descrição/ícone/ação/aviso-de-dev do `Empty`.

### API

| Prop | Tipo | Padrão | Descrição |
|---|---|---|---|
| `as` | `'row' \| 'block'` | `'row'` | `'row'`: uma `TableRow`/`TableCell colSpan` dentro do `<tbody>`, para quando o cabeçalho continua visível. `'block'`: `<div>` autônomo, para quando a tabela inteira fica oculta. |
| `colSpan` | `number` | `1` | Repassado à `TableCell` quando `as="row"`. |
| `title`, `description`, `icon`, `action`, `tone` | — | — | Repassados diretamente ao `Empty` do DS, sem alteração de contrato. |

### Uso

```jsx
<Table>
 <TableBody>
 {dados.length === 0 ? (
 <TableEmptyState colSpan={5} title="Nenhum documento encontrado" />
): (
 dados.map(...)
)}
 </TableBody>
</Table>
```

---

## 4. `TableLoading`

**Arquivo:** `apps/web/src/components/ui/TableLoading.jsx`

Gera `rows` × `columns` células de `Skeleton` do Design System dentro de
um `<tbody>` — formaliza o padrão hoje repetido 15+ vezes como
`Array(N).fill(0).map(...)` manual.

### API

| Prop | Tipo | Padrão | Descrição |
|---|---|---|---|
| `rows` | `number` | `5` | Quantidade de linhas de esqueleto. |
| `columns` | `number` | `4` | Quantidade de colunas de esqueleto. |
| `cellClassName` | `string` | `'h-4 w-full'` | Classe do `Skeleton` em cada célula. |
| `columnClassNames` | `string[]` | — | Sobrescreve `cellClassName` por índice de coluna (ex.: coluna de ações mais estreita). Não é uma API de renderização de conteúdo — só largura/altura do esqueleto. |

`Skeleton` é sempre chamado com `delay={0}`: quando `TableLoading`
renderiza, o chamador já decidiu `loading === true` — o debounce de
200ms do `Skeleton` não se aplica aqui (mesmo racional já documentado em
`Skeleton.jsx` para `BaseKPICardSkeleton`).

### Uso

```jsx
<Table>
 <TableBody>
 {loading ? <TableLoading rows={perPage} columns={5} />: dados.map(...)}
 </TableBody>
</Table>
```

---

## 5. `TableSelection` (`useTableSelection` + `TableSelectionCell` + `TableSelectionHeaderCell`)

**Arquivo:** `apps/web/src/components/ui/TableSelection.jsx`

Maior gap real identificado no levantamento — generaliza o padrão de `Set`
de ids já usado artesanalmente em `DocumentCenterList.jsx` e
`EscalaPage.jsx`. Não acopla a nenhuma ação de negócio específica (excluir,
exportar, etc.) — só o estado de seleção.

### `useTableSelection(items, options)`

| Parâmetro | Tipo | Padrão | Descrição |
|---|---|---|---|
| `items` | `Array<any>` | `[]` | Itens visíveis nesta página/lista — usados para `toggleAll`, `isAllSelected`, `isIndeterminate`. |
| `options.getId` | `(item) => string` | `item => item.id` | Extrai o identificador de cada item. |

Retorna `{ selectedIds, selectedCount, isSelected, isAllSelected,
isIndeterminate, toggle, toggleAll, clear, setSelectedIds }`.

### `TableSelectionHeaderCell`

Checkbox de "selecionar tudo" no cabeçalho — compõe `TableHead` +
`Checkbox` do DS. `checked` segue o contrato tri-state do próprio
`Checkbox` (`true | false | 'indeterminate'`); o chamador decide o valor:

```jsx
checked={isAllSelected ? true: isIndeterminate ? 'indeterminate': false}
```

(idêntico ao padrão já usado em `EscalaPage.jsx`/`CuidadorasTable.jsx`).

### `TableSelectionCell`

Checkbox de linha individual — compõe `TableCell` + `Checkbox` do DS, com
`stopPropagation` no clique (mesmo padrão de `RowActionsCell`), para não
disparar o clique-para-ver quando a linha também usa `ClickableRow`.

### Uso

```jsx
const selecao = useTableSelection(dados);

<BaseTable.Row>
 <TableSelectionHeaderCell
 checked={selecao.isAllSelected ? true: selecao.isIndeterminate ? 'indeterminate': false}
 onCheckedChange={selecao.toggleAll}
 />
</BaseTable.Row>

{dados.map((linha) => (
 <ClickableRow key={linha.id} record={linha} onView={handleView}>
 <TableSelectionCell checked={selecao.isSelected(linha.id)} onCheckedChange={ => selecao.toggle(linha.id)} />
...
 </ClickableRow>
))}
```

---

## 6. `TableActions` (alias formal de `RowActionsCell`)

**Arquivo:** `apps/web/src/components/ui/clickable-row.jsx` (uma linha de
export adicional, nenhum comportamento próprio).

O problema identificado no levantamento não era a ausência deste
componente — `RowActionsCell` já resolve corretamente 20 dos 32 arquivos
levantados — e sim a adoção inconsistente (6 arquivos reimplementam
manualmente o mesmo botão-com-`stopPropagation`). `RowActionsCell`
continua exportado com o mesmo nome (retrocompatibilidade com os 20
arquivos que já o importam assim); `TableActions` é a MESMA função,
exportada com o nome oficial da família, para quem adota a nomenclatura
nova a partir de agora:

```diff
- export { ClickableRow, RowActionsCell };
+ export { ClickableRow, RowActionsCell, RowActionsCell as TableActions };
```

### Uso

```jsx
<ClickableRow record={linha} onView={handleView}>
...células...
 <TableActions>
 <Button size="icon" variant="ghost" onClick={ => handleEdit(linha)}>...</Button>
 </TableActions>
</ClickableRow>
```

---

## 7. `TablePagination`, `SortIcon`, `ClickableRow`

Três peças da família que já existiam e não foram reescritas:

- `apps/web/src/components/ui/TablePagination.jsx`
- `apps/web/src/components/ui/sort-icon.jsx`
- `apps/web/src/components/ui/clickable-row.jsx` (`ClickableRow` e
 `RowActionsCell` — só o export adicional de `TableActions`, ver §6)

---

## 8. Resumo de arquivos

### Criados

| Arquivo | Papel |
|---|---|
| `apps/web/src/components/ui/BaseTable.jsx` | Componente |
| `apps/web/src/components/ui/TableToolbar.jsx` | Componente |
| `apps/web/src/components/ui/TableEmptyState.jsx` | Componente |
| `apps/web/src/components/ui/TableLoading.jsx` | Componente |
| `apps/web/src/components/ui/TableSelection.jsx` | Hook + 2 células |
| `docs/design-system/anexos/FAMILIA_TABLE_COMPONENTES.md` | Este documento |

### Alterados

| Arquivo | Mudança |
|---|---|
| `apps/web/src/components/ui/clickable-row.jsx` | +1 export (`TableActions` como alias de `RowActionsCell`) + comentário explicativo. Nenhuma linha de comportamento alterada. |

### Não tocados

`useDataTableController.js`, `table.jsx`, `TablePagination.jsx` e
`sort-icon.jsx` não foram alterados pela introdução destes componentes.

---

## Histórico de atualizações

- 2026-07-30 — criação do documento, junto com os 5 primitivos e a
 formalização de `TableActions`. Nenhum consumidor migrado.
