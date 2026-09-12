# OPERATIONAL STATE MODEL — Missão 030

Schema real das 7 collections novas (migrations 234-240, `apps/pocketbase/pb_migrations/`). Todas
reusam a conta técnica `agente:isa` (migrations 231/232, Missão 025) — nenhuma conta técnica nova
criada, per enunciado §3 ("reutilizar estruturas existentes").

## agent_audit (`pbc_agent_audit`, migration 234)

Trilha unificada, **append-only** (`updateRule`/`deleteRule`: `null`). Espelha `isaAudit.js`/
`channelAudit.js`/`isaWorkflowAudit.js`.

| Campo | Tipo | Obrigatório | Notas |
|---|---|---|---|
| source | select (ISA/CHANNEL/WORKFLOW_STEP/WORKFLOW_SUMMARY) | sim | origem do evento |
| agent_id, actor_id | text | não | |
| correlation_id | text | **sim** | chave de rastreamento fim-a-fim |
| workflow_id, step_id, tool, channel, evento, status, business_outcome | text | não | |
| metadata | json (max 4000) | não | nunca payload de negócio bruto |
| occurred_at | date | sim | timestamp lógico do evento (pode preceder `created`) |

Índices: `correlation_id`; `workflow_id`; (`agent_id`, `occurred_at`).

## workflow_execution (`pbc_workflow_execution`, migration 235)

Um registro por `workflow_id` (índice **único**). Ciclo de vida completo do workflow.

| Campo | Tipo | Notas |
|---|---|---|
| workflow_id | text, único | |
| mission_id, correlation_id, actor_id | text | |
| status | select (PENDING/RUNNING/WAITING/COMPLETED/FAILED/PARTIAL/CANCELLED) | |
| business_outcome | text | |
| input_inicial | json (max 4000) | referências opacas, nunca o registro de negócio inteiro |
| cancelamento_solicitado | bool | |
| started_at, updated_at, finished_at | date | |
| error | json | |

Índice: `workflow_id` (único) — é o que torna `iniciarExecucao` idempotente por retomada.

## workflow_steps (`pbc_workflow_steps`, migration 236)

Um registro por (`workflow_id`, `step_id`) — índice **único composto**, upsert (nunca append-only,
ao contrário de `agent_audit`): um step re-tentado reescreve o mesmo registro.

| Campo | Tipo | Notas |
|---|---|---|
| workflow_id, step_id | text | par único |
| agent_id, tool, status, business_outcome, correlation_id | text | |
| result_metadata, error | json | |
| attempt_count | number | |
| started_at, finished_at | date | |

## idempotency_keys (`pbc_idempotency_keys`, migration 237)

| Campo | Tipo | Notas |
|---|---|---|
| cache_key | text, **único** | `${workflowId}::${stepId}::${correlationId}` (ou equivalente fora de workflow) — este índice é o mecanismo de atomicidade, não uma otimização |
| agent_id, tool | text | |
| status | select (IN_PROGRESS/COMPLETED) | |
| resultado | json (max 2000) | nunca inclui `.dados` (payload de negócio) — ver `IDEMPOTENCY-PERSISTENCE.md` |

## rate_limit_state (`pbc_rate_limit_state`, migration 238)

| Campo | Tipo | Notas |
|---|---|---|
| chave | text | identificador do ator (token/remetente) |
| janela_inicio | date | início da janela fixa atual |
| contagem | number (onlyInt, min 0) | incrementado via modificador nativo `contagem+` (atômico no SQLite) |

Índice único composto (`chave`, `janela_inicio`) — única collection desta missão com `deleteRule`
não-nulo (linhas antigas são podáveis).

## handoff (`pbc_handoff`, migration 239)

Espelha `iwaHandoff.js` (Missão 014) + o alerta real da Missão 029 (RT-002). Ver
`HANDOFF-PERSISTENCE.md` para o mapeamento completo de vocabulário de status.

| Campo | Tipo | Notas |
|---|---|---|
| handoff_id | text, único | |
| correlation_id | text, obrigatório | |
| agent_id, motivo, prioridade (select), estado_conversa (select), agente_responsavel, resolucao | | modelo REAL de `iwaHandoff.js`, não o sugerido pelo enunciado |
| alerta_status (select NAO_CONFIGURADO/ENVIADO/FALHA), alerta_detalhe | | Missão 029 |
| canal, wa_id | | |
| criado_em, atualizado_em | date | |

`deleteRule: null` — histórico de handoff nunca é apagado pela aplicação.

## approval (`pbc_approval`, migration 240)

Espelha `approvalLayer.js` (Missão 007) — **puramente informativa**, nunca autoriza nada.

| Campo | Tipo | Notas |
|---|---|---|
| approval_id | text, único | |
| agent_id, acao, motivo | text, obrigatórios | |
| dados_relevantes | json (max 2000) | responsabilidade do chamador não incluir PII bruta (mesma disciplina já implícita desde a Missão 007) |
| risco | select (HIGH/CRITICAL) | |
| status | select (PENDENTE/APROVADO/REJEITADO/EXPIRADO) | mesmo enum de `ESTADOS_APROVACAO` |
| aprovador_id, decisao_em, criado_em, expira_em | | |

`deleteRule: null`.

## Least privilege (todas as 7 collections)

`listRule`/`viewRule`/`createRule`/`updateRule` = `@request.auth.is_agente_isa = true` (exceto
`agent_audit`, `handoff`, `approval` que têm `updateRule`/`deleteRule: null` onde apropriado —
append-only ou histórico imutável). Nenhuma collection é acessível por nenhuma outra conta técnica
(IOPS/IESC/futuras), nem por usuários humanos. Ver `OPERATIONAL-STATE-SECURITY.md` para a prova
empírica de isolamento cross-agent.
