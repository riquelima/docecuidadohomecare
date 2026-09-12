# ADR-DS-004 — Família Select

**Data:** 2026-07-28
**Status:** ✅ Aceito
**Decisor:** PO (W. Galeno)
**Emenda:** [ADR-DS-002](ADR-DS-002-Theme-Global-Como-Editor-de-Tokens.md) — D23 (camada 3 ganha a primeira família com painel flutuante)
**Origem:** auditoria automática da Wave 2 §3 — `Select` bloqueia 67 telas

---

## Contexto

A Wave 2 classificou 146 telas do ERP por import. `Select` apareceu como o
bloqueador isolado de **67 telas** — mais do que o dobro da segunda família.
Esta fase existe para remover esse gargalo, e só isso.

O roadmap previa `Select` para a Fase 10, *depois* da camada de overlay (Fase 9).
A antecipação para a Fase 7 é a decisão que este ADR precisa justificar primeiro.

---

## D42 — Um select é um campo, não uma família nova de casca

### A decisão

O **controle** do Select não tem token, classe nem componente próprio de casca.
Ele reusa, literalmente, a família Campos:

| O que | De onde vem |
|---|---|
| moldura, foco, hover, transição | `INVOLUCRO_BASE` |
| altura e tipografia | `TAMANHOS_LINHA` |
| fundo, borda e tinta por estado | `classesDoCampo(variant, estado)` |
| resolução do estado efetivo | `resolverEstado` |
| reinicialização do controle interno | `CAMPO_INTERNO` |
| id, `aria-describedby`, `required`, `invalid` | `useFieldContext` |

Só o **painel** é novo, e é a única coisa que ganhou tokens.

### Por que isso importa mais do que parece

Um `--ds-select-bg` seria trivial de escrever e caro para sempre: o Theme
Global passaria a ter **dois lugares** para pintar o fundo de um campo, e eles
divergiriam na primeira edição em que alguém lembrasse de um e esquecesse do
outro. O contrato agora falha se qualquer token `--ds-select-*` deixar de ser
de painel, opção, grupo ou estado vazio.

O efeito colateral é o mais valioso: **o Select nasceu integrado ao Theme
Global sem nenhum campo novo no editor.** Quem repinta o campo já repinta o
select. Zero alteração na Configuration Engine, zero na ponte.

### Consequência mensurável

18 tokens novos, todos de painel. `alcancados.size` do editor permanece em
**41** — inalterado.

---

## D43 — Listbox custom, não `<select>` nativo. E por quê não Autocomplete

### Nativo foi considerado primeiro

Um `<select>` nativo daria de graça teclado, type-ahead, picker móvel e leitor
de tela perfeitos, com **zero** infraestrutura. Foi descartado por um motivo
concreto, não estético: o escopo exige `emptyState`, `loadingState` e
`description` por opção. Nenhum dos três é renderizável dentro de um
`<option>`. Um painel vazio e mudo, ou um "carregando" que não cabe em lugar
nenhum, seriam regressões de comunicação — exatamente o que o Cap. 4 combate.

### Searchable Select: **não implementado**, por leitura da arquitetura

O escopo condicionava: *"Searchable Select (se já previsto pela arquitetura)"*.
Não está.

O `ROADMAP_COMPONENT_LIBRARY.md` prevê **`Autocomplete`** como componente
próprio, com `role="combobox"`, filtragem e `aria-activedescendant` — e o
descreve como *"o componente com mais superfície de acessibilidade da
biblioteca"*. O escopo desta fase, por sua vez, proíbe explicitamente
`Autocomplete` e `Combobox`.

Uma caixa de busca dentro do painel **é** a interação de combobox com outro
nome. Implementá-la seria construir a família proibida sob rótulo diferente, e
antecipar de novo — desta vez sem o gargalo medido que justificou a primeira
antecipação. Fica registrada como pendência da Wave 3.

### Sobre `role="combobox"` no gatilho

O gatilho usa `role="combobox"` porque **é** o papel ARIA correto para um
listbox de seleção única (padrão APG *select-only combobox*). Papel ARIA e
família de componente são coisas distintas: a família proibida é a de
filtragem por texto livre, que este componente não tem.

---

## D44 — Infraestrutura de abertura: um hook interno, e o que ele recusa fazer

O escopo autorizou *"apenas o estritamente necessário"* para abrir o painel,
exigindo que a infraestrutura permaneça interna. É `useListbox.js`, ~180
linhas. **O que ele deliberadamente não faz é a decisão:**

| Recurso | Faz? | Por quê |
|---|---|---|
| Portal | **não** | exigiria z-index, teleporte de foco e limpeza no desmonte |
| Armadilha de foco | **não** | o foco nunca sai do gatilho — não há o que prender |
| Posicionamento no viewport | **não** | o painel é `absolute` no fluxo, ancorado no campo |
| Empilhamento de camadas | **não** | uma parada de z-index, a de dropdown, já reservada |
| Fechar por clique-fora e `Esc` | sim | é o mínimo para o painel não ficar órfão |
| Teclado APG completo | sim | é a razão de existir um listbox custom |

Tudo na coluna "não" é família Overlay (Fase 9). Nada disso é necessário aqui,
porque **um listbox ancorado no próprio campo não é uma camada — é um filho
posicionado.**

O hook não sai por `index.js` **nem** por `internal.js`, e CT-DS-03 falha se
vazar. Quando a Fase 9 chegar, ela pode absorvê-lo ou descartá-lo; é pequeno o
bastante para as duas coisas.

**Limitação conhecida e aceita:** o painel abre sempre para baixo. Não há
inversão quando falta espaço — medir o viewport é posicionamento, e
posicionamento é Overlay. Como o painel é `absolute` no fluxo normal, a página
rola e ele continua alcançável. Registrado para a Fase 9.

---

## D45 — `loading` no Select não bloqueia a abertura

Divergência deliberada em relação ao `Input`.

Num campo de texto, *carregando* quer dizer **o valor está sendo resolvido, não
digite** — e bloquear é a resposta certa. Num select, quer dizer **as opções
estão vindo**, e abrir para ler "Buscando cuidadoras…" informa em vez de
atrapalhar. Escolher continua impossível: enquanto carrega, a lista some.

Sem essa divergência, `loadingState` seria uma prop inalcançável — declarada
na API e impossível de ver.

As opções antigas somem durante o carregamento, deliberadamente: mostrá-las
sob um spinner convida a escolher um valor prestes a mudar.

---

## D46 — `helpText` só existe fora de um `Field`

O escopo pedia `helpText`. O `Field` já tem `hint`, que faz exatamente isso e
já gera o `aria-describedby`.

Implementar os dois lado a lado produziria **duas linhas de ajuda para o mesmo
controle** — ruído, e uma delas invisível para leitor de tela. A resolução:
`helpText` renderiza **apenas** quando o Select está fora de um `Field`, e
avisa em desenvolvimento quando os dois aparecem juntos, apontando para o
`hint`.

É a mesma filosofia de precedência que o `Input` já usa para
`disabled`/`readOnly`/`loading`: a prop local vence, o contexto preenche o
resto, e nada é duplicado.

---

## D47 — Painel sem semântica implícita de lista

Primeira implementação usava `<ul role="listbox">` com `<li role="option">` e
`<li role="group">`. **O axe reprovou:** `role="group"` não é permitido em
`<li>` (`aria-allowed-role`).

Trocado por `div` em todos os níveis do painel. Elemento sem semântica
implícita não entra em conflito com o papel declarado — o único significado
que existe passa a ser o que ARIA diz.

Não é preferência de marcação: é a diferença entre um painel que o leitor de
tela navega e um que ele anuncia errado. Ficou registrado no código, no ponto
exato, para não voltar.

---

## D48 — CT-DS-02 aprende `cursor` (ampliação, nunca exceção)

A opção do Select emite `cursor-pointer` ou `cursor-not-allowed` conforme o
estado. Enquanto o classificador do CT-DS-02 não conhecia `cursor`, as duas
podiam sair juntas e quem venceria seria a ordem da folha de estilo — **a mesma
falha da Fase 2, em outra propriedade.**

Seguindo D34 (*"toda correção de composição descoberta futuramente deverá
resultar em ampliação desse contrato, nunca em exceção"*), o classificador
passou a reconhecer `cursor-*`.

O contrato encontrou um defeito real durante esta fase: `OPCAO_BASE` carregava
`text-ds-select-option-text` enquanto `classesDaOpcao` emitia
`text-ds-select-option-selected-text` — duas cores no mesmo elemento, decididas
pela folha. Corrigido antes de existir.

### A regra de composição que o verificador sozinho não pegaria

A opção tem **quatro** pistas disputando `background-color`: repouso, hover,
ativa-por-teclado e selecionada. Duas delas coexistem de verdade — o ponteiro
pode estar sobre uma opção enquanto o teclado mantém outra ativa.

`hover:bg-*` e `bg-*` são namespaces diferentes, então o verificador **não**
os acusaria. Mas a folha resolveria a favor do hover, e a opção ativa perderia
a pista de teclado para o mouse. Por isso o hover é **emitido
condicionalmente**, e há contrato — unitário e em navegador — travando a
exclusão.

---

## Consequências

**Ganho.** 67 telas do ERP deixam de ter `Select` como bloqueador. O
componente nasceu integrado ao Theme Global sem campo novo no editor, e a
casca é a mesma do campo por construção, não por disciplina.

**Custo.** 18 tokens de camada 3, 4 exports públicos, uma família a mais no
manifesto, e um literal autorizado a mais
(`--ds-select-panel-max-height`). Um hook interno que a Fase 9 terá de decidir
se absorve.

**Risco assumido.** O painel não inverte quando falta espaço abaixo. É
consciente e está registrado.

**Pendências abertas.** `Autocomplete` (busca dentro do painel) e `Multi
Select` continuam fora — famílias e fases próprias. Das 67 telas destravadas
quanto a `Select`, a maioria tem outros bloqueadores; ver o relatório da fase.

---

## Anexo — Referências de código

- `apps/web/src/design-system/primitives/Select/Select.jsx`,
 `Select.classes.js`, `useListbox.js`.
- `apps/web/src/design-system/overlay/useAnchoredPosition.js`.
-.

A versão descartada também registrava que o bug de estabilidade do `Select` sob Fast
Refresh (BT-001) foi corrigido em 31/07/2026 — corrigido no código, sem impacto nas
decisões de arquitetura D42–D48 acima.
