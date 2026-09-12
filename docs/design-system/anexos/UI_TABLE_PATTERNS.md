# UI Table Patterns

> Convenção oficial do Salutis Care OS para tabelas: (1) linha clicável
> ("clicar na linha abre Visualizar") e (2) estado de tabela — ordenação,
> paginação, busca, filtros e persistência por usuário. Toda tabela nova
> do sistema deve seguir este documento.
>
> Componentes/hooks de referência:
> `apps/web/src/components/ui/clickable-row.jsx` (linha clicável),
> `apps/web/src/hooks/useDataTableController.js` (estado de tabela),
> `apps/web/src/lib/tableDefaults.js` (ordenação inicial por módulo).
>
> Implementações de referência: `apps/web/src/components/PacientesTable.jsx`,
> `apps/web/src/components/CuidadorasTable.jsx` (modo `server`),
> `apps/web/src/pages/ContratosPage.jsx` (modo `client`, com Kanban).

---

## Objetivo

Antes desta convenção, cada tabela do sistema implementava manualmente o
padrão "clicar na linha abre a visualização do registro":

```jsx
<TableRow onClick={() => handleView(row)} className="... cursor-pointer">
...
 <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
...botões de ação...
 </TableCell>
</TableRow>
```

Esse código era copiado e colado em cada módulo (Pacientes, Cuidadoras,
Leads, Contratos, Propostas, Adiantamentos, Despesas, Plano Assistencial,
Escala, Documentos), o que gerava problemas reais e recorrentes:

- **Duplicação de código** — a mesma lógica de clique/stopPropagation
 reescrita em 10+ arquivos, sem uma fonte única de verdade.
- **Inconsistência de UX** — pequenas variações entre módulos (uma tabela
 com `cursor-pointer`, outra sem; uma com hover, outra sem) porque cada
 desenvolvedor reimplementava do zero.
- **`stopPropagation` esquecido** — o erro mais comum: ao esquecer o
 `stopPropagation` na célula de ações, clicar em "Excluir" ou "Editar"
 também disparava a abertura do modal de Visualizar por baixo, causando
 bugs sutis e difíceis de reproduzir em revisão de código.
- **Diferenças entre módulos** — sem um contrato explícito, era fácil um
 módulo novo divergir do comportamento já validado nos módulos antigos
 (ex.: não isolar corretamente um botão inline, ou aplicar o clique em
 uma célula errada).

`ClickableRow` e `RowActionsCell` existem para eliminar essa duplicação e
tornar o padrão impossível de implementar errado.

---

## Componentes oficiais

### `ClickableRow`

**Responsabilidade**

Envolve uma linha de tabela (`<tr>`) que, ao ser clicada em qualquer ponto
fora da coluna de ações, aciona a visualização do registro correspondente.
Compõe o `TableRow` já existente em `components/ui/table.jsx` — não o
substitui — herdando toda a estilização base (hover, borda,
`data-state=selected`, etc.) de um único lugar.

**API pública**

```jsx
import { ClickableRow, RowActionsCell } from '@/components/ui/clickable-row';
```

| Prop | Tipo | Obrigatória | Descrição |
|---|---|---|---|
| `record` | `any` | Sim (quando `onView` é usado) | O registro da linha, repassado como argumento para `onView`. |
| `onView` | `(record) => void` | Não | Callback disparado ao clicar na linha. Se omitido, a linha não fica clicável (sem `cursor-pointer`, sem `onClick`). |
| `onClick` | `() => void` | Não | Sobrescreve o `onClick` padrão derivado de `onView`. Uso raro — preferir `onView`. |
| `className` | `string` | Não | Classes adicionais (hover, zebra, cor condicional). Mescladas via `cn()` — nunca sobrescreve o `cursor-pointer` automático. |
| `...props` | — | Não | Qualquer prop nativa de `<tr>` (`role`, `tabIndex`, `onKeyDown`, `aria-*`, `data-state`, `key`) passa direto para o elemento. |

**Exemplo de uso**

```jsx
data.map((row) => (
 <ClickableRow
 key={row.id}
 record={row}
 onView={handleView}
 className="hover:bg-muted/40 transition-colors"
 >
 <TableCell>{row.nome}</TableCell>
 <TableCell>{row.status}</TableCell>
 <RowActionsCell>
 <Button onClick={() => handleEdit(row)}>Editar</Button>
 </RowActionsCell>
 </ClickableRow>
))
```

**Quando utilizar**

- Qualquer tabela de listagem que tenha uma tela de "Visualizar" (modal
 read-only ou modal dedicado) associada ao registro da linha.
- Sempre que a interação esperada for "clicar em qualquer lugar da linha
 abre os detalhes".

**Quando NÃO utilizar**

- Tabelas sem nenhum conceito de "Visualizar" (linhas puramente
 informativas, sem ação de abrir detalhe).
- Dentro de Kanban/cards (`<div>`) — `ClickableRow` é específico para
 `<tr>`. Cards continuam usando `onClick` direto no `<div>` do card.
- Quando a linha inteira precisa ficar não-clicável temporariamente (ex.:
 registro bloqueado) — nesse caso, simplesmente não passe `onView`.

---

### `RowActionsCell`

**Responsabilidade**

Célula de tabela (`<td>`) que agrupa os botões de ação (Editar, Excluir,
etc.) e isola cliques nela de disparar o `onView` da `ClickableRow` pai.

**API**

| Prop | Tipo | Obrigatória | Descrição |
|---|---|---|---|
| `className` | `string` | Não | Classes adicionais. `text-right` já vem por padrão; não precisa repetir. |
| `onClick` | `(e) => void` | Não | Executado **depois** do `stopPropagation()` interno — use se a própria célula (não um botão dentro dela) precisar de uma ação extra. |
| `...props` | — | Não | Qualquer prop nativa de `<td>`. |

**Comportamento interno / como funciona o `stopPropagation`**

```jsx
<TableCell
 onClick={(e) => {
 e.stopPropagation(); // impede que o clique "suba" até a ClickableRow
 onClick?.(e); // só então executa um onClick extra, se houver
 }}
 className={cn('text-right', className)}
 {...props}
/>
```

O `stopPropagation()` acontece **sempre**, automaticamente, antes de
qualquer lógica adicional. Isso significa que nenhum botão dentro de
`RowActionsCell` precisa se preocupar em parar a propagação — o
isolamento já está garantido pela célula que os envolve.

**Exemplo**

```jsx
<RowActionsCell>
 <div className="flex justify-end gap-2">
 <Button variant="ghost" size="icon" onClick={() => handleEdit(row)}>
 <Pencil className="h-4 w-4" />
 </Button>
 <Button variant="ghost" size="icon" onClick={() => handleDelete(row)}>
 <Trash2 className="h-4 w-4" />
 </Button>
 </div>
</RowActionsCell>
```

---

## Fluxo padrão

```
Usuário
 │
 ▼
Clique em qualquer ponto da linha (fora da coluna de ações)
 │
 ▼
ClickableRow.onClick → onView(record)
 │
 ▼
Abre modal/tela de Visualizar (somente leitura)

Usuário
 │
 ▼
Clique em um botão dentro da coluna de ações
 │
 ▼
RowActionsCell.onClick → e.stopPropagation()
 │
 ▼
Evento NÃO chega até ClickableRow
 │
 ▼
Executa somente a ação do botão (Editar / Excluir / etc.)
 │
 ▼
Visualizar NÃO é aberto
```

```mermaid
flowchart TD
 A[Usuário clica na linha] --> B{Onde foi o clique?}
 B -->|Fora da coluna de ações| C[ClickableRow aciona onView]
 C --> D[Abre modal Visualizar]
 B -->|Dentro da RowActionsCell| E[stopPropagation impede a subida do evento]
 E --> F[Executa apenas a ação do botão clicado]
 F --> G[Visualizar NÃO é aberto]
```

---

## Regras obrigatórias

- Toda tabela nova **deve** utilizar `ClickableRow` para a linha de dados
 (quando existir tela de Visualizar associada).
- Toda coluna de ações **deve** utilizar `RowActionsCell`.
- É **proibido** implementar `<TableRow onClick={...}>` manualmente para
 reproduzir o padrão de visualização por clique — use `ClickableRow`.
- É **proibido** implementar `onClick={(e) => e.stopPropagation()}`
 manualmente na coluna de ações — use `RowActionsCell`, que já faz isso.

---

## Exceções permitidas

- **Checkbox de seleção** — uma célula de checkbox de seleção em massa
 (bulk-select) não é a coluna de ações e não usa `RowActionsCell`. Ela
 continua sendo uma `TableCell` comum com seu próprio
 `onClick={(e) => e.stopPropagation()}`, exatamente como em
 `EscalaPage.jsx`. Isso é esperado: `RowActionsCell` documenta e resolve
 o caso da coluna de ações, não qualquer célula que precise de
 `stopPropagation`.
- **Botões inline dentro de outras células** (ex.: o botão "substituir
 turno" dentro da célula de profissional em `EscalaPage.jsx`) — também
 legítimos fora de `RowActionsCell`, desde que façam seu próprio
 `stopPropagation()` explicitamente, já que não estão dentro da coluna
 de ações.
- **Cards Kanban** — usam `<div onClick={...}>`, não `<tr>`. `ClickableRow`
 é específico para linhas de tabela; cards Kanban continuam com o padrão
 de clique direto no card.
- **Tabelas sem modal de Visualização** — se o módulo não tiver conceito
 de "visualizar registro" (ex.: tabelas de log, tabelas puramente
 informativas), não há necessidade de `ClickableRow` — a tabela pode usar
 `TableRow`/`TableCell` normalmente, sem clique de linha.

---

# Estado da Tabela — `useDataTableController`

> Sprint "Infraestrutura Única de Tabelas" (2026-07-12). Resolve o problema
> de ordenação/paginação/busca/filtros implementados de forma diferente —
> e às vezes perdidos ao trocar de página — em cada tela do sistema.

## Objetivo

Antes desta convenção, cada tabela paginada implementava manualmente seu
próprio `sortField`/`sortDir`/`page`/`perPage`/`handleSort`, com variações
reais entre módulos:

- Duas convenções de estado de ordenação coexistindo: string única no
 formato do PocketBase (`sortField = '-campo'`) em algumas telas, par de
 variáveis (`sortField`/`sortDir`) em outras — exigindo normalização manual
 (`sortField.replace(/^-/, '')`) copiada em cada arquivo.
- `handleSort` (ciclo ASC/DESC) reimplementado à mão, com pequenas
 variações, em cada tela.
- Duas implementações diferentes do ícone de ordenação (`SortIcon`) com
 contratos de prop incompatíveis.
- Ordenação inicial hardcoded, sem padrão, dentro de cada página.
- Telas com dois mecanismos de ordenação simultâneos e não sincronizados
 (ex.: um dropdown "Ordenar por" e o clique de coluna, ao mesmo tempo).
- Nenhuma tela persistia a preferência de ordenação/paginação do usuário,
 apesar de já existir uma infraestrutura de preferências pronta para isso.
- Em algumas telas sem paginação real, ordenar e depois trocar de "página"
 simplesmente não existia como conceito — o array inteiro era carregado e
 ordenado em memória sempre.

`useDataTableController` centraliza tudo isso em um único hook, com uma
única API, usada por todas as tabelas do sistema.

## Arquitetura

```
React (página) → useDataTableController → PreferencesContext → user_preferences (PocketBase)
 │
 ├── modo `server` → fetchFn({page,perPage,sort,search,filters}) → service.listarPaginado → pbClient.paginado → PocketBase getList
 │
 └── modo `client` → sourceData (array já carregado pela página) → ordena/pagina em memória
```

Nenhuma infraestrutura nova de persistência foi criada — o hook reaproveita
o `PreferencesContext`/`configurationEngine` já existentes no projeto
(o mesmo usado hoje para tema, sidebar, colunas visíveis etc.), sob o
caminho `preferences.modules.<module>.tabela`.

### Dois modos

**`server`** (default) — para tabelas com paginação real no backend. O
hook chama `fetchFn({page, perPage, sort, search, filters})` a cada
mudança de estado; a página só monta o filtro PocketBase a partir de
`search`/`filters` (normalmente um wrapper fino sobre `service.listarPaginado`).
Usado por: Pacientes, Cuidadoras, Despesas, Adiantamentos, Documentos
(DMS), Modelos e Documentos Gerados (GestaoDocumentosPage).

**`client`** — para telas onde a Lista (tabela) precisa compartilhar
exatamente a mesma fonte de dados em memória que outra visão (ex.: um
Kanban). O hook NUNCA busca dados sozinho nesse modo: recebe `sourceData`
(o array que a página já carregou/filtrou) e faz busca/ordenação/paginação
em memória sobre ele, sem criar uma segunda fonte de verdade. Usado por:
Leads, Contratos, Propostas (Lista e Kanban compartilham o mesmo array —
regra já documentada nessas páginas como "Melhoria obrigatória #1"),
Plano Assistencial (PAD) e Recebimentos (Financeiro) — estas duas últimas
sem Kanban, mas migradas em modo `client` porque já carregavam o dataset
inteiro de uma vez; ganharam paginação real que não existia antes.

> Migração completa para `server` (Lista + Kanban juntos) nesses módulos
> fica registrada como evolução futura — fora do escopo desta sprint.

## Fluxo de dados (sempre nesta ordem)

```
dados → pesquisa → filtros → ordenação → paginação
```

Nunca o contrário. No modo `server`, isso é garantido porque `sort`,
`search` e `filters` são sempre resolvidos e enviados ao backend ANTES de
`page`/`perPage` serem aplicados na mesma query — o backend nunca pagina
sem saber o sort/filtro corrente. No modo `client`, o hook aplica os
passos nessa ordem explicitamente em memória (filtra → ordena → faz o
`slice` da página).

```mermaid
flowchart LR
 A[dados] --> B[pesquisa]
 B --> C[filtros]
 C --> D[ordenação]
 D --> E[paginação]
 E --> F[página renderizada]
```

## API

```jsx
import { useDataTableController } from '@/hooks/useDataTableController';

const {
 data, loading, totalPages, totalItems,
 page, setPage, perPage, setPerPage,
 sortField, sortDir, handleSort,
 search, setSearch,
 filters, setFilters,
 refetch, resetTableState,
} = useDataTableController({
 module: 'pacientes', // namespace — ver lib/tableDefaults.js
 mode: 'server', // ou 'client' — default 'server'
 fetchFn, // modo server
 sourceData, sourceLoading, // modo client
 getSortValue, filterFn, // modo client (opcionais)
 onRefetch, // modo client
 initialFilters, initialPerPage, searchDebounceMs, deps,
});
```

`sortField`/`sortDir`/`handleSort` têm exatamente a mesma assinatura que
`SortIcon` (`@/components/ui/sort-icon`) já esperava — nenhuma tela precisa
mudar como usa `<TableHead onClick={() => handleSort('campo')}>Nome <SortIcon field="campo" sortField={sortField} sortDir={sortDir} /></TableHead>`,
só troca de onde vêm essas três variáveis.

## Comportamento de ordenação (ciclo padrão)

```
Clique em "Nome" (campo novo) → ASC
Clique em "Nome" de novo → DESC
Clique em "Nome" de novo → ASC
Clique em outra coluna → ASC (reinicia o ciclo no novo campo)
```

Idêntico em todas as tabelas, nos dois modos — a lógica vive uma única vez
dentro do hook (`handleSort`), nunca reimplementada por página.

## Ordenação inicial por módulo — `lib/tableDefaults.js`

```js
export const TABLE_DEFAULTS = {
 pacientes: { field: 'nome', dir: 'asc' },
 contratos: { field: 'numero', dir: 'asc' },
 escalas: { field: 'data', dir: 'desc' },
 //...
};
```

Nunca hardcode o sort inicial dentro de uma página — sempre registre aqui.
O hook lê este arquivo para decidir o sort antes de qualquer preferência
salva pelo usuário ser carregada; a preferência do usuário, quando existir,
sempre prevalece sobre este default.

## Persistência

Reaproveita a infraestrutura de preferências já existente
(`PreferencesContext` → `configurationEngine` → `user_preferences` no
PocketBase, resolvida por usuário). O hook salva, sob
`preferences.modules.<module>.tabela`:

```json
{ "sortField": "nome", "sortDir": "asc", "perPage": 20, "search": "maria", "filters": {} }
```

- A gravação é assíncrona e debounced pelo próprio valor de busca — não
 grava a cada tecla digitada.
- A hidratação (leitura da preferência salva) acontece uma única vez, ao
 carregar as preferências do usuário; depois disso, o estado da tabela é
 só do usuário na sessão atual (nunca sobrescrito por um reload de
 preferências em segundo plano).
- Colunas ocultas de uma tabela (quando o módulo tiver esse recurso, como
 `CuidadorasTable`) continuam usando o mesmo mecanismo de preferências,
 só que sob outra chave (`modules.cuidadoras.columns`) — orthogonal ao
 `useDataTableController`, sem duplicação.
- Ao voltar ao sistema, a tabela abre exatamente como o usuário deixou
 (campo ordenado, direção, itens por página, busca e filtros).

## Matriz de Cobertura

> Auditoria de 2026-07-13. Cobre toda tabela de listagem de registros
> encontrada no sistema — não inclui sub-tabelas de modal (ex.: itens de
> proposta), grids de preview de importação, nem tabelas de relatório
> fixo/exportação (essas não são "listagens paginadas de um módulo").

| Módulo | `useDataTableController` | `ClickableRow` | `RowActionsCell` | `TablePagination` | Persistência | Situação |
|---|---|---|---|---|---|---|
| Pacientes | ✅ | ✅ | ✅ | ✅ | ✅ | Padrão completo |
| Cuidadoras (Profissionais) | ✅ | ✅ | ✅ | ✅ | ✅ | Padrão completo |
| Leads | ✅ (modo client) | ✅ | ✅ | ✅ | ✅ | Padrão completo — Kanban preserva fonte única |
| Contratos | ✅ (modo client) | ✅ | ✅ | ✅ | ✅ | Padrão completo — Kanban preserva fonte única |
| Propostas | ✅ (modo client) | ✅ | ✅ | ✅ | ✅ | Padrão completo — Kanban preserva fonte única |
| Despesas | ✅ | ✅ | ✅ | ✅ | ✅ | Padrão completo |
| Adiantamentos | ✅ | ✅ | ✅ | ✅ | ✅ | Padrão completo |
| Documentos (DMS/cuidadoras) | ✅ | ✅ | ✅ | ✅ | ✅ | Padrão completo |
| Plano Assistencial (PAD) | ✅ (modo client) | ✅ | ✅ | ✅ | ✅ | Padrão completo |
| **Modelos** (GestaoDocumentosPage, aba Templates) | ✅ | ❌ (`<tr>` nativo) | ❌ (`DropdownMenu` próprio) | ✅ | ✅ | **Parcialmente migrado** |
| **Documentos Gerados** (GestaoDocumentosPage, aba 2) | ✅ | ❌ (`<tr>` nativo) | ❌ | ✅ | ✅ | **Parcialmente migrado** |
| **Financeiro — Recebimentos** | ✅ (modo client) | ❌ (`<tr>` nativo, sem clique de linha) | ❌ | ✅ | ✅ | **Parcialmente migrado** |
| **Escalas** (aba Lista, dentro de `EscalaPage.jsx`) | ❌ (sort/page em `useState` próprio) | ✅ | ✅ | ❌ (pagina­ção artesanal duplicando `TablePagination`) | ❌ | **Parcialmente migrado** — único caso com ClickableRow mas sem o hook |
| Escalas (aba calendário mensal) | — | — | — | — | — | Fora do escopo por natureza (grade de datas, não listagem) |
| Financeiro — Pagamentos | ❌ | ❌ | ❌ | ❌ | ❌ | Fora do escopo — legado |
| Competências | ❌ | ❌ | ❌ | ❌ | ❌ | Fora do escopo — legado |
| Conferência de Competência | — | — | — | — | — | Não é listagem CRUD (visão de análise de uma competência) |
| Alertas | ❌ (`handleSort` próprio) | ❌ | ❌ | ✅ | ❌ | Fora do escopo — híbrido (só a paginação é oficial) |
| Pendências | ❌ | ❌ (reimplementação manual do padrão) | ❌ (reimplementação manual) | ❌ (artesanal) | ❌ | Fora do escopo — legado, maior divergência |
| Usuários | ❌ | ❌ | ❌ | ❌ (lista completa) | ❌ | Fora do escopo — legado |
| Configurações — aba Usuários | ❌ | ❌ | ❌ | ❌ | ❌ | Fora do escopo — **duplica** a tabela de Usuários acima |
| Configurações — Perfis de Acesso | ❌ | ❌ | ❌ | ❌ | ❌ | Fora do escopo — legado |
| Configurações — Log de Auditoria | ❌ | ❌ | ❌ | ❌ (artesanal) | ❌ | Fora do escopo — legado |
| Histórico (timeline + plantões) | ❌ | ❌ | ❌ | ❌ (relatório completo) | ❌ | Fora do escopo — relatório, não CRUD |
| Agenda de Eventos | ❌ (`handleSort` próprio) | ❌ | ❌ | ❌ | ❌ | Fora do escopo — legado |
| Eventos Assistenciais | ❌ (`handleSort` próprio) | ❌ | ❌ | ❌ | ❌ | Fora do escopo — legado |
| Fluxo de Caixa | — | — | — | — | — | Não é listagem CRUD (relatório fixo de 12 meses) |
| `ProfissionalView` (componente) | ❌ (`handleSort` próprio) | ❌ | ❌ | ❌ | ❌ | Fora do escopo — legado |
| `CoberturaView` (componente) | ❌ | ❌ | ❌ | ❌ | ❌ | Fora do escopo — legado |

**Legenda de Situação:**
- **Padrão completo** — usa toda a infraestrutura oficial (hook + ClickableRow + RowActionsCell + TablePagination + persistência).
- **Parcialmente migrado** — usa parte da infraestrutura (geralmente o hook e/ou a paginação), mas não os componentes de linha clicável, ou vice-versa. Precisa de uma segunda passada, não de migração do zero.
- **Fora do escopo** — não usa nenhuma peça da infraestrutura nova; migração completa fica para a Próxima Onda.

---

## Escalabilidade e performance

- Modo `server`: a paginação/ordenação acontece na query PocketBase
 (`getList`) — o comportamento é o mesmo para 100 ou 100.000 registros,
 porque o frontend nunca carrega mais que uma página por vez.
- Modo `client`: adequado para os módulos onde o dataset já é carregado
 inteiro por outro motivo (compartilhar com Kanban, ou datasets menores
 como PAD/Recebimentos). Para volumes muito grandes, a migração natural é
 trocar `mode: 'client'` por `mode: 'server'` nesses módulos — a API
 pública do hook (o que a página usa para renderizar) não muda,
 só a fonte dos dados.

## Boas práticas

- Nunca escreva `sortField`/`sortDir`/`page`/`perPage` como `useState` numa
 página nova — sempre via `useDataTableController`.
- Filtros que vivem fora da tabela (ex.: props vindas de um
 `PageLayout`/slot de filtros) continuam sendo estado da página — o
 controller não precisa "possuir" todo filtro que existe, só orquestrar
 sort/paginação/persistência em cima do resultado. Nesse caso, resete a
 página para 1 com um `useEffect` explícito ao mudar esses filtros
 externos (ver `PacientesTable.jsx`/`DespesasPage.jsx` como referência).
- Em modo `client`, nunca busque dados dentro do `useDataTableController`
 — ele só ordena/pagina o que a página já tem. Se duas visões (Kanban +
 Lista) compartilham dados, ambas devem apontar para o MESMO array.
- Registre sempre o módulo em `lib/tableDefaults.js`, mesmo que o default
 pareça óbvio — evita um sort inicial contra um campo que não existe na
 coleção.

## Exemplo — modo `server`

```jsx
const fetchFn = useCallback(async ({ page, perPage, sort, search, filters }) => {
 const filtro = search ? `nome ~ "${search}"`: '';
 return await pacientesSvc.listarPaginado(page, perPage, { filter: filtro, sort });
}, [search]); // ou os filtros locais relevantes

const { data, loading, page, setPage, perPage, setPerPage, totalPages,
 sortField, sortDir, handleSort } = useDataTableController({
 module: 'pacientes',
 fetchFn,
});
```

## Exemplo — modo `client` (Kanban + Lista)

```jsx
const leadsFiltrados = useMemo(() => { /* filtra `leads` por busca/status/etc. */ }, [leads, busca, status]);

// Kanban consome leadsFiltrados diretamente — sem paginação.
// Lista consome a saída paginada do controller, construída sobre o MESMO array:
const { data: leadsPaginados, page, setPage, perPage, setPerPage, totalPages,
 sortField, sortDir, handleSort } = useDataTableController({
 module: 'leads',
 mode: 'client',
 sourceData: leadsFiltrados,
 sourceLoading: loading,
 getSortValue: (item, field) => field === 'nome' ? item.nome: item[field],
 onRefetch: load,
});
```

## Checklist — Estado da Tabela

Antes de abrir um Pull Request, verificar:

- [ ] Usa `useDataTableController` — nenhum `useState` manual de sort/página/perPage.
- [ ] Módulo registrado em `lib/tableDefaults.js` com um campo que existe de fato na coleção.
- [ ] Clicar em uma coluna ordena ASC → DESC → ASC.
- [ ] Trocar de página mantém a ordenação, a busca e os filtros ativos.
- [ ] Pesquisar não reseta a ordenação para o padrão.
- [ ] Mudar filtro ou busca volta para a página 1 (via efeito explícito, se o filtro for externo ao controller).
- [ ] Mudar itens por página funciona e persiste.
- [ ] Ao recarregar a página/voltar depois, a tabela abre como o usuário deixou (preferência persistida).
- [ ] Se houver outra visão (Kanban) compartilhando os dados, ela continua usando a MESMA fonte, sem paginação.
- [ ] Nenhuma ordenação/paginação/busca duplicada foi reimplementada manualmente.

---

## Acessibilidade

`ClickableRow` repassa qualquer prop nativa de `<tr>` via `...props`, sem
exigir alteração no componente para ganhar suporte a teclado/ARIA no
futuro:

```jsx
<ClickableRow
 record={row}
 onView={handleView}
 role="button"
 tabIndex={0}
 aria-label={`Visualizar ${row.nome}`}
 onKeyDown={(e) => {
 if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleView(row); }
 }}
...
</ClickableRow>
```

- `role="button"` — comunica a leitores de tela que a linha é interativa.
- `tabIndex={0}` — inclui a linha na ordem de tabulação por teclado.
- `aria-label` — descreve a ação do clique de forma específica ao registro.
- `onKeyDown` — necessário para ativar via teclado (Enter/Espaço), já que
 `<tr>` não dispara `onClick` nativamente com o teclado.
- `data-state="selected"` — pode ser usado para refletir seleção de linha
 (o `TableRow` base já estiliza esse atributo via
 `data-[state=selected]:bg-muted`).

Nenhum desses atributos está habilitado por padrão hoje — a adoção é
opcional, módulo a módulo, sem exigir mudança no componente.

---

## Analytics

Como `ClickableRow` centraliza o `onClick` da linha em um único ponto, é
possível instrumentar tracking (ex.: evento de analytics "linha
visualizada") de duas formas, sem alterar nenhuma página que já usa o
componente:

1. **Envolver o `onView` no próprio componente** — adicionar, dentro de
 `clickable-row.jsx`, uma chamada de tracking antes de invocar `onView`
 (ex.: `trackEvent('row_view', { record })`), afetando todas as tabelas
 de uma vez.
2. **Prop dedicada futura** (ex.: `onTrackView`) — se for necessário um
 evento diferente por módulo, adicionar uma prop opcional que o
 componente dispara internamente, mantendo a API atual intacta para
 quem não precisar dela.

Em ambos os casos, a mudança fica isolada em `clickable-row.jsx` — nenhuma
das 10+ tabelas que já adotam o padrão precisa ser tocada.

---

## Exemplos

**Correto**

```jsx
<ClickableRow key={row.id} record={row} onView={handleView} className="hover:bg-muted/40">
 <TableCell>{row.nome}</TableCell>
 <RowActionsCell>
 <Button onClick={() => handleEdit(row)}>Editar</Button>
 </RowActionsCell>
</ClickableRow>
```

**Incorreto** — reimplementa manualmente o que `ClickableRow`/`RowActionsCell`
já resolvem:

```jsx
{/* ❌ Não faça isso — use ClickableRow */}
<TableRow onClick={() => handleView(row)} className="cursor-pointer hover:bg-muted/40">
 <TableCell>{row.nome}</TableCell>
 {/* ❌ Não faça isso — use RowActionsCell */}
 <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
 <Button onClick={() => handleEdit(row)}>Editar</Button>
 </TableCell>
</TableRow>
```

---

## FAQ

**Posso usar `TableRow` direto?**
Sim, para linhas que não representam um registro clicável (cabeçalho,
skeleton de carregamento, estado vazio "Nenhum registro encontrado"). Para
a linha de dados com visualização, use `ClickableRow`.

**Quando usar `RowActionsCell`?**
Sempre que a célula concentrar os botões de ação da linha (Editar,
Excluir, e afins) dentro de uma `ClickableRow`. Não use para células de
checkbox de seleção nem para botões inline dentro de outras colunas —
esses casos fazem seu próprio `stopPropagation` (ver "Exceções
permitidas").

**Quando NÃO usar `ClickableRow`?**
Quando a tabela não tiver uma tela de Visualizar associada ao registro,
ou quando a linha representa algo que não deve ser clicável (ex.: linha
de totalizador/resumo).

**Como criar uma tabela nova?** Ver "Como criar uma nova tabela" (checklist completo) mais abaixo.

---

## Como criar uma nova tabela

Checklist obrigatório, nesta ordem, para qualquer tabela nova do sistema:

1. **Cadastre o módulo em `lib/tableDefaults.js`** — escolha um `field`/`dir`
 que exista de verdade na coleção (nunca copie um default de outro
 módulo sem conferir o schema).
2. **Use `useDataTableController`** — escolha `mode: 'server'` se a tela vai
 paginar via backend, ou `mode: 'client'` se precisar compartilhar dados
 em memória com outra visão (ex.: Kanban).
3. **Use `TablePagination`** (`@/components/ui/TablePagination`) para o
 rodapé de paginação — nunca escreva botões "Anterior"/"Próxima" à mão.
4. **Use `ClickableRow`** (`@/components/ui/clickable-row`) para a linha de
 dados, se o módulo tiver uma tela de Visualizar.
5. **Use `RowActionsCell`** para a coluna de ações — nunca escreva
 `onClick={(e) => e.stopPropagation()}` manualmente numa célula de ações.
6. **Persista preferências automaticamente** — isso já acontece sozinho ao
 usar o hook; não crie um mecanismo de salvamento próprio.
7. **Nunca crie `handleSort`** — sempre desestruture `handleSort` do hook.
8. **Nunca crie paginação manual** — nem `Math.ceil(total/perPage)` solto
 na página, nem botões de navegação de página fora de `TablePagination`.
9. **Nunca use `localStorage`/`sessionStorage`** para estado de tabela — a
 persistência é sempre via `PreferencesContext`.
10. **Nunca crie um `SortIcon` novo** — importe sempre de
 `@/components/ui/sort-icon`.

---

## Checklist

Antes de abrir um Pull Request, verificar:

- [ ] Usa `ClickableRow` para a linha de dados.
- [ ] Usa `RowActionsCell` para a coluna de ações.
- [ ] Usa `useDataTableController` (nenhum `useState` manual de sort/página/perPage).
- [ ] Módulo cadastrado em `lib/tableDefaults.js` com campo real da coleção.
- [ ] Usa `TablePagination` — nenhuma paginação artesanal.
- [ ] Não existe `stopPropagation` manual reimplementando a coluna de ações.
- [ ] Clicar em qualquer ponto da linha (fora das ações) abre Visualizar.
- [ ] Clicar em um botão de ação executa **somente** a ação, sem abrir Visualizar.
- [ ] Ordenação permanece ativa ao trocar de página, buscar ou filtrar.
- [ ] Se houver outra visão (Kanban) compartilhando os dados, ela continua usando a MESMA fonte.
- [ ] Navegação/ativação por teclado continua funcionando (quando aplicável ao módulo).
- [ ] Atributos de acessibilidade (quando adotados) foram preservados (`role`, `aria-label`, etc.).

---

## Fluxo Arquitetural

```mermaid
flowchart TD
 A[PocketBase] --> B[Service<br/>ex: pacientesService.listarPaginado]
 B --> C[Hook do módulo / fetchFn da página]
 C --> D[useDataTableController]
 D --> E[Tabela — Table/TableHeader/TableBody]
 E --> F[ClickableRow]
 F --> G[RowActionsCell]
```

- **PocketBase** — fonte de dados real (modo `server`) ou dataset já
 carregado (modo `client`, onde este passo já aconteceu antes, via
 `listar()`/hook de domínio).
- **Service** — camada de acesso a dados (`*Service.js`), única parte da
 cadeia que sabe o nome da coleção e monta filtros PocketBase.
- **Hook do módulo / `fetchFn`** — ponte fina entre o service e o
 controller; conhece regras de negócio de filtro (ex.: como montar
 `filter` a partir de `search`/`statusFilter`), mas nada de sort/paginação.
- **`useDataTableController`** — não conhece nada do que vem antes dele
 (nem PocketBase, nem service, nem hook de domínio) — só orquestra
 sort/paginação/busca/filtros/persistência sobre o que recebe.
- **Tabela / `ClickableRow` / `RowActionsCell`** — camada de apresentação,
 também desacoplada de dados — só recebe `data` já pronto do controller.

## Fluxo das Preferências

```mermaid
flowchart TD
 A[Tabela] --> B[useDataTableController]
 B --> C[PreferencesContext]
 C --> D[preferencesService]
 D --> E[user_preferences — PocketBase]
```

- **Tabela** dispara mudanças de estado (clique numa coluna, troca de
 página, digitação na busca).
- **`useDataTableController`** chama `updatePreference('modules.<módulo>.tabela', {...})`.
- **`PreferencesContext`** aplica a atualização otimista na UI e persiste
 em segundo plano.
- **`preferencesService`** é a única camada que fala PocketBase para
 preferências — lê/grava a coleção `user_preferences`.
- **`user_preferences`** é a única fonte de verdade — não existe
 `localStorage`/`sessionStorage` nem qualquer outro armazenamento paralelo
 para estado de tabela.

---

## Convenções

- **Nomes**: o `module` passado ao hook é sempre `snake_case`, no
 singular-ou-plural que já nomeia a coleção/módulo no resto do sistema
 (ex.: `pacientes`, `plano_assistencial`) — nunca abrevie nem invente uma
 sigla nova.
- **Responsabilidades**: `useDataTableController` só orquestra estado —
 nunca deve ganhar conhecimento de negócio (nomes de campo específicos,
 regras de filtro). Isso fica sempre na página, via `fetchFn`/`filterFn`/`getSortValue`.
 `ClickableRow`/`RowActionsCell` só cuidam de isolamento de clique —
 nunca devem ganhar lógica de dados.
- **Quando usar modo `server`**: sempre que não houver outra visão
 (Kanban, calendário) compartilhando os mesmos dados em memória.
- **Quando usar modo `client`**: apenas quando uma regra documentada
 exigir fonte única entre duas visões (ex.: Kanban + Lista). Não é o modo
 default — é a exceção justificada.
- **Quando NÃO usar a infraestrutura**: tabelas que não são listagens
 pagináveis de registros (relatórios fixos, sub-tabelas de modal, grids
 de preview de importação, dashboards) não precisam adotar
 `useDataTableController`/`ClickableRow` — forçar o padrão nesses casos
 seria over-engineering.

---

## Próxima Onda de Migração

Módulos que ainda usam arquitetura antiga (sort/paginação/clique de linha
reimplementados manualmente), em ordem de prioridade:

1. **Pendências** (`PendenciasPage.jsx`) — maior divergência: reimplementa
 manualmente o próprio padrão `ClickableRow`/`RowActionsCell`
 (`PendenciaRow`, `<tr onClick>` + `<td onClick={stopPropagation}>`) e
 tem paginação artesanal. Prioridade alta — é o caso mais próximo de um
 bug latente (qualquer divergência futura do padrão oficial não seria
 refletida aqui).
2. **Configurações — aba Usuários** vs. **`UsuariosPage.jsx`** — duas
 tabelas quase idênticas em arquivos diferentes, nenhuma migrada.
 Prioridade alta — duplicação real de código, não só de padrão.
3. **Escalas — aba Lista** (dentro de `EscalaPage.jsx`) — já usa
 `ClickableRow`/`RowActionsCell`, falta só adotar
 `useDataTableController`/`TablePagination` (hoje duplica a lógica de
 paginação de `TablePagination.jsx` manualmente). Prioridade alta — é a
 migração mais barata da lista (metade do trabalho já está feito).
4. **Modelos e Documentos Gerados** (`GestaoDocumentosPage.jsx`) — já usam
 o hook e `TablePagination`, faltam `ClickableRow`/`RowActionsCell`
 (hoje `<tr>` nativo com `DropdownMenu` de ações). Prioridade
 média — infraestrutura de dados já pronta, falta só a camada visual.
5. **Financeiro — Recebimentos** — mesma situação do item 4 (hook e
 paginação prontos, falta `ClickableRow`/`RowActionsCell`). Prioridade
 média.
6. **Financeiro — Pagamentos** — espelho quase idêntico de Recebimentos
 (mesmos filtros de mês/status/cuidadora) mas nenhuma peça da
 infraestrutura nova. Prioridade média — migração deve seguir o mesmo
 desenho já usado no módulo irmão.
7. **Alertas** — já usa `TablePagination`, mas mantém `handleSort` e
 `sortField` próprios em vez do hook. Prioridade média — migração
 pequena, já tem metade pronta.
8. **Competências** — client-side completo, sem nenhuma peça da
 infraestrutura. Prioridade média-baixa.
9. **Agenda de Eventos** e **Eventos Assistenciais** — sort próprio, sem
 paginação. Ambas usam `Dialog` bruto (não `BaseModal`) — qualquer
 migração de tabela aqui deveria vir junto de uma eventual migração para
 `BaseModal`, então prioridade baixa até essa decisão ser tomada.
10. **Usuários** (`UsuariosPage.jsx`) — sem sort, sem paginação (lista
 completa). Prioridade baixa isoladamente, mas ver item 2 (duplicação
 com Configurações) — migrar os dois juntos.
11. **`ProfissionalView`** e **`CoberturaView`** (componentes) — sort
 próprio ou nenhum, telas de uso mais pontual. Prioridade baixa.
12. **Log de Auditoria** (dentro de Configurações) — paginação artesanal
 isolada, sem sort. Prioridade baixa.

**Fora da Próxima Onda** (não são candidatas — decisão, não pendência):
Conferência de Competência, Histórico, Fluxo de Caixa, Dashboard e
sub-tabelas de modal (`PagamentoHistoricoTable`, itens de Proposta,
`ImportacaoModal`, `RelatorioPreview`, `BibliotecaComponentesPage`) — não
são listagens CRUD pagináveis, então não se encaixam no padrão.

---

# Roadmap — Fase 2 (Plano Diretor)

> Planejamento, sem implementação. Constrói sobre a Fase 1 (infraestrutura
> criada e auditada em 2026-07-12/13) para levar o padrão de Nível 3
> (Padronizada) a Nível 4 (Corporativa) e, depois, Nível 5 (Plataforma).

## 1. Tabelas ainda fora do padrão completo

16 no total — 4 parcialmente migradas, 12 totalmente fora:

**Parcialmente migradas** (uma das duas metades já pronta): Modelos,
Documentos Gerados, Financeiro/Recebimentos (falta `ClickableRow`/`RowActionsCell`),
Escalas/Lista (falta `useDataTableController`/`TablePagination`).

**Totalmente fora**: Pendências, Usuários, Configurações (aba Usuários +
Perfis de Acesso + Log de Auditoria — 3 tabelas), Financeiro/Pagamentos,
Competências, Alertas, Agenda de Eventos, Eventos Assistenciais,
`ProfissionalView`, `CoberturaView`.

## 2. Ordem recomendada de migração (ondas)

**Onda A — Baratas e de alto risco de divergência silenciosa** (metade do trabalho já pronto, maior chance de um dev "esquecer" o padrão oficial se não for fechado logo):
1. Escalas/Lista — só falta plugar `useDataTableController`/`TablePagination`; `ClickableRow`/`RowActionsCell` já estão lá.
2. Modelos + Documentos Gerados (mesmo arquivo, `GestaoDocumentosPage.jsx`) — hook e paginação prontos, falta só a camada de linha clicável.
3. Financeiro/Recebimentos — mesma situação do item 2.

**Onda B — Duplicação real entre arquivos** (resolver junto, não em paralelo):
4. Usuários (`UsuariosPage.jsx`) + Configurações/aba Usuários — devem ser unificadas num único componente de tabela antes ou durante a migração, não migradas separadamente (ver dependência no item 4 abaixo).
5. Pendências — maior divergência estrutural (reimplementa `ClickableRow`/`RowActionsCell` manualmente); migrar isola o último ponto onde uma mudança no padrão oficial não se propaga sozinha.

**Onda C — Espelhos e migrações médias**:
6. Financeiro/Pagamentos — desenhar igual ao Recebimentos já migrado (mesmo shape de filtros); migrar os dois como um par consolidado evita um novo "par divergente".
7. Alertas — híbrido (já tem `TablePagination`), fechar com o hook.
8. Competências — client-side completo, sem dependências externas.

**Onda D — Dependem de decisão arquitetural prévia (não migrar ainda)**:
9. Agenda de Eventos e Eventos Assistenciais — ambas usam `Dialog` bruto, não `BaseModal`. Recomendo decidir migração para `BaseModal` ANTES de migrar a tabela, senão a Onda D fica parcialmente no padrão de novo (mesmo problema desta Fase 1 com Recebimentos/Modelos).

**Onda E — Baixo volume, baixo risco, quando sobrar capacidade**:
10. `ProfissionalView`, `CoberturaView`, Log de Auditoria (dentro de Configurações).

## 3. Estimativa de complexidade por módulo

| Módulo | Complexidade | Motivo |
|---|---|---|
| Escalas/Lista | **P (pequena)** | Só trocar a fonte de estado; `ClickableRow`/`RowActionsCell` já corretos |
| Modelos | **P–M** | `<tr>` nativo → `ClickableRow`, mas tem bulk-select (checkbox) para preservar |
| Documentos Gerados | **P–M** | Mesma situação de Modelos, mesmo arquivo |
| Financeiro/Recebimentos | **P** | Sem bulk-select, sem Kanban — troca direta |
| Usuários + Configurações/Usuários | **M (média)** | Exige decisão de qual componente vira a fonte única antes de migrar (não é só "plugar o hook") |
| Pendências | **M–G** | Reimplementação manual mais distante do padrão; pode ter lógica de negócio específica embutida em `PendenciaRow` que precisa ser preservada com cuidado |
| Financeiro/Pagamentos | **M** | Espelho de Recebimentos — reaproveita o desenho já validado, reduz risco |
| Alertas | **P** | Já tem `TablePagination`; só falta o hook |
| Competências | **M** | Client-side completo, sem paginação hoje — como PAD, ganha paginação nova |
| Agenda de Eventos / Eventos Assistenciais | **G (grande)** | Depende de migração de `Dialog` → `BaseModal` primeiro |
| `ProfissionalView` / `CoberturaView` | **P** | Escopo pequeno, uso pontual |
| Log de Auditoria | **P** | Paginação artesanal isolada, sem sort |

## 4. Dependências entre módulos

- **Usuários ↔ Configurações/aba Usuários** — não podem ser migradas independentemente sem primeiro decidir qual vira a implementação canônica (ou extrair um componente `UsuariosTable` compartilhado pelos dois lugares). Migrar uma sem a outra perpetua a duplicação.
- **Agenda de Eventos / Eventos Assistenciais → decisão sobre `BaseModal`** — migrar a tabela antes dessa decisão arrisca ter que refazer o trabalho quando o modal for migrado depois.
- **Financeiro/Pagamentos → Financeiro/Recebimentos (Onda A)** — Pagamentos deve ser migrado DEPOIS de Recebimentos estar validado em produção, reaproveitando o mesmo desenho (mesmos filtros de mês/status/cuidadora), para não reinventar a solução duas vezes.
- **Modelos ↔ Documentos Gerados** — mesmo arquivo (`GestaoDocumentosPage.jsx`), mesma sessão de trabalho — não faz sentido dividir entre pessoas/momentos diferentes.
- **`tableDefaults.js`/`useDataTableController`/`ClickableRow` (Fase 1)** — pré-requisito de tudo acima; já pronto, sem dependência pendente.

## 5. Oportunidades de eliminar duplicação adicional

- **Barra de filtros** (busca + selects de status/categoria/mês + botão "Limpar filtros") é reimplementada, com pequenas variações de layout, em praticamente todas as ~15 páginas com tabela — candidata natural a um componente `TableToolbar`/`TableFilters` (ver item 6/7).
- **Padrão de `clearFilters()`** — cada página escreve sua própria função que zera todos os `useState` de filtro; poderia ser genérico se os filtros vivessem num objeto único (`filters` do próprio controller, hoje subutilizado nos módulos migrados que mantêm filtros como props externas).
- **Três variantes de Empty State** (texto simples, `EmptyState` de `GestaoDocumentosPage`, componente `Empty`/`EmptyHeader`/`EmptyMedia` de `RecebimentosPage`) deveriam convergir para um único `TableEmptyState` oficial.
- **Duas variantes de hover (`/40` vs `/50`) e três de zebra (`/30`, `/20`, ausente)** nas 9 tabelas já migradas — não é duplicação de lógica, mas de decisão visual; resolver de uma vez ao extrair o `DataTable` (item 7), que fixaria essas classes num só lugar.
- **`Usuários` × `Configurações/aba Usuários`** (já citado) é a duplicação mais séria — duas implementações completas da mesma tabela.

## 6. Componentes novos para completar o Design System de Tabelas

| Componente | Responsabilidade |
|---|---|
| `TableToolbar` | Barra superior padrão: busca + slot de filtros + slot de ações (ex.: "Novo", "Exportar") — layout único, reaproveitando `useDataTableController.search`/`setSearch`. |
| `TableFilters` | Wrapper de filtros (selects/date-range) com botão "Limpar" embutido, conectado a `filters`/`setFilters` do controller. |
| `TableEmptyState` | Estado vazio único (ícone + texto + subtítulo opcional), substituindo as 3 variantes hoje coexistindo. |
| `TableSkeleton` | Skeleton de carregamento parametrizado por número de colunas, substituindo os `Array(5).fill(0).map(...)` repetidos em cada tabela. |
| `TableLoadingOverlay` (opcional) | Estado de loading para recarregamentos (troca de página/filtro) sem substituir a tabela inteira por skeleton — hoje inexistente, cada tela decide por conta própria se re-skeletoniza tudo. |
| `BulkSelectionCell`/`useBulkSelection` | Checkbox de seleção em massa + estado de seleção, hoje reimplementado à mão em `GestaoDocumentosPage`. |
| `DataTable` | Componente composto — ver item 7. |

## 7. Proposta — componente `DataTable`

Não implementar agora; proposta de API para avaliação:

```jsx
<DataTable
 module="pacientes"
 mode="server"
 fetchFn={fetchFn} // ou sourceData/sourceLoading no modo client
 columns={[
 { field: 'nome', label: 'Nome', sortable: true },
 { field: 'status', label: 'Status', sortable: true, render: (row) => <Badge>...</Badge> },
 //...
 ]}
 onView={handleView} // liga ClickableRow automaticamente
 renderActions={(row) => ( // liga RowActionsCell automaticamente
 <>
 <Button onClick={() => handleEdit(row)}>Editar</Button>
 <Button onClick={() => handleDelete(row)}>Excluir</Button>
 </>
 )}
 toolbar={{ searchPlaceholder: 'Buscar por nome...', extra: <Button>Novo</Button> }}
 filters={<Select... />}
 emptyState={{ title: 'Nenhum paciente encontrado' }}
/>
```

`DataTable` encapsularia por dentro: `Table`/`TableHeader`/`TableBody` (estrutura),
`TableToolbar` (busca+ações), `TableFilters` (filtros), `useDataTableController`
(estado), `TableSkeleton` (loading), `TableEmptyState` (vazio),
`ClickableRow`+`RowActionsCell` (linha/ações) e `TablePagination` (rodapé) —
uma tabela nova passaria a precisar só de `columns` + `fetchFn`/`sourceData`,
sem tocar em nenhum desses componentes individualmente. Migração incremental:
o `DataTable` não substitui os componentes atuais, compõe sobre eles — uma
página pode continuar montando manualmente (como hoje) ou adotar o
composto, sem quebrar nada.

## 8. Estratégia para Nível 4 (Corporativa)

1. Fechar a Onda A e B do roadmap (itens 1-5) — elimina toda tabela
 "parcialmente migrada" e a duplicação Usuários×Configurações.
2. Eliminar as divergências visuais residuais das 9 tabelas já completas
 (hover, zebra, empty state) — padronizar antes de escalar para mais
 módulos, para não multiplicar a inconsistência.
3. Extrair `TableToolbar`/`TableFilters`/`TableEmptyState`/`TableSkeleton`
 (item 6) — reduz o "molde" que cada tabela nova precisa copiar.
4. Cobertura de teste automatizado mínima (Playwright) para pelo menos 2-3
 módulos críticos (Pacientes, Leads) validando: ordenação persiste ao
 trocar de página, filtro reseta página, paginação funciona — hoje zero
 cobertura de UI para tabelas.
5. Critério de saída: 100% das tabelas CRUD do sistema (as 25 identificadas
 nesta auditoria, exceto as explicitamente fora de escopo) usando a
 infraestrutura oficial, sem exceção parcial.

## 9. Estratégia para Nível 5 (Plataforma)

1. Componente `DataTable` (item 7) implementado e adotado como via
 preferencial para tabelas novas — módulos futuros não deveriam mais
 montar `Table`/`ClickableRow`/`TablePagination` manualmente.
2. Migração dos módulos hoje em `mode: 'client'` (Leads, Contratos,
 Propostas, PAD, Recebimentos) para `mode: 'server'` completo — incluindo
 o Kanban, que exigiria buscar por coluna/status paginado. Este é o item
 de maior risco arquitetural do roadmap e deveria ser tratado como uma
 iniciativa própria, não uma tarefa dentro de uma sprint de tabelas.
3. `tableDefaults.js` evoluir de mapa estático para um registro validado
 em tempo de build (ex.: checar contra o schema real do PocketBase, para
 nunca mais acontecer o que já aconteceu nesta Fase 1 — um default
 apontando para um campo inexistente).
4. Telemetria/analytics pluga na `ClickableRow` (já preparada para isso,
 ver seção "Analytics" deste documento) para instrumentar uso real das
 tabelas e orientar decisões futuras de UX (quais colunas são mais
 ordenadas, quais filtros mais usados).
5. Critério de saída: qualquer novo módulo do sistema nasce usando
 `DataTable` por padrão (não como escolha consciente, mas como caminho
 de menor resistência), com paginação/ordenação/persistência
 corporativamente uniformes desde o primeiro commit.

## Roadmap visual

```mermaid
flowchart TD
 subgraph F1["Fase 1 — Concluída (2026-07-12/13)"]
 F1A[useDataTableController + tableDefaults]
 F1B[ClickableRow + RowActionsCell]
 F1C[9 módulos em padrão completo]
 end

 subgraph F2A["Fase 2 — Onda A (barata)"]
 A1[Escalas/Lista]
 A2[Modelos + Documentos Gerados]
 A3[Recebimentos]
 end

 subgraph F2B["Fase 2 — Onda B (duplicação)"]
 B1[Usuários + Configurações/Usuários]
 B2[Pendências]
 end

 subgraph F2C["Fase 2 — Onda C (espelhos)"]
 C1[Pagamentos]
 C2[Alertas]
 C3[Competências]
 end

 subgraph F2D["Fase 2 — Onda D (depende de BaseModal)"]
 D1[Agenda de Eventos]
 D2[Eventos Assistenciais]
 end

 subgraph N4["Nível 4 — Corporativa"]
 N4A[Zero tabela parcial]
 N4B[Visual unificado]
 N4C[TableToolbar/Filters/EmptyState/Skeleton]
 N4D[Cobertura Playwright mínima]
 end

 subgraph N5["Nível 5 — Plataforma"]
 N5A[Componente DataTable adotado]
 N5B[Leads/Contratos/Propostas/PAD/Recebimentos em server-side completo]
 N5C[tableDefaults validado contra schema]
 N5D[Analytics de uso de tabela]
 end

 F1 --> F2A --> F2B --> F2C --> F2D --> N4 --> N5
```
