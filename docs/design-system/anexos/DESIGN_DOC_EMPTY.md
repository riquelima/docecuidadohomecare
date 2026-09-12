# Design Doc curto — família `Empty` (Fase Feedback, construção)

**Data:** 2026-07-29
**Tipo:** construção — família nova na Component Library (não existia antes)
**Autorização:** usuário autorizou o início da Fase Feedback (Skeleton/Alert/Empty) após o
fechamento da Wave 8b; ao apresentar o levantamento inicial, o usuário escolheu começar por
`Empty` e usar Design Doc curto por família (em vez de ADR completo) neste primeiro passo.
**Status:** implementado e validado em sandbox de nuvem, pré-commit. **Pendente:**
ratificação formal em `docs/design-system/anexos/EMENDAS_FUNDACAO.md` — esse arquivo não está
disponível neste sandbox (mesma situação já registrada no
[Design Doc do `interactive`](DESIGN_DOC_CARD_INTERACTIVE.md)); a entrada formal fica para
quando este trabalho for revisado no repositório real.

---

## 1. Problema

A família Feedback (Skeleton, Alert, Empty) ainda não existe na Component Library — é
construção, não migração mecânica. `Empty` foi o ponto de partida escolhido. Antes de
desenhar a API, foi feito um levantamento do `Empty` **legado**
(`@/components/ui/empty`, 9 arquivos) e do que a Component Library já tinha:

- **Já existia parcialmente**: `EmptyCard` (família Cards, §7m) já resolve "o estado vazio
 é a primeira tela de todo cliente novo" — Card completo, com borda, `action`
 obrigatória, e o `--ds-empty-bg` (gradiente quiet) reservado como "a única aparição
 autorizada de gradiente em área de conteúdo" (`Card.docs.md`).
- **Não existia**: uma forma **embutível** — sem a superfície do Card — para usar dentro de
 um espaço que já tem dono (painel, tabela, widget).

Medindo os 9 usos reais do `Empty` legado, nenhum tinha um botão de próximo passo — todos
são indicadores secundários: `DocumentCenterPreviewPanel` ("nenhum documento selecionado"),
`DocumentCenterList`/`PublicacoesPage`/`PainelPage` (busca sem resultado), `RecebimentosPage`
(tabela vazia), `WidgetStates`/`ChartStates` (estado vazio e de erro de widgets/gráficos) e
`BaseKPICard` (empty interno do KPI). Migrar esses 9 arquivos para `EmptyCard` exigiria
`action` em todos — inventando botões que não existem hoje só para satisfazer a API, o que
não é o problema que essas telas têm.

## 2. Alternativas consideradas

1. **Estender o `EmptyCard` para aceitar `action` opcional.** Rejeitada — misturaria dois
 papéis num componente só: "primeira tela, sempre com Card e sempre com ação" deixaria de
 ser uma regra confiável se a mesma API também servisse o caso sem ação nem Card.
2. **Migrar os 9 usos para `EmptyCard`, com `action` inventada.** Rejeitada — nenhuma das 9
 telas tem um próximo passo real hoje; forçar um botão seria UX pior que o legado, só
 para caber numa API que não é a certa para o caso.
3. **Criar `Empty`, uma família nova (7), irmã embutível do `EmptyCard`: mesmo vocabulário
 visual, sem superfície, `action` opcional.** Escolhida.

## 3. O que foi construído

Um componente novo, `Empty` (família 7):

```jsx
<Empty
 icon={<Inbox />}
 title="Nenhum recebimento encontrado"
 description="Recebimentos são gerados pelo fechamento da Competência."
/>
```

- **Sem borda, raio ou fundo** — quem hospeda (painel, célula de tabela, card já existente)
 já tem essas três coisas; `Empty` só entrega ícone + título + texto + ação opcional.
- **`action` é opcional** — diferença deliberada em relação ao `EmptyCard`, que a exige.
- **`tone`: `'neutral'` (default) | `'critical'`** — tinge só o chip do ícone, para o mesmo
 componente cobrir tanto "vazio" quanto "erro" (como `WidgetErrorState`/`ChartErrorState`
 legados já faziam, tingindo o ícone de vermelho sem duplicar o componente).
- **Reaproveita `--ds-empty-title`/`--ds-empty-text`** já existentes (família Cards) — a
 mesma mensagem visual do `EmptyCard`, só sem a superfície; trocar a cor do título de um
 troca a do outro.
- **NÃO reaproveita `--ds-empty-bg`** (o gradiente quiet) — esse token continua exclusivo do
 `EmptyCard`, por decisão já registrada em `Card.docs.md`.
- 6 tokens novos, todos do chip do ícone: tamanho e raio (camada 1: `--ds-radius-md`) e os
 dois tons, reaproveitando os SEMÂNTICOS de camada 2 que Badge e Card já usam
 (`--ds-semantic-neutral-bg/fg`, `--ds-semantic-critical-bg/fg`) — nenhum tom novo no
 produto.
- Título que nomeia a ausência ("Sem dados") avisa em desenvolvimento — mesma régua do
 `EmptyCard`. Verificado contra os 9 usos reais: nenhum dispara o aviso hoje (os títulos já
 nomeiam o que aconteceu — "Nenhum documento encontrado", "Nenhum recebimento
 encontrado" — só os *defaults* de `WidgetEmptyState`/`ChartEmptyState`, que ainda dizem
 "Sem dados para exibir", ficam registrados aqui como um ajuste de cópia recomendado para
 uma migração futura, não bloqueador desta construção).

## 4. Por que é construção, não extensão

Diferente do `interactive` do Card (Wave 8b, uma prop nova num componente congelado),
`Empty` é uma família **inteiramente nova** na superfície pública — por isso o processo
formal (Design Doc, e futuramente ADR/emenda) se aplica com mais peso aqui: um componente
novo define um vocabulário que vai valer para toda migração futura da família Feedback, não
só resolve um bloqueio pontual.

- Nenhum componente existente mudou. `EmptyCard`, `CardSkeleton` e todo o resto da família
 Cards continuam intactos.
- `Empty` soma à superfície pública (`export { Empty }`) — mudança MINOR pela política do DS
 API Freeze v1 (componente novo), não MAJOR.
- Os 6 tokens novos não tocam nenhum token existente; `alcance do editor de Tema Global`
 permanece em 41 (não bridgeados, mesmo raciocínio do `interactive`: geometria e tom
 fixos, não identidade de marca).

## 5. Testes adicionados

- `Empty.classes.js`, `Empty.jsx`, `Empty.types.d.ts`, `Empty.docs.md` — componente novo,
 família 7.
- `Empty.test.jsx` — superfície sem borda/raio/fundo, renderização de ícone/título/
 descrição/ação, ícone ausente não renderiza chip, `action` opcional não avisa, título que
 nomeia a ausência avisa, tons neutral/critical, consumo exclusivo de camada 3, nenhum
 valor literal no DOM, sem margem externa, jest-axe sozinho e na matriz.
- `Empty.matrix.jsx` — 4 linhas (sem ícone/ação · com descrição · com ação · tom crítico).
- `components.js`/`components.css` — 6 tokens novos (`--ds-empty-icon-*`).
- `components.contract.test.js` — nova seção "camada 3 — família Empty" (sem sombra,
 reaproveita semânticos de camada 2, geometria vem de camada 1, só dois tons); contagem
 total atualizada (200→206), `alcance do editor` inalterado (41).
- `tailwind.config.js` — 4 entradas de cor em `ds-empty` + 2 de geometria (altura/largura e
 raio do chip do ícone).
- `gerarManifesto.js` — `Empty` adicionado a `FAMILIAS`; `api.manifest.json` regenerado
 (`npm run ds:api`).
- `ct-ds-03-api-publica.test.js` — `Empty` na lista de componentes públicos; "sete
 famílias" no manifesto (era seis).
- `design-system/index.js` — `export { Empty }` na superfície pública.

Nenhum teste existente foi enfraquecido ou removido para este trabalho passar.

## 6. Pendências e próximo passo

A construção de `Empty` **não inclui a migração** dos 9 arquivos legados — este documento
registra o componente pronto para uso; a migração real (trocar `@/components/ui/empty` por
`@/design-system` nos 9 arquivos) é trabalho de uma wave/leva futura, análoga às Waves 6-9,
a ser proposta e aprovada separadamente. Seguem no roteiro da Fase Feedback: `Skeleton`
(maior alavanca, 52 arquivos, exige preservar o delay de 200ms do `BUG-024`) e `Alert`
(10 arquivos, e a decisão pendente do filete de 3px — E-02 — que `Card.docs.md` já registra
como previsto também para `Alert`/`Toast`).
