# Skeleton — Família 8

**DS v1.0.0** · Especificação: `API_REFERENCE.md` §8 · Cap. 12 · Fase Feedback (construção)
Decisão: [Design Doc](../../../../../../docs/design-system/anexos/DESIGN_DOC_SKELETON.md)

## Objetivo

Espelhar a FORMA do que ainda não chegou. Mesma classe visual que o
`CardSkeleton` (família 4) já usa — de fato, a mesma classe: `SKELETON_BASE`
mora aqui agora, e `CardSkeleton` reimporta daqui.

## Uso

```jsx
<Skeleton className="h-4 w-24" />
<Skeleton className="h-10 w-10 rounded-full" /> {/* avatar */}
```

Tamanho e forma vêm do `className` do chamador (altura, largura, raio) — o
`Skeleton` não impõe geometria própria, só a superfície pulsante. Mesma
convenção do legado (`@/components/ui/skeleton`): quem sabe o tamanho do
dado que vai chegar é quem chama, não o componente.

## O delay de 200ms (BUG-024)

```jsx
<Skeleton /> {/* delay=200 por padrão */}
<Skeleton delay={0} /> {/* já dentro de um gate de loading decidido pelo pai */}
```

Por padrão, o `Skeleton` não aparece nos primeiros 200ms. Se o dado chegar
antes disso — comum em fetch local (PocketBase) —, o skeleton nunca chega a
ser visível: elimina o "véu" cinza de navegações rápidas. Este comportamento
existia no legado (BUG-024) e foi preservado aqui, byte a byte na lógica.

Use `delay={0}` quando o `Skeleton` já está atrás de um `if (loading)` que o
próprio chamador decidiu — não faz sentido debouncar duas vezes. É o padrão
que `BaseKPICardSkeleton`, `WidgetLoadingState` e `ChartLoadingState` (Fase
Feedback, migração futura) já usam.

## Regras duras

- **decorativo, nunca informativo** — o `Skeleton` é `aria-hidden` sempre;
 quem hospeda anuncia o carregamento (`role="status"` com rótulo, ex.
 "Carregando pacientes" — mesmo padrão que `BaseKPICardSkeleton` já usa);
- **sem varredura brilhante** — pulso de opacidade só, nunca um brilho que
 atravessa a superfície (Cap. 12);
- **reduced-motion vira estático** — `motion-reduce:animate-none`, herdado
 do mesmo `SKELETON_BASE` do `CardSkeleton`.

## Acessibilidade

- `aria-hidden="true"` por padrão — decorativo, nunca a fonte da mensagem de
 carregamento;
- `prefers-reduced-motion` remove a animação, mantendo a forma estática;
- verificado com jest-axe sozinho e na matriz.

## Personalização (Theme Global)

Camada 3: `--ds-skeleton-bg`, `--ds-skeleton-radius` — os MESMOS tokens que o
`CardSkeleton` já usava desde a Fase 5; nenhum token novo nesta construção.
Trocar `--ds-skeleton-bg` repinta os dois de uma vez.

## Impacto UX

O delay de 200ms é pequeno o bastante para nunca ser percebido como atraso,
e grande o bastante para eliminar o "flash" de skeleton em fetches
instantâneos — que lê como um bug de piscar tela, não como um estado de
carregamento de verdade.
