# ADR-DS-008 — Abertura do portão de camadas para `DatePicker`

**Status:** Aceita · 2026-07-29
**Contexto:** Design System v1.0.0
**Relacionada:** ADR-DS-005 (infraestrutura de Overlay), ADR-DS-006 (Dialog,
primeira família de camada publicada)

## Contexto

A ADR-DS-005 construiu a infraestrutura de Overlay (portal, posicionamento ancorado, descarte, pilha, foco) para servir ao painel do `Select`, mas deixou-a **inteiramente interna** — nem `index.js` nem `internal.js` a expõem. A ADR-DS-006 abriu uma exceção pontual: só `Dialog` foi autorizado a se tornar família pública sobre essa infraestrutura.

`DatePicker` estava nessa lista. Este ADR é a decisão que a abre.

## Decisão

Publicar `DatePicker` (família 10) como a **segunda** família de camada da
biblioteca, seguindo exatamente o precedente que `Dialog` já estabeleceu:

- reaproveita a MESMA infraestrutura interna (`overlay/useOverlay`,
 `OverlayPortal`, `useAnchoredPosition`, `useDismiss`, pilha) — nenhuma
 segunda implementação de portal, posicionamento ou descarte;
- o painel é construído com o MESMO padrão que o `Select` já usa para o seu
 próprio painel: um gancho de comportamento específico da família
 (`useDatePickerPanel`, espelhando `useListbox`) compõe a infraestrutura
 genérica com a navegação específica do calendário (dia, mês, ano);
- permanece proibido para o RESTO da lista — este ADR autoriza só
 `DatePicker`; `Popover`, `Tooltip`, `Combobox` e as demais continuam
 exigindo o seu próprio ADR, individualmente.

## Por que agora, e por que este nome

`DatePicker` é a única das cinco peças de Data Entry avançado (`DatePicker`,
`Currency`, `Checkbox`, `Radio`, `Switch`) que precisa de camada flutuante — as
outras quatro são controles inline, sem painel, e não tocam esta fronteira.

A lista de proibidos funcionou como projetada: parou a construção até existir uma decisão explícita e registrada — este documento é essa decisão.

## Consequências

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
 silenciosa no próprio texto da lista apagaria o rastro que o Dialog
 deixou (ADR-DS-006) e criaria um precedente ruim para as próximas
 famílias de camada.
2. **Construir o painel do `DatePicker` fora da infraestrutura de Overlay
 (ex.: posicionamento `absolute` simples, sem portal).** Rejeitada — foi
 exatamente o defeito que a ADR-DS-005 corrigiu no `Select` (painel recortado
 por `overflow:hidden` de ancestral, ou capturado como conteúdo editável
 dentro do TipTap). Reintroduzir o problema numa família nova para evitar
 uma decisão de nomenclatura não é uma troca aceitável.
