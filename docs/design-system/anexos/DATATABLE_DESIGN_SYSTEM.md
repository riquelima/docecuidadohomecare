# DataTable — Design System de Tabelas (Fase 2)

> Documento de **arquitetura**, sem código. Epic "Design System de Tabelas
> — Fase 2" — não é continuação da Fase 1 ("Infraestrutura Única de
> Tabelas", ver `docs/design-system/anexos/UI_TABLE_PATTERNS.md`), é uma evolução:
> a Fase 1 criou e padronizou a infraestrutura de ESTADO
> (`useDataTableController`) e o padrão de LINHA CLICÁVEL (`ClickableRow`/
> `RowActionsCell`); a Fase 2 projeta o componente que encapsula tudo isso
> — Toolbar, Filtros, Busca, Paginação, Empty State, Loading, Skeleton,
> Bulk Selection, Exportação — numa única superfície de API.
>
> Nada neste documento foi implementado. É o projeto a ser avaliado antes
> de qualquer código ser escrito.

---

## 1. Visão geral do Design System

Hoje (pós-Fase 1), toda tabela do sistema que segue o padrão oficial
precisa **montar manualmente** um conjunto de peças já prontas:
`useDataTableController` (estado) + `Table`/`TableHeader`/`TableBody`
(estrutura) + `ClickableRow`/`RowActionsCell` (linha) + `SortIcon`
(indicador) + `TablePagination` (rodapé) — e, além disso, **cada página
ainda escreve à mão** sua própria Toolbar, barra de filtros, Empty State,
Skeleton de loading e, quando existe, seleção em massa. A Fase 1 eliminou
a duplicação de *estado*; a Fase 2 elimina a duplicação de *montagem e
apresentação*.

O Design System de Tabelas é o conjunto de:

1. **Um componente composto (`DataTable`)** que monta as peças da Fase 1
 automaticamente, a partir de uma API declarativa (`columns`, `module`,
 filtros, ações).
2. **Subcomponentes de apresentação novos** (Toolbar, Filters, Search,
 EmptyState, Loading, Skeleton, BulkSelectionCell, ColumnManager,
 DensitySelector, ExportButton, QuickFilters) — hoje inexistentes,
 reimplementados manualmente em cada página.
3. **Um contrato de estados** documentado (loading, empty, filtered,
 error, permission denied, offline, partial, bulk selection, multi
 filter) — hoje só parcialmente tratado, de forma inconsistente, por
 página.
4. **Uma trilha de evolução sem breaking change** para volumes maiores
 (virtualização, server-side completo, cache, lazy loading) e para
 instrumentação futura (analytics).

O Design System **não substitui nada da Fase 1** — compõe sobre ela.
`useDataTableController`, `ClickableRow`, `RowActionsCell`,
`TablePagination`, `SortIcon` e `tableDefaults.js` continuam existindo,
inalterados, e continuam podendo ser usados diretamente por quem preferir
montar a tabela manualmente (como as 9 tabelas já migradas fazem hoje).
`DataTable` é uma segunda via de acesso à mesma infraestrutura, não uma
reescrita dela.

---

## 2. Arquitetura proposta

```mermaid
flowchart TD
 subgraph Camada3["Camada 3 — Composição (Fase 2, novo)"]
 DT[DataTable]
 end

 subgraph Camada2["Camada 2 — Apresentação (Fase 2, novo)"]
 TB[DataTableToolbar]
 FL[DataTableFilters]
 SR[DataTableSearch]
 ES[DataTableEmptyState]
 LD[DataTableLoading]
 SK[DataTableSkeleton]
 BS[BulkSelectionCell]
 CM[ColumnManager]
 DS[DensitySelector]
 EX[ExportButton]
 QF[QuickFilters]
 end

 subgraph Camada1["Camada 1 — Estado e Linha (Fase 1, existente, inalterado)"]
 CTRL[useDataTableController]
 CR[ClickableRow]
 RAC[RowActionsCell]
 SI[SortIcon]
 TP[TablePagination]
 TD[tableDefaults.js]
 end

 subgraph Camada0["Camada 0 — Dados e Preferências (existente, inalterado)"]
 PC[PreferencesContext]
 PS[preferencesService]
 UP[(user_preferences)]
 SVC[Service do módulo]
 PB[(PocketBase)]
 end

 DT --> TB & FL & SR & ES & LD & SK & BS & CM & DS & EX & QF
 DT --> CTRL
 DT --> CR
 DT --> RAC
 CTRL --> TD
 CTRL --> PC --> PS --> UP
 DT -.fetchFn/sourceData.-> SVC --> PB
 TB --> SR
 TB --> FL
 FL --> QF
```

**Princípio de camadas**: `DataTable` (Camada 3) nunca reimplementa nada
da Camada 1 — ele só a invoca e a compõe visualmente com a Camada 2.
Nenhum subcomponente novo da Camada 2 fala com PocketBase, service ou
`PreferencesContext` diretamente — todos recebem dados/callbacks via
props, vindos do `DataTable`, que por sua vez os obtém do
`useDataTableController`. Isso preserva o desacoplamento total já
auditado e validado na Fase 1.

---

## 3. API pública proposta

### Decisão: `<DataTable>` único, não `<DataTableRoot>` + subcomponentes compostos manualmente

Duas arquiteturas foram avaliadas:

**(A) Componente monolítico configurável** — `<DataTable columns={...} module="...".../>`,
tudo por props, subcomponentes internos não expostos para composição livre.

**(B) Composição explícita estilo Radix** — `<DataTableRoot>` +
`<DataTableRoot.Toolbar>` + `<DataTableRoot.Body>` + `<DataTableRoot.Pagination>`,
onde o consumidor monta a árvore.

**Escolha: um híbrido, com (A) como via principal e (B) como escape hatch.**
Justificativa: a Fase 1 já provou (nas 9 tabelas migradas) que o "molde"
real de uma tabela do Salutis Care OS é bem regular — colunas, ação de
visualizar, coluna de ações, paginação, filtros simples. Forçar composição
manual estilo (B) em 100% dos casos reintroduziria exatamente o tipo de
divergência visual que a auditoria da Fase 1 encontrou (hover `/40` vs
`/50`, três Empty States diferentes). Por outro lado, negar completamente
a composição manual (A puro) inviabilizaria casos legítimos e diferentes
do molde padrão (ex.: `EscalaPage.jsx`, que mistura `ClickableRow` com uma
célula de checkbox de seleção e um botão inline fora da coluna de ações —
um caso real já mapeado na Fase 1 como "exceção permitida").

Por isso, a API principal é declarativa (A), mas o `DataTable` aceita
`children`/slots nomeados para os casos que fogem do molde — sem exigir
recomposição total. Column `render` cobre customização de célula; slots
cobrem customização estrutural (ex.: uma célula extra de seleção antes da
primeira coluna).

### Esboço da API (projeto, não implementação)

```jsx
<DataTable
 module="pacientes" // obrigatório — namespace do controller e de tableDefaults
 mode="server" // "server" | "client" — igual ao useDataTableController hoje
 fetchFn={fetchFn} // modo server
 sourceData={leadsFiltrados} // modo client
 sourceLoading={loading}
 onRefetch={load}

 columns={[
 { field: 'nome', label: 'Nome', sortable: true },
 { field: 'status', label: 'Status', sortable: true, render: (row) => <Badge>{row.status}</Badge>, align: 'left' },
 { field: 'valor', label: 'Valor', sortable: true, align: 'right', render: (row) => formatCurrency(row.valor) },
 ]}

 onView={handleView} // liga ClickableRow — omitir = linha não clicável
 actions={(row) => ( // liga RowActionsCell
 <>
 <Button onClick={ => handleEdit(row)}><Pencil /></Button>
 <Button onClick={ => handleDelete(row)}><Trash2 /></Button>
 </>
)}

 toolbar={{
 searchPlaceholder: 'Buscar por nome...',
 extra: <Button onClick={novoRegistro}>Novo Paciente</Button>,
 }}
 filters={<Select value={statusFilter} onValueChange={setStatusFilter}>...</Select>}

 bulkActions={{ // opcional — Fase 2C
 enabled: true,
 actions: [{ label: 'Excluir selecionados', onClick: excluirEmMassa, variant: 'destructive' }],
 }}
 exportConfig={{ // opcional — Fase 2C
 formats: ['csv', 'xlsx'],
 filenamePrefix: 'pacientes',
 }}

 emptyState={{ title: 'Nenhum paciente encontrado', icon: Users }}
 errorState={{ title: 'Erro ao carregar pacientes', retry: refetch }}

 columnManager // boolean — habilita seletor de colunas visíveis (Fase 2B/C)
 densitySelector // boolean — habilita seletor de densidade (Fase 2C)
 {/* slot opcional para célula extra fora do molde de `columns`, ex.: checkbox de seleção manual */}
</DataTable>
```

**Por que props e não children puro para `columns`/`actions`**: colunas são
dados estruturados (campo, label, sortable, render), não JSX solto — uma
definição declarativa permite futuramente derivar `ColumnManager` (visível/
oculto por coluna) e exportação (CSV/XLSX) automaticamente a partir da
mesma fonte, sem o consumidor duplicar a lista de colunas em dois lugares.

**Por que `module`/`mode`/`fetchFn`/`sourceData` são idênticos aos do
`useDataTableController` hoje**: zero tradução de conceito — quem já
conhece o hook da Fase 1 já sabe usar o `DataTable` da Fase 2. Internamente,
`DataTable` simplesmente invoca `useDataTableController` com esses mesmos
parâmetros — não reimplementa nada.

---

## 4. Componentes previstos

| Componente | Fase | Responsabilidade | Repetição que elimina |
|---|---|---|---|
| `DataTable` | 2A | Componente composto — orquestra tudo abaixo | Montagem manual de Table+Toolbar+Filtros+Paginação+EmptyState+Loading+Skeleton+ClickableRow+RowActionsCell, hoje copiada em cada página |
| `DataTableToolbar` | 2B | Barra superior: busca + slot de filtros + slot de ações (ex. "Novo") | Layout de topo de página reimplementado em ~15 telas |
| `DataTableFilters` | 2B | Wrapper de filtros com "Limpar filtros" embutido, ligado a `filters`/`setFilters` do controller | `clearFilters` reescrita à mão em cada página |
| `DataTableSearch` | 2B | Input de busca com debounce, ligado a `search`/`setSearch` do controller | `useDebouncedValue` + `<Input>` de busca repetido |
| `DataTablePagination` | 2A | Wrapper fino sobre `TablePagination` já existente, plugado automaticamente ao controller | Nada de novo — só remove a necessidade de passar `page/totalPages/setPage/...` manualmente |
| `DataTableEmptyState` | 2A | Estado vazio único (ícone + título + subtítulo opcional) | 3 variantes de empty state hoje coexistindo (texto simples, `EmptyState` custom da GestaoDocumentosPage, `Empty`/`EmptyHeader`/`EmptyMedia` da RecebimentosPage) |
| `DataTableLoading` | 2A | Overlay de recarregamento (troca de página/filtro) sem re-skeletonizar a tabela inteira | Hoje cada tela decide por conta própria se re-renderiza tudo como Skeleton |
| `DataTableSkeleton` | 2A | Skeleton parametrizado por número de colunas | `Array(5).fill(0).map(...)` repetido em cada tabela |
| `BulkSelectionCell` / `useBulkSelection` | 2C | Checkbox de seleção em massa + estado de seleção + barra de ações em massa | Reimplementado à mão em `GestaoDocumentosPage.jsx` hoje |
| `ColumnManager` | 2C | Seletor de colunas visíveis, generalizando o que `CuidadorasTable.jsx` já faz manualmente (`visibleColumns` + `updatePreference('modules.cuidadoras.columns',...)`) | Única tela com esse recurso hoje — se um segundo módulo precisar, seria reimplementado do zero sem este componente |
| `DensitySelector` | 2C | Alterna densidade visual da tabela (compacta/confortável) — inexistente hoje | Nenhuma repetição a eliminar (é uma capacidade nova), mas fica pronto para adoção uniforme |
| `ExportButton` | 2C | Exportação (CSV/XLSX) a partir da definição de `columns` | Lógica de exportação hoje ad-hoc onde existe (ex. `ExcelExportAdiantamentos`) — o objetivo não é substituir exportações de relatório complexas, só padronizar "exportar o que está na tela" |
| `QuickFilters` | 2C | Chips/atalhos de filtro rápido (ex. "Vencidos", "Este mês") acima da tabela | Não existe hoje um padrão — cada tela que tem esse conceito o implementa diferente |

Todos os componentes acima são **novos** (Fase 2) — nenhum substitui
`ClickableRow`, `RowActionsCell`, `TablePagination`, `SortIcon` ou
`useDataTableController`, que continuam sendo a base, inalterados.

---

## 5. Fluxo de dados

```mermaid
sequenceDiagram
 participant P as Página
 participant DT as DataTable
 participant CTRL as useDataTableController
 participant SVC as Service/fetchFn
 participant PB as PocketBase

 P->>DT: module, columns, fetchFn/sourceData, onView, actions
 DT->>CTRL: useDataTableController({ module, mode, fetchFn|sourceData,... })
 CTRL->>SVC: fetchFn({page, perPage, sort, search, filters}) [modo server]
 SVC->>PB: getList / paginado
 PB-->>SVC: dados + paginação
 SVC-->>CTRL: { dados, paginacao }
 CTRL-->>DT: { data, loading, page, totalPages, sortField, sortDir, handleSort,... }
 DT->>DT: monta Toolbar + Filters + Table + ClickableRow(data) + RowActionsCell(actions) + Pagination
 DT-->>P: renderiza tabela completa
```

O fluxo de dados em si — `dados → pesquisa → filtros → ordenação →
paginação` — **não muda em relação à Fase 1**. `DataTable` não introduz
uma nova ordem de operações; ele só automatiza a fiação entre o que o
`useDataTableController` já produz e o que a tabela precisa renderizar.

---

## 6. Fluxo de estados

Estados que o `DataTable` precisa tratar de forma explícita e uniforme
(hoje, na Fase 1, só `loading`/`empty` são tratados, e de forma
inconsistente entre telas):

| Estado | Gatilho | Comportamento esperado |
|---|---|---|
| `loading` (inicial) | Primeira busca, `data.length === 0 && loading === true` | `DataTableSkeleton` — linhas fantasma no lugar do corpo da tabela |
| `loading` (refetch) | Troca de página/sort/filtro com dados já existentes na tela | `DataTableLoading` — overlay leve sobre os dados atuais, sem apagar a tabela (evita "flash" de skeleton a cada clique de página) |
| `empty` | `data.length === 0 && !loading && !error` sem filtro/busca ativos | `DataTableEmptyState` padrão ("Nenhum registro cadastrado") |
| `filtered` (empty com filtro) | `data.length === 0 && !loading` com `search`/`filters` ativos | `DataTableEmptyState` variante ("Nenhum resultado para os filtros atuais" + ação "Limpar filtros") — hoje nenhuma tela distingue esse caso do `empty` puro |
| `error` | `fetchFn` rejeita ou retorna erro | Estado de erro dedicado (ícone + mensagem + botão "Tentar novamente" chamando `refetch`) — hoje tratado só via `toast.error`, a tabela em si fica com o estado anterior ou vazia, sem indicação visual própria |
| `permission denied` | Backend retorna 403 (regra de acesso do PocketBase) | Variante do estado de erro, sem botão "Tentar novamente" (retry não resolve) — hoje indistinguível de um erro genérico |
| `offline` | Falha de rede (não HTTP-erro, falha de conexão) | Variante do estado de erro com mensagem específica — hoje indistinguível de erro genérico |
| `partial` | Resultado parcial (ex.: alguns registros do `expand` falharam) | Estado raro, hoje não tratado em lugar nenhum — fica registrado como caso a especificar melhor quando aparecer um caso real de uso |
| `bulk selection` | Usuário seleciona 1+ linhas via `BulkSelectionCell` | Barra de ações em massa aparece (ex.: "3 selecionados — Excluir / Cancelar") |
| `multi filter` | Mais de um filtro ativo simultaneamente | `DataTableFilters` mostra contagem de filtros ativos + "Limpar todos"; hoje cada tela decide isoladamente como comunicar isso (algumas nem comunicam) |

```mermaid
stateDiagram-v2
 [*] --> Loading
 Loading --> Empty: data vazio, sem filtro
 Loading --> Filtered: data vazio, com filtro/busca
 Loading --> Populated: data não vazio
 Loading --> Error: fetchFn falha
 Error --> PermissionDenied: erro 403
 Error --> Offline: falha de rede
 Populated --> Refetching: trocar página/sort/filtro
 Refetching --> Populated
 Refetching --> Empty
 Refetching --> Filtered
 Populated --> BulkSelection: selecionar linha(s)
 BulkSelection --> Populated: limpar seleção
 Filtered --> Populated: limpar filtros
```

---

## 7. Escalabilidade

Projetado para operar sem mudança de API pública em quatro patamares de
volume:

| Volume | Estratégia | Requer mudança de API? |
|---|---|---|
| ~100 registros | `mode: 'client'` (como hoje, PAD/Recebimentos) — carrega tudo, pagina em memória | Não |
| ~1.000 registros | `mode: 'server'` (como hoje, Pacientes/Cuidadoras) — paginação real via PocketBase | Não |
| ~10.000 registros | `mode: 'server'` + cache de página (Fase 2D) — evita re-buscar uma página já vista ao navegar de volta | Não — cache é interno ao `DataTable`/hook, transparente ao consumidor |
| ~100.000 registros | `mode: 'server'` + virtualização de linhas (Fase 2D, `virtual` prop opcional) + lazy loading de colunas pesadas (ex.: `expand` sob demanda) | Aditivo — `virtual={true}` é uma prop nova opt-in, não uma mudança na API existente |

**Virtualização futura**: prevista como prop opcional (`virtual: boolean`
ou `virtual: { rowHeight, overscan }`), delegando a renderização de linhas
a uma lib de virtual scrolling (a definir na Fase 2D — não decidido agora,
fora de escopo desta arquitetura). Como o `DataTable` já é quem decide
como renderizar `data` internamente, trocar o mecanismo de renderização de
linha (`.map` direto vs. virtualizado) é uma mudança interna, invisível
para quem só usa `columns`/`fetchFn`.

**Server-side completo**: os módulos hoje em `mode: 'client'`
(Leads/Contratos/Propostas/PAD/Recebimentos) migram para `mode: 'server'`
sem mudar a assinatura do `DataTable` — troca-se `sourceData` por
`fetchFn`, mesma troca que já é possível hoje diretamente no
`useDataTableController` (ver `UI_TABLE_PATTERNS.md`, seção
"Escalabilidade e performance").

**Cache**: camada opcional futura entre `fetchFn` e o resultado — por
página+sort+filtro já vista, evita nova requisição ao navegar
"Anterior"/"Próxima" repetidamente. Fica encapsulada dentro do
`useDataTableController` (ou de um hook irmão), nunca exposta como
responsabilidade do consumidor do `DataTable`.

**Lazy loading**: colunas que dependem de `expand` caro (relações
aninhadas) podem ser carregadas sob demanda (ex.: só ao expandir uma
linha) — capacidade futura, prevista via `column.lazy: true` na definição
de coluna, sem afetar colunas que não a usam.

---

## 8. Integração com a infraestrutura atual (sem duplicar responsabilidade)

| Peça da Fase 1 | Quem a usa no `DataTable` | Responsabilidade preservada |
|---|---|---|
| `useDataTableController` | `DataTable` a invoca internamente com os props `module`/`mode`/`fetchFn`/`sourceData`/etc. repassados quase 1:1 | Único dono de sort/paginação/busca/filtros/persistência — `DataTable` NUNCA duplica esse estado, só o consome |
| `ClickableRow` | `DataTable` a usa internamente para renderizar cada linha de `data`, ligando `record`/`onView` a partir das props `onView` do `DataTable` | Único dono do padrão de linha clicável — `DataTable` não reimplementa `onClick`/`cursor-pointer` |
| `RowActionsCell` | `DataTable` a usa para envolver o resultado de `actions(row)` | Único dono do `stopPropagation` da coluna de ações |
| `TablePagination` | `DataTablePagination` (Fase 2A) é um wrapper fino que só repassa `page/totalPages/setPage/perPage/setPerPage/loading` vindos do controller | Único componente de paginação — `DataTable` não desenha botões de página |
| `SortIcon` | Usado internamente pelo `DataTable` ao renderizar o cabeçalho de cada coluna `sortable` | Único ícone de ordenação |
| `tableDefaults.js` | Lido indiretamente, via `useDataTableController` (o `DataTable` nunca acessa `tableDefaults` diretamente) | Única fonte de ordenação inicial |
| `PreferencesContext`/`preferencesService` | Idem — só via `useDataTableController`, nunca diretamente | Única infraestrutura de persistência |

**Regra de integração**: o `DataTable` é uma camada de composição e
apresentação, não uma nova camada de estado ou de acesso a dados. Qualquer
funcionalidade nova que pareça exigir "o `DataTable` saber sobre
PocketBase/preferências diretamente" é um sinal de que ela pertence à
Camada 1 (extensão do `useDataTableController`), não à Camada 3 — essa
distinção deve ser revisitada em cada PR de implementação futura.

---

## 9. Roadmap

```mermaid
gantt
 title Design System de Tabelas — Fase 2
 dateFormat X
 axisFormat %s

 section 2A — Componentes básicos
 DataTable (composto):a1, 0, 3
 DataTablePagination (wrapper):a2, 0, 1
 DataTableEmptyState:a3, 1, 2
 DataTableLoading:a4, 1, 2
 DataTableSkeleton:a5, 1, 2

 section 2B — Toolbar, Filtros, Busca
 DataTableToolbar:b1, 3, 2
 DataTableSearch:b2, 3, 1
 DataTableFilters:b3, 4, 2
 ColumnManager (generalizado):b4, 5, 2

 section 2C — Bulk Selection, Exportação
 BulkSelectionCell / useBulkSelection:c1, 7, 2
 ExportButton:c2, 8, 2
 QuickFilters:c3, 8, 1
 DensitySelector:c4, 9, 1

 section 2D — Virtualização, Server-side, Analytics
 Cache de página:d1, 10, 2
 Virtualização de linhas:d2, 11, 3
 Migração client→server completa:d3, 12, 3
 Analytics (tracking de uso):d4, 14, 2
```

**2A — Componentes básicos**: entrega o `DataTable` funcional cobrindo o
molde já validado nas 9 tabelas da Fase 1 (sem Toolbar/Filtros/Bulk ainda)
— suficiente para migrar as tabelas mais simples do backlog da Fase 1
(Onda A: Escalas/Lista, Modelos, Documentos Gerados, Recebimentos).

**2B — Toolbar, Filtros, Busca**: completa o molde para as tabelas que têm
filtros externos hoje resolvidos manualmente (a maioria) — inclui
generalizar `ColumnManager` a partir do que `CuidadorasTable.jsx` já faz
manualmente.

**2C — Bulk Selection, Exportação**: cobre os casos com seleção em massa
(hoje só `GestaoDocumentosPage`) e adiciona exportação/densidade/quick
filters como capacidades novas, não substituições.

**2D — Virtualização, Server-side, Analytics**: a fase de maior risco
arquitetural — inclui a migração dos módulos `client`→`server` completos
(Leads/Contratos/Propostas/PAD/Recebimentos, incluindo Kanban), que já
estava identificada como iniciativa própria na Fase 1 (ver
`UI_TABLE_PATTERNS.md`, "Estratégia para Nível 5").

---

## 10. Riscos

1. **Sobre-generalização prematura** — projetar `columns`/`render`/slots
 genéricos demais antes de ter 3-4 consumidores reais do `DataTable`
 pode produzir uma API errada, que precisa mudar de novo. Mitigação:
 entregar 2A cobrindo primeiro os módulos mais simples da Onda A da
 Fase 1 (Escalas/Lista, Recebimentos), validar a API com eles antes de
 migrar os módulos mais complexos.
2. **Regressão visual durante a transição** — enquanto só parte das
 tabelas migrar para `DataTable`, o sistema terá tabelas "montadas à
 mão" (padrão Fase 1) e tabelas "compostas" (padrão Fase 2) ao mesmo
 tempo. Mitigação: `DataTable` deve produzir exatamente a mesma
 marcação/classe que as tabelas manuais já produzem hoje (não introduzir
 um terceiro visual) — isso também resolve, de brinde, a divergência de
 hover/zebra/empty-state já identificada na auditoria da Fase 1.
3. **Migração `client`→`server` do Kanban (2D)** — já sinalizado na Fase 1
 como o item de maior risco arquitetural; pode exigir mudança na forma
 como Kanban busca/agrupa dados (por status paginado), fora do escopo
 deste documento.
4. **Ausência de cobertura de teste automatizado** — hoje só existe
; migrar 9+ tabelas para um componente novo
 sem nenhum teste de regressão de UI é um risco real de quebra
 silenciosa. Mitigação: a Fase 2A deveria vir acompanhada de ao menos um
 spec Playwright cobrindo o `DataTable` genericamente (não por módulo),
 testável uma vez e válido para todo consumidor.
5. **Escopo de `ExportButton`/`QuickFilters` (2C) colidir com soluções
 ad-hoc existentes** (ex. `ExcelExportAdiantamentos`) — mitigação:
 `ExportButton` deve ser posicionado como "exportar o que está na tela"
 (visão rápida), não substituir relatórios de exportação complexos e
 formatados já existentes.

---

## 11. Benefícios

- **Redução de código por tabela nova**: uma tabela nova no molde padrão
 passa a precisar só de `columns` + `fetchFn`/`sourceData` — não de
 montar `Table`/`ClickableRow`/`RowActionsCell`/`TablePagination`/
 Toolbar/Filtros/EmptyState/Skeleton manualmente.
- **Impossibilidade estrutural de divergência visual**: hover, zebra,
 empty state, skeleton passam a vir de um único componente — a
 divergência encontrada na auditoria da Fase 1 (hover `/40` vs `/50`, 3
 variantes de empty state) deixa de ser possível para qualquer tabela que
 adote o `DataTable`.
- **Onboarding mais rápido de novos módulos**: o "caminho de menor
 resistência" para uma tabela nova passa a ser o padrão oficial, não uma
 cópia de outra página.
- **Preparação para crescimento de volume sem retrabalho**: virtualização
 e server-side completo entram como capacidades aditivas (props novas),
 não como reescrita.
- **Base para analytics de uso de tabela** (Fase 2D) — hoje impossível de
 instrumentar de forma centralizada, porque cada tabela é montada
 manualmente.

---

## 12. Estratégia de evolução — Nível 3 → Nível 4 → Nível 5, sem breaking changes

Este Design System (Fase 2) é o mecanismo pelo qual a infraestrutura sai
de **Nível 3 — Padronizada** (veredito da auditoria de 2026-07-13, ver
`UI_TABLE_PATTERNS.md`) para **Nível 4 — Corporativa** e depois **Nível 5
— Plataforma**, sem quebrar nenhuma tabela já migrada:

**Para Nível 4 — Corporativa:**
- Fechar as Ondas A/B/C do backlog da Fase 1 (ver `UI_TABLE_PATTERNS.md`,
 "Próxima Onda de Migração") — agora usando `DataTable` (Fase 2A/2B) em
 vez de montagem manual, o que acelera essa migração em vez de competir
 com ela.
 - **Compatibilidade**: como `useDataTableController`/`ClickableRow`/
 `RowActionsCell`/`TablePagination` continuam existindo e inalterados,
 as 9 tabelas já migradas na Fase 1 **não precisam ser tocadas** para o
 sistema atingir Nível 4 — elas continuam válidas, montadas à mão, lado
 a lado com as novas tabelas montadas via `DataTable`. Migrá-las para
 `DataTable` depois é opcional/incremental, nunca obrigatório para
 "não quebrar".
- Eliminar a duplicação Usuários × Configurações/aba Usuários (já
 identificada) — usando `DataTable` para as duas, de uma vez.
- Alcançar cobertura de teste automatizado mínima (ver Risco 4).

**Para Nível 5 — Plataforma:**
- Completar a Fase 2D (virtualização, server-side completo, cache,
 analytics) — todas capacidades aditivas via props novas opcionais.
- `DataTable` se torna o caminho padrão (não só possível) para qualquer
 tabela nova do sistema — sem que isso demande deprecar ou remover a
 via manual (`useDataTableController` direto continua sendo uma opção
 legítima para casos fora do molde, como hoje `EscalaPage.jsx`).

**Garantia central de não-breaking-change**: como o `DataTable` é
estritamente uma camada de composição por cima de peças que **não mudam**
(Camada 1 da arquitetura, seção 2), qualquer evolução do Design System
(novo subcomponente, nova prop, novo modo de virtualização) é, por
construção, aditiva — nunca exige alterar a assinatura de
`useDataTableController`, `ClickableRow`, `RowActionsCell` ou
`TablePagination`, que são o contrato já validado e em produção desde a
Fase 1.

---

## Exemplos

**Tabela nova simples, no molde padrão (visão-alvo pós-Fase 2A):**

```jsx
<DataTable
 module="despesas"
 fetchFn={fetchFn}
 columns={[
 { field: 'data', label: 'Data', sortable: true },
 { field: 'categoria', label: 'Categoria', sortable: true },
 { field: 'valor', label: 'Valor', sortable: true, align: 'right', render: (r) => formatCurrency(r.valor) },
 ]}
 onView={(row) => { setViewItem(row); setViewModalOpen(true); }}
 actions={(row) => (
 <>
 <Button variant="ghost" size="icon" onClick={ => handleEdit(row)}><Pencil className="h-4 w-4" /></Button>
 <Button variant="ghost" size="icon" onClick={ => handleDelete(row)}><Trash2 className="h-4 w-4" /></Button>
 </>
)}
/>
```

**Caso fora do molde (continua usando a via manual, sem forçar `DataTable`):**

```jsx
// EscalaPage.jsx — mistura checkbox de seleção + botão inline fora da
// coluna de ações. Continua montando manualmente com
// useDataTableController + ClickableRow + RowActionsCell, como hoje.
// DataTable não é obrigatório — é uma via, não a única via.
```

---

## Boas práticas

- Prefira `DataTable` para qualquer tabela nova que se encaixe no molde
 padrão (colunas simples, uma ação de visualizar, coluna de ações).
- Use a via manual (`useDataTableController` direto) apenas quando o
 molde não encaixar (ex.: célula de seleção em massa fora do padrão de
 `BulkSelectionCell`, botão inline fora da coluna de ações) — documente
 o motivo no código, como já é convenção na Fase 1.
- Nunca duplique em `columns` uma lógica de filtro/sort que já existe no
 `fetchFn`/`filterFn` — `columns` descreve apresentação, não busca.
- Ao adicionar uma capacidade nova ao `DataTable`, pergunte primeiro: "ela
 pertence à Camada 1 (estado) ou à Camada 3 (apresentação)?" — se for
 estado, ela pertence ao `useDataTableController`, não ao `DataTable`.

## Anti-patterns

- ❌ Criar um `DataTable` "v2" ou paralelo para um módulo específico — a
 API deve ser genérica o suficiente para todos; se não for, o problema é
 a API, não o módulo.
- ❌ Passar `fetchFn` E `sourceData` ao mesmo tempo — os modos são
 mutuamente exclusivos, exatamente como hoje no `useDataTableController`.
- ❌ Reimplementar Toolbar/Filtros/EmptyState por fora do `DataTable`
 "porque é mais rápido" — isso recria a duplicação que a Fase 2 existe
 para eliminar.
- ❌ Fazer o `DataTable` (ou qualquer subcomponente da Camada 2) importar
 `pb`/service/`PreferencesContext` diretamente — quebra o desacoplamento
 validado na auditoria da Fase 1.
- ❌ Tratar `virtual`/`mode: 'server'` como obrigatórios desde o início —
 são capacidades opt-in; a maioria das tabelas do sistema (volumes
 pequenos/médios) nunca vai precisar delas.

## Checklist — antes de propor a implementação (Fase 2A)

- [ ] API do `DataTable` validada contra pelo menos 2 módulos reais do
 backlog da Fase 1 (ex.: Recebimentos e Escalas/Lista) antes de
 generalizar.
- [ ] Confirmado que `DataTable` produz a MESMA marcação/classe CSS que as
 tabelas manuais já produzem (sem introduzir um terceiro padrão
 visual).
- [ ] Confirmado que nenhum subcomponente novo importa PocketBase/service/
 `PreferencesContext` diretamente.
- [ ] Confirmado que `useDataTableController`/`ClickableRow`/
 `RowActionsCell`/`TablePagination`/`SortIcon`/`tableDefaults.js`
 permanecem inalterados (Fase 2 é aditiva, não substitutiva).
- [ ] Plano de teste automatizado (Playwright) definido antes do primeiro
 módulo migrar para `DataTable`.
