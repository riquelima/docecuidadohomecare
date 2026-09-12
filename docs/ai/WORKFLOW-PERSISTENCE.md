# WORKFLOW PERSISTENCE — Missão 030

## Problema (RT-001, enunciado §7)

`isaWorkflowEngine.js::executarWorkflow` (Missão 021) computava tudo em memória e devolvia o
resultado no `return` — nada sobrevivia a um crash no meio da execução. Um workflow de vários steps
que morresse após completar `s1` mas antes de `s2` perdia todo o progresso: um restart re-executaria
`s1` do zero (potencialmente causando efeito colateral duplicado se `s1` não fosse idempotente por si
só).

## Solução: dois hooks aditivos, zero mudança no laço do motor

`isaWorkflowEngine.js` ganhou `storeExecucaoPersistente` (default `null`) e
`definirStoreExecucaoPersistente(store)`. Dois pontos de chamada, ambos `await`-ados dentro de
`try/catch` que nunca deixa uma falha de persistência derrubar o workflow:

1. **Logo antes de `planejarExecucao`** (início): `storeExecucaoPersistente.iniciar({workflowId,
 missionId, correlationId, inputInicial, actorId})` → `workflow_execution.status = 'RUNNING'`.
2. **Logo antes do `return` final**: `storeExecucaoPersistente.finalizar(workflowId, {status,
 businessOutcome})` → status terminal (COMPLETED/FAILED/PARTIAL/CANCELLED).

`workflowExecutionStore.js` implementa `iniciarExecucao`/`finalizarExecucao` como I/O puro sobre
`workflow_execution` (migration 235). `iniciarExecucao` é **idempotente por `workflow_id`** — se a
linha já existir (retomada com o mesmo `workflowId`), atualiza em vez de tentar criar de novo, o que
é exatamente o comportamento necessário para recovery (ver `RUNTIME-RECOVERY.md`).

`isaWorkflowAudit.js` (via `workflowAuditPersistenceSink.js`) faz upsert de CADA step individual em
`workflow_steps` (migration 236) — granularidade fina, necessária para a recuperação saber
exatamente quais steps já chegaram a COMPLETED.

## Por que zero mudança no laço do motor foi possível

`executarWorkflow` já aceitava `opts.workflowId`/`opts.correlationId` desde a Missão 021 (para casos
de retry/composição). Re-invocar o MESMO workflow com o MESMO `workflowId`/`correlationId` após um
crash reusa naturalmente as mesmas chaves de idempotência
(`${workflowId}::${stepId}::${correlationId}`) — um step já COMPLETED antes do crash retorna
cache-hit do `IdempotencyStore` persistido (Missão 030) e nunca é re-executado. Isso significa que a
garantia "não reexecutar cegamente step já concluído" (enunciado §7/§8) vem de graça da combinação
dos dois mecanismos (idempotência persistida + reuso de IDs), sem precisar de nenhuma lógica de
"pular step já feito" dentro do motor.

## Estados suportados

PENDING (nunca observado nesta missão — todo workflow desta base já nasce RUNNING),
RUNNING/WAITING/COMPLETED/FAILED/PARTIAL/CANCELLED — os mesmos 7 estados já modelados por
`isaWorkflowModel.js::ESTADOS` desde a Missão 021, agora também persistidos.

## Testes (`test/workflowRecoveryIntegration.test.js`, prova de ponta a ponta)

Um workflow real de 2 steps (`s1`→`s2`, dependência declarada) é executado com o motor REAL, a
idempotência REAL (`pocketbaseIdempotencyStore.js`) e a persistência REAL
(`workflowExecutionStore.js`) — todas contra o MESMO `pb` fake compartilhado (simulando "o mesmo
banco real" visto por "processo A" antes do crash e "processo B" depois do restart):

1. `s1` completa, `s2` falha (`toolB` lança) → workflow persiste como `PARTIAL` (não `FAILED` — a
 lógica real de `calcularStatusWorkflow` só marca `FAILED` quando **nenhum** step completa).
2. "Restart": o mesmo `workflowId`/`correlationId` é re-invocado.
3. **Prova central**: `toolA` (de `s1`) foi chamada exatamente **1 vez no total** — nunca
 re-executada. `toolB` (de `s2`, que tinha falhado) foi chamada 2 vezes — re-executada
 corretamente, pois nunca chegou a `COMPLETED`.
4. `workflow_execution` transiciona `PARTIAL` → `COMPLETED` após a retomada bem-sucedida.

## Rollback

`migrate down` reverte `workflow_execution`/`workflow_steps` (migrations 235/236) sem afetar nenhuma
collection de negócio. Desativar em runtime: `definirStoreExecucaoPersistente(null)` +
`isaWorkflowAudit.definirSinkPersistente(null)` — o motor volta a operar 100% em memória, idêntico ao
comportamento pré-Missão-030.
