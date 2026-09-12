# Design Doc — família `Alert`

**Data:** 2026-07-29
**Tipo:** família nova na Component Library (não existia antes, autônoma)
**E-02:** o filete de acento de 3px está ratificado desde 27/07/2026 em
[`EMENDAS_FUNDACAO.md`](EMENDAS_FUNDACAO.md), então `Alert` aplica o dispositivo
direto, sem pendência de decisão.

---

## 1. Problema

`Alert` legado (`@/components/ui/alert`, 10 arquivos) é uma mensagem inline de
falha/aviso/erro. O `WarningCard` (família Cards) já resolveu o mesmo problema visual dentro
da superfície de um Card — um filete de acento lateral de 3px na cor do tom, sem sombra,
elevação por borda. A pergunta de arquitetura não era "como pintar um alerta" — isso já
existe — era "como dar ao alerta standalone (sem a casca inteira de Card) o MESMO
dispositivo, sem duplicar o mecanismo".

Medindo o legado: o padrão quase sempre acompanha um ícone (`AlertTriangle`) posicionado por
seletor de irmão, mesmo problema que o `WarningCard` já havia resolvido — "o filete já
qualifica, o texto informa", sem segundo sinal visual competindo
com o primeiro. Não há caso real medido que precise de mais de dois tons (`attention`/
`critical`) nem de recombinação entre eles.

## 2. Alternativas consideradas

1. **Duplicar `CARD_ACENTO`/`CARD_ACENTO_TONS` num arquivo próprio do Alert.** Rejeitada —
 se o filete mudar de largura ou cor um dia, só uma das duas famílias seria atualizada.
2. **Mover fisicamente `CARD_ACENTO`/`CARD_ACENTO_TONS` para uma família `Alert` nova, com
 `Card` reimportando de lá — o mesmo padrão usado para `SKELETON_BASE`.** Rejeitada para
 este caso: ao contrário do pulso do Skeleton (um conceito solto, sem residência natural
 fora do Card), o filete de acento está mais entranhado na própria
 geometria do Card — toca `WarningCard`, e a doc do Card já registra o dispositivo como "existe em WarningCard, Alert e Toast", ou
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

- `Card.classes.js` não foi modificado — zero risco de regressão no `WarningCard` ou no
 resto da família Cards.
- Nenhuma prop existente de `WarningCard`/`Card` mudou de nome, tipo ou comportamento default.
- `Alert`/`AlertTitle`/`AlertDescription` somam à superfície pública — mudança MINOR
 (componente novo), não MAJOR.

## 5. Arquivos da família

- `Alert.classes.js`, `Alert.jsx`, `Alert.types.d.ts`, `index.js`, `Alert.docs.md` —
 família 9.
- `gerarManifesto.js` — `Alert` consta de `FAMILIAS`; `api.manifest.json` é regenerado por
 `npm run ds:api --prefix apps/web`.
- `design-system/index.js` — `export { Alert, AlertTitle, AlertDescription }` na superfície
 pública.

## 6. Pendência

O componente existe; os 10 arquivos que ainda usam `@/components/ui/alert` continuam por
migrar.
