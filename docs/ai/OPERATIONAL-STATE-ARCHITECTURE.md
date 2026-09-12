# Operational State Architecture

## 1. Objetivo

Resolver RT-001 (Red Team): sem esta fundação, todo o estado operacional do Salutis Agent OS
(ISA/IWA/ICRM/IPAD/ICON/IESC/IOPS + Workflow Engine + Decision Engine) viveria 100% em memória de
processo — `Map`/`Set` locais — e um crash, restart, deploy, ou uma segunda instância do
`agent-runtime` perderia ou duplicaria estado silenciosamente. A fundação torna esse estado
persistente, seguro e auditável **sem** criar agentes novos, sem aumentar autonomia, sem alterar a
topologia oficial e sem tocar em dado de negócio.

## 2. Separação BUSINESS DATA vs AGENT OPERATIONAL STATE

| | Business Data | Agent Operational State |
|---|---|---|
| O que é | pacientes, contratos, escalas, atendimentos, financeiro | trilha de execução dos agentes: quem fez o quê, quando, com que resultado |
| Onde vive | Salutis Care OS (PocketBase, collections de domínio) | Agent OS (PocketBase, collections próprias) |
| Quem escreve | ICON/ICRM/IPAD/IESC/IOPS via suas próprias contas técnicas, sempre dentro do escopo auditado | `agent-runtime` via `agente:isa` (migrations 231/232) |
| Regra de ouro | nunca duplicado pela camada operacional | nunca contém o payload de negócio bruto — só referências opacas |

Concretamente: `idempotency_keys.resultado` nunca inclui `resultado.dados` (o payload de negócio);
`workflow_execution.input_inicial` guarda só o `leadId`/`pacienteId`/etc. que o step precisa para ser
re-invocado, nunca uma cópia do registro de negócio inteiro. Isso é o que garante que a camada
operacional nunca vira um "banco paralelo" ao domínio.

## 3. Classificação de cada estado operacional

| Estado | Classificação | Em memória (comportamento default) | Persistência (opt-in) |
|---|---|---|---|
| Audit trail (`isaAudit.js`, `channelAudit.js`, `isaWorkflowAudit.js`) | PERSISTENTE (precisa sobreviver a restart) | `Map` em memória | `agent_audit` |
| Idempotency cache (`salutisAgentAdapter.js`) | IDEMPOTENCY STATE | `Map` em memória, por processo | `idempotency_keys`, unicidade real via índice |
| Workflow lifecycle (`isaWorkflowEngine.js`) | PERSISTENTE | resultado só no retorno da função, nada sobrevive | `workflow_execution` + `workflow_steps` |
| Rate limit (`apiChannelAdapter.js::criarRateLimiter`) | CACHE compartilhável | `Map` por processo (cada instância com seu próprio limite efetivo) | `rate_limit_state`, compartilhado |
| Handoff (`iwaHandoff.js`) | PERSISTENTE | `Map` em memória | `handoff` |
| Approval (`approvalLayer.js`) | PERSISTENTE, mas nunca autoriza sozinho | `Map` em memória | `approval` (puramente informativo) |
| Session (`isaSessionStore.js`) | PERSISTENTE — resolvido à parte | `agent_isa_sessoes` (PocketBase) | nunca misturado com workflow state (§12) |
| NLU rate limiter (`isaNluRateLimiter.js`) | CACHE, deliberadamente local | `Map` em memória | **nenhuma** — é client-side, protege contra loop de bug antes da chamada de rede, e nunca precisou ser compartilhado entre instâncias |
| Runtime metrics (`/metrics` do IOPS, `index.js`) | DERIVADO | calculado sob demanda | **nenhuma** — é uma projeção, não um estado a persistir |

## 4. Padrão arquitetural único: "dual-mode injectable store, safe default"

Todas as 6 categorias persistidas (audit, idempotência, workflow lifecycle, rate limit, handoff,
approval) seguem o **mesmo** padrão, para minimizar risco de regressão e manter o código previsível:

1. O módulo mantém seu `Map`/`Set` em memória como fonte de verdade **síncrona** — nenhum
 comportamento observável muda quando nenhum store persistente é injetado.
2. Um hook opcional (`definirSinkPersistente`, `definirIdempotencyStore`,
 `definirStoreExecucaoPersistente`, `definirMirrorPersistente`, ou `config.rateLimiter`) permite
 injetar uma implementação PocketBase-backed.
3. Onde a operação é apenas informativa (audit, handoff, approval, workflow lifecycle summary): a
 escrita é **fire-and-forget** — nunca aguardada pelo caminho síncrono, nunca lança para o
 chamador, mesmo se a escrita falhar.
4. Onde a operação precisa ser **awaited** pela correção do próprio fluxo (idempotência — o
 resultado da checagem decide se a tool é chamada; rate limit — o resultado decide se a
 requisição passa): a interface é assíncrona (`async permitir(...)`, `async has/get/set(...)`) e o
 chamador já usa `await`.

Este é o motivo de a fundação não exigir nenhuma mudança de topologia: ela é inteiramente aditiva.

## 5. Diagrama de dependências (texto)

```
agente:isa (conta técnica única, migrations 231/232 — nenhuma conta própria da persistência)
 │
 ├── agent_audit (migration 234) ← isaAudit.js / channelAudit.js / isaWorkflowAudit.js
 ├── workflow_execution (migration 235) ← isaWorkflowEngine.js (start/finish) + isaWorkflowRecovery.js
 ├── workflow_steps (migration 236) ← isaWorkflowAudit.js (via workflowAuditPersistenceSink.js)
 ├── idempotency_keys (migration 237) ← salutisAgentAdapter.js (via pocketbaseIdempotencyStore.js)
 ├── rate_limit_state (migration 238) ← apiChannelAdapter.js / isaConversationalApi.js / whatsappChannelAdapter.js (via rateLimitStore.js)
 ├── handoff (migration 239) ← iwaHandoff.js (via handoffStore.js)
 └── approval (migration 240) ← approvalLayer.js (via approvalStore.js)
```

## 6. Compatibilidade

ISA, IWA, ICRM, IPAD, ICON, IESC, IOPS, Tool Registry, Workflow Engine, Decision Engine, NLU,
Context e Network Identity não têm comportamento observável alterado pela persistência: com nenhum
store injetado, cada módulo se comporta exatamente como se a camada não existisse (§4.1).

## 7. Ver também

`OPERATIONAL-STATE-MODEL.md` (schema por collection), `AGENT-AUDIT-PERSISTENCE.md`,
`WORKFLOW-PERSISTENCE.md`, `IDEMPOTENCY-PERSISTENCE.md`, `RATE-LIMIT-PERSISTENCE.md`,
`RUNTIME-RECOVERY.md`, `MULTI-INSTANCE-READINESS.md`, `OPERATIONAL-STATE-SECURITY.md`.

## 8. Relação com a camada de observabilidade

A observabilidade (RT-003) é uma API de CONSULTA (`traceQuery.js`) sobre três das coleções descritas
acima (`agent_audit`, `workflow_execution`, `workflow_steps`) — ela não cria coleção nem campo de
schema, só chaves adicionais dentro do `metadata` JSON livre de `agent_audit`. Ver
`OBSERVABILITY-ARCHITECTURE.md` e `DECISIONS.md` §83 (D-199 em diante).
