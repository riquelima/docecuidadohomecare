# STRUCTURED-REQUEST-CONTRACT.md — Missão 023 (ISA NLU Foundation)

> Enunciado secão 2 (STRUCTURED REQUEST): "definir contrato de saída do
> NLU... no mínimo: intent, entities, operations, context,
> requestedAction, workflowHint, clarificationNeeded, confidenceMetadata,
> language, correlationId."

## 1. O contrato (`isaStructuredRequest.js`)

```js
export const CAMPOS_STRUCTURED_REQUEST = [
 'intent', 'entities', 'operations', 'context', 'requestedAction',
 'workflowHint', 'clarificationNeeded', 'confidenceMetadata', 'language',
 'correlationId',
];
```

Todos os 10 campos exigidos pelo enunciado estão presentes — nenhum a
menos, nenhum a mais adicionado sem necessidade (`entidadesDesconhecidas`/
`operacoesDesconhecidas` são campos internos do StructuredRequest
VALIDADO, produzidos pelo validador — nunca aceitos vindos do provider
bruto, ver `NLU-VALIDATION.md`).

`criarStructuredRequestValidado({...})` é uma fábrica de dado PURA — zero
lógica de validação de conteúdo (isso é responsabilidade exclusiva de
`isaNluValidator.js`) — que:

- Exige `intent` e `correlationId` (lança `StructuredRequestError` se
 ausentes — erro de PROGRAMAÇÃO de quem chama, nunca de dado de
 provider malformado, que é tratado antes, no validador).
- Aplica defaults seguros para todos os outros campos (`entities: []`,
 `operations: []`, `context: {}`, `requestedAction: null`,
 `workflowHint: null`, `clarificationNeeded: false`,
 `confidenceMetadata: {}`, `language: 'pt-BR'`).
- Devolve um objeto **profundamente congelado** (`Object.freeze` em todos
 os níveis) — nenhum código a jusante pode mutar um StructuredRequest
 depois de criado.

## 2. `workflowHint` — sinal, nunca autorização (enunciado secão 2)

> "workflowHint é apenas sinal. Nunca é autorização para executar
> workflow."

`workflowHint` é modelado como metadado **opaco** (`string | null`).
Nenhum módulo desta missão o dereferencia contra `isaWorkflowRegistry.js`
— ele é capturado apenas para auditoria/depuração humana. Isso é
verificado explicitamente em `isaCoreNlu.e2e.test.js` ("workflowHint
alucinado/hostil nunca é dereferenciado"): mesmo quando um provider
malicioso ou alucinado preenche `workflowHint` com um `missionId`
inexistente ou de um workflow diferente do que a ISA de fato executaria,
o Decision Engine (`isaDecisionEngine.js`, Missão 022, **inalterado**)
continua escolhendo o workflow real via seu próprio ranking determinístico
— `workflowHint` nunca é lido por ele. Dereferenciar `workflowHint` contra
o registro real fica explicitamente **PENDENTE** para uma missão futura
que justifique o risco adicional (evita alterar o algoritmo de ranking
congelado desde a Missão 022).

## 3. `confidenceMetadata` — nunca usado para autorização (enunciado secão 7)

> "não usar um score opaco para autorização... confiança só pode
> AUXILIAR: entendimento, ambiguidade, necessidade de esclarecimento."

`confidenceMetadata` é um passthrough puro (`object`, sem forma
predefinida). **Nenhum código de decisão desta missão o lê** — a decisão
final continua inteiramente com `isaDecisionEngine.js`/Policy Layer
(inalterados). Isso satisfaz o enunciado trivialmente por ausência total
de consumo: não existe nenhum `if (confidence > X)` em lugar nenhum do
código. A única forma de "confiança" que de fato influencia o
comportamento do pipeline é o campo **boolean** `clarificationNeeded`
(nunca um score contínuo) — ver `NLU-FALLBACK.md`.

## 4. Allowlist fechada + denylist explícita (defesa em profundidade)

```js
export const CAMPOS_PROIBIDOS = [
 'agentId', 'tool', 'toolId', 'workflowId', 'missionId', 'execute',
 'action', 'permissions', 'scope', 'escopo', 'papelRbac', 'bypass',
 'override', 'autonomy', 'autonomia', 'nivelAcao',
];
```

Nenhum campo da denylist aparece na allowlist — a denylist é redundante
com a allowlist por construção, e isso é DELIBERADO: testar a intenção de
bloqueio explicitamente (`isaStructuredRequest.test.js`), em vez de
confiar apenas na ausência implícita, torna a garantia auditável mesmo se
a allowlist mudar no futuro. Ver `NLU-VALIDATION.md` para como a
allowlist/denylist são aplicadas ao output bruto de um provider.
