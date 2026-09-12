# Design Doc curto — família `Alert` (Fase Feedback, construção)

**Data:** 2026-07-29
**Tipo:** construção — família nova na Component Library (não existia antes, autônoma)
**Autorização:** sequência decidida pelo usuário/orquestrador após validar Wave 8b e `Empty`
no repositório real: Skeleton primeiro (52 arquivos, maior alavanca), depois Alert (10
arquivos) — com o filete de 3px de E-02 já liberado, sem esperar nova autorização entre
peças salvo bloqueio real.
**Status:** implementado e validado em sandbox de nuvem, pré-commit.
**E-02 — nota de correção importante:** o usuário/orquestrador confirmou que E-02 (filete de
acento de 3px) já está **ratificada desde 27/07/2026 (Fase 5.2)** no `EMENDAS_FUNDACAO.md`
real. A cópia desse arquivo neste sandbox está desatualizada/parcial — mesma classe de
problema já registrada para `SDP_CHANGELOG.md`. Diferente dos Design Docs de `Empty` e
`Skeleton` (que registraram ratificação como pendência), este documento trata E-02 como
**decisão já fechada**: `Alert` aplica o filete direto, sem flag de pendência.

---

## 1. Problema

`Alert` legado (`@/components/ui/alert`, 10 arquivos) é uma mensagem inline de
falha/aviso/erro. O `WarningCard` (família Cards) já resolveu o mesmo problema visual dentro
da superfície de um Card — um filete de acento lateral de 3px na cor do tom, sem sombra,
elevação por borda. A pergunta de arquitetura não era "como pintar um alerta" — isso já
existe — era "como dar ao alerta standalone (sem a casca inteira de Card) o MESMO
dispositivo, sem duplicar o mecanismo".

Medindo o legado: o padrão quase sempre acompanha um ícone (`AlertTriangle`) posicionado por
seletor de irmão, mesmo problema que o `WarningCard` já havia resolvido antes desta
construção — "o filete já qualifica, o texto informa", sem segundo sinal visual competindo
com o primeiro. Não há caso real medido que precise de mais de dois tons (`attention`/
`critical`) nem de recombinação entre eles.

## 2. Alternativas consideradas

1. **Duplicar `CARD_ACENTO`/`CARD_ACENTO_TONS` num arquivo próprio do Alert.** Rejeitada —
 mesmo defeito que o CT-DS-02 (uma única classe por propriedade) existe para prevenir: se o
 filete mudar de largura ou cor um dia, só uma das duas famílias seria atualizada.
2. **Mover fisicamente `CARD_ACENTO`/`CARD_ACENTO_TONS` para uma família `Alert` nova, com
 `Card` reimportando de lá — o mesmo padrão usado para `SKELETON_BASE`.** Rejeitada para
 este caso: ao contrário do pulso do Skeleton (um conceito solto, sem residência natural
 fora do Card antes desta fase), o filete de acento está mais entranhado na própria
 geometria do Card — toca `WarningCard`, os testes de snapshot-adjacente em `card.spec.ts`,
 e a doc do Card já registra o dispositivo como "existe em WarningCard, Alert e Toast", ou
 seja, o Card já se via como o dono conceitual do mecanismo antes de `Alert` existir.
 Mover geraria mais superfície de risco sem ganho real.
3. **Reimportar `CARD_ACENTO`/`CARD_ACENTO_TONS` direto de `Card.classes.js`, sem mover nada,
 reexportando com os nomes `ALERT_ACENTO`/`ALERT_ACENTO_TONS` — o mesmo padrão que a família
 Cards já usa ao importar `DOT_TONS`/`DOT_PONTO` de Badge para o sinal do KPI.** Escolhida.

## 3. O que foi construído

Um componente novo, `Alert` (família 9), com forma composta e nomes soltos (mesma convenção
de `Card`/`Dialog`):

```jsx
<Alert>
 <Alert.Title>Registry vazio (0 templates)</Alert.Title>
 <Alert.Description>Publique um modelo para começar.</Alert.Description>
</Alert>

<Alert tone="critical">
 <AlertTitle>Falha ao carregar histórico</AlertTitle>
 <AlertDescription>Tente novamente em instantes.</AlertDescription>
</Alert>
```

- **`tone` (`'attention' | 'critical'`, default `'attention'`)** — mesmo vocabulário do
 `WarningCard`, sem recombinação.
- **`role="alert"` sempre** — região viva assertiva. Deliberadamente diferente do
 `role="status"` do `WarningCard`: `Alert` preserva o comportamento do legado (interrompe a
 leitura, apropriado para falha), `WarningCard` é aviso inline não-bloqueante. Mesma régua
 visual, papéis ARIA diferentes porque a urgência é diferente.
- **Sem ícone** — o filete já qualifica (ver Problema, acima).
- **Sem sombra** — elevação vem de borda, como toda a Fundação 2.7.
- **Título opcional** — `AlertDescription` funciona sozinho (caso real medido:
 `FormularioContextoAutomatico`, catálogo indisponível sem cabeçalho).
- **Zero tokens novos para o filete.** `ALERT_ACENTO`/`ALERT_ACENTO_TONS` são literalmente
 `CARD_ACENTO`/`CARD_ACENTO_TONS` reimportados de `Card.classes.js` e reexportados com outro
 nome — mesma classe, mesma referência, nada duplicado. Só a superfície própria (fundo,
 borda, raio, texto) ganhou 4 tokens novos de camada 3: `--ds-alert-bg`, `--ds-alert-border`,
 `--ds-alert-radius`, `--ds-alert-text` — mesma convenção de toda a biblioteca (cada família
 tem seus próprios tokens de superfície, mesmo quando o valor final coincide com o de outra
 família por herdarem a mesma camada 1/2, como `--ds-card-bg`/`--ds-alert-bg` ambos
 referenciando `--ds-surface-default`).

## 4. Por que é construção, não migração mecânica — e por que a reimportação é segura

`Alert` é família nova na superfície pública. O único arquivo já existente tocado por este
trabalho foi a leitura (não a escrita) de `Card.classes.js` — `Alert.classes.js` importa
`CARD_ACENTO`/`CARD_ACENTO_TONS` de lá, sem alterar o arquivo do Card:

```js
import { CARD_ACENTO, CARD_ACENTO_TONS } from '../Card/Card.classes.js';
export { CARD_ACENTO as ALERT_ACENTO, CARD_ACENTO_TONS as ALERT_ACENTO_TONS };
```

- `Card.classes.js` não foi modificado — zero risco de regressão no `WarningCard` ou em
 qualquer teste existente da família Cards (`card.spec.ts`, `ct-ds-02`).
- O teste `Alert.test.jsx` prova a reimportação por referência, não por valor: compara
 `classes` renderizadas contra `CARD_ACENTO`/`CARD_ACENTO_TONS` importados diretamente do
 módulo do Card — se um dia `Alert` duplicar a string em vez de reimportar, o teste
 continuaria passando por coincidência de valor, então o contrato de tokens
 (`components.contract.test.js`) reforça a garantia por outro ângulo: confirma que não existe
 nenhum `--ds-alert-accent-*` na camada 3, ou seja, nenhum token próprio foi criado para o
 filete.
- Nenhuma prop existente de `WarningCard`/`Card` mudou de nome, tipo ou comportamento default.
- `Alert`/`AlertTitle`/`AlertDescription` somam à superfície pública — mudança MINOR
 (componente novo), não MAJOR.

## 5. Testes adicionados

- `Alert.classes.js`, `Alert.jsx`, `Alert.types.d.ts`, `index.js`, `Alert.docs.md` —
 componente novo, família 9.
- `Alert.test.jsx` — superfície (borda/raio/sem sombra) · `role="alert"` · filete é
 literalmente `CARD_ACENTO`/`CARD_ACENTO_TONS` (comparação de referência, não duplicação) ·
 troca de tom troca o par de classes · título+descrição renderizam como `<strong>`/`<p>` ·
 funciona só com descrição · forma composta e nomes soltos são o MESMO componente
 (`Alert.Title === AlertTitle`) · consumo exclusivo de camada 3 · nenhum valor literal no DOM
 · nenhuma margem externa · jest-axe na matriz.
- `Alert.matrix.jsx` — 4 linhas (attention com título+descrição · critical · só descrição,
 caso real · forma composta).
- `components.contract.test.js` — nova seção "camada 3 — família Alert": confirma os 4 tokens
 de superfície, zero token de sombra, e — guarda de regressão — zero token
 `--ds-alert-accent-*` (o filete não ganhou token próprio, continua vindo do Card).
- `gerarManifesto.js` — `Alert` adicionado a `FAMILIAS`; `api.manifest.json` regenerado (65
 exports públicos, 18 internos, 9 famílias, 168 props).
- `ct-ds-03-api-publica.test.js` — `Alert`/`AlertTitle`/`AlertDescription` na lista de
 componentes públicos; "nove famílias" no manifesto (era oito, com Skeleton); contagem de
 exports públicos atualizada (62→65, os 3 novos sendo os sub-slots nomeados do Alert).
- `design-system/index.js` — `export { Alert, AlertTitle, AlertDescription }` na superfície
 pública.

Nenhum teste existente foi enfraquecido, removido ou precisou de correção de comportamento
para este trabalho passar — `Card.classes.js` não foi editado, e toda a suíte de Cards
(`Card.test.jsx`, `ct-ds-02-uma-classe-por-propriedade.test.js`, `card.spec.ts`) continuou
verde sem nenhuma mudança.

## 6. Validação completa

- **ESLint** — 0 erros nos arquivos novos/alterados (só os avisos conhecidos de
 `no-unused-vars` em arquivos isolados de teste/matriz, mesmo padrão já visto em Empty e
 Skeleton).
- **Vitest** (suíte completa, `/tmp/wave5-cloud/node_modules/.bin/vitest run --root
 apps/web`) — 3317 passed, 6 failed, 3 todo. As 6 falhas são exatamente a base conhecida
 (2 em `leadEngine/index.test.js`, pré-existentes e não relacionadas; 4 em
 `ct-06-versionamento.test.js`, artefato deste sandbox por
 não existir aqui) — nenhuma nova falha.
- **Build** (`npm run build --prefix apps/web`) — sucesso, artefato validado em
 `dist/apps/web`.
- **Playwright DS** (`playwright.ds.config.ts`, com override de executável sandbox-only,
 descartado após a execução) — 105 passed, 17 failed. As 17 falhas são todas em
 `Button`/`Field`/`Select` `__browser__/*.spec.ts`, mesma classe de artefato de precisão de
 cor por renderização por software já documentada (valores `rgb(...)` próximos mas não
 idênticos ao esperado, variando entre execuções do mesmo teste) — **zero falha em
 Card/Dialog/Badge/Empty/Skeleton**, e nenhuma em qualquer arquivo tocado por este trabalho.

## 7. Pendências e próximo passo

Mesma nota de `Empty` e `Skeleton`: este passo constrói o componente, **não migra os 10
arquivos legados** — essa migração é trabalho futuro, a propor separadamente. Com Skeleton e
Alert concluídos, a Fase Feedback decidida (Skeleton → Alert) está fechada; o próximo passo
recomendado é o usuário/orquestrador decidir a próxima peça (migração dos arquivos legados de
uma das três famílias construídas, ou nova família) antes de eu prosseguir sem escopo
explícito.
