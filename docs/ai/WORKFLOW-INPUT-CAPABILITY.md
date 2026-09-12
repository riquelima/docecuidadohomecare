# WORKFLOW-INPUT-CAPABILITY.md — Missão 035 (Workflow Preconditions + Business Absence Semantics)

## 1. O campo `requiredInputs`

Adicionado, de forma OPCIONAL e ADITIVA (default `[]`), ao `capability` de um workflow
(`isaWorkflowCapability.js::CAPABILITY_DEFAULT`/`validarCapability`) — o mesmo objeto
declarativo que já carrega `domain`/`intents`/`entities`/`operations`/`requiredAgents`/
`risk`/`autonomy`/`status`/`specificity` desde a Missão 022. Um workflow registrado antes
desta missão (sem `requiredInputs`) continua com a lista vazia — 100% retrocompatível,
tratado como "sem nenhum requisito de input verificável".

```js
capability: {
 //... campos já existentes (Missão 022)...
 requiredInputs: ['propostaId'], // Missão 035
}
```

## 2. Validação (fail-closed, mesmo padrão dos outros campos)

`validarCapability` lança `CapabilityValidationError` se `requiredInputs` for informado e:
não for um array; ou contiver qualquer elemento que não seja uma string não-vazia. Nunca
lança para um workflow que simplesmente não declara o campo (mesma disciplina de
`requiredAgents`/`entities` opcionais para `status: SPECIFICATION`).

## 3. Por que não é uma verificação nova de contrato de step

`isaWorkflowEngine.js` já validava, IMPLICITAMENTE, a presença de um input via o
`buildInput` de cada step (`ctx.inputInicial.propostaId` ausente → `{valido: false,
motivo: '...'}` → `EntradaInvalidaError`). `requiredInputs` **declara explicitamente**, no
nível do workflow inteiro, o que já era verdade implicitamente no código do primeiro
step — nunca duplica essa lógica nem a substitui. A prova: os dois workflows de exemplo
(`isaWorkflowExamples.js`) ganharam `requiredInputs` que espelham EXATAMENTE o que seus
próprios `buildInput` já exigiam:

```js
// Exemplo A (ICRM_CONTRATO_VIA_PROPOSTA)
requiredInputs: ['propostaId'], // = ctx.inputInicial.propostaId do 1º step

// Exemplo B (PATIENT_SCALE_COVERAGE_CHAIN)
requiredInputs: ['pacienteId', 'dataStr'], // = inputs do 1º e 2º steps
```

## 4. Vocabulário de nomes (mesma tabela, nunca duplicada)

Os nomes usados em `requiredInputs` são os MESMOS já usados por
`isaConversationContext.js::NOME_ARGUMENTO_POR_TIPO` (Missão 025) e por `entradaWorkflow`
(o `inputInicial` que `isaCore.js` repassa a `executarWorkflow`) — `leadId`/`propostaId`/
`estudoComercialId`/`contratoId`/`pacienteId`. Nenhuma tabela nova de nomenclatura criada;
`isaWorkflowPreconditions.js` consome `entradaWorkflow` pelas mesmas chaves que o
mecanismo de contexto multi-turno já produz.

## 5. Quem lê este campo

Único consumidor: `isaWorkflowPreconditions.js::avaliarElegibilidadeEstatica` (via
`obterCapacidade(missionId).requiredInputs`, chamado por `isaCore.js` na ETAPA 5.8).
`isaWorkflowSelection.js`/`isaDecisionEngine.js` (Missão 022) permanecem **inalterados** —
não leem `requiredInputs`; a seleção/ranking de candidatos continua baseada em
intent/entidades/operações/capabilities/specificity/contexto, exatamente como antes.
`requiredInputs` só entra em jogo DEPOIS que um workflow já venceu o ranking.
