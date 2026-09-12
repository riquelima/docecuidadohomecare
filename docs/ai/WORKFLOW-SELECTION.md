# WORKFLOW-SELECTION.md — Missão 022 (Workflow Decision Engine, PD-50)

> Enunciado secão 4 (SELECTION): "usar INTENT+ENTITY+OPERATION+CONTEXT.
> Gerar candidatos. Aplicar ranking determinístico." Implementado em
> `isaWorkflowSelection.js::gerarCandidatos`.

## Quando a seleção de workflow roda

Somente quando `isaDecisionEngine.js::decidir` recebe
`decisaoRoteamento.estado === 'MULTI_DOMAIN'` (ver `TOOL-VS-WORKFLOW.md`).
Nunca roda para `ROUTED` (domínio único é sempre DIRECT_TOOL).

## Regra de elegibilidade (objetiva, enunciado secão 5)

Um workflow só é **candidato** quando AMBAS as condições são verdadeiras:

1. `capability.status === 'IMPLEMENTED'` (workflows `SPECIFICATION`/
 `EXAMPLE_ONLY` são ignorados — nunca escolhidos silenciosamente, ver
 `isaWorkflowCapability.js`).
2. **TODOS** os `capability.requiredAgents` do workflow estão presentes
 entre os `agentId` dos destinos já roteados
 (`decisaoRoteamento.destinos`).

Importante: a condição é "requiredAgents ⊆ destinos roteados", nunca o
inverso. Um destino roteado que "sobra" (não é `requiredAgent` de nenhum
workflow candidato) não desqualifica um candidato que cobre um
subconjunto — mas se nenhum workflow cobre TODOS os agentes necessários,
não há candidato algum (`WORKFLOW_NOT_IMPLEMENTED`, nunca uma execução
parcial disfarçada de completa).

## Os dois workflows atualmente elegíveis (Missão 021 + capability da Missão 022)

| missionId | requiredAgents | entities | Cobre a combinação de domínios de qual mensagem-exemplo? |
|---|---|---|---|
| `ICRM_CONTRATO_VIA_PROPOSTA` | `[ICRM, ICON]` | `[PROPOSTA, CONTRATO]` | "Mostre a proposta e o contrato correspondente." |
| `PATIENT_SCALE_COVERAGE_CHAIN` | `[IPAD, IESC, IOPS]` | `[PACIENTE, ESCALA, COBERTURA]` | "Verifique o paciente e a cobertura da escala." |

Como os dois pares/trios de `requiredAgents` são disjuntos e únicos, uma
mensagem real jamais gera ambiguidade entre eles nesta missão — a
ambiguidade (`WORKFLOW-AMBIGUITY.md`) só aparece quando **dois workflows
diferentes declaram os MESMOS `requiredAgents`**, cenário coberto por
teste com missionIds fictícios (`isaWorkflowSelection.test.js`,
`isaDecisionEngine.test.js`) e pela suíte de segurança
(`isaCoreDecisionEngine.e2e.test.js`).

## Generalidade (enunciado secão 3: "não colocar lógica específica dos workflows no selector")

`isaWorkflowSelection.js` nunca menciona `ICRM`/`ICON`/`IPAD`/`IESC`/
`IOPS` — ele itera `isaWorkflowRegistry.js::listarMissionIds()` e lê
`obterCapacidade(missionId)` como DADO puro. Prova direta: os testes de
`isaWorkflowSelection.test.js` usam exclusivamente missionIds fictícios
(`AG1`/`AG2`, `W1`/`W2`,...) e o algoritmo se comporta identicamente.

Ver `WORKFLOW-RANKING.md` para os 6 tiers usados para desempatar entre
candidatos elegíveis, e `WORKFLOW-AMBIGUITY.md` para quando o ranking não
consegue desempatar.
