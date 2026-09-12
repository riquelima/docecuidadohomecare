# Checkbox — Família 11

**DS v1.0.0** · Fase Data Entry Avançado (construção)
Decisão: [Design Doc](../../../../../../docs/design-system/anexos/DESIGN_DOC_CHECKBOX.md)
Camada: [ADR-DS-010](../../../../../../docs/design-system/adrs/ADR_DS_010_CONTROLES_NATIVOS_SEM_RADIX.md) —
`<input type="checkbox">` nativo, sem envolver `@radix-ui/react-checkbox`.

## Objetivo

Alternar um valor booleano. Substitui `components/ui/checkbox.jsx` (Radix)
1:1 no domínio e na API.

## Uso

```jsx
<Checkbox checked={fd.cobranca_auto} onCheckedChange={(v) => set(p => ({...p, cobranca_auto: v }))} />
```

Sempre controlado — não existe `defaultChecked`, nenhum uso real precisa.

## `onCheckedChange(checked)`, não `onChange(evento)`

Decisão deliberada de compatibilidade: o componente legado (Radix) já
estabeleceu `checked` + `onCheckedChange(boolean)` como o vocabulário desta
peça em 10 arquivos reais. Embora `Checkbox` seja um `<input>` nativo por
baixo — o que pela convenção geral da biblioteca sugeriria
`onChange(evento)` — preservar o contrato exato do legado significa que
migrar um call site troca só o import, sem reescrever nenhum handler. Mesma
lógica que `CurrencyInput` já aplicou.

## Por que não é `@radix-ui/react-checkbox`

Ver [ADR-DS-010](../../../../../../docs/design-system/adrs/ADR_DS_010_CONTROLES_NATIVOS_SEM_RADIX.md).
Resumo: um `<input type="checkbox">` nativo já resolve teclado, foco e
semântica de formulário de graça — nenhuma das famílias construídas até
aqui (Select, Dialog, DatePicker) envolve um primitivo do Radix, e
`Checkbox` seguiria o padrão isolado se dependesse dele.

## `indeterminate` — suportado, sem uso real medido

`checked="indeterminate"` pinta a caixa como marcada com um traço no lugar
do check. Nenhum dos 10 arquivos reais usa hoje — incluído porque é nativo
e de custo zero (`elemento.indeterminate = true`), não uma previsão
especulativa que exija manutenção própria.

## Acessibilidade

- o `<input type="checkbox">` real cobre toda a caixa, interativo — Espaço
 alterna, Tab foca, leitor de tela anuncia "marcado"/"não marcado"
 nativamente;
- a caixa visual é `aria-hidden` — puramente decorativa;
- sem rótulo próprio: sempre emparelhado com `<label htmlFor>` ou envolvido
 por um `<label>`, como os 10 usos reais já fazem.

## Personalização (Theme Global)

Camada 3: `--ds-checkbox-border`/`--ds-checkbox-checked-bg`/
`--ds-checkbox-checked-border`/`--ds-checkbox-checked-icon`, todos
reaproveitando tokens de camada 1/2 já existentes (`--ds-border-control`,
`--ds-brand-primary`, `--ds-text-color-inverse`) — nenhum tom novo no
produto. Um literal de geometria (`--ds-checkbox-icon-size`), medido para o
ícone caber com folga dentro da caixa de 16px (também literal, medida do
legado: `h-4 w-4`).

## Impacto UX

Nenhuma mudança de comportamento visível — mesma caixa de 16px, mesma cor
de marca ao marcar, mesmo halo de foco por teclado.
