# NLU-FALLBACK.md — Missão 023 (ISA NLU Foundation)

> Enunciado secão 6 (DETERMINISTIC FALLBACK): "quando o NLU estiver
> indisponível, o sistema deve continuar funcional via o caminho
> determinístico existente. Quando o NLU falhar → NEEDS_CLARIFICATION ou
> erro controlado. Nunca executar por aproximação."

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
NLU (ETAPA 3.5, novo) só entra em ação depois — e só SUBSTITUI essas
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
`NEGADO`/`ERRO_INGRESS` — um padrão arquitetural já estabelecido, não uma
convenção nova.

Racional: uma solicitação ambígua/incompleta não tem um "destino
razoável" para adivinhar — a única resposta segura é devolver
`INFORMACAO_FALTANTE` e deixar o usuário esclarecer, exatamente como o
enunciado exige ("nunca executar por aproximação").

## 4. Ativação opt-in (`opts.usarNlu`), zero mudança de comportamento default

Mesmo padrão já estabelecido por `opts.usarDecisionEngine` (Missão 022):
`opts.usarNlu` (default `false`/ausente) preserva o comportamento
IDÊNTICO ao pipeline pré-Missão-023 — verificado pelos 866 testes
pré-existentes passando sem nenhuma alteração de asserção
(`NLU-TESTING.md`).

## 5. Classificação (CONFIRMADO)

- **CONFIRMADO por teste**: `isaCoreNlu.e2e.test.js` compara, byte a
 byte, o resultado de `processarSolicitacao` COM `usarNlu: true` (sem
 provider ativo) contra o mesmo payload SEM a flag — `intencao`,
 `entidadesDetectadas` e `resposta.tipo` são idênticos.

## 6. Atualização — Missão 024 (provider real)

A introdução de um provider real (`isaNluProviderAnthropic.js`, Anthropic
Claude Haiku 4.5 — ver `LLM-PROVIDER-DECISION.md`) **não criou nenhum
caminho de fallback novo**. Toda falha do provider real — rede
indisponível, timeout, HTTP 429 (quota/rate limit do vendor), qualquer
4xx/5xx após retries esgotados, ou resposta 200 sem o bloco `tool_use`
esperado (output malformado) — se traduz em uma `Error` lançada por
`isaNluProviderAnthropic.js`, que `isaNluAdapter.js` captura e classifica
em um dos mesmos `ESTADOS_NLU` já definidos na Missão 023
(`INDISPONIVEL`/`FALHA`/`INVALIDO`), acionando exatamente a mesma máquina
de fallback determinístico descrita nas seções 1-5 acima.

Isso foi verificado diretamente: `isaCoreNluRealProvider.e2e.test.js`
simula um provider Anthropic real (adapter de produção, `fetchImpl`
mockado) respondendo com 500 persistente em todas as tentativas, e
confirma que o pipeline completo (`processarSolicitacao`) ainda produz
`DECISOES.DIRECT_TOOL` corretamente via classificação lexical — nenhuma
mudança de comportamento de fallback foi necessária para acomodar um
provider real.

Nenhuma solicitação é executada com base em uma resposta parcial do LLM
(enunciado 7): se o provider Anthropic devolver 200 mas sem o
`tool_use` esperado, isso é tratado como falha total (lança erro), nunca
como um `StructuredRequest` parcialmente preenchido "aproveitado por
aproximação".
