# WORKFLOW-MODEL.md — Missão 021 (Multi-Agent Workflow Foundation)

> Referência do módulo `apps/agent-runtime/src/isa/isaWorkflowModel.js`. Define a FORMA dos dados
> que `isaWorkflowEngine.js` produz e consome — zero lógica de execução, zero conhecimento de
> grafo/agente/tool (essas responsabilidades vivem em `isaWorkflowGraph.js`/`isaWorkflowEngine.js`,
> ver `WORKFLOW-DEPENDENCIES.md`/`WORKFLOW-ENGINEERING.md`).

## 1. Estados (`ESTADOS`)

Enum congelado com os 7 estados mínimos exigidos pelo enunciado (seção 2):

| Estado | Significado | Terminal? |
|---|---|---|
| `PENDING` | Step/workflow ainda não começou a executar. | não |
| `RUNNING` | Reservado para uso futuro por um executor assíncrono/observável em tempo real — o motor síncrono desta missão não emite este estado como valor final de nenhum step, mas o enum já o define para não quebrar um consumidor futuro (ex.: uma UI de acompanhamento). | não |
| `WAITING` | Reservado para um step que aguarda uma dependência ainda não resolvida — hoje modelado implicitamente (o step só é considerado pela engine quando entra em sua onda de execução), mas o valor existe no enum para uso futuro por um executor incremental/streaming. | não |
| `COMPLETED` | Sucesso de TRANSPORTE (a tool executou sem lançar) — não implica necessariamente sucesso de DOMÍNIO; ver `WORKFLOW-FAILURE-HANDLING.md` §1 para a distinção. | sim |
| `FAILED` | A chamada falhou (erro transiente esgotado, erro permanente, timeout, dependência não resolvida, ou dado de entrada inválido). | sim |
| `PARTIAL` | Usado por: (a) o WORKFLOW inteiro, quando pelo menos um step teve sucesso e pelo menos um falhou; (b) um step de FAN-OUT, quando pelo menos um filho teve sucesso e pelo menos um falhou. | sim |
| `CANCELLED` | O step nunca chegou a executar porque o workflow foi cancelado antes da onda em que ele estava. | sim |

`ESTADOS_TERMINAIS_STEP = [COMPLETED, FAILED, CANCELLED]` — usado pela engine para decidir se uma
dependência já está "resolvida o suficiente" para os dependentes avaliarem seu input (`PARTIAL` de
um fan-out TAMBÉM conta como resolvido — só `FAILED`/`CANCELLED` bloqueiam um dependente, ver
`WORKFLOW-DEPENDENCIES.md` §4).

## 2. Erros de definição vs. erros de execução

Distinção deliberada, mesmo padrão já em vigor em `agentRegistry.js`/`toolRegistry.js` (Missão
005/007): um erro de PROGRAMAÇÃO (definição malformada) sempre LANÇA; uma falha de NEGÓCIO/
execução NUNCA lança — vira um `ESTADOS` explícito no envelope de retorno.

- **`WorkflowDefinitionError`** — grafo inválido (ciclo, dependência para `stepId` inexistente,
 `stepId` duplicado, auto-dependência), ou definição sem `steps`/`missionId`/`workflowId`. Lançado
 por `isaWorkflowGraph.js::planejarExecucao` e por `isaWorkflowRegistry.js::registrarWorkflow` — a
 validação acontece NO MOMENTO DO REGISTRO, nunca só na hora de executar (fail-closed).
- **`EntradaInvalidaError`** — usado como `error.nome` (nunca lançado pela engine para fora — é
 capturado e convertido em `status: FAILED`) quando um `buildInput`/`montarArgsItem` recusa o
 dado recebido de uma dependência (enunciado seção 4: "não confiar cegamente em resultados").
 Tratado como erro PERMANENTE (nunca retryado — tentar de novo com o mesmo dado inválido nunca
 muda o resultado).

## 3. `criarStep(definicaoStep)`

Cria o registro congelado (`Object.freeze`) de um step no estado inicial:

```js
{
 stepId, agentId, tool,
 dependencies: [...], // sempre um array, mesmo vazio
 status: 'PENDING',
 result: null,
 error: null,
 retry: { maxTentativas: 1, retryDelayMs: 200, tentativas: [] },
 timeout: null,
 startedAt: null,
 finishedAt: null,
}
```

Lança `WorkflowDefinitionError` se `stepId`/`agentId`/`tool` estiverem ausentes — os três são
sempre obrigatórios, mesmo para um step de fan-out (o `agentId`/`tool` declarados no step-pai são
os mesmos usados por todos os seus filhos dinâmicos).

## 4. Extensão de fan-out (aditiva, fora do modelo-base)

Um step pode adicionalmente declarar `fanOut: { origem, selecionarItens, montarArgsItem }`
(enunciado seção 3/6: "etapas independentes podem executar em paralelo quando seguro", aplicado
aqui a um número DINÂMICO de execuções-filhas de um mesmo step):

- `origem` — o `stepId` de uma dependência já declarada, cujo resultado alimenta a decisão de
 quantos filhos existem.
- `selecionarItens(resultadoOrigem, ctx)` — função pura fornecida pela DEFINIÇÃO do workflow (nunca
 pela engine) que devolve o array de itens (pode ser vazio).
- `montarArgsItem(item, ctx)` — função pura que devolve `{valido:true, args}` ou `{valido:false,
 motivo}` para CADA item, independentemente dos demais.

O registro final de um step de fan-out, produzido por `isaWorkflowEngine.js` (não por
`criarStep`, que só conhece o step-base — ver `WORKFLOW-ENGINEERING.md` §5), estende a forma acima
com um campo `filhos` (array com o registro COMPLETO — `status`/`result`/`error`/`tentativas` — de
cada execução-filha, na ordem de `selecionarItens`) e um `result.filhos` (array só dos `dados` de
cada filho, para consumo de um step dependente que precise agregar). A CONTAGEM de filhos nunca é
um número fixo hardcoded em nenhum lugar do motor — é sempre o comprimento do array devolvido por
`selecionarItens`, avaliado em tempo de execução.

## 5. `criarWorkflow({workflowId, missionId, correlationId, steps})`

Cria o registro congelado de uma EXECUÇÃO (instância) de uma definição registrada:

```js
{
 workflowId, missionId, correlationId,
 status: 'PENDING',
 steps: [...], // array de steps no estado inicial (criarStep)
 dependencies: { stepId: [...] }, // mapa stepId -> dependencies, para consulta rápida
 createdAt, updatedAt, // ISO timestamps
 result: null,
 error: null,
 audit: [],
}
```

Distinção importante: `missionId` identifica a DEFINIÇÃO (dado estável, registrado uma vez em
`isaWorkflowRegistry.js`); `workflowId` identifica uma EXECUÇÃO daquela definição (gerado a cada
chamada de `executarWorkflow`, salvo quando o chamador passa um explicitamente — cenário de teste
de duplicidade, ver `WORKFLOW-IDEMPOTENCY.md`).

**Nota de implementação**: `isaWorkflowEngine.js::executarWorkflow` constrói o envelope de retorno
final por composição direta (não chama `criarWorkflow` internamente) porque precisa preencher
`steps` já no estado FINAL (após a execução completa), não no estado inicial que `criarWorkflow`
produz — `criarWorkflow`/`criarStep` continuam sendo a referência de FORMA que `isaWorkflowModel.
test.js` valida isoladamente, e que qualquer consumidor futuro (ex.: uma persistência de workflow
em andamento) deve usar para representar um workflow ainda não concluído.
