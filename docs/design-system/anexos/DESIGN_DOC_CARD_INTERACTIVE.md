# Design Doc curto — `Card` ganha o estado `interactive` (Wave 8b)

**Data:** 2026-07-29
**Tipo:** extensão aditiva pequena à API v1 GA do Design System (`Card`, família 4/Cap. 5)
**Autorização:** decisão do usuário/orquestrador, tomada ao resolver o bloqueio de
`BaseKPICard.jsx` registrado em Wave 8 §0/§4 — ver adendo
"Wave 8b" no mesmo arquivo.
**Status:** implementado e validado em sandbox de nuvem, pré-commit. **Pendente:**
ratificação formal em `docs/design-system/anexos/EMENDAS_FUNDACAO.md` (E-0x) — esse arquivo não
está disponível neste sandbox (a cópia de trabalho usada nesta migração nunca incluiu a
pasta `docs/architecture/`), então a entrada formal de emenda fica para quando este
trabalho for revisado no repositório real. Este documento é o registro do que foi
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

## 2. Alternativas consideradas (registradas na Wave 8, resolvidas agora)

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
`AlertaSummaryCards.jsx`, migrado na Wave 8, que usa `onClick` sem `interactive` e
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
- `components.contract.test.js` (paridade CSS↔JS da camada 3) foi atualizado e continua
 verde: 197 → 200 tokens, alcance do editor de Tema Global inalterado (41) — os 3 tokens
 novos são feedback fixo de interação, não identidade de marca, e por isso não foram
 ligados ao editor (mesma lógica já registrada para o Badge não-bridgeado).

## 5. Testes adicionados/tocados

- `Card.classes.js` — `CARD_INTERATIVO` (nova constante de classes).
- `Card.jsx` — prop `interactive`, lógica de `role`/`tabIndex`/`onKeyDown`, aviso de dev
 quando `interactive` sem `onClick`.
- `Card.types.d.ts` — `interactive`/`onClick` documentados em `CardProps`.
- `Card.test.jsx` — 3 casos novos: aviso sem `onClick`; hover/foco/teclado com
 `interactive`+`onClick`, sem sombra; `onClick` sem `interactive` continua sem
 affordance nova (não regride).
- `Card.matrix.jsx` — uma linha nova ("card interativo") para a matriz visual, coberta
 pelos testes que já varrem a matriz inteira (camada exclusiva, sem valor literal no
 DOM, snapshot, axe).
- `components.js`/`components.css` — 3 tokens novos, na mesma ordem, seção "Card".
- `components.contract.test.js` — contagem total atualizada (197→200), comentário
 registrando a razão, exatamente como o precedente da Fase 9 (179→197) já fazia.
- `tailwind.config.js` — 3 entradas novas em `ds-card` (mesmo grupo dos tokens
 existentes de Card).

Nenhum teste existente foi enfraquecido ou removido para este trabalho passar.

## 6. Uso — migração habilitada por este Design Doc

Com `interactive` disponível, `BaseKPICard.jsx` (e os 6 KPI Cards que dependem dele +
`MetricWidget.jsx`) puderam ser migrados na mesma leva — ver adendo "Wave 8b" em
ERP_MIGRATION_WAVE8.md.
