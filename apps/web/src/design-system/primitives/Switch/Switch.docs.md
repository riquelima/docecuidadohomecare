# Switch — Família 13

**DS v1.0.0** · Fase Data Entry Avançado (construção)
Decisão: [Design Doc](../../../../../../docs/design-system/anexos/DESIGN_DOC_SWITCH.md)
Camada: [ADR-DS-010](../../../../../../docs/design-system/adrs/ADR_DS_010_CONTROLES_NATIVOS_SEM_RADIX.md)
(reaplicada — mesma pergunta nativo-vs-Radix já respondida para Checkbox e Radio) —
`<input type="checkbox" role="switch">` nativo, sem envolver `@radix-ui/react-switch`.

## Objetivo

Alternar um valor booleano imediato (liga/desliga uma preferência, sem
precisar de um botão "Salvar" separado). Substitui
`components/ui/switch.jsx` (Radix) 1:1 no domínio.

## Uso

```jsx
<Switch checked={habilitado} onCheckedChange={setHabilitado} id="notif-email" />
```

## Por que `role="switch"` sobre um checkbox nativo, não um elemento novo

Não existe `<input type="switch">` no HTML — o padrão de acessibilidade
recomendado (WAI-ARIA) é `<input type="checkbox" role="switch">`: o
elemento continua sendo um checkbox de verdade (Espaço alterna, Tab foca,
participa de `<form>`/`FormData`, sem nenhum adaptador), só o `role` muda o
que o leitor de tela anuncia — "ligado"/"desligado" em vez de
"marcado"/"não marcado". Zero JavaScript adicional além do que `Checkbox`
já usa.

## Por que não é `@radix-ui/react-switch`

Ver [ADR-DS-010](../../../../../../docs/design-system/adrs/ADR_DS_010_CONTROLES_NATIVOS_SEM_RADIX.md).
O ADR já foi escrito prevendo esta pergunta para `Switch` — não foi aberta
uma ADR nova porque não há decisão estrutural nova: é a mesma resposta já
dada para `Checkbox` e `Radio`, com a mesma justificativa (o nativo já
resolve teclado/foco/formulário/leitor de tela de graça).

## Reaproveita os tokens de cor e o tamanho do polegar do Checkbox, direto

A trilha usa a MESMA borda de controle do Checkbox como preenchimento
(`--ds-switch-track-bg: var(--ds-border-control)`) e a mesma cor de marca
quando ligado (`--ds-switch-track-checked-bg: var(--ds-brand-primary)`) — o
polegar reaproveita `--ds-checkbox-size` (16px) direto, sem token de
geometria novo, porque os dois medem exatamente o mesmo no legado. Só a
trilha (retângulo arredondado, 36×20px) tem geometria genuinamente nova,
porque não existe equivalente no Checkbox ou no Radio.

## `checked`/`onCheckedChange` — API preservada 1:1

Mesma decisão de compatibilidade que `Checkbox`, `Radio` e `CurrencyInput`
já tomaram: os 2 call sites reais (`CenarioDetalheSection.jsx`,
`SmartHeaderSettingsModal.jsx`) já usam `checked`+`onCheckedChange`
corretamente — nenhum achado de inconsistência aqui, diferente do que
aconteceu com o `onChange` incorreto do `Radio`. Migração futura troca só o
import.

## Acessibilidade

- `role="switch"` no `<input type="checkbox">` real — leitor de tela
 anuncia "ligado"/"desligado";
- Espaço alterna, Tab foca — nativo, sem key handler próprio;
- a trilha e o polegar visuais são `aria-hidden`;
- sem rótulo próprio: sempre emparelhado com `<label htmlFor>` ou envolvido
 por um `<label>`, como os 2 usos reais já fazem.

## Personalização (Theme Global)

Camada 3: zero tokens de cor novos (reaproveita `--ds-border-control` e
`--ds-brand-primary` direto) e zero token de geometria novo para o polegar
(reaproveita `--ds-checkbox-size`). Dois literais novos, medidos do legado
em produção: `--ds-switch-track-width` (36px) e `--ds-switch-track-height`
(20px).

## Impacto UX

Nenhuma mudança de comportamento visível — mesma trilha de 36×20px, mesmo
polegar de 16px, mesma cor de marca ao ligar, mesmo halo de foco por
teclado, mesma transição de deslocamento.
