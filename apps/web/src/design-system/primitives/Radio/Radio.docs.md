# Radio — Família 12

**DS v1.0.0** · Fase Data Entry Avançado (construção)
Decisão: [Design Doc](../../../../../../docs/design-system/anexos/DESIGN_DOC_RADIO.md)
Camada: [ADR-DS-010](../../../../../../docs/design-system/adrs/ADR_DS_010_CONTROLES_NATIVOS_SEM_RADIX.md) —
`<input type="radio">` nativo, sem envolver `@radix-ui/react-radio-group`.

## Objetivo

Escolher UMA opção entre várias. Substitui `components/ui/radio-group.jsx`
(Radix) 1:1 no domínio.

## Uso

```jsx
<RadioGroup value={modo} onValueChange={setModo} aria-label="Modo de exibição">
 <label className="flex items-center gap-2">
 <RadioGroupItem value="rotacao" id="modo-rotacao" />
 Participar da rotação
 </label>
 <label className="flex items-center gap-2">
 <RadioGroupItem value="fixo" id="modo-fixo" />
 Fixar como destaque
 </label>
</RadioGroup>
```

## `onValueChange(value)`, não `onChange`

Mesmo nome que o Radix já usa — 3 dos 4 call sites reais já chamam
`onValueChange` corretamente. Um achado real da medição: os outros 2 (
`LeadFormModal.jsx`, `VisitaTecnicaWizard.jsx`) passam `onChange` para o
`RadioGroup` legado, que o Radix `Root` não reconhece como prop de API —
possivelmente um comportamento que só funciona (se funciona) por
borbulhamento do evento nativo do input escondido que o Radix injeta por
compatibilidade de formulário, não por contrato de API deliberado. Não é
corrigido aqui — é registrado para quem for migrar esses dois call sites
no futuro: a chamada correta é `onValueChange`, não `onChange`.

## Por que não é `@radix-ui/react-radio-group`

Ver [ADR-DS-010](../../../../../../docs/design-system/adrs/ADR_DS_010_CONTROLES_NATIVOS_SEM_RADIX.md).
Um grupo de `<input type="radio">` nativos com o MESMO `name` já resolve, de
graça: `Tab` foca o grupo (pousa no marcado, ou no primeiro), as setas
movem E selecionam entre as opções — exatamente o comportamento que uma
implementação em JavaScript precisaria replicar manualmente.

## Reaproveita os tokens de cor do Checkbox, direto

Nenhum tom novo: `RadioGroupItem` usa as MESMAS classes de cor que
`Checkbox` já define (`bg-ds-checkbox-bg`, `border-ds-checkbox-border`,
`border-ds-checkbox-checked-border`, `bg-ds-checkbox-checked-bg`) — mesma
lógica que `Skeleton` já aplicou reaproveitando a base do `Card`. A única
diferença visual real entre um checkbox e um radio é geometria (quadrado
vs. círculo) e miolo (marca em V vs. ponto sólido) — não duas cores
dizendo a mesma coisa duas vezes.

## Acessibilidade

- `role="radiogroup"` no contêiner, `aria-label`/`aria-labelledby`
 obrigatório (não há rótulo textual próprio do grupo);
- cada `<input type="radio">` real é interativo — Tab/setas nativos,
 leitor de tela anuncia "selecionado", posição no grupo ("1 de 3");
- o círculo visual é `aria-hidden`;
- sem rótulo próprio por item: sempre emparelhado com `<label htmlFor>` ou
 envolvido por um `<label>`, como os 4 usos reais já fazem.

## Personalização (Theme Global)

Camada 3: zero tokens novos de cor (reaproveita `--ds-checkbox-*` direto).
Um literal de geometria novo, `--ds-radio-dot-size`, para o ponto central —
proporção visual de radio button convencional, não uma medida do ícone
Lucide do legado (que este componente substitui por um ponto sólido
próprio, consistente com o padrão de ícone hand-rolled de toda a
biblioteca).

## Impacto UX

Nenhuma mudança de comportamento visível — mesmo círculo de 16px, mesma cor
de marca ao selecionar, mesmo halo de foco por teclado, mesma navegação por
seta entre opções (agora nativa, não replicada em JS).
