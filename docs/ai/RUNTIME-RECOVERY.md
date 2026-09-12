# Runtime Recovery

## Cenários cobertos

| Cenário | Mecanismo de recuperação |
|---|---|
| Processo caiu **durante** um step | `workflow_execution` fica `RUNNING`; `idempotency_keys` da chave do step fica `IN_PROGRESS`. Na retomada, o claim `IN_PROGRESS` mais velho que `claimStaleMs` (default 30s) é reclamável — o step é re-executado do zero, com segurança, pois nunca chegou a `COMPLETED`. |
| Workflow ficou `WAITING` | Estado persistido em `workflow_execution.status` (o campo aceita `WAITING` no schema). **Honestidade de escopo**: `listarExecucoesEmAndamento` (a rotina de startup) hoje só busca `status = "RUNNING"` — nenhum workflow real desta base produz `WAITING` ainda (nenhuma feature de espera humana usa este estado), então estender a busca para incluir `WAITING` fica registrado como pendência (`PD-030-1`, ver `DECISIONS.md`), não implementado especulativamente. |
| Retry pendente | Coberto pelo mesmo mecanismo de idempotência — um retry nunca é "cego": ou encontra um claim `IN_PROGRESS` fresco (aguarda/nega) ou um claim expirado (reclama) ou um `COMPLETED` (cache-hit). |
| Handoff pendente | `handoff.estado_conversa` sobrevive a restart (schema em `OPERATIONAL-STATE-MODEL.md`) — um coordenador humano consultando a collection após um restart vê o mesmo handoff `ABERTO` que via antes, nunca perdido. |

## `isaWorkflowRecovery.js::recuperarExecucoesPendentes`

Rotina de **startup**, chamada explicitamente pelo processo (nunca automática/oculta — a fundação
de recovery não cria nenhum scheduler):

```js
const resultados = await recuperarExecucoesPendentes({ pb, executarWorkflowFn: executarWorkflow });
// resultados: [{ workflowId, recuperado: true, statusFinal },...]
// ou [{ workflowId, recuperado: false, erro },...]
```

1. Lista todas as execuções `RUNNING` via `workflowExecutionStore.js::listarExecucoesEmAndamento`.
2. Para cada uma, reinvoca `executarWorkflowFn(missionId, inputInicial, {workflowId,
 correlationId})` — os MESMOS IDs persistidos, reusando o suporte a `opts.workflowId`/
 `opts.correlationId` que o motor já oferece; o motor não precisa saber que houve recuperação.
3. **Isolamento por linha**: uma falha ao recuperar UM workflow nunca impede a recuperação dos
 demais — cada tentativa tem seu próprio `try/catch`, resultado sempre coletado (sucesso ou erro),
 nunca propagado para interromper o laço.

Esta é a MESMA disciplina de "best-effort, nunca lança" usada em toda a fundação de auditoria/
idempotência — a única diferença é que aqui a rotina roda uma vez no boot, não a cada requisição.

## Por que "não reexecutar cegamente step já concluído" é garantido sem lógica extra

A combinação de dois fatos resolve o requisito sem precisar de nenhuma lógica de "pular step"
dentro do laço do motor:

1. Re-invocar com o MESMO `workflowId`/`correlationId` gera as MESMAS chaves de idempotência
 (`${workflowId}::${stepId}::${correlationId}`) para os mesmos steps.
2. O `IdempotencyStore` persistido retorna cache-hit para qualquer chave já `COMPLETED`.

Logo, `recuperarExecucoesPendentes` pode, com segurança, simplesmente **reinvocar o workflow
inteiro do início** (nunca precisa calcular "onde parou") — os steps já concluídos são pulados
automaticamente pelo cache-hit, e só os pendentes/falhos realmente re-executam.

## Efeito observável de uma retomada

Um workflow com dois steps, `toolA` concluído antes da queda e `toolB` ainda falho, retomado do
início: `toolA` é chamada **exatamente 1 vez no total** (a segunda passagem é cache-hit), e `toolB`
executa uma segunda vez, agora podendo concluir. É esse o significado prático de "nunca reexecutar
cegamente um step já concluído".

## Rollback

Reverter as 7 migrations (240 → 234, `pocketbase migrate down 7`) remove toda a infraestrutura de
persistência sem tocar em nenhuma collection de negócio — nenhuma delas pertence ao domínio. Em
runtime, remover todos os `definirXxxPersistente(null)`/
`definirIdempotencyStore(criarIdempotencyStoreMemoria())` volta o `agent-runtime` inteiro ao
comportamento 100% em memória, sem reiniciar.
