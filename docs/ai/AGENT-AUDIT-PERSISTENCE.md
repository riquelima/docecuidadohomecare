# AGENT AUDIT PERSISTENCE — Missão 030

## Problema (RT-001)

`isaAudit.js`, `channel/channelAudit.js` e `isaWorkflowAudit.js` registravam toda decisão/evento em
um `Map` de processo. Um restart perdia a trilha inteira; duas instâncias tinham trilhas
desconectadas; nenhuma consulta agregada por `correlationId` cruzando processos era possível.

## Solução

Hook `definirSinkPersistente(sink)` aditivo nos 3 módulos. Quando configurado, cada
`registrarAuditoria`/`registrarAuditoriaCanal`/`registrarAuditoriaStep` chama
`sinkPersistente.enviar(...)` **fire-and-forget** (nunca aguardado, nunca lança) logo após gravar no
`Map` local — que continua sendo a fonte de verdade síncrona (retorno da função inalterado).

```
isaAudit.js / channelAudit.js / isaWorkflowAudit.js
 │ (fire-and-forget,.catch(() => {}))
 ▼
agentAuditStore.js:: criarSinkAgentAudit(pb) → agent_audit (todas as origens)
 │
 ▼ (só para entradas tipo:'STEP', nunca para o resumo tipo:'WORKFLOW')
workflowAuditPersistenceSink.js:: criarSinkAuditoriaWorkflow(pb) → também workflow_steps (upsert)
```

`isaWorkflowAudit.js` usa o sink **composto** (`workflowAuditPersistenceSink.js`), que grava em
`agent_audit` E faz upsert em `workflow_steps` — necessário para `RUNTIME-RECOVERY.md` (a rotina de
recuperação precisa do último estado conhecido de cada step, não de um log de tentativas). `isaAudit`
e `channelAudit` usam o sink simples (`agentAuditStore.js`), só `agent_audit`.

## Campos preservados (enunciado §4)

`agentId`, `actorId`, `correlationId`, `workflowId`, `stepId`, `tool`, `status`, `businessOutcome`,
`occurredAt` — todos mapeados 1:1 para os campos snake_case da collection (ver
`OPERATIONAL-STATE-MODEL.md`). Nenhum conteúdo sensível de negócio é gravado — `metadata` carrega só
agregados (`agentsEnvolvidos`, `toolsUsadas`, `intent`, `route`, `nluEstado`, `mensagemMetadata`),
nunca o corpo da mensagem do usuário nem dado de paciente/contrato.

## Garantias testadas (`test/operationalAuditPersistence.test.js`, 11 testes)

- Sem sink configurado: comportamento 100% síncrono e inalterado (zero regressão).
- Com sink configurado: cada chamada dispara `enviar` exatamente uma vez, com o `source` correto
 (ISA/CHANNEL/WORKFLOW_STEP/WORKFLOW_SUMMARY).
- Falha do sink (rede fora, PocketBase indisponível) **nunca propaga** para o chamador —
 `registrarAuditoria`/`registrarAuditoriaCanal`/`registrarAuditoriaStep` nunca lançam por causa do
 sink.
- `workflowAuditPersistenceSink.js`: entrada de STEP grava em `agent_audit` E `workflow_steps`;
 entrada de RESUMO (`tipo:'WORKFLOW'`) grava só em `agent_audit`, nunca em `workflow_steps`.
- `workflowStepsStore.js`: upsert por (`workflow_id`, `step_id`) — segunda chamada para o mesmo step
 nunca duplica, sempre atualiza.
- `agentAuditStore.js::criarSinkAgentAudit` nunca lança, mesmo com um `pb` que sempre falha.

## Rollback

Ativação/desativação é puramente em runtime (`definirSinkPersistente(null)` desliga). A collection
em si segue o ciclo `migrate down` padrão (ver `RUNTIME-RECOVERY.md` §6 para o procedimento
consolidado de todas as 7 collections).
