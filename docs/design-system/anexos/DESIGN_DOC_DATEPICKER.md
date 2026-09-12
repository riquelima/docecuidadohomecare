# Design Doc — DatePicker (Família 10)

**Status:** Construído · 2026-07-29
**Fase:** Data Entry Avançado (construção) — primeira das cinco peças
(DatePicker, Currency, Checkbox, Radio, Switch)
**Decisão de camada:** [ADR-DS-008](../adrs/ADR_DS_008_DATEPICKER_OVERLAY.md)

## 1. Problema

O legado (`apps/web/src/components/ui/date-picker.jsx` +
`calendar.jsx`) resolve um problema real: o `<input type="date">` nativo do
navegador tem rolagem de ano pouco funcional para datas antigas (o caso mais
comum no domínio é data de nascimento — anos 1930–2010), então a base já
substituiu o nativo por um calendário próprio em **60 call sites reais**
(medido: `grep -rn "<DatePicker" apps/web/src --include="*.jsx"`, excluindo
`design-system/`).

Antes de construir a Família 10, medi o uso real desses 60 call sites para
não desenhar API além do que o produto de fato precisa:

- `fromYear` / `toYear` — **0 usos fora da própria definição do componente**
 legado (só aparecem dentro de `date-picker.jsx`, nunca em um call site);
- `placeholder` customizado — **0 usos** nos 60 call sites (todos aceitam o
 padrão `dd/mm/aaaa`);
- intervalo (`range`) ou múltiplas datas — **nenhum uso**: todo call site
 liga a um único campo de formulário, um único valor `'YYYY-MM-DD'`.

Ou seja: o problema real é "um calendário, uma data, sem o defeito de
rolagem de ano do nativo" — não mais que isso.

## 2. Alternativas consideradas

### 2.1 Gatilho: envolver o `Button` (como o legado faz) vs. reaproveitar a casca de Campo

O legado usa um `<Button variant="outline">` como gatilho. Considerei manter
essa decisão por fidelidade 1:1, mas o `Button.BASE` força
`justify-content: center`, incompatível com a exibição de valor
alinhado-à-esquerda + ícone que este controle precisa (o mesmo motivo pelo
qual o `Select`, Família 5, já havia rejeitado o `Button` como gatilho).

**Decisão: reaproveitar a casca da família Campos diretamente**
(`INVOLUCRO_BASE`, `TAMANHOS_LINHA`, `classesDoCampo`, `HOVER_EDITAVEL` de
`Field.classes.js`) — a mesma extensão do padrão "um X é um campo" que o
`Select` já estabeleceu ("um select é um campo"). Consequência prática: repintar
a borda de foco de um campo pelo Theme Global repinta o `DatePicker` junto,
para sempre, sem precisar lembrar de um terceiro lugar.

### 2.2 Navegação de mês/ano: `<select>` nativo, combo próprio, ou o `Select` da própria biblioteca

O legado usa dois `<select>` nativos sem estilo para mês/ano. Construir uma
segunda implementação de combo só para o cabeçalho do calendário duplicaria
lógica que o `Select` (Família 5) já resolve — incluindo teclado, estado
aberto/fechado e acessibilidade.

**Decisão: reaproveitar o `Select` publicado da própria biblioteca**
diretamente, dentro do cabeçalho do painel. Isso também exercita, pela
primeira vez em produção, um overlay dentro de outro overlay — o `Select`
abre seu próprio painel por cima do painel do `DatePicker` — cenário que a
pilha de `useDismiss` (Fase 8, ADR-DS-005) já foi desenhada para suportar
(`ehCamadaDoTopo`: só a camada mais alta responde a clique-fora/Escape).

### 2.3 Camada flutuante: `position: absolute` simples vs. a infraestrutura de Overlay (Fase 8)

Construir o painel com posicionamento absoluto simples reintroduziria
exatamente o defeito que a Fase 8 corrigiu no `Select`: painel recortado por
`overflow: hidden` de um ancestral, ou capturado como conteúdo editável
dentro do TipTap quando usado em formulários ricos.

**Decisão: reaproveitar a MESMA infraestrutura interna do Select**
(`overlay/useOverlay`, `OverlayPortal`, `useAnchoredPosition`,
`useDismiss`) — nenhuma segunda implementação de portal, posicionamento ou
descarte. Isso tornou `DatePicker` a **segunda** família pública sobre essa
infraestrutura (depois de `Dialog`, Fase 9) — uma decisão estrutural real,
sinalizada pelo próprio contrato (`ct-ds-03-api-publica.test.js`), tratada
em [ADR-DS-008](../adrs/ADR_DS_008_DATEPICKER_OVERLAY.md) em vez de um ajuste
silencioso de regex. Ver esse ADR para o raciocínio completo.

### 2.4 Formato do `onChange`: evento vs. valor

Como `DatePicker` não envolve um `<input>` nativo (é um botão que abre um
painel, como o `Select`), segui a régua que o `Select` já fixou: controles
NÃO-nativos da biblioteca expõem `onChange(valor: string)`, não
`onChange(evento)`. Migração de um call site legado troca
`e => setX(e.target.value)` por `iso => setX(iso)` — mecânica, mas
deliberada, não um efeito colateral.

## 3. O que foi construído

- `DatePicker.jsx` — componente principal (gatilho + painel + grade de dias
 + navegação de mês/ano via `Select` + rodapé Limpar/Hoje);
- `useDatePickerPanel.js` — gancho de comportamento específico da família,
 espelhando a estrutura de `useListbox.js` (Select): compõe `useOverlay`
 genérico com navegação de mês/ano, grade de 42 dias (6 semanas, sempre —
 para o painel nunca "pular" de altura ao trocar de mês, correção que o
 legado já tinha e que esta construção preserva), limites de ano, e o
 padrão de teclado WAI-ARIA APG "Date Picker Dialog" completo (setas movem
 dia/semana, Home/End vão ao início/fim da semana visível, PageUp/PageDown
 trocam mês, Shift+PageUp/PageDown trocam ano, Enter/Espaço escolhem,
 Escape fecha);
- `DatePicker.classes.js` — painel (camada 3 própria, convenção de
 superfície igual ao painel do Select) + grade de dias (`classesDoDia` com
 precedência desabilitado > selecionado > hoje > fora-do-mês > repouso,
 mesma lógica de "a pista mais forte vence" que `classesDaOpcao` do Select
 já usa);
- `DatePicker.types.d.ts`, `index.js`, `DatePicker.docs.md`;
- `__visual__/DatePicker.matrix.jsx` (4 estados: sem valor, com valor,
 desabilitado, faixa de ano restrita);
- `DatePicker.test.jsx` — 32 testes: conversão ISO, reaproveitamento de
 Campo/Select, abrir/escolher/limpar/hoje, navegação de mês/ano, setas de
 navegação, teclado APG completo, limites `fromYear`/`toYear`, reabertura
 reseta para o mês da data selecionada, `classesDoDia` unitário,
 acessibilidade (`aria-current`, `aria-pressed`, jest-axe na matriz),
 consumo só-por-camada-3, ausência de literais no DOM da matriz fechada;
- 16 tokens novos de camada 3 (`--ds-datepicker-*`), dois deles literais
 autorizados (`--ds-datepicker-cell-size: 1.45rem`,
 `--ds-datepicker-nav-button-size: 1.5rem`), medidos diretamente do CSS de
 produção do `DatePicker` legado — mesma convenção de "literal autorizado"
 já usada por `--ds-dot-size`, `--ds-card-accent-width`,
 `--ds-select-panel-max-height`, `--ds-empty-icon-size`;
- `ADR_DS_008_DATEPICKER_OVERLAY.md` — decisão de abrir o portão de camadas
 para esta família.

## 4. Por que construção, não migração — e a verificação de segurança do adiamento

Por decisão explícita do usuário/orquestrador, os 31 arquivos que hoje usam
o `DatePicker` legado **não são tocados nesta etapa** — ficam represados
para a migração consolidada que virá depois de "Fase Data Entry Avançado"
completa (junto com Empty: 9 · Skeleton: 52 · Alert: 10 · os 14 de Campos
liberados pela máscara).

Verificação de que esse adiamento é seguro: `DatePicker.jsx` (Família 10) é
uma família **nova e isolada** — nenhum arquivo legado importa de
`design-system/primitives/DatePicker/*`, e o `DatePicker` publicado não
sobrescreve nem reexporta nada do legado (`ui/date-picker.jsx` continua
intocado, com seu próprio nome de arquivo, sua própria árvore de import).
Não há colisão de nome no runtime: um é `@/components/ui/date-picker`, o
outro é `design-system/primitives/DatePicker`. Construir a Família 10 antes
de migrar os 60 call sites não quebra nenhum deles.

## 5. Testes adicionados

- `DatePicker.test.jsx` (32 testes, todos passando) — ver seção 3;
- `components.contract.test.js` — bloco de camada 3 para DatePicker (16
 tokens, 2 literais autorizados, cadeias de dependência de cor de marca);
- `ct-ds-03-api-publica.test.js` — superfície pública da Família 10,
 contagem de exports (66), e a atualização do portão de camadas (ver ADR-DS-008);
- `tipografia-rotulos.test.jsx` — confirmação de que `DIA_SEMANA` não
 precisou de exceção (o `uppercase` foi removido na origem, não
 contornado).

## 6. Validação

- **ESLint:** `npm run lint` (projeto inteiro) — 0 erros;
- **Vitest (suíte design-system):** 21 arquivos / 721 testes — todos
 passando;
- **Vitest (monorepo completo):** 237 arquivos passando / 2 falhando,
 3355 testes passando / 6 falhando / 3 todo — exatamente a baseline
 conhecida e pré-existente (2 falhas históricas em
 `src/lib/leadEngine/index.test.js` + 4 falhas de artefato deste sandbox em
 `ct-06-versionamento.test.js`, por causa de uma árvore `docs/architecture/`
 parcial neste ambiente) — zero regressão introduzida por esta família;
- **Build:** `npm run build` — sucesso, artefato verificado
 (`dist/apps/web`);
- **Playwright (suíte de navegador do Design System) — PENDÊNCIA REAL, não
 contornada:** não foi possível executar esta rodada neste sandbox. Toda a
 suíte (122 testes, todas as 8 famílias com spec de navegador — Badge,
 Button, Card, Dialog, Field, Select, Overlay — **nenhuma delas tocada por
 este trabalho**) falha uniformemente com `page.addStyleTag: Event`. Isolei
 a causa: o CSS de produção começa com
 `@import url(fonts.googleapis.com/...)`, e este container não tem mais
 saída de rede para esse domínio nesta sessão (confirmado removendo só o
 `@import` de uma cópia do CSS compilado — o `addStyleTag` passa a
 funcionar em 32ms). Isto é um artefato de infraestrutura do sandbox, não
 do código: reproduz de forma idêntica em specs que este trabalho nunca
 tocou (ex.: `badge.spec.ts`, `card.spec.ts`), então não pode ser uma
 regressão introduzida pelo `DatePicker`. `DatePicker` também ainda não tem
 spec de navegador própria — mesmo padrão que `Empty`/`Skeleton`/`Alert`
 já seguiram (nenhuma das três tem `__browser__/*.spec.ts` dedicado).
 Recomendo rodar esta suíte num ambiente com saída de rede íntegra para
 `fonts.googleapis.com` antes do commit final, para confirmar a baseline
 conhecida (105 passantes / 17 falhas de precisão de cor, artefato já
 documentado, restrito a Button/Field/Select).

## 7. Pendências

- Migração dos 60 call sites do `DatePicker` legado — **explicitamente
 adiada** para a migração consolidada pós-"Fase Data Entry Avançado";
- Confirmar a suíte Playwright do Design System em um ambiente com rede
 íntegra (ver seção 6) — não é um bloqueio para a construção em si, é uma
 verificação que precisa rodar fora deste sandbox específico;
- Spec de navegador dedicada para `DatePicker` — mesmo status de pendência
 que `Empty`/`Skeleton`/`Alert`, pode ser resolvida junto quando essa
 lacuna for endereçada para as quatro famílias de uma vez.
