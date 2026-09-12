# ISA-DECISION-ORCHESTRATION.md — Missão 022 (Workflow Decision Engine, PD-50)

> Enunciado secão 8 (ISA INTEGRATION): "integrar o Decision Engine ao
> isaCore preservando INTENT/ENTITY/OPERATION/DOMAIN/TOOL ROUTING/WORKFLOW
> ENGINE. Não quebrar o comportamento dos chamadores existentes. Usar
> ativação explícita/compatível quando necessário."

## O novo pipeline (ETAPA 5.5)

```
ETAPA 0 ZERO BYPASS (autorizarExecucaoIsa) — inalterado
ETAPA 1 INGRESS — inalterado
ETAPA 2 IDENTITY — inalterado
ETAPA 3 INTENT + ENTITY + OPERATION — inalterado
ETAPA 4 CONTEXT (base) — inalterado
ETAPA 5 ROUTING — inalterado
ETAPA 5.5 DECISION ← NOVO, opt-in (opts.usarDecisionEngine)
ETAPA 6/7 AGENT INVOCATION ou WORKFLOW EXECUTION — cada ramo aciona SÓ o motor que já existia
ETAPA 8 RESPONSE + AUDIT — vocabulário estendido (aditivo)
```

## Ativação explícita/compatível (enunciado secão 8)

`processarSolicitacao(payloadBruto, opts)` ganha um novo campo opcional:

```js
opts.usarDecisionEngine // boolean, default false
opts.entradaWorkflow // object, inputInicial repassado a executarWorkflow quando a decisão for WORKFLOW
```

**Quando ausente ou `false`**: `isaCore.js` executa exatamente o mesmo
código das Missões 020/021 (branch `else` no código-fonte, nenhuma linha
compartilhada com o branch novo além do que já existia antes) — verificado
pelos 758 testes pré-existentes passando sem nenhuma alteração de
asserção, incluindo os 30 testes de `test/isa*` e os 12 de
`isaWorkflowExamples.e2e.test.js` (Missão 021).

**Quando `true`**: a ETAPA 5.5 chama `isaDecisionEngine.js::decidir(...)`
com o `intent`/`entidadesDetectadas`/`operacoesDetectadas`/
`decisaoRoteamento` já calculados (nenhum reclassificação), e ramifica:

| `decisao.decisao` | O que `isaCore.js` faz |
|---|---|
| `DIRECT_TOOL` | Chama `invocarAgentes(decisaoRoteamento.destinos, {...})` — **os MESMOS parâmetros** do caminho legado (mesma `acao`/`nivelAcao`/`argsPorAgente`/`timeoutMs`/`identidade`/`intent`/`entidadesDetectadas`/`operacoesDetectadas`). |
| `WORKFLOW` | Chama `executarWorkflow(decisao.selecionado.missionId, opts.entradaWorkflow \|\| {}, {identidade, actorId})` — **nunca** `invocarAgentes`. |
| `NEEDS_CLARIFICATION` / `TOOL_NOT_IMPLEMENTED` / `WORKFLOW_NOT_IMPLEMENTED` / `UNSUPPORTED` | Nenhuma chamada — `resultadosInvocacao` e `resultadoWorkflow` permanecem vazios/`null` (enunciado secão 11: "não afirmar execução que não ocorreu"). |

## RESULT (enunciado secão 11)

O envelope de retorno de `processarSolicitacao` ganha três campos novos
(sempre presentes, `null` quando o Decision Engine não foi ativado):

```js
{
 //... campos já existentes, inalterados...
 decisao: null | { decisao, motivo, candidatos, selecionado, sinais }, // Missão 022
 resultadoWorkflow: null | { workflowId, missionId, status, steps,... }, // Missão 022
 resposta: {
 tipo, confirmados, erros, pendencias, ambiguidades, aprovacoesNecessarias, // vocabulário já existente
 tipoExecucao, motivoDecisao, candidatosDecisao, toolSelecionada, workflowSelecionado, // Missão 022, so quando decisao != null
 },
}
```

`isaResponse.js` permanece **byte-a-byte inalterado** — a função
`consolidarRespostaDecisao` (nova, vive em `isaCore.js`) monta a resposta
do caminho de decisão reusando `consolidarResposta` apenas para o ramo
`DIRECT_TOOL` (via um `decisaoRoteamento` sintético `{estado: ROUTED,
destinos: []}` — seguro porque essa função nunca lê `destinos` fora dos
ramos `NEEDS_CLARIFICATION`/`UNSUPPORTED` de ROTEAMENTO, que este caminho
nunca atinge).

## AUDIT (enunciado secão 12)

Sete campos opcionais novos em `isaAudit.js::registrarAuditoria`, todos
com default aditivo (`null`/`[]`): `entidadesDetectadas`,
`operacoesDetectadas`, `decisao`, `candidatosDecisao`, `toolSelecionada`,
`workflowSelecionado`, `motivoSelecao`. Nenhum dado sensível é
adicionado — todos os valores são identificadores técnicos
(missionId/agentId/dominio) e contadores de score, exatamente na mesma
classe de dado já auditada em `agentsEnvolvidos`/`toolsUsadas` desde a
Missão 011.

## Compatibilidade (enunciado secão 16)

| Item | Alterado? |
|---|---|
| `isaOrchestration.js::invocarAgentes` | Não |
| `isaWorkflowEngine.js::executarWorkflow`/`planejarWorkflow` | Não |
| `isaToolSelection.js` | Não |
| `isaPatientScaleFlow.js` | Não |
| `isaResponse.js` | Não |
| Autonomia de IOPS/IESC/IPAD/ICON/ICRM/IWA | Não |
| `isaCore.js` | Sim — 1 nova etapa opt-in, branch legado preservado |
| `isaWorkflowRegistry.js` | Sim — `capability` opcional, aditivo |
| `isaWorkflowExamples.js` | Sim — `capability: {status: IMPLEMENTED,...}` adicionado a ambos |
| `isaEntity.js` | Sim — `ESCALA`/`COBERTURA` adicionadas, nada removido |
| `isaAudit.js` | Sim — 7 campos opcionais, default aditivo |
