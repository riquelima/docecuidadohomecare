# Família Table — Componentes (C7, Etapa 2.2)

**Criado em:** 2026-07-30 · **Etapa:** Fase 2 (Fundação Visual) → Etapa 2.2
— implementação dos primitivos novos, autorizada pelo Product Owner após a
homologação de `FAMILIA_TABLE_AUDITORIA.md` (Etapa 2.1 / C7).

**Natureza deste documento:** referência da API de cada componente novo
(ou formalizado) da Família Table. Documenta exclusivamente o que foi
implementado nesta etapa — a arquitetura, as decisões de escopo e a
justificativa de cada peça (inclusive as que **não** foram construídas)
continuam em §4-§5, que
permanece a referência oficial das decisões arquiteturais.

**O que esta etapa implementou:** `BaseTable`, `TableToolbar`,
`TableEmptyState`, `TableLoading`, `TableSelection`
(`useTableSelection`/`TableSelectionCell`/`TableSelectionHeaderCell`) —
todos NOVOS — e `TableActions`, formalizado como alias oficial de
`RowActionsCell` (nenhum componente novo, nenhuma mudança de
comportamento). `TablePagination`, `SortIcon` e `ClickableRow` foram
mantidos exatamente como estavam — nenhuma linha alterada.

**O que esta etapa NÃO fez:** nenhum consumidor foi migrado; nenhuma
página, regra de negócio, consulta, filtro, Dashboard, Escalas ou
DocumentCenter foi alterado; nenhum componente existente foi modificado
além do estritamente necessário para expor os novos primitivos
(`clickable-row.jsx` recebeu apenas uma linha de export adicional — ver
§6). A migração de consumidores é a Etapa 2.3, futura, sujeita a nova
autorização explícita do Product Owner.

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
função — confirmado por teste). `BaseTable.Header` aceita uma prop extra
`sticky` (`boolean`, padrão `false`) que aplica `sticky top-0 z-10 bg-card`
— sem Context implícito com o `stickyHeader` de `BaseTable`, por decisão
explícita de manter cada peça independentemente legível e testável.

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

### Testes

 — 8 casos: identidade dos
primitivos estáticos, container padrão, `bare`, `containerClassName`/
`className`, `stickyHeader` (wrapper + `maxHeight`), `Header sticky`
isolado, `Header` sem `sticky` preserva o padrão de `table.jsx`.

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

### Testes

 — 6 casos: uso básico
sem props de controle, layout flex sem marcação extra por filho,
`className`, coexistência dos slots, `flex-1` em `.Filters`, `shrink-0`
em `.Actions`.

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

### Testes

 — 4 casos: `as="row"`
com colSpan correto, repasse de `icon`/`description`/`action` ao `Empty`,
preservação do aviso de dev do `Empty` para títulos que nomeiam a
ausência, `as="block"` sem nenhuma marcação de tabela.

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
200ms do `Skeleton` (BUG-024) não se aplica aqui (mesmo racional já
documentado em `Skeleton.jsx` para `BaseKPICardSkeleton`).

### Uso

```jsx
<Table>
 <TableBody>
 {loading ? <TableLoading rows={perPage} columns={5} />: dados.map(...)}
 </TableBody>
</Table>
```

### Testes

 — 5 casos: geometria
`rows × columns`, padrão `5 × 4`, presença de `Skeleton` com
`aria-hidden`, `cellClassName` aplicado a todas as colunas,
`columnClassNames` sobrescrevendo por índice sem afetar as demais.

---

## 5. `TableSelection` (`useTableSelection` + `TableSelectionCell` + `TableSelectionHeaderCell`)

**Arquivo:** `apps/web/src/components/ui/TableSelection.jsx`

Maior gap real identificado pela auditoria — generaliza o padrão de `Set`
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

### Testes

 — 12 casos: estado
inicial vazio, toggle individual, indeterminado com seleção parcial,
`toggleAll` (marcar/limpar), `clear`, `getId` customizado,
`TableSelectionHeaderCell` marcado + `onCheckedChange`,
`TableSelectionCell` com `stopPropagation` confirmado dentro de uma
`TableRow` clicável.

---

## 6. `TableActions` (alias formal de `RowActionsCell`)

**Arquivo alterado:** `apps/web/src/components/ui/clickable-row.jsx`
(único arquivo pré-existente tocado nesta etapa — uma linha de export
adicional, nenhuma mudança de comportamento).

O problema identificado pela auditoria não era a ausência deste
componente — `RowActionsCell` já resolve corretamente 20 dos 32 arquivos
auditados — e sim a adoção inconsistente (6 arquivos reimplementam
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

### Testes

 — 2
casos: `TableActions` é a mesma referência de `RowActionsCell` (sem
reimplementação), comportamento de `stopPropagation` preservado dentro de
uma `ClickableRow`.

---

## 7. `TablePagination`, `SortIcon`, `ClickableRow` — mantidos

Conforme escopo autorizado, nenhuma linha destes três arquivos foi
alterada nesta etapa:

- `apps/web/src/components/ui/TablePagination.jsx`
- `apps/web/src/components/ui/sort-icon.jsx`
- `apps/web/src/components/ui/clickable-row.jsx` (`ClickableRow` e
 `RowActionsCell` — só o export adicional de `TableActions`, ver §6)

---

## 8. Resumo de arquivos

### Criados

| Arquivo | Papel |
|---|---|
| `apps/web/src/components/ui/BaseTable.jsx` | Componente novo |
| | Teste (8 casos) |
| `apps/web/src/components/ui/TableToolbar.jsx` | Componente novo |
| | Teste (6 casos) |
| `apps/web/src/components/ui/TableEmptyState.jsx` | Componente novo |
| | Teste (4 casos) |
| `apps/web/src/components/ui/TableLoading.jsx` | Componente novo |
| | Teste (5 casos) |
| `apps/web/src/components/ui/TableSelection.jsx` | Componente novo (hook + 2 células) |
| | Teste (12 casos) |
| | Teste do alias `TableActions` (2 casos) |
| `docs/design-system/anexos/FAMILIA_TABLE_COMPONENTES.md` | Este documento |

### Alterados

| Arquivo | Mudança |
|---|---|
| `apps/web/src/components/ui/clickable-row.jsx` | +1 export (`TableActions` como alias de `RowActionsCell`) + comentário explicativo. Nenhuma linha de comportamento alterada. |

### Não tocados (confirmação explícita)

Nenhuma página, nenhum consumidor, nenhuma regra de negócio, nenhum
arquivo de `useDataTableController.js`, `table.jsx`,
`TablePagination.jsx`, `sort-icon.jsx` — todos permanecem byte a byte
como estavam antes desta etapa.

---

## Histórico de atualizações

- 2026-07-30 — criação do documento, junto com a implementação dos 5
 primitivos novos + formalização de `TableActions`, autorizada pelo
 Product Owner na Etapa 2.2 (C7 — Família Table) da Fase 2 (Fundação
 Visual) do UI Polish Program. 35 testes novos (todos passando). Nenhum
 consumidor migrado — aguardando homologação do Product Owner antes da
 Etapa 2.3.
