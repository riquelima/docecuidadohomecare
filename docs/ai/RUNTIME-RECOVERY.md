# RUNTIME RECOVERY — Missão 030

## Cenários cobertos (enunciado §8)

| Cenário | Mecanismo de recuperação |
|---|---|
| Processo caiu **durante** um step | `workflow_execution` fica `RUNNING`; `idempotency_keys` da chave do step fica `IN_PROGRESS`. Na retomada, o claim `IN_PROGRESS` mais velho que `claimStaleMs` (default 30s) é reclamável — o step é re-executado do zero, com segurança, pois nunca chegou a `COMPLETED`. |
| Processo caiu **após** um step (antes do próximo) | O step concluído tem `idempotency_keys.status='COMPLETED'` — a retomada (mesmo `workflowId`/`correlationId`) recebe cache-hit e NUNCA re-executa a tool. Prova de ponta a ponta em `test/workflowRecoveryIntegration.test.js`. |
| Workflow ficou `WAITING` | Estado persistido em `workflow_execution.status` (o campo aceita `WAITING` no schema). **Honestidade de escopo**: `listarExecucoesEmAndamento` (a rotina de startup) hoje só busca `status = "RUNNING"` — nenhum workflow real desta base produz `WAITING` ainda (nenhuma feature de espera humana usa este estado), então estender a busca para incluir `WAITING` fica registrado como pendência (`PD-030-1`, ver `DECISIONS.md`), não implementado especulativamente. |
| Retry pendente | Coberto pelo mesmo mecanismo de idempotência — um retry nunca é "cego": ou encontra um claim `IN_PROGRESS` fresco (aguarda/nega) ou um claim expirado (reclama) ou um `COMPLETED` (cache-hit). |
| Handoff pendente | `handoff.estado_conversa` sobrevive a restart (`HANDOFF-PERSISTENCE.md`) — um coordenador humano consultando a collection após um restart vê o mesmo handoff `ABERTO` que via antes, nunca perdido. |

## `isaWorkflowRecovery.js::recuperarExecucoesPendentes`

Rotina de **startup**, chamada explicitamente pelo processo (nunca automática/oculta — a missão não
cria nenhum scheduler novo, per §21):

```js
const resultados = await recuperarExecucoesPendentes({ pb, executarWorkflowFn: executarWorkflow });
// resultados: [{ workflowId, recuperado: true, statusFinal },...]
// ou [{ workflowId, recuperado: false, erro },...]
```

1. Lista todas as execuções `RUNNING` via `workflowExecutionStore.js::listarExecucoesEmAndamento`.
2. Para cada uma, reinvoca `executarWorkflowFn(missionId, inputInicial, {workflowId,
 correlationId})` — os MESMOS IDs persistidos, reusando o suporte a `opts.workflowId`/
 `opts.correlationId` que o motor já tinha desde a Missão 021 (zero mudança no motor).
3. **Isolamento por linha**: uma falha ao recuperar UM workflow nunca impede a recuperação dos
 demais — cada tentativa tem seu próprio `try/catch`, resultado sempre coletado (sucesso ou erro),
 nunca propagado para interromper o laço.

Esta é a MESMA disciplina de "best-effort, nunca lança" usada em toda a fundação de auditoria/
idempotência desta missão — a única diferença é que aqui a rotina roda uma vez no boot, não a cada
requisição.

## Por que "não reexecutar cegamente step já concluído" é garantido sem lógica extra

A combinação de dois fatos, ambos já existentes ou adicionados nesta missão, resolve o requisito sem
precisar de nenhuma lógica de "pular step" dentro do laço do motor:

1. Re-invocar com o MESMO `workflowId`/`correlationId` gera as MESMAS chaves de idempotência
 (`${workflowId}::${stepId}::${correlationId}`) para os mesmos steps.
2. O `IdempotencyStore` persistido retorna cache-hit para qualquer chave já `COMPLETED`.

Logo, `recuperarExecucoesPendentes` pode, com segurança, simplesmente **reinvocar o workflow
inteiro do início** (nunca precisa calcular "onde parou") — os steps já concluídos são pulados
automaticamente pelo cache-hit, e só os pendentes/falhos realmente re-executam.

## Prova de ponta a ponta

`test/workflowRecoveryIntegration.test.js` — motor real (`isaWorkflowEngine.js`), idempotência real
PocketBase-backed (`pocketbaseIdempotencyStore.js`), persistência real de ciclo de vida
(`workflowExecutionStore.js`), tudo contra um único `pb` fake compartilhado simulando o mesmo banco
visto antes e depois de um "crash" simulado. `toolA` (step já concluído antes do crash): chamada
**exatamente 1 vez no total**. `toolB` (step que tinha falhado): re-executado corretamente (2ª
chamada, agora com sucesso). Mais 3 testes unitários de `recuperarExecucoesPendentes`: encontra
`RUNNING` e reinvoca com os parâmetros persistidos corretos; uma falha isolada nunca impede as
demais; lista vazia não faz nenhuma chamada.

## Regressão completa após a fundação de recovery

`agent-os-core`: 118/118 testes. `agent-runtime`: 101 arquivos de teste, 1054 testes passando + 1
skip pré-existente (provider real de NLU, já esperado desde a Missão 024) — **zero** teste removido
ou enfraquecido, per enunciado §14.

## Rollback

Reverter as 7 migrations (240 → 234, `pocketbase migrate down 7`) remove toda a infraestrutura de
persistência sem tocar em nenhuma collection de negócio (verificado: `pb_data`/`pb_data_test`
originais permanecem byte-a-byte inalterados após toda a validação desta missão, confirmado via
`stat` de mtime antes/depois). Em runtime, remover todos os `definirXxxPersistente(null)`/
`definirIdempotencyStore(criarIdempotencyStoreMemoria())` volta o `agent-runtime` inteiro ao
comportamento 100% em memória de antes da Missão 030, sem reiniciar.
