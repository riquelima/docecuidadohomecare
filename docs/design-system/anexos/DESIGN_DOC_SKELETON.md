# Design Doc — família `Skeleton`

**Data:** 2026-07-29
**Tipo:** família nova na Component Library (não existia antes, autônoma)
**Pendente:** ratificação formal em
[`EMENDAS_FUNDACAO.md`](EMENDAS_FUNDACAO.md).

---

## 1. Problema

`Skeleton` legado (`@/components/ui/skeleton`, 52 arquivos) é o maior consumidor restante de
qualquer família da migração. O componente traz algo que não é estilo — é lógica de
comportamento:

```js
// BUG-024 FIX: delay de 200ms antes de exibir o skeleton.
// Se o fetch completar antes de 200ms, o skeleton nunca fica visível —
// eliminando o "véu" cinza durante navegações rápidas (fetch local PocketBase).
```

Um `Skeleton` novo que só copiasse a aparência (pulso, cor, raio) e perdesse esse delay
reintroduziria o "véu cinza" que o BUG-024 já corrigiu — uma regressão de UX real, não visual.
Por isso o problema não é "recriar o pulso" (isso já existe: `CardSkeleton`, família Cards,
usa exatamente o mesmo `SKELETON_BASE`) — é "extrair o pulso para um componente autônomo
**sem perder o temporizador**".

Medindo os 52 usos reais: a média esmagadora é um retângulo puro, tamanho e raio vindos do
`className` de quem chama (`h-4 w-24`, `h-10 rounded-lg`, etc.) — sem variantes de forma
(texto/avatar/bloco) como componente separado. 6 usos aplicam `rounded-full` (avatar) só via
`className`, confirmando que a geometria já é resolvida pelo chamador, não precisa de uma prop
de variante. 7 usos já passam `delay={0}` explicitamente — todos em componentes que só
renderizam depois que o próprio pai decidiu `loading === true` (`BaseKPICardSkeleton`,
`WidgetLoadingState`, `ChartLoadingState`) — ou seja, o padrão "desligar o debounce quando já
há um gate externo" já é intencional no legado, não um acidente a limpar.

## 2. Alternativas consideradas

1. **Duplicar `SKELETON_BASE` num novo arquivo, deixando a cópia do Card como está.** Rejeitada
 — duas fontes de verdade para a mesma string de classes; um ajuste futuro no pulso
 (ex.: mudar a duração) exigiria lembrar de mudar dois lugares.
2. **Adicionar variantes de forma (`variant="text"|"circle"|"rect"`).** Rejeitada para este
 momento — nenhum dos 52 usos reais precisa disso; a geometria já é resolvida por
 `className`, e adicionar uma API que ninguém usa é o oposto do princípio "medir antes de
 construir" que orientou o `Empty`.
3. **Mover `SKELETON_BASE` para uma família `Skeleton` nova (a casa conceitual do conceito) e
 fazer `Card.classes.js` reimportar de lá — mesmo padrão que a família Cards já usa ao
 reimportar `DOT_TONS`/`DOT_PONTO` de Badge para o sinal do KPI.** Escolhida.

## 3. O que foi construído

Um componente novo, `Skeleton` (família 8):

```jsx
<Skeleton className="h-4 w-24" />
<Skeleton delay={0} className="h-10 w-10 rounded-full" /> {/* já dentro de um gate externo */}
```

- **`delay` (número, default 200)** — preserva a lógica do legado byte a byte: `useState` +
 `useEffect` com `setTimeout`, retorna `null` até o temporizador disparar. `delay={0}` pula
 o efeito e renderiza de imediato.
- **`aria-hidden="true"` sempre** — decorativo por natureza; quem hospeda anuncia o
 carregamento (`role="status"` com rótulo, mesmo padrão que `BaseKPICardSkeleton` já usa).
 Isto é uma pequena melhoria sobre o legado (que não tinha `aria-hidden` no `Skeleton`
 solto, só no container) — não muda nada visualmente, só a leitura por tecnologia
 assistiva, e não introduz nenhuma variação de comportamento visível.
- **Zero tokens novos.** `SKELETON_BASE` — pulso de 1200ms, sem varredura, `bg-ds-skeleton`,
 `rounded-ds-skeleton`, `opacity-ds-skeleton`, `motion-reduce:animate-none` — **é a mesma
 classe, mesma string**, que o `CardSkeleton` já usava desde a Fase 5. Movida para
 `Skeleton.classes.js` (a nova casa); `Card.classes.js` agora reimporta de lá com um
 `export { SKELETON_BASE } from '../Skeleton/Skeleton.classes.js'` — nenhuma duplicação,
 `CardSkeleton` continua funcionando exatamente como antes, sem nenhuma mudança de
 comportamento ou de token.

## 4. Por que é construção, não migração mecânica — e por que o refactor interno é seguro

Diferente de uma wave (Badge/Campos/Card/Dialog), `Skeleton` é família nova na superfície
pública. A única alteração num arquivo já existente e testado foi mover de onde
`SKELETON_BASE` é definido (de `Card.classes.js` para `Skeleton.classes.js`) — isto é
implementação interna, não contrato público (a política de congelamento do DS API Freeze v1
é explícita: "implementação, marcação interna, nomes de classe... NÃO estão congelados").
Confirmado seguro antes de mover:

- `SKELETON_BASE` **não é exportado** pelo barrel público (`design-system/index.js`) — só
 `CardSkeleton` (o componente) é público, e seu comportamento não mudou.
- Nenhuma prop existente de `CardSkeleton` mudou de nome, tipo ou comportamento default.
- `Skeleton` soma à superfície pública (`export { Skeleton }`) — mudança MINOR (componente
 novo), não MAJOR.

## 5. Arquivos da família

- `Skeleton.classes.js`, `Skeleton.jsx`, `Skeleton.types.d.ts`, `Skeleton.docs.md` —
 família 8.
- `Card.classes.js` — `SKELETON_BASE` é reexportado de `Skeleton.classes.js` (era definido
 ali).
- `gerarManifesto.js` — `Skeleton` consta de `FAMILIAS`; `api.manifest.json` é regenerado
 por `npm run ds:api`.
- `design-system/index.js` — `export { Skeleton }` na superfície pública.

Os 4 arquivos que referenciavam `SKELETON_BASE` não precisaram de edição: o refactor
interno é transparente para eles.

## 6. Pendência

O componente existe; os 52 arquivos que ainda usam `@/components/ui/skeleton` continuam por
migrar.
