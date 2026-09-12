# ADR-DS-008 — Abertura do portão de camadas para `DatePicker`

**Status:** Aceita · 2026-07-29
**Contexto:** Fase Data Entry Avançado (construção) · Design System v1.0.0
**Relacionada:** ADR-DS-005 (infraestrutura de Overlay), ADR-DS-006 (Dialog,
primeira família de camada publicada)

## Contexto

A Fase 8 (ADR-DS-005) construiu a infraestrutura de Overlay (portal,
posicionamento ancorado, descarte, pilha, foco) para servir ao painel do
`Select`, mas deixou-a **inteiramente interna** — nem `index.js` nem
`internal.js` a expõem. A Fase 9 (ADR-DS-006) abriu uma exceção pontual: só
`Dialog` foi autorizado a se tornar família pública sobre essa infraestrutura.
O contrato `ct-ds-03-api-publica.test.js` (`'só o Dialog foi publicado —
nenhuma outra camada'`) travou essa fronteira com uma lista explícita de
nomes proibidos — `Popover`, `Overlay`, `Portal`, `Tooltip`, `Drawer`,
`Sheet`, `Combobox`, `Autocomplete`, `ContextMenu`, `MultiSelect`,
`DatePicker`, `AlertDialog` — cada um reservado para a sua própria fase,
com o seu próprio ADR, exatamente para impedir que uma construção qualquer
"vaze" uma segunda maneira de fazer overlay no produto sem decisão
explícita.

`DatePicker` estava nessa lista. Este ADR é a decisão que a abre.

## Decisão

Publicar `DatePicker` (família 10) como a **segunda** família de camada da
biblioteca, seguindo exatamente o precedente que `Dialog` já estabeleceu:

- reaproveita a MESMA infraestrutura interna (`overlay/useOverlay`,
 `OverlayPortal`, `useAnchoredPosition`, `useDismiss`, pilha) — nenhuma
 segunda implementação de portal, posicionamento ou descarte;
- o painel é construído com o MESMO padrão que o `Select` já usa para o seu
 próprio painel (Fase 8): um gancho de comportamento específico da família
 (`useDatePickerPanel`, espelhando `useListbox`) compõe a infraestrutura
 genérica com a navegação específica do calendário (dia, mês, ano);
- permanece proibido para o RESTO da lista — este ADR autoriza só
 `DatePicker`; `Popover`, `Tooltip`, `Combobox` e as demais continuam
 exigindo a sua própria fase e o seu próprio ADR, individualmente.

## Por que agora, e por que este nome

A sequência foi decidida pelo usuário/orquestrador: "Fase Data Entry
Avançado (DatePicker, Currency, Checkbox, Radio, Switch) — mesmo rigor de
sempre: Design Doc + ADR se necessário." `DatePicker` é a primeira peça
dessa fase e a única das cinco que precisa de camada flutuante — as outras
quatro (`Currency`, `Checkbox`, `Radio`, `Switch`) são controles inline, sem
painel, e não tocam esta fronteira.

O gatilho concreto para este ADR foi o próprio contrato: ao publicar
`DatePicker` pela primeira vez, `ct-ds-03-api-publica.test.js` acusou —
`'só o Dialog foi publicado — nenhuma outra camada'` falhou porque
`DatePicker` já estava na lista de proibidos, escrita antecipadamente na
Fase 8/9 para não deixar exatamente este tipo de decisão passar
silenciosamente. O contrato funcionou como projetado: parou a construção
até existir uma decisão explícita e registrada — este documento é essa
decisão.

## Consequências

- `ct-ds-03-api-publica.test.js` — `DatePicker` sai da lista `proibidos`,
 com comentário citando este ADR;
- a lista continua existindo e continua travando o resto: uma eventual
 família `Popover`/`Tooltip`/`Combobox` exige o mesmo processo — Design
 Doc, ADR próprio, e a atualização deliberada deste mesmo contrato;
- nenhuma mudança na infraestrutura de Overlay em si (`overlay/*` continua
 interna, sem nenhum export novo) — a decisão é só sobre QUEM pode
 construir uma família pública em cima dela.

## Alternativas consideradas

1. **Reescrever o teto de camada como "Dialog e DatePicker", sem ADR
 dedicado.** Rejeitada — o valor do contrato está exatamente em forçar
 uma parada documentada a cada nome nível liberado; abrir uma exceção
 silenciosa no próprio texto do teste apagaria o rastro que o Dialog
 deixou (ADR-DS-006) e criaria um precedente ruim para as próximas
 famílias de camada.
2. **Construir o painel do `DatePicker` fora da infraestrutura de Overlay
 (ex.: posicionamento `absolute` simples, sem portal).** Rejeitada — foi
 exatamente o defeito que a Fase 8 corrigiu no `Select` (painel recortado
 por `overflow:hidden` de ancestral, ou capturado como conteúdo editável
 dentro do TipTap). Reintroduzir o problema numa família nova para evitar
 uma decisão de nomenclatura não é uma troca aceitável.
