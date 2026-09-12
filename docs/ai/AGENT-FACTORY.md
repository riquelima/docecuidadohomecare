# Agent Factory

> Mapeia o checklist de 12 pontos de nascimento de um agente sobre o modelo congelado
> (`AGENT-LIFECYCLE.md`, estágios E0→E8) e o mecanismo real de redução de boilerplate
> (`agentFoundationFactory.js`). **Não é uma fábrica de código em runtime** — é processo
> de governança documentado + uma função de wiring; o risco RT-009 registra essa limitação como
> conhecida e aceita nesta escala (ver §2).

## 1. O checklist de 12 pontos → onde cada um já é resolvido

| # | Ponto exigido | Mecanismo real | Estágio E0-E8 correspondente |
|---|---|---|---|
| 1 | Identidade | `agentCredentialsCatalog.js` + `agentRegistry.registrarAgente({id,...})` | E1 (ESPECIFICAÇÃO) |
| 2 | Escopo | `{agente}Scope.js` (ex. `icrmScope.js`) — lista fechada de collections/ações permitidas | E1→E2 |
| 3 | Tools | `toolRegistry.registrarTool(agentId, nome, executar, {...})` | E2 (SHADOW) |
| 4 | Capability | Entrada em `isaWorkflowCapability.js` (WORKFLOW) ou metadados de tool (TOOL) — ver `ISA-ENTERPRISE-CAPABILITY-MODEL.md` | E2 |
| 5 | Policy | `policyLayer.js` — decide autonomia efetiva vs. ação, fail-closed | E2 |
| 6 | Permission | `permissionModel.js` — RBAC do agente (não do usuário final) | E2 |
| 7 | Identidade de rede | `networkIdentityRegistry.js` | E2 |
| 8 | Auditoria | `isaAudit.js` (chamadas ISA) / `channelAudit.js` (canal) — obrigatório, não opt-out | E2 |
| 9 | Observabilidade | Trace por `correlationId` (`traceQuery.js`) | E3+ |
| 10 | Validação | Operação em shadow comparada à decisão humana, contra os limiares de `SHADOW-EXIT-CRITERIA.md` | E2→E3 (critério de saída de SHADOW) |
| 11 | Documentação | Um `{AGENTE}-FOUNDATION.md`/especificação equivalente por agente | E1 (pré-requisito de nascimento) |
| 12 | Rollback/kill switch | `agentRegistry.definirAtivo(id, false)` (nível 1) + flag de infraestrutura (nível 2) — 2 níveis independentes, já congelados (`GOVERNANCE-FREEZE.md`) | Todos os estágios |

Todos os 12 pontos já têm mecanismo real. O valor deste
documento é a **checklist explícita**, útil como gate de revisão antes de declarar um agente novo
pronto para E2 (IMPLEMENTADO SHADOW).

## 2. O que `agentFoundationFactory.js` resolve (e o que não resolve)

Resolve: duplicação de wiring entre `{agente}Foundation.js` (registro de identidade + escopo +
policy + tools em um único arquivo por agente) — reduz o boilerplate de "registrar tudo à mão" para
"chamar a factory com a config do agente". Não resolve: a necessidade de escrever um arquivo por
agente (`{agente}Foundation.js`) e um call-site de integração à mão — não existe um "criar agente
por configuração declarativa sem tocar código", que é o que "fábrica" sugeriria em um sentido mais
forte. RT-009 nomeia esse gap explicitamente: aceitável até ~15-20 agentes; acima disso,
avaliar um registro verdadeiramente config-driven.

## 3. Processo de onboarding de um agente novo (síntese operacional)

1. Especificar (E1): domínio, escopo, capabilities, risco declarado — vira um documento antes de
 qualquer linha de código.
2. Implementar `{agente}Foundation.js` via `agentFoundationFactory.js` — identidade, escopo,
 tools, policy, permission, rede.
3. Registrar em SHADOW (E2) — autonomia LOW, `ativo: true`, mas sem efeito de negócio real
 (observação/comparação apenas).
4. Provar Zero Side Effect — nenhuma escrita fora das collections de auditoria do próprio agente,
 auditada pelo `actorId` dele — critério de saída de E2.
5. Validar pontualmente (E3) e depois estatisticamente (E4) antes de qualquer elevação de
 autonomia — nunca pular estágio (regra estrutural de `AGENT-LIFECYCLE.md`).
6. Documentar (12º ponto) e registrar em `AGENT-CATALOG.md`.

## 4. Rastreabilidade

- Base: `AGENT-LIFECYCLE.md`, `agentFoundationFactory.js`,
 `GOVERNANCE-FREEZE.md` (kill switch de 2 níveis).
- Risco relacionado: RT-009, aceito nesta escala (§2).
- Decisão: `DECISIONS.md` §95 (D-283).
