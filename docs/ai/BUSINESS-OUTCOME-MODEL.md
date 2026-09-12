# BUSINESS-OUTCOME-MODEL.md — Missão 026 (Response Integrity + Business Outcome Semantics)

Modelo de dado PURO em `apps/agent-runtime/src/isa/isaResultModel.js` —
"não invente semântica nova se o código real já possuir estados
equivalentes" (enunciado, MODO). Todo enum abaixo é um subconjunto ou uma
renomeação de vocabulário JÁ EXISTENTE no repositório, confirmado por
leitura direta durante o discovery desta missão — nunca um estado
inventado sem lastro em código real.

## 1. TRANSPORT_STATUS

Fonte: `agent-os-core/salutisAgentAdapter.js::executarAcaoDeAgente` —
`resultado.ok` + `resultado.erro.nome`.

| Valor | Quando |
|---|---|
| `TRANSPORT_OK` | `resultado.ok === true` |
| `TRANSPORT_TIMEOUT` | `erro.nome === 'TimeoutError'` |
| `TRANSPORT_DENIED` | `erro.nome` em `PolicyDenyError`/`PermissaoNegadaError` — negado ANTES da tool rodar |
| `TRANSPORT_FAILED` | qualquer outro erro (exceção da tool, erro de programação) |

## 2. EXECUTION_STATUS

**Reusa, sem redefinir**, `isaOrchestration.js::STATUS_INVOCACAO` (Missão
020): `OK`, `AGENTE_NAO_IMPLEMENTADO`, `SEM_TOOL_DISPONIVEL`,
`TOOL_NAO_IMPLEMENTADO`, `NEEDS_CLARIFICATION`, `ERRO`. Este já era, antes
desta missão, o vocabulário exato de "a decisão/roteamento chegou a
TENTAR chamar uma tool?" — nenhuma mudança necessária aqui.

## 3. DOMAIN_STATUS

Fonte: o `{ok, estado}` que ICRM/ICON/IPAD já devolvem (Missões 015-019,
`ESTADOS_ICRM`/`ESTADOS_ICON`/`ESTADOS_IPAD`). `isaResultModel.js::
classificarDominio` MAPEIA os valores de `estado` já existentes:

| DOMAIN_STATUS | `estado` de origem |
|---|---|
| `DOMAIN_SUCCESS` | `OK`; qualquer `estado` informacional com `ok:true` não listado abaixo (`SEM_DOCUMENTO_VIVO`, `SEM_PENDENCIAS`/`PENDENCIAS_ENCONTRADAS`, `SEM_VINCULOS`/`VINCULOS_ENCONTRADOS`, `SEM_HISTORICO`/`HISTORICO_ENCONTRADO`); ausência total de `estado` (convenção antiga IESC/IOPS) |
| `NOT_FOUND` | `NAO_ENCONTRADO` (independente de `ok` — uma busca em lista com zero resultados é `ok:true` mas ainda é NOT_FOUND) |
| `DOMAIN_DENIED` | `ACESSO_NEGADO`, `IDENTIDADE_OBRIGATORIA` |
| `DOMAIN_AMBIGUOUS` | `AMBIGUO` |
| `DOMAIN_FAILURE` | `CRITERIO_AUSENTE`, `TIPO_ENTIDADE_INVALIDO`, `ERRO`; qualquer `estado` desconhecido com `ok:false` (desempate final, nunca mascarado) |

Tools da convenção mais antiga sem `estado` nenhum (`identificarLacunasEscala`
do IESC, `analisarCoberturaAtendimento` do IOPS — Missões 004-009/018)
são tratadas como `DOMAIN_SUCCESS`: o único sinal disponível é a chamada
não ter lançado e ter devolvido dado — **exatamente** o comportamento já
em produção antes desta missão, nenhuma regressão.

## 4. BUSINESS_OUTCOME

A classificação ÚNICA, de mais alto nível — combina as três camadas
acima (`isaResultModel.js::classificarNegocio`):

| Valor | Regra |
|---|---|
| `SUCCESS` | transporte OK + domínio SUCCESS |
| `NOT_FOUND` | transporte OK + domínio NOT_FOUND |
| `DENIED` | transporte `DENIED` (policy, antes da tool rodar) OU domínio `DOMAIN_DENIED` |
| `AMBIGUOUS` | transporte OK + domínio `DOMAIN_AMBIGUOUS` |
| `TIMEOUT` | transporte `TRANSPORT_TIMEOUT` |
| `FAILED` | transporte OK sem `dados` nenhum; domínio `DOMAIN_FAILURE`; transporte `TRANSPORT_FAILED` |
| `PENDING` | usado apenas na agregação de workflow (ver abaixo) — um step nunca tentou rodar (cancelado) |
| `PARTIAL` | usado apenas na agregação (ver `agregarBusinessOutcome`) |

Deliberadamente `TRANSPORT_DENIED` e `DOMAIN_DENIED` convergem para o
MESMO `BUSINESS_OUTCOME.DENIED` — do ponto de vista do usuário final,
"a Policy Layer negou antes de rodar" e "o agente de domínio negou depois
de rodar" são o mesmo desfecho de negócio (acesso negado), ainda que
`isaResultModel.js` preserve a distinção interna (`TRANSPORT_STATUS.DENIED`
vs. `DOMAIN_STATUS.DENIED`) para quem precisar da granularidade completa
(ex.: auditoria).

## 5. Agregação (`agregarBusinessOutcome`)

Usada por `isaWorkflowEngine.js` (steps de fan-out e o workflow como um
todo) e implicitamente por `isaResponse.js::consolidarRespostaDeWorkflow`
(via `derivarTipo`, que aplica a mesma lógica de prioridade sobre
contagens de baldes). Regras:

1. Lista vazia (fan-out com zero itens) → `SUCCESS` — não há nada
 ausente/negado a reportar (mesma semântica já validada em
 `isaWorkflowExamples.e2e.test.js`: "zero lacunas identificadas...
 workflow COMPLETED").
2. Todos os valores iguais → aquele valor.
3. Pelo menos um `SUCCESS` misturado com outros → `PARTIAL`.
4. Nenhum `SUCCESS`, mistura de negativos → prioridade determinística e
 documentada: `DENIED > TIMEOUT > NOT_FOUND > AMBIGUOUS > PENDING > FAILED`
 (nunca "escolhida arbitrariamente" — enunciado seção 4).

## 6. Testes

`test/isaResultModel.test.js` (29 testes) — cobertura unitária completa
de `classificarTransporte`/`classificarDominio`/`classificarNegocio`/
`agregarBusinessOutcome`, incluindo os casos-armadilha explícitos: estado
informacional desconhecido nunca vira falha; `NAO_ENCONTRADO` com
`ok:true` (busca em lista) ainda é `NOT_FOUND`; convenção antiga sem
`estado` continua `SUCCESS`.
