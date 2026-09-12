# Design Doc curto — família `Skeleton` (Fase Feedback, construção)

**Data:** 2026-07-29
**Tipo:** construção — família nova na Component Library (não existia antes, autônoma)
**Autorização:** usuário/orquestrador decidiu a sequência da Fase Feedback após validar
Wave 8b e `Empty` no repositório real: Skeleton primeiro (52 arquivos, maior alavanca),
depois Alert. Mesmo rigor combinado: Design Doc curto, sem esperar nova autorização entre
peças salvo bloqueio real.
**Status:** implementado e validado em sandbox de nuvem, pré-commit. **Pendente:**
ratificação formal em `docs/design-system/anexos/EMENDAS_FUNDACAO.md` — mesma situação já registrada
para `interactive` (Card) e `Empty`; esse arquivo não está disponível neste sandbox.

---

## 1. Problema

`Skeleton` legado (`@/components/ui/skeleton`, 52 arquivos) é o maior arquivo restante de
qualquer família da migração. Ao investigar o componente antes de desenhar a API, achei algo
que não é estilo — é lógica de negócio:

```js
// BUG-024 FIX: delay de 200ms antes de exibir o skeleton.
// Se o fetch completar antes de 200ms, o skeleton nunca fica visível —
// eliminando o "véu" cinza durante navegações rápidas (fetch local PocketBase).
```

Um `Skeleton` novo que só copiasse a aparência (pulso, cor, raio) e perdesse esse delay
reintroduziria o "véu cinza" que o BUG-024 já corrigiu — uma regressão de UX real, não visual.
Por isso a causa raiz do trabalho aqui não é "recriar o pulso" (isso já existe: `CardSkeleton`,
família Cards, usa exatamente o mesmo `SKELETON_BASE` desde a Fase 5) — é "extrair o pulso
para um componente autônomo **sem perder o temporizador**".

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
 — duas fontes de verdade para a mesma string de classes é exatamente o tipo de duplicação
 que o CT-DS-02 (uma única classe por propriedade) existe para prevenir; um ajuste futura no
 pulso (ex.: mudar a duração) exigiria lembrar de mudar dois lugares.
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

- **`delay` (número, default 200)** — preserva o BUG-024 byte a byte na lógica: `useState` +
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
- Os únicos 4 arquivos no repositório que referenciam `SKELETON_BASE` foram checados um a
 um: `Card.classes.js` (agora reimporta), `Card/variants.jsx` (importa de `Card.classes.js`,
 caminho inalterado), `Card/__browser__/card.spec.ts` (idem) e
 `ct-ds-02-uma-classe-por-propriedade.test.js` (acessa via `card.SKELETON_BASE`, que
 continua existindo porque `Card.classes.js` reexporta) — **nenhum precisou de edição**.
- Nenhuma prop existente de `CardSkeleton` mudou de nome, tipo ou comportamento default.
- `Skeleton` soma à superfície pública (`export { Skeleton }`) — mudança MINOR (componente
 novo), não MAJOR.

## 5. Testes adicionados

- `Skeleton.classes.js`, `Skeleton.jsx`, `Skeleton.types.d.ts`, `Skeleton.docs.md` —
 componente novo, família 8.
- `Skeleton.test.jsx` — não renderiza antes de 200ms (fake timers) · aparece depois do delay
 · `delay={0}` aparece de imediato · `aria-hidden` sempre · `motion-reduce:animate-none` ·
 geometria vem do `className` do chamador · **é literalmente a mesma referência de classe
 que `Card.classes.js` exporta** (`SKELETON_BASE === SKELETON_BASE_DO_CARD`) · consumo
 exclusivo de camada 3 · nenhum valor literal no DOM · jest-axe na matriz.
- `Skeleton.matrix.jsx` — 4 linhas (linha de texto · bloco · avatar circular · parágrafo com
 larguras irregulares).
- `Card.classes.js` — `SKELETON_BASE` agora reexportado de `Skeleton.classes.js` (era
 definido ali).
- `components.contract.test.js` — nova seção "camada 3 — família Skeleton": confirma ZERO
 tokens novos e que os 2 tokens (`--ds-skeleton-bg`/`--ds-skeleton-radius`) continuam
 exatamente os mesmos valores de antes — guarda de regressão contra duplicação futura.
- `gerarManifesto.js` — `Skeleton` adicionado a `FAMILIAS`; `api.manifest.json` regenerado.
- `ct-ds-03-api-publica.test.js` — `Skeleton` na lista de componentes públicos; "oito
 famílias" no manifesto (era sete, com Empty); contagem de exports públicos atualizada
 (61→62).
- `design-system/index.js` — `export { Skeleton }` na superfície pública.

Nenhum teste existente foi enfraquecido, removido ou precisou de correção de comportamento
para este trabalho passar — os 4 arquivos que referenciavam `SKELETON_BASE` continuaram
verdes sem edição, confirmando que o refactor interno foi mesmo transparente.

## 6. Pendências e próximo passo

Mesma nota do `Empty`: este passo constrói o componente, **não migra os 52 arquivos
legados** — essa migração é trabalho futuro, a propor separadamente. Sequência decidida:
depois deste, `Alert` (10 arquivos) — com o filete de 3px da E-02 já ratificado desde
27/07/2026 (Fase 5.2, confirmado pelo usuário/orquestrador no repositório real), então sem
decisão de arquitetura pendente para aplicar o mesmo dispositivo que `WarningCard` já usa.
