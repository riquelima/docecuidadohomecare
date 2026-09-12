# NLU Fallback

> Fallback determinístico: quando o NLU está indisponível, o sistema
> continua funcional pelo caminho determinístico. Quando o NLU falha, o
> resultado é `NEEDS_CLARIFICATION` ou um erro controlado. Nunca executar
> por aproximação.

## 1. `ESTADOS_NLU` (`isaNluAdapter.js`)

| Estado | Quando ocorre | O que `isaCore.js` faz |
|---|---|---|
| `OK` | Provider ativo respondeu e o output passou na validação | Se `clarificationNeeded === false`: `intencao`/`entidadesDetectadas`/`operacoesDetectadas` são SUBSTITUÍDOS pelo resultado do NLU. Se `clarificationNeeded === true`: curto-circuito (ver §3). |
| `INDISPONIVEL` | Nenhum provider ativo registrado (`obterProviderAtivo()` devolveu `null`) | Os valores lexicais calculados ANTES da tentativa de NLU são usados — nenhuma ação adicional. |
| `FALHA` | `provider.interpretar(...)` lançou, ou excedeu `timeoutMs` | Idem — fallback lexical. |
| `INVALIDO` | O validador rejeitou o output bruto (`valido: false`) | Idem — fallback lexical. |

Em **nenhum** dos três últimos casos o pipeline tenta "aproveitar
parcialmente" o que o provider disse — a ISA usa o valor lexical
INTEIRO, ou o resultado do NLU INTEIRO (quando `OK`), nunca uma mistura.
Isto é o que "nunca executar por aproximação" significa em código.

## 2. Os classificadores lexicais são SEMPRE calculados primeiro

Em `isaCore.js`, a ETAPA 3 (INTENT) sempre roda
`classificarIntencao`/`classificarEntidades`/`classificarOperacoes`
**antes** de sequer verificar se `opts.usarNlu` está ativo. O bloco de
NLU (ETAPA 3.5) só entra em ação depois — e só SUBSTITUI essas
variáveis, nunca as cria do zero. Isso garante que existe sempre um valor
seguro pronto, independentemente de qualquer coisa que aconteça com o
NLU (provider lento, fora do ar, retornando lixo).

## 3. Curto-circuito de `clarificationNeeded`

Quando o NLU sinaliza `clarificationNeeded: true` (via `structuredRequest`
validado), `isaCore.js` retorna **imediatamente** — nunca alcança
CONTEXT/ROUTING/DECISION/INVOCATION:

```
resposta.tipo = TIPOS_RESPOSTA.INFORMACAO_FALTANTE
```

A auditoria ainda é registrada (`nluEstado`/`nluMotivo` presentes,
`route: 'N/A (NLU clarification)'`). Este é o mesmo estilo de
curto-circuito já usado pelas ETAPAS 0/1 do pipeline para os estados
`NEGADO`/`ERRO_INGRESS` — um padrão arquitetural estabelecido, não uma
convenção própria do NLU.

Racional: uma solicitação ambígua/incompleta não tem um "destino
razoável" para adivinhar — a única resposta segura é devolver
`INFORMACAO_FALTANTE` e deixar o usuário esclarecer. Nunca executar por
aproximação.

## 4. Ativação opt-in (`opts.usarNlu`), zero mudança de comportamento default

Mesmo padrão de `opts.usarDecisionEngine`: `opts.usarNlu` (default
`false`/ausente) deixa o pipeline se comportar exatamente como se o
subsistema de NLU não existisse.

## 5. Provider real e fallback

Um provider real (`isaNluProviderAnthropic.js`, Anthropic
Claude Haiku 4.5 — ver `LLM-PROVIDER-DECISION.md`) **não cria nenhum
caminho de fallback novo**. Toda falha do provider real — rede
indisponível, timeout, HTTP 429 (quota/rate limit do vendor), qualquer
4xx/5xx após retries esgotados, ou resposta 200 sem o bloco `tool_use`
esperado (output malformado) — se traduz em uma `Error` lançada por
`isaNluProviderAnthropic.js`, que `isaNluAdapter.js` captura e classifica
em um dos mesmos `ESTADOS_NLU`
(`INDISPONIVEL`/`FALHA`/`INVALIDO`), acionando exatamente a mesma máquina
de fallback determinístico descrita nas seções 1-4 acima.

Nenhuma solicitação é executada com base em uma resposta parcial do LLM:
se o provider Anthropic devolver 200 mas sem o
`tool_use` esperado, isso é tratado como falha total (lança erro), nunca
como um `StructuredRequest` parcialmente preenchido "aproveitado por
aproximação".
