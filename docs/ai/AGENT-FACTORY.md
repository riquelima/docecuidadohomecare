# Agent Factory — Missão 038

> Mapeia o checklist de 12 pontos exigido pelo enunciado (seção 22) sobre o modelo já congelado
> (`AGENT-LIFECYCLE.md`, estágios E0→E8, Missão 010) e o mecanismo real de redução de boilerplate
> (`agentFoundationFactory.js`, Missão 016). **Não é uma fábrica de código em runtime** — é processo
> de governança documentado + uma função de wiring; RT-009 (`ARCHITECTURAL-RISKS.md`) já registra
> essa limitação como risco conhecido, não resolvido nem agravado por este documento.

## 1. O checklist de 12 pontos → onde cada um já é resolvido

| # | Ponto exigido (enunciado) | Mecanismo real | Estágio E0-E8 correspondente |
|---|---|---|---|
| 1 | Identidade | `agentCredentialsCatalog.js` + `agentRegistry.registrarAgente({id,...})` | E1 (ESPECIFICAÇÃO) |
| 2 | Escopo | `{agente}Scope.js` (ex. `icrmScope.js`) — lista fechada de collections/ações permitidas | E1→E2 |
| 3 | Tools | `toolRegistry.registrarTool(agentId, nome, executar, {...})` | E2 (SHADOW) |
| 4 | Capability | Entrada em `isaWorkflowCapability.js` (WORKFLOW) ou metadados de tool (TOOL) — ver `ISA-ENTERPRISE-CAPABILITY-MODEL.md` | E2 |
| 5 | Policy | `policyLayer.js` — decide autonomia efetiva vs. ação, fail-closed | E2 |
| 6 | Permission | `permissionModel.js` — RBAC do agente (não do usuário final) | E2 |
| 7 | Identidade de rede | `networkIdentityRegistry.js` (Missão 016) | E2 |
| 8 | Auditoria | `isaAudit.js` (chamadas ISA) / `channelAudit.js` (canal) — obrigatório, não opt-out | E2 |
| 9 | Observabilidade | Trace por `correlationId` (`traceQuery.js`, Missão 026) | E3+ |
| 10 | Testes | Suíte própria do agente + regressão completa do monorepo | E2→E3 (critério de saída de SHADOW) |
| 11 | Documentação | Um `{AGENTE}-FOUNDATION.md`/especificação equivalente por agente | E1 (pré-requisito de nascimento) |
| 12 | Rollback/kill switch | `agentRegistry.definirAtivo(id, false)` (nível 1) + flag de infraestrutura (nível 2) — 2 níveis independentes, já congelados (`GOVERNANCE-FREEZE.md`) | Todos os estágios |

Todos os 12 pontos já têm mecanismo real e testado — nenhum é novo nesta missão. O valor deste
documento é a **checklist explícita**, útil como gate de revisão antes de declarar um agente novo
pronto para E2 (IMPLEMENTADO SHADOW).

## 2. O que `agentFoundationFactory.js` resolve (e o que não resolve)

Resolve: duplicação de wiring entre `{agente}Foundation.js` (registro de identidade + escopo +
policy + tools em um único arquivo por agente) — reduz o boilerplate de "registrar tudo à mão" para
"chamar a factory com a config do agente". Não resolve: a necessidade de escrever um arquivo por
agente (`{agente}Foundation.js`) e um call-site de integração à mão — não existe um "criar agente
por configuração declarativa sem tocar código", que é o que "fábrica" sugeriria em um sentido mais
forte. RT-009 já nomeia esse gap explicitamente: aceitável até ~15-20 agentes; acima disso,
avaliar um registro verdadeiramente config-driven.

## 3. Processo de onboarding de um agente novo (síntese operacional)

1. Especificar (E1): domínio, escopo, capabilities, risco declarado — vira um documento antes de
 qualquer linha de código (mesma disciplina desta própria missão).
2. Implementar `{agente}Foundation.js` via `agentFoundationFactory.js` — identidade, escopo,
 tools, policy, permission, rede.
3. Registrar em SHADOW (E2) — autonomia LOW, `ativo: true`, mas sem efeito de negócio real
 (observação/comparação apenas).
4. Cobrir com testes (unit + integração com Client Guard) — critério de saída de E2.
5. Validar pontualmente (E3) e depois estatisticamente (E4) antes de qualquer elevação de
 autonomia — nunca pular estágio (regra estrutural de `AGENT-LIFECYCLE.md`).
6. Documentar (12º ponto) e registrar em `MAPA.md`/`AGENT-CATALOG.md`.

## 4. Rastreabilidade

- Base: `AGENT-LIFECYCLE.md` (Missão 010), `agentFoundationFactory.js` (Missão 016),
 `GOVERNANCE-FREEZE.md` (kill switch de 2 níveis).
- Risco relacionado: `ARCHITECTURAL-RISKS.md` RT-009 (não resolvido, não agravado).
- Autorização: Missão 038 seção 22.
- Decisão: `DECISIONS.md` §95 (D-283).
