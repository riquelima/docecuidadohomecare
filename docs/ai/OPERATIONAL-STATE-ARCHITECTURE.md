# OPERATIONAL STATE ARCHITECTURE — Missão 030

## 1. Objetivo

Resolver RT-001 (Red Team, Missão 029): todo o estado operacional do Salutis Agent OS (ISA/IWA/
ICRM/IPAD/ICON/IESC/IOPS + Workflow Engine + Decision Engine) vivia 100% em memória de processo —
`Map`/`Set` locais. Um crash, restart, deploy, ou uma segunda instância do `agent-runtime` perdia ou
duplicava estado silenciosamente. Esta missão constrói uma fundação persistente, segura e auditável
para esse estado, **sem** criar agentes novos, sem aumentar autonomia, sem alterar a topologia
oficial e sem tocar em dado de negócio.

## 2. Separação BUSINESS DATA vs AGENT OPERATIONAL STATE

| | Business Data | Agent Operational State |
|---|---|---|
| O que é | pacientes, contratos, escalas, atendimentos, financeiro | trilha de execução dos agentes: quem fez o quê, quando, com que resultado |
| Onde vive | Salutis Care OS (PocketBase, collections de domínio) | Agent OS (PocketBase, collections novas desta missão) |
| Quem escreve | ICON/ICRM/IPAD/IESC/IOPS via suas próprias contas técnicas, sempre dentro do escopo já auditado (Missões 016-021) | `agent-runtime` via `agente:isa` (reuso, migration 231/232) |
| Regra de ouro | nunca duplicado pela camada operacional | nunca contém o payload de negócio bruto — só referências opacas |

Concretamente: `idempotency_keys.resultado` nunca inclui `resultado.dados` (o payload de negócio);
`workflow_execution.input_inicial` guarda só o `leadId`/`pacienteId`/etc. que o step precisa para ser
re-invocado, nunca uma cópia do registro de negócio inteiro. Isso é o que garante que a camada
operacional nunca vira um "banco paralelo" ao domínio (proibido explicitamente pelo enunciado §21).

## 3. Classificação do estado descoberto (DISCOVERY)

| Estado | Classificação | Antes (Missão 030) | Depois |
|---|---|---|---|
| Audit trail (`isaAudit.js`, `channelAudit.js`, `isaWorkflowAudit.js`) | PERSISTENTE (deveria sobreviver a restart) | `Map` em memória | `agent_audit` (opt-in) |
| Idempotency cache (`salutisAgentAdapter.js`) | IDEMPOTENCY STATE | `Map` em memória, por processo | `idempotency_keys` (opt-in), unicidade real via índice |
| Workflow lifecycle (`isaWorkflowEngine.js`) | PERSISTENTE | resultado só no retorno da função, nada sobrevivia | `workflow_execution` + `workflow_steps` (opt-in) |
| Rate limit (`apiChannelAdapter.js::criarRateLimiter`) | CACHE compartilhável | `Map` por processo (cada instância com seu próprio limite efetivo) | `rate_limit_state` (opt-in), compartilhado |
| Handoff (`iwaHandoff.js`) | PERSISTENTE | `Map` em memória | `handoff` (opt-in) |
| Approval (`approvalLayer.js`) | PERSISTENTE, mas nunca autoriza sozinho | `Map` em memória | `approval` (opt-in, puramente informativo) |
| Session (`isaSessionStore.js`, Missão 025) | PERSISTENTE — já resolvido | `agent_isa_sessoes` (PocketBase) | inalterado, nunca misturado com workflow state (§12) |
| NLU rate limiter (`isaNluRateLimiter.js`) | CACHE, deliberadamente local | `Map` em memória | **inalterado** — é client-side, protege contra loop de bug antes da chamada de rede, nunca precisou ser compartilhado entre instâncias (mesmo racional documentado desde a Missão 024) |
| Runtime metrics (`/metrics` do IOPS, `index.js`) | DERIVADO | calculado sob demanda | inalterado — é uma projeção, não um estado a persistir |

## 4. Padrão arquitetural único: "dual-mode injectable store, safe default"

Todas as 6 categorias persistidas (audit, idempotência, workflow lifecycle, rate limit, handoff,
approval) seguem o **mesmo** padrão, para minimizar risco de regressão e manter o código previsível:

1. O módulo existente mantém seu `Map`/`Set` em memória como fonte de verdade **síncrona** — nenhum
 comportamento observável muda quando nenhum store persistente é injetado. Isso é o que garante
 zero regressão nos ~1050+ testes pré-existentes.
2. Um novo hook opcional (`definirSinkPersistente`, `definirIdempotencyStore`,
 `definirStoreExecucaoPersistente`, `definirMirrorPersistente`, ou `config.rateLimiter`) permite
 injetar uma implementação PocketBase-backed.
3. Onde a operação é apenas informativa (audit, handoff, approval, workflow lifecycle summary): a
 escrita é **fire-and-forget** — nunca aguardada pelo caminho síncrono, nunca lança para o
 chamador, mesmo se a escrita falhar.
4. Onde a operação precisa ser **awaited** pela correção do próprio fluxo (idempotência — o
 resultado da checagem decide se a tool é chamada; rate limit — o resultado decide se a
 requisição passa): a interface é assíncrona (`async permitir(...)`, `async has/get/set(...)`) e o
 chamador já usa `await`.

Este é o motivo de nenhuma mudança de topologia ter sido necessária: a fundação inteira é aditiva.

## 5. Diagrama de dependências (texto)

```
agente:isa (conta técnica única, migrations 231/232 — reuso, nenhuma nova conta criada)
 │
 ├── agent_audit (migration 234) ← isaAudit.js / channelAudit.js / isaWorkflowAudit.js
 ├── workflow_execution (migration 235) ← isaWorkflowEngine.js (start/finish) + isaWorkflowRecovery.js
 ├── workflow_steps (migration 236) ← isaWorkflowAudit.js (via workflowAuditPersistenceSink.js)
 ├── idempotency_keys (migration 237) ← salutisAgentAdapter.js (via pocketbaseIdempotencyStore.js)
 ├── rate_limit_state (migration 238) ← apiChannelAdapter.js / isaConversationalApi.js / whatsappChannelAdapter.js (via rateLimitStore.js)
 ├── handoff (migration 239) ← iwaHandoff.js (via handoffStore.js)
 └── approval (migration 240) ← approvalLayer.js (via approvalStore.js)
```

## 6. Compatibilidade preservada (enunciado §19)

ISA, IWA, ICRM, IPAD, ICON, IESC, IOPS, Tool Registry, Workflow Engine, Decision Engine, NLU,
Context, Network Identity: nenhum destes teve seu comportamento observável alterado. A prova é a
regressão completa (ver `RUNTIME-RECOVERY.md` §5 e o relatório final da missão) — 118/118 testes em
`agent-os-core`, 1054 passando + 1 skip pré-existente em `agent-runtime` (101 arquivos de teste),
incluindo todos os testes específicos de cada agente de domínio, sem nenhuma alteração.

## 7. Ver também

`OPERATIONAL-STATE-MODEL.md` (schema por collection), `AGENT-AUDIT-PERSISTENCE.md`,
`WORKFLOW-PERSISTENCE.md`, `IDEMPOTENCY-PERSISTENCE.md`, `RATE-LIMIT-PERSISTENCE.md`,
`HANDOFF-PERSISTENCE.md`, `RUNTIME-RECOVERY.md`, `MULTI-INSTANCE-READINESS.md`,
`OPERATIONAL-STATE-SECURITY.md`.

## 8. Apontamento — Missão 031 (Observability + Distributed Trace Foundation)

**Este documento não foi reescrito por esta missão.** A Missão 031 resolveu RT-003 (observabilidade
fragmentada) construindo uma API de CONSULTA (`traceQuery.js`) sobre as três coleções já descritas
acima (`agent_audit`, `workflow_execution`, `workflow_steps`) — nenhuma coleção nova, nenhum campo
de schema novo (só chaves adicionais dentro do `metadata` JSON já livre de `agent_audit`). Ver
`OBSERVABILITY-ARCHITECTURE.md` para a arquitetura completa e `DECISIONS.md` §83 (D-199 em diante).
