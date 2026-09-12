# Alert — Família 9

**DS v1.0.0** · Especificação: `API_REFERENCE.md` §9 · E-02 · Fase Feedback (construção)
Decisão: [Design Doc](../../../../../../docs/design-system/anexos/DESIGN_DOC_ALERT.md)
Emenda: [E-02](../../../../../../docs/design-system/anexos/EMENDAS_FUNDACAO.md) — filete de acento de 3px,
ratificada em 27/07/2026 (Fase 5.2).

## Objetivo

Mensagem inline que precisa de atenção — falha ao carregar, validação
rejeitada, aviso operacional. O MESMO filete de acento lateral de 3px que o
`WarningCard` (família Cards) já usa: um dispositivo, duas famílias.

## Uso

```jsx
<Alert>
 <Alert.Title>Registry vazio (0 templates)</Alert.Title>
 <Alert.Description>Publique um modelo para começar.</Alert.Description>
</Alert>

<Alert tone="critical">
 <Alert.Title>Falha ao carregar histórico</Alert.Title>
 <Alert.Description>{erro}</Alert.Description>
</Alert>
```

Forma composta (`Alert.Title`/`Alert.Description`) e nomes soltos
(`AlertTitle`/`AlertDescription`) são o MESMO componente — mesma convenção
já usada por `Card`/`Dialog`.

## Por que sem ícone

O legado (`@/components/ui/alert`) quase sempre acompanha um ícone
(`AlertTriangle`) posicionado por seletor de irmão. O `WarningCard` — o
sibling que já usa este mesmo filete — decidiu, desde antes desta
construção, que "o filete já qualifica, o texto informa": nenhum ícone
colorido gigante. `Alert` segue a mesma regra: o filete lateral já
carrega o tom, sem precisar de um segundo sinal visual competindo com ele.

## `role="alert"`, não `role="status"`

Diferença deliberada em relação ao `WarningCard` (que é `role="status"`):
`Alert` preserva o comportamento do legado — uma região viva **assertiva**,
apropriada para falha/erro que interrompe a leitura. `WarningCard` é um
aviso inline não-bloqueante (mais parecido com uma nota de rodapé de card).
Mesma régua, papéis ARIA diferentes porque a urgência é diferente.

## Regras duras

- **sem ícone** — o filete já qualifica (ver acima);
- **dois tons só** — `attention` (default) e `critical`, mesmo vocabulário
 do `WarningCard`, sem recombinação;
- **sem sombra** — elevação vem de borda, como em toda a Fundação 2.7.

## Acessibilidade

- `role="alert"` sempre — região viva assertiva;
- `Alert.Title` é `<strong>`, `Alert.Description` é `<p>` — texto lido
 normalmente por tecnologia assistiva, nada decorativo aqui;
- verificado com jest-axe sozinho e na matriz.

## Personalização (Theme Global)

Camada 3: `--ds-alert-bg`, `--ds-alert-border`, `--ds-alert-radius`,
`--ds-alert-text` — superfície própria da família. O filete de acento
**não** tem token próprio: reaproveita `--ds-card-accent-attention`/
`--ds-card-accent-critical`/`--ds-card-accent-width`, os MESMOS do
`WarningCard` — trocar o tom crítico de um repinta o outro junto.

## Impacto UX

Um filete de 3px é discreto o bastante para não competir com o conteúdo,
e visível o bastante para qualificar a mensagem antes mesmo de ler o
texto — a mesma lição que o `KpiCard` já aplicou ao sinal (Cap. "um
alerta nunca é maior que o dado que ele qualifica").
