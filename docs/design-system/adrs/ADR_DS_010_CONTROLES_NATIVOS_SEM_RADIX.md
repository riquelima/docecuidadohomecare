# ADR-DS-010 — Controles booleanos/de escolha nativos, sem envolver Radix

**Status:** Aceita · 2026-07-29
**Contexto:** Fase Data Entry Avançado (construção) · Design System v1.0.0
**Aplica-se a:** `Checkbox` (Família 11, decisão original desta ADR),
**reaplicada sem alteração** a `Radio` (Família 12) e `Switch` (Família 13)
— as três peças da fase que enfrentam a mesma pergunta nativo-vs-Radix,
todas respondidas da mesma forma. Nenhuma das duas reaplicações abriu uma
ADR nova: ver §"Aplicação subsequente" abaixo.

## Contexto

O componente legado (`components/ui/checkbox.jsx`) envolve
`@radix-ui/react-checkbox`, já uma dependência do projeto (assim como
`@radix-ui/react-radio-group`, que o `Radio` legado provavelmente também
usa — a confirmar quando chegar a vez). Construir a Família 11 levanta uma
pergunta que nenhuma família anterior precisou responder de verdade:
reaproveitar a dependência do Radix já instalada, ou construir sobre
`<input type="checkbox">` nativo?

Nenhuma das cinco famílias construídas até aqui (`Select`, `Dialog`,
`DatePicker`, e as camadas de Overlay que as sustentam) envolve um
primitivo do Radix — todas são implementação própria: `Select`/`DatePicker`
sobre a infraestrutura de Overlay construída na Fase 8; `Dialog` também.
Isso não foi uma decisão explícita até agora porque nenhuma dessas famílias
tinha um equivalente nativo de HTML tão completo quanto o que `Checkbox`
tem.

## Decisão

`Checkbox` usa `<input type="checkbox">` nativo, com uma caixa visual
decorativa (`aria-hidden`) por cima, pintada pelos tokens do Design System.
Não envolve `@radix-ui/react-checkbox`.

Motivo: um `<input type="checkbox">` nativo já resolve, de graça e sem
nenhuma linha de JavaScript própria —

- teclado: `Espaço` alterna, `Tab` foca, nativamente;
- semântica de formulário: participa de `<form>`, `FormData`, validação
 nativa, sem nenhum adaptador;
- leitor de tela: anuncia "marcado"/"não marcado" pela `role` nativa do
 elemento, sem precisar de `aria-checked` gerenciado à mão;
- estado indeterminado: é uma propriedade DOM nativa
 (`elemento.indeterminate`), não uma convenção de biblioteca.

Envolver Radix aqui trocaria uma solução nativa e simples por uma
dependência de runtime com uma API própria (`data-state`, `onCheckedChange`
já vem do próprio Radix, então isso não muda) só para reimplementar o que o
navegador já faz — o oposto do "constrói sobre o que já funciona" que
motivou preservar o ciclo bruto/formatado do `CurrencyInput` (ADR-DS-009):
lá, o comportamento do legado valia a pena preservar porque não é nativo.
Aqui, o comportamento do legado (Radix) é uma reimplementação do que o
HTML já oferece — não vale a pena preservar a REIMPLEMENTAÇÃO, só o
CONTRATO de API (`checked`/`onCheckedChange`), que este ADR também mantém.

## Por que agora, e por que este nome

`Checkbox` é a terceira peça da Fase Data Entry Avançado e a primeira das
três (`Checkbox`, `Radio`, `Switch`) que tem um equivalente nativo de HTML
direto. O gatilho concreto foi decidir a arquitetura ANTES de escrever
código: perguntar "envolvo Radix ou construo nativo" é uma decisão
estrutural real, não um detalhe de implementação — por isso vira ADR, não
um comentário perdido no componente.

## Consequências

- `Checkbox` não adiciona `@radix-ui/react-checkbox` como dependência do
 Design System (a lib CONTINUA no `package.json` do projeto, usada pelo
 componente legado até a migração futura — este ADR não remove nada, só
 decide não usá-la na CONSTRUÇÃO nova);
- `Radio` e `Switch` (próximas peças) enfrentam a MESMA pergunta — este ADR
 não decide automaticamente por elas (cada um tem seu próprio Design Doc),
 mas estabelece o raciocínio-padrão a aplicar: nativo quando o HTML já
 resolve bem (`<input type="radio">` é tão completo quanto checkbox),
 Radix (ou construção própria sobre Overlay) só quando o nativo
 genuinamente não dá conta (foi o caso de `Select`/`DatePicker` — o
 `<select>` nativo tem estilização pobre, e não existe `<input
 type="date">` com boa UX para data antiga);
- API pública preservada 1:1 do legado (`checked`, `onCheckedChange`) —
 migração futura dos 10 arquivos reais troca só o import, mesmo raciocínio
 de compatibilidade que `CurrencyInput` já aplicou (ADR-DS-009), mesmo a
 implementação por baixo sendo completamente diferente (nativo vs. Radix).

## Alternativas consideradas

1. **Envolver `@radix-ui/react-checkbox`, só reskinando.** Rejeitada — não
 resolve nada que o nativo não resolva para este controle específico, e
 adiciona uma dependência de runtime + complexidade de composição
 (`asChild`, `Indicator`) sem ganho mensurável. Radix se justifica para
 controles onde o HTML não dá conta (menu, popover, dialog com foco
 restrito) — não é o caso de um checkbox.
2. **Não suportar `indeterminate`, já que nenhum uso real precisa.**
 Rejeitada — o custo de suportar é uma linha (`elemento.indeterminate =
...`), muito menor que o custo de reintroduzir depois se algum caso de
 uso real aparecer (ex.: "selecionar todos" numa tabela com seleção
 parcial — um padrão comum o suficiente para valer a pena deixar pronto).

## Aplicação subsequente (sem nova ADR)

**`Radio` (Família 12, 2026-07-29):** mesma pergunta, mesma resposta —
`<input type="radio">` nativo agrupado por `name` resolve teclado/foco/
seleção de graça, nenhuma família construída até aqui envolve Radix. Ver
[Design Doc do Radio](../anexos/DESIGN_DOC_RADIO.md) §2.

**`Switch` (Família 13, 2026-07-29, última peça da fase):** mesma pergunta,
mesma resposta — `<input type="checkbox" role="switch">` nativo (o padrão
de acessibilidade WAI-ARIA recomendado para um toggle, sem precisar de um
elemento HTML que não existe) resolve teclado/foco/formulário/leitor de
tela de graça, sem envolver `@radix-ui/react-switch`. Ver
[Design Doc do Switch](../anexos/DESIGN_DOC_SWITCH.md) §2.

Nenhuma das duas reaplicações registrou uma ADR nova porque não houve
decisão estrutural nova a tomar — a pergunta já tinha resposta, e reabrir
uma ADR para repetir a mesma resposta com um número diferente destruiria o
propósito de uma ADR (registrar uma decisão, não repetir um raciocínio já
registrado). As três famílias (`Checkbox`, `Radio`, `Switch`) da Fase Data
Entry Avançado com equivalente nativo de HTML estão, com esta reaplicação,
completas — nenhuma pergunta nativo-vs-Radix pendente na fase.
