# Cards — Família 4

**DS v1.0.0** · Especificação: Biblioteca Cap. 5 · `API_REFERENCE.md` §4
Decisões: [ADR-DS-002](../../../../../../docs/design-system/adrs/ADR-DS-002-Theme-Global-Como-Editor-de-Tokens.md) · [E-02](../../../../../../docs/design-system/anexos/EMENDAS_FUNDACAO.md)

## Objetivo

Agrupar informação que é lida junta.

## Anatomia

```
┌─────────────────────────────────────┐
│ Título [ação] │ cabeçalho 36 · hairline embaixo
├─────────────────────────────────────┤
│ │ inset 16
│ conteúdo │
│ │
└─────────────────────────────────────┘ borda surface 1px · raio 4 · SEM SOMBRA
```

Raio 6 quando o card flutua sobre o conteúdo (`floating`).

## Regras duras

- **card não define margem externa** — espaçamento é do container;
- **card não aninha card** — aninhar dispara aviso em desenvolvimento;
- **um assunto por card**;
- **no máximo uma ação no cabeçalho**;
- **sem sombra.** Elevação estrutural vem de borda (Fundação 2.7). Se dois cards adjacentes precisam de sombra para se distinguir, o problema é o espaçamento do container.

## Componentes

| Componente | Papel |
|---|---|
| `Card` + `Card.Header` / `Card.Body` / `Card.Footer` | a superfície e suas três regiões |
| `KpiCard` | um número que decide algo |
| `StatisticCard` | o mesmo número, com a série como protagonista |
| `SummaryCard` | pares rótulo/valor, com uma ação no cabeçalho |
| `InfoCard` | um assunto, um texto |
| `WarningCard` | mensagem inline com filete de acento lateral |
| `EmptyCard` | o estado vazio, com o próximo passo |
| `CardSkeleton` | a forma do card enquanto o dado não chega |
| `Sparkline` | a série, em cinza, com o ponto corrente na marca |

Todos compõem `Card` — nenhum reimplementa a superfície. Mudar o raio do card muda os oito de uma vez.

## KpiCard

```jsx
<KpiCard
 label="Plantões hoje"
 value="47"
 unit="plantões"
 signal="attention"
 context="2 sem cobertura"
 delta={{ value: '6 no mês', direction: 'up', tone: 'positive' }}
 series={[812, 848, 866, 891, 903, 927]}
/>
```

**O sinal é um ponto junto ao rótulo — nunca uma barra.** O Turno 4 removeu a barra de 3px daqui porque ela pesava mais que o próprio dado: *um alerta nunca é maior que o dado que ele qualifica*. O ponto é o `StatusDot` da família 3, **composto**, não recriado — um sinal, um tamanho, em todo o produto.

**Proibido:** barra como sinal de alerta · KPI sem unidade (avisa em dev) · gradiente de fundo.

O **tom do delta é do negócio, não da direção**: inadimplência que cai é `positive` mesmo com a seta para baixo. E a direção aparece em **forma** (▲ ▼ —), não só em cor.

Card com `onClick` vira alvo operável por teclado — `role="button"`, `tabIndex`, Enter e Espaço.

## WarningCard — o filete de 3px

Filete de acento lateral na cor do tom, resto neutro. É **outro dispositivo** que a borda de contorno: a regra "1px sempre, 2px só em foco" do Cap. 2.7 trata de contorno; este é acento de mensagem, e existe em `WarningCard`, `Alert` e `Toast`. Registrado em [E-02](../../../../../../docs/design-system/anexos/EMENDAS_FUNDACAO.md) — aguardando ratificação.

`tone` tem duas famílias, nunca combinadas no mesmo card:

- **severidade** — `attention` · `critical` · `positive` · `info` — quão grave é a mensagem;
- **taxonomia de negócio** (SDP-PO-015, 2026-08-16) — `recebimento` · `pagamento` · `documento` · `assistencial` · `conflito` — a qual domínio o card pertence. Ver "Cards de contagem/categoria" abaixo.

## Cards de contagem/categoria (SDP-PO-015, 2026-08-16)

Padronização global: qualquer card de CONTAGEM que represente claramente uma categoria de negócio segue a mesma linguagem visual da Central de Alertas (`components/AlertaSummaryCards.jsx`, a implementação de referência) —

- superfície branca do `Card` + borda hairline padrão (nunca fundo pintado);
- **filete de acento** lateral de 3px, na cor da categoria, **sempre visível** — inclusive com contagem zero: é o filete que mantém a identidade do card em repouso;
- **círculo do ícone** assume a tinta da categoria (`CARD_TINT_TONS`) **só quando há ocorrência** (contagem > 0); zerado, o ícone fica neutro (`bg-ds-badge-neutral-bg`);
- **o número é sempre a tinta principal do texto** (`text-ds-kpi-value`) — nunca a cor da categoria, nem quando a contagem é zero.

```jsx
import { CARD_ACENTO, CARD_ACENTO_TONS, CARD_TINT_TONS } from '@/design-system/primitives/Card/Card.classes.js';

<Card className={cx(CARD_ACENTO, CARD_ACENTO_TONS.pagamento)}>
 <Card.Body className="flex items-center justify-between">
 <div>
 <p className="text-ds-kpi-label">Pagamento Profissional</p>
 <p className="text-ds-kpi-value">{total}</p>
 </div>
 <div className={cx('rounded-full p-2', total > 0 ? CARD_TINT_TONS.pagamento.bg: 'bg-ds-badge-neutral-bg')}>
 <Icon className={total > 0 ? CARD_TINT_TONS.pagamento.fg: ''} />
 </div>
 </Card.Body>
</Card>
```

**Card genérico, sem categoria de negócio clara, continua neutro** — a regra nunca foi "toda contagem ganha cor", é "toda contagem que representa uma das cinco categorias ganha o filete daquela categoria". `BaseKPICard`/`KpiCard` (métrica única de negócio, não contagem por categoria) continuam sem filete, por decisão anterior e não revogada.

Até 16/08/2026 este filete era uma exceção única e nomeada, só para a Central de Alertas — ver o comentário histórico em `Card.classes.js` para o registro completo da decisão.

## EmptyCard — nomeia o próximo passo

```jsx
<EmptyCard
 title="Nenhum plantão hoje"
 description="Cadastre o primeiro paciente e a escala aparece aqui automaticamente."
 action={<Button variant="primary">Cadastrar paciente</Button>}
/>
```

O estado vazio é a **primeira tela** de todo cliente novo, não uma exceção. O título nomeia o próximo passo, nunca a ausência — "Nenhum plantão hoje" + ação, jamais "Sem dados". Título que nomeia a ausência dispara aviso em desenvolvimento.

`action` é obrigatório: empty state sem saída é beco. É também a única aparição autorizada de gradiente em área de conteúdo (`--ds-gradient-quiet`).

## Estado interativo (`interactive`, Wave 8b)

```jsx
<Card interactive onClick={() => abrirDetalhe(id)}>
 <Card.Body>…</Card.Body>
</Card>
```

Card clicável precisa de affordance de hover/foco — mas o Cap. 5 proíbe sombra por
decreto, inclusive para sinalizar interação. `interactive` resolve isso com o mesmo
vocabulário da superfície: destaque de hover vem de **borda** (escurece) e **fundo**
(tinta neutra), nunca de elevação por sombra. O anel de foco (2px, só em `:focus-visible`) usa a
mesma cor do `Button`. Sem `interactive`, `onClick` continua passando direto — nenhuma
affordance nova, comportamento idêntico ao de antes desta prop.

**Hover padronizado (SDP-PO-015, 2026-08-16):** todo card `interactive` ganha, além do
reforço de borda/fundo, um nudge vertical de 1px (`hover:-translate-y-px`) — a mesma
"elevação discreta" que `AlertaSummaryCards.jsx` já usa em produção (`hover:-translate-y-1`,
versão mais pronunciada por ser um bloco maior), sem crescer o card nem deslocar os
vizinhos. `motion-reduce:` zera a transição e o deslocamento. Card **informativo** (não
clicável, mas com destaque sutil ao passar o mouse) usa `CARD_INFORMATIVO` — só reforço de
borda, sem `cursor-pointer` nem anel de foco, composição manual no ponto de uso (não é uma
prop nova do `Card` nesta rodada).

**Exige `onClick`** — `interactive` sem `onClick` avisa em desenvolvimento (card
"clicável" sem ação não faz sentido) e não recebe `role`/`tabIndex`. Com os dois,
o card vira alvo operável por teclado (Enter/Espaço), mesma regra que já valia só
para o `KpiCard` (Cap. 14: qualquer alvo clicável precisa ser operável por teclado) —
agora disponível em qualquer `Card`.

## Acessibilidade

- `Card` é `<section>`; cabeçalho é `<header>`, rodapé é `<footer>`. Com `interactive`
 (Wave 8b), o host vira `<div role="button">` — achado de axe-core: `role="button"` num
 `<section>` viola `aria-allowed-role` (ARIA só permite esse papel em elemento
 genérico); sem `interactive`, o host continua `<section>`, sempre;
- `SummaryCard` usa `<dl>/<dt>/<dd>` — pares rótulo/valor são lista de definição;
- `WarningCard` é anunciado como `role="status"`;
- `Sparkline` tem `role="img"` e rótulo acessível — gráfico sem nome não informa;
- `CardSkeleton` é `aria-hidden`: o texto de carregamento pertence ao container ("Carregando pacientes");
- card clicável é operável por teclado.

Verificado com jest-axe em todos os componentes e na matriz completa.

## Correto / incorreto

**Correto:** um assunto por card · cabeçalho com no máximo uma ação · KPI com valor, delta e contexto · empty com verbo.

**Incorreto:** card dentro de card · sombra para separar cards adjacentes · KPI sem unidade · gradiente de fundo · "Sem dados disponíveis".

## Personalização (Theme Global)

Camada 3: `--ds-card-*`, `--ds-kpi-*`, `--ds-empty-*`, `--ds-sparkline-*`, `--ds-skeleton-*`. Trocar `--ds-card-border` repinta os cards sem tocar em `--ds-border-surface`, que continua servindo tabela e container.

## Impacto UX

KPI com delta e contexto responde "e daí?" sem exigir clique — a diferença entre painel que informa e painel que decide.
