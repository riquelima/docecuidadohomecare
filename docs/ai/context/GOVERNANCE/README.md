# GOVERNANCE — Regras Que Todo Agente Herda

> Herda de [`GLOBAL`](../GLOBAL/README.md). Fonte de verdade: `docs/ai/AUTONOMY-GOVERNANCE.md`,
> `docs/ai/AUTONOMY-MATRIX.md`, `docs/ai/AGENT-SECURITY-GOVERNANCE.md`, `docs/ai/AGENT-GOVERNANCE.md`
> (síntese consolidada, Missão 005). Este README não duplica os 4 documentos — aponta e resume o
> mínimo que qualquer agente, em qualquer camada, deve saber sem exceção.

## Os 4 níveis de autonomia (definição completa em `AUTONOMY-GOVERNANCE.md` §1)

**LOW** (automático, sem aprovação) · **MEDIUM** (automático dentro de policy + validação) · **HIGH**
(requer aprovação humana antes de executar) · **CRITICAL** (aprovação humana obrigatória + controles
adicionais: dupla aprovação, janela de confirmação, proibição de retry automático).

## Regra estrutural não-negociável

**Nenhum agente nasce acima de LOW** (Agent Factory, `ARCHITECTURE-IRMA-ISA.md` §2) e **nenhum
agente sobe de nível sem os 4 pré-requisitos de infraestrutura resolvidos**
(`AUTONOMY-GOVERNANCE.md` §2): TD-001 (idempotência do WorkflowEngine), TD-002 (histórico
persistido), gap de execução backend fora do navegador, e 9º papel RBAC dedicado a agente
(`agente_sistema`). Isso é aplicado em código, não apenas em documento, pelo **Policy Layer**
(`agent-os-core/src/policyLayer.js`, Missão 005) — uma ação cujo `nivelAcao` excede a
`autonomiaAtual` do agente é recusada estruturalmente, mesmo que o código do agente tente executá-la.

## Least privilege

Cada agente herda um subconjunto do papel `agente_sistema`, nunca o superconjunto (ex.: IFIN nunca
tem permissão de escrita em `pacientes`) — aplicado em código pelo **Permission Model**
(`agent-os-core/src/permissionModel.js`) e pelo **Client Guard**
(`agent-os-core/src/clientGuard.js`, proxy fail-closed sobre o cliente PocketBase). Ver caso real em
[`../AGENTS/IOPS.md`](../AGENTS/IOPS.md) §"Adaptação à fundação".

## Human-in-the-loop

Toda ação HIGH/CRITICAL é bloqueada até aprovação humana explícita — nunca "aprovação implícita por
ausência de veto". Ação CRITICAL nunca é reexecutada automaticamente após falha (sempre volta para
fila humana).

## Auditoria e reversibilidade

Toda ação MEDIUM+ gera registro em `timeline_events` (append-only) com o envelope canônico
completo (`type/version/aggregate/aggregateId/occurredAt/actorId/correlationId/source`). Toda ação
HIGH/CRITICAL deve ter rollback explícito sempre que a operação subjacente já suportar — onde não
existir, a ação não é elegível a autonomia MEDIUM+ até o rollback existir
(`AUTONOMY-GOVERNANCE.md` §5).

## LGPD

Nenhum agente expõe dado de saúde/pessoal de paciente por canal externo sem avaliação
jurídica/DPO — **PENDENTE**, fora do escopo técnico do Agent OS (`AUTONOMY-GOVERNANCE.md` §6).

## Versionamento e rollback do próprio Agent OS

Mudança na definição de um agente (registro, escopo, nível de autonomia) é sempre CRITICAL para o
Agent OS em si e passa por IRMA/Agent Factory — nunca um agente se auto-modifica.

## Observabilidade

Ver `docs/ai/AGENT-OS-FOUNDATION.md` §Observabilidade — métricas mínimas (execuções, negações de
Policy/Permission, decisões registradas) já existentes em `apps/agent-runtime/src/metrics.js` desde
a Missão 004, reaproveitadas (não duplicadas) pela fundação.
