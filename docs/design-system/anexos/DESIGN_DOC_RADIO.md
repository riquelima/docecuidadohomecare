# Design Doc — Radio (Família 12)

**Status:** Construído · 2026-07-29
**Decisão de arquitetura:** [ADR-DS-010](../adrs/ADR_DS_010_CONTROLES_NATIVOS_SEM_RADIX.md)
(reaplicada, não uma nova ADR — ver seção 2)

## 1. Problema

O legado (`components/ui/radio-group.jsx`) envolve
`@radix-ui/react-radio-group` para escolher uma opção entre várias. Usado em
**4 arquivos reais** (medido: `grep -rl "<RadioGroup" apps/web/src --include="*.jsx"`,
excluindo `design-system/` e o próprio wrapper legado):
`SmartHeaderCustomMessagesSection.jsx`, `SmartHeaderBehaviorSection.jsx`,
`LeadFormModal.jsx`, `VisitaTecnicaWizard.jsx`.

**Achado real da medição:** 3 dos 4 call sites chamam `onValueChange`
corretamente (a prop de API real do Radix `RadioGroup.Root`). Os outros 2
(`LeadFormModal.jsx`, `VisitaTecnicaWizard.jsx`) passam `onChange` para o
`RadioGroup`, que o Radix não reconhece como prop de API — possivelmente um
comportamento que só funciona (se funciona) por borbulhamento do evento
nativo do input escondido que o Radix injeta por compatibilidade de
formulário, não por contrato deliberado. Isto **não foi corrigido aqui**
(fora de escopo — migração dos call sites reais fica para a fase
consolidada já combinada); é registrado em `Radio.docs.md` como achado para
quem for migrar esses dois arquivos no futuro.

## 2. Decisão de arquitetura — nativo, não Radix (mesma ADR do Checkbox)

Ver [ADR-DS-010](../adrs/ADR_DS_010_CONTROLES_NATIVOS_SEM_RADIX.md). O ADR já foi
escrito de forma explícita para cobrir esta pergunta em `Radio` e `Switch`
também (não decidiu por eles, mas estabeleceu o raciocínio-padrão). Reaplicado
aqui sem alteração: um grupo de `<input type="radio">` nativos com o MESMO
`name` já resolve, de graça, o que uma implementação em JavaScript teria que
replicar manualmente — `Tab` foca o grupo (pousa no item marcado, ou no
primeiro), as setas movem E selecionam entre as opções. Nenhuma família
construída até aqui (`Select`, `Dialog`, `DatePicker`, `Checkbox`) envolve um
primitivo do Radix. `@radix-ui/react-radio-group` continua no projeto, usada
pelo componente legado até a migração futura.

Não foi aberta uma ADR nova porque não há uma decisão estrutural nova a
registrar — é a mesma pergunta, a mesma resposta, o mesmo raciocínio já
documentado. Uma ADR nova serviria só para repetir ADR-DS-010 com um número
diferente.

## 3. O que foi construído

- `Radio.jsx` — `RadioGroup` (contexto React provendo
 `{ nome, valor, aoMudar, desabilitado }`, `<div role="radiogroup">`) +
 `RadioGroupItem` (consome o contexto; lança erro claro se usado fora de um
 `RadioGroup`; renderiza um `<input type="radio">` real, agrupado pelo
 `name` do grupo, mais um círculo decorativo `aria-hidden` por cima);
- `Radio.classes.js` — `classesDoCirculo({ marcado, desabilitado })`, mesma
 precedência que `classesDaCaixa` (Checkbox) e `classesDoDia` (DatePicker)
 já usam;
- `Radio.types.d.ts`, `index.js`, `Radio.docs.md`;
- `__visual__/Radio.matrix.jsx` — grupo simples, grupo desabilitado, item
 individual desabilitado dentro de um grupo ativo;
- 1 token novo de camada 3 (`--ds-radio-dot-size: 0.4375rem`) — só a
 geometria do ponto central. Zero tokens de cor novos.

## 4. Reaproveitamento de token — zero cor nova

`RadioGroupItem` usa as MESMAS classes de cor que `Checkbox` já define
(`bg-ds-checkbox-bg`, `border-ds-checkbox-border`,
`border-ds-checkbox-checked-border`, `bg-ds-checkbox-checked-bg`) — mesma
lógica que `Skeleton` reaproveitando a base do `Card`, ou `Alert`
reaproveitando o filete de acento do `Card`. A diferença real entre um
checkbox e um radio é geometria (quadrado vs. círculo) e miolo (marca em V
vs. ponto sólido), não duas cores dizendo a mesma coisa duas vezes. O único
token genuinamente novo é `--ds-radio-dot-size` — uma proporção visual de
radio button convencional (7px dentro de um círculo de 16px), não uma
medida do ícone Lucide `Circle` do legado, porque este componente o
substitui por um ponto sólido hand-rolled, consistente com o padrão de
ícone próprio (sem dependência externa) que toda a biblioteca já segue em
`primitives/`.

## 5. `value`/`onValueChange` — API preservada, com uma correção de rumo

Decisão deliberada de compatibilidade, mesma lógica de `CurrencyInput`
(ADR-DS-009) e `Checkbox`: `RadioGroup` preserva `value` +
`onValueChange(value: string)`, o nome que o Radix já usa e que 3 dos 4
call sites reais já chamam corretamente (ver seção 1). Migração futura troca
só o import — inclusive para os 2 arquivos com o achado de `onChange`
incorreto, que precisarão de uma correção pequena e específica (trocar o
nome da prop), não uma reescrita.

## 6. Pendências

- Migração dos 4 arquivos que ainda usam `components/ui/radio-group.jsx`; os
 2 com `onChange` incorreto (`LeadFormModal.jsx`, `VisitaTecnicaWizard.jsx`)
 precisam da correção de nome de prop descrita na seção 5, também registrada
 em `Radio.docs.md`.
