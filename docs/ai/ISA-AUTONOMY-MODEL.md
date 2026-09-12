# ISA-AUTONOMY-MODEL.md — Missão 037C

> **CONSOLIDAÇÃO, não recongelamento.** `GOVERNANCE-FREEZE.md` §2-4 já é a fonte única e CONGELADA
> dos 4 níveis de autonomia (LOW/MEDIUM/HIGH/CRITICAL) e dos 4 pré-requisitos de infraestrutura —
> este documento não os reescreve nem os altera (proibido por desenho, `GOVERNANCE-FREEZE.md` §1).
> O que este documento faz: (a) formaliza a fórmula pedida pelo enunciado (seção 6), mapeando cada
> termo a um mecanismo real; (b) confirma o que já existe vs. o que é gap real (não teórico).

## 1. A fórmula do enunciado, mapeada a mecanismo real

```
CAPABILITY + IDENTITY + ROLE/PROFILE + POLICY + PERMISSION + RISK + CONTEXT + APPROVAL
 =
PERMITTED ACTION
```

| Termo | Mecanismo real | Onde |
|---|---|---|
| CAPABILITY | `isaWorkflowCapability.js` / Tool Capability Model | `ISA-ENTERPRISE-CAPABILITY-MODEL.md` |
| IDENTITY | Agent Identity (quem o agente É) + identidade do solicitante (usuário/paciente/etc.) | `AGENT-SCOPES.md` §1, `isaIdentity.js` |
| ROLE/PROFILE | RBAC humano (`apps/web/src/lib/permissions.js`, 8 papéis) / `papel_rbac=agente_sistema` | `AGENT-RBAC.md` |
| POLICY | `policyLayer.js` — nega por padrão, compara `nivelAcao` vs. `autonomiaAtual` do Agent Registry | `GOVERNANCE-FREEZE.md` §7 |
| PERMISSION | `permissionModel.js` + `{agent}Scope.js` (Client Guard) | `AGENT-SCOPES.md` §2 |
| RISK | `capability.risk` (workflow) — ver `ISA-RISK-MODEL.md` | — |
| CONTEXT | `isaConversationContext.js` (multi-turno) + `entradaWorkflow`/identidade do turno | `CONTEXT-FOUNDATION.md` |
| APPROVAL | `approvalLayer.js` — formaliza a REJEIÇÃO, concessão real ainda em design | `GOVERNANCE-FREEZE.md` §8 |
| PERMITTED ACTION | Resultado de `executarAcaoDeAgente` quando nenhuma camada nega | `AGENT-OS-ARCHITECTURE.md` §7 |

Todos os 8 termos já têm um mecanismo real e testado — a fórmula do enunciado não é uma proposta de
arquitetura nova, é uma nomeação precisa de uma cadeia que já opera hoje (a mesma cadeia de 4 camadas
de defesa em profundidade de `GOVERNANCE-FREEZE.md` §7, apenas expressa em termos de "o que soma para
permitir uma ação" em vez de "o que nega por padrão").

## 2. Autonomia por AGENTE (teto) vs. autonomia por CAPABILITY vs. autonomia por USUÁRIO

O enunciado (seção 6, exemplo Usuário A/B/C) pede que a mesma capability produza autorizações
diferentes conforme o perfil do solicitante. Discovery confirma **três granularidades distintas,
hoje parcialmente implementadas**:

| Granularidade | Existe hoje? | Mecanismo |
|---|---|---|
| **Teto por AGENTE** (`autonomiaAtual`, Agent Registry) | SIM, congelado | Nenhum agente pode exceder seu próprio teto, verificado estruturalmente por `policyLayer.js` (`GOVERNANCE-FREEZE.md` §3) — nenhuma exceção, nem por composição indireta |
| **Nível declarado por CAPABILITY** (`capability.autonomy`, workflow) | SIM, mas restrito | `validarCapability` hoje FORÇA `autonomy === 'LOW'` para qualquer capability `IMPLEMENTED` (`isaWorkflowCapability.js`, comentário explícito: "restrição DESTA missão, não do modelo de autonomia em si") — o campo existe e é genérico, só o VALOR permitido hoje é travado em LOW |
| **Política por PERFIL/USUÁRIO** (Usuário A vê consulta mas não baixa; Usuário B vê os dois) | **NÃO EXISTE** — gap real, não teórico | Hoje a autorização de uma ação não varia por RBAC humano do solicitante dentro da MESMA capability — varia apenas por tipo de identidade (INTERNO/PRÓPRIO/NEGADO, ex. `ipadAuthorization.js`), nunca por papel RBAC específico (ex. "só Financeiro Sênior pode dar baixa") |

**Conclusão honesta**: a fórmula do enunciado já é estruturalmente suportada (todos os termos têm
mecanismo), mas a granularidade "mesma capability, política diferente por perfil humano" ainda não
tem exemplo real implementado — é um gap de PRODUTO (quais perfis, quais regras), não um gap de
arquitetura (o Policy Layer já aceita, em desenho, uma política por ação; falta o catálogo de
regras por papel, que depende de decisão de negócio ainda não tomada). Registrado como pendência,
não implementado nesta missão.

## 3. Nenhum teto artificial de "somente leitura" (enunciado seção 0)

Reafirmando `ISA-ENTERPRISE-CAPABILITY-MODEL.md` §6: a arquitetura de autonomia não distingue
estruturalmente entre autorizar uma leitura e autorizar uma escrita — ambas passam pela mesma
fórmula acima. A autonomia MEDIUM+ para qualquer ação (leitura ou escrita) continua bloqueada
enquanto os 4 pré-requisitos de `GOVERNANCE-FREEZE.md` §4 não estiverem `RESOLVIDO` (2 de 4 ainda
pendentes, sem alteração nesta missão) — o teto de hoje é um estado de maturidade da infraestrutura,
nunca uma decisão de design que precise ser "removida".

## 4. Regra estrutural preservada: nenhum agente eleva a própria autonomia

Sem alteração (`GOVERNANCE-FREEZE.md` §3) — reafirmado aqui porque é o ponto de maior risco de
qualquer expansão futura de capability: uma nova capability declarada `autonomy: HIGH` sem que o
agente correspondente tenha esse teto registrado em `agentRegistry.js` é rejeitada estruturalmente
por `policyLayer.js`, e nenhuma mudança desta missão altera esse comportamento.

## Ver também

`GOVERNANCE-FREEZE.md` (fonte congelada), `AUTONOMY-GOVERNANCE.md`, `AUTONOMY-MATRIX.md`,
`ISA-RISK-MODEL.md`, `ISA-ENTERPRISE-CAPABILITY-MODEL.md`.
