# Design Doc — o estado `interactive` do `Card`

**Data:** 2026-07-29
**Tipo:** extensão aditiva à API v1 do Design System (`Card`, família 4/Cap. 5)
**Pendente:** ratificação formal em
[`EMENDAS_FUNDACAO.md`](EMENDAS_FUNDACAO.md) (E-0x). Este documento é o registro do que foi
decidido e por quê, para servir de base a essa entrada quando ela for feita.

---

## 1. Problema

`BaseKPICard.jsx` (legado, `@/components/ui/card`) sinaliza que um KPI card é clicável
mudando a sombra no hover via JavaScript imperativo:

```js
onMouseEnter={clickable ? (e) => { e.currentTarget.style.boxShadow = SHADOWS.lg; }: undefined}
onMouseLeave={clickable ? (e) => { e.currentTarget.style.boxShadow = SHADOWS.md; }: undefined}
```

O `Card` do Design System **não tem sombra — por decreto** (Cap. 5: *"elevação
estrutural vem de borda, nunca de sombra"*). Migrar este componente sem substituto
deixaria 6 KPI Cards especializados (`ClinicalKPICard`, `CoverageKPICard`, `CRMKPICard`,
`DocumentKPICard`, `FinancialKPICard`, `OperationalKPICard`) + `MetricWidget.jsx` sem
NENHUMA affordance de hover — uma regressão de interação, não só de estética, já que o
padrão visual "isto é clicável" desapareceria do produto inteiro de uma vez, em qualquer
tela que use esses componentes.

## 2. Alternativas consideradas

1. **Remover o feedback de hover e seguir sem substituto.** Rejeitada pelo usuário —
 perda de affordance real, não cosmética.
2. **Excluir `BaseKPICard.jsx` da migração para sempre.** Rejeitada — mantém uma família
 inteira de KPI Cards presa ao legado indefinidamente, sem necessidade.
3. **Adicionar ao `Card` do DS um estado `interactive` que sinaliza clicabilidade por
 borda/fundo, nunca sombra.** Escolhida.

## 3. O que foi construído

Uma prop nova, `interactive` (boolean, default `false`), opt-in, em `Card`:

```jsx
<Card interactive onClick={() => abrirDetalhe(id)}>
 <Card.Body>…</Card.Body>
</Card>
```

Quando `true` **e** `onClick` está presente:
- `cursor-pointer` + transição de cor;
- hover: borda escurece (`--ds-card-interactive-border-hover`, mesmo valor que o `Field`
 já usa para hover de borda — `--ds-color-neutral-400`) e o fundo ganha uma tinta neutra
 sutil (`--ds-card-interactive-bg-hover`, mesmo valor que `Button`/`Select` já usam para
 hover neutro — `--ds-color-neutral-50`);
- foco: anel de 2px só em `:focus-visible` (`--ds-card-interactive-ring`, mesma cor do
 anel do `Button` — `--ds-color-teal-700`), nunca em clique de mouse (Cap. 14);
- `role="button"`, `tabIndex={0}` e `onKeyDown` (Enter/Espaço) — o card vira operável por
 teclado, mesma regra que já existia só para o `KpiCard` (Cap. 14: "qualquer alvo
 clicável precisa ser operável por teclado"), agora disponível em qualquer `Card`.

Sem `interactive`, `onClick` continua passando direto (via `...rest`, como sempre) —
**nenhum comportamento muda para quem já usa `onClick` sem essa prop** (ex.:
`AlertaSummaryCards.jsx`, que usa `onClick` sem `interactive` e
continua idêntico).

**Por que não reaproveitar o `KpiCard`, que já faz algo parecido:** o `KpiCard` já
implementa seu próprio `role`/`tabIndex`/`onKeyDown` quando recebe `onClick` — mas não
tinha NENHUM destaque visual de hover (só o comportamento de teclado). Este trabalho não
tocou `KpiCard.jsx`: ele continua funcionando exatamente como antes (zero risco de
regressão num componente já testado e em produção). `interactive` é uma capacidade nova
no `Card` base, para quem precisa de card clicável fora do formato KPI — como
`BaseKPICard.jsx` e os componentes que dependem dele.

## 4. Por que é aditiva, não estrutural

- Nenhuma prop existente mudou de nome, tipo ou comportamento default.
- Nenhum consumidor existente (Waves 6-9, ~89 arquivos migrados) precisa de qualquer
 alteração para continuar funcionando — `interactive` é opt-in.
- Os 3 tokens novos (`--ds-card-interactive-border-hover`,
 `--ds-card-interactive-bg-hover`, `--ds-card-interactive-ring`) reaproveitam valores de
 cor **já existentes** na camada 1 (`--ds-color-neutral-400`, `--ds-color-neutral-50`,
 `--ds-color-teal-700`) — não introduzem nenhum tom novo no produto, só um novo *nome* de
 token para um uso já estabelecido em outros componentes.
- Não usa sombra em nenhum momento — a regra "sem sombra nunca" do Cap. 5 permanece
 intacta, inclusive para o novo estado.

## 5. Arquivos tocados

- `Card.classes.js` — `CARD_INTERATIVO` (constante de classes).
- `Card.jsx` — prop `interactive`, lógica de `role`/`tabIndex`/`onKeyDown`, aviso de dev
 quando `interactive` vem sem `onClick`.
- `Card.types.d.ts` — `interactive`/`onClick` documentados em `CardProps`.
- `components.js`/`components.css` — 3 tokens, na mesma ordem, seção "Card".
- `tailwind.config.js` — 3 entradas em `ds-card` (mesmo grupo dos demais tokens de Card).

## 6. Uso

Com `interactive` disponível, `BaseKPICard.jsx` (e os 6 KPI Cards que dependem dele, mais
`MetricWidget.jsx`) puderam ser migrados para o `Card` do Design System.
