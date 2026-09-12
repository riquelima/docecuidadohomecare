# WORKFLOW-IDEMPOTENCY.md — Missão 021 (Multi-Agent Workflow Foundation)

> Cobre o enunciado seção 7 (IDEMPOTÊNCIA): "avaliar o WorkflowEngine existente antes de criar
> mecanismo paralelo." Resposta: nenhum mecanismo paralelo foi criado — a fundação REUSA o cache de
> idempotência já existente em `agent-os-core/src/salutisAgentAdapter.js` (Missão 006).

## 1. Mecanismo reusado (nunca duplicado)

`executarAcaoDeAgente({..., idempotencyKey})` já mantém, desde a Missão 006, um `Map` em memória
(`cacheIdempotencia`) chaveado por `${agentId}::${tool}::${idempotencyKey}`: uma segunda chamada
com a MESMA chave devolve o resultado em cache (`{...resultadoAnterior, deCache:true}`) em vez de
executar de novo. Este cache já é usado pela Missão 006 como defesa contra o próprio retry do
adapter duplicar uma execução bem-sucedida.

`isaWorkflowEngine.js` não cria um segundo cache — apenas escolhe o VALOR de `idempotencyKey` para
cada chamada de step.

## 2. A chave (enunciado seção 7, literal)

```
idempotencyKey = `${workflowId}::${stepId}::${correlationId}`
```

Onde `correlationId` é o **correlationId de NÍVEL WORKFLOW** — gerado UMA VEZ no início de
`executarWorkflow` (`corr:workflow:<uuid>`, ou fornecido explicitamente por `opts.correlationId`) e
reutilizado por TODOS os steps daquela execução. Esta é uma decisão deliberada: o correlationId
que a Policy Layer gera A CADA TENTATIVA de `executarAcaoDeAgente` (Missão 017,
`autorizarExecucaoAutomatica`) muda a cada chamada — usá-lo na chave de idempotência derrotaria o
próprio propósito (a chave nunca repetiria, então o cache nunca acertaria). O correlationId do
WORKFLOW, gerado uma única vez e estável durante toda a execução (inclusive entre tentativas de
retry do MESMO step), é o único dos dois candidatos que produz uma chave estável o suficiente para
detectar duplicidade real.

A chave final que chega ao adapter (`${agentId}::${tool}::${idempotencyKey}`) já isola por
`agentId`/`tool`, então o mesmo `workflowId`/`stepId`/`correlationId` nunca colide entre agentes
diferentes.

## 3. Cenário de duplicidade (enunciado seção 15)

Chamar `executarWorkflow(missionId, input, {workflowId, correlationId})` DUAS VEZES com o MESMO
`workflowId`+`correlationId` explícitos resulta em cada step sendo executado apenas UMA vez — a
segunda chamada de `executarWorkflow` recebe, para cada step, o resultado em cache do adapter
(`deCache:true`), nunca invoca a tool de novo. Coberto por
`isaWorkflowEngine.test.js::"reexecutar o MESMO workflowId+correlationId não chama a tool de novo"`.

Duas execuções com `workflowId`/`correlationId` DIFERENTES (o caso normal — gerados
automaticamente a cada chamada) NUNCA compartilham cache — não é uma deduplicação global por
`agentId`+`tool` sozinha, é uma deduplicação por EXECUÇÃO de workflow. Coberto pelo teste
complementar no mesmo arquivo.

## 4. Limitação conhecida herdada do adapter (não nova desta missão)

O cache de idempotência do adapter só armazena resultados de SUCESSO (`resultado.ok === true`) —
uma falha nunca é cacheada (ver `salutisAgentAdapter.js`, o `cacheIdempotencia.set` só é chamado
dentro do bloco de sucesso). Consequência: reexecutar um workflow cujo step falhou anteriormente
(mesmo `workflowId`+`stepId`+`correlationId`) chama a tool de novo para aquele step específico —
comportamento herdado, não uma decisão nova desta missão, e coerente com a filosofia de "só
cachear o que já se sabe estar correto".
