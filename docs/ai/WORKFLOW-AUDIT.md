# WORKFLOW-AUDIT.md — Missão 021 (Multi-Agent Workflow Foundation)

> Referência de `apps/agent-runtime/src/isa/isaWorkflowAudit.js`. Cobre o enunciado seção 10
> (AUDIT). Módulo NOVO, deliberadamente separado de `isa/isaAudit.js` (Missão 011/020) — ver
> racional completo em `WORKFLOW-ENGINEERING.md` §4.

## 1. Por que um módulo novo, não uma extensão de `isaAudit.js`

`isaAudit.js::registrarAuditoria` é chaveado 1:1 por `correlationId` de UMA solicitação ISA
(confirmado por leitura direta: seu `Map` usa `correlationId` como chave única). Um workflow tem N
steps, cada um com seu PRÓPRIO `correlationId` (gerado pela Policy Layer a cada chamada de
`executarAcaoDeAgente`) — não caberia no esquema de `isaAudit.js` sem quebrar sua forma atual (uma
mudança que afetaria todo consumidor pré-existente de `isaAudit.js`, violando o enunciado seção 16
— "preservar comportamento existente"). `isaWorkflowAudit.js` é chaveado por `workflowId` → um
ARRAY de entradas (uma por step + uma de resumo do workflow inteiro) — `isaAudit.js` permanece
exatamente como estava desde a Missão 020, sem nenhuma alteração.

## 2. Forma de uma entrada

```js
{
 auditId: 'workflow:audit:<uuid>',
 tipo: 'STEP' | 'WORKFLOW',
 workflowId,
 stepId, // null para uma entrada de resumo (tipo:'WORKFLOW')
 agentId, // 'ISA' para a entrada de resumo
 actorId,
 correlationId, // o correlationId PRÓPRIO da chamada (step) ou o do WORKFLOW (resumo)
 tool,
 status, // um dos ESTADOS de isaWorkflowModel.js
 resultadoMetadata, // NUNCA o `dados` bruto — ver §3
 erro,
 timestamp, // ISO
}
```

Campos obrigatórios (fail-closed — lança `Error` se ausentes): `workflowId`, `agentId`, `status`
sempre; `stepId` adicionalmente obrigatório para `tipo:'STEP'` (o default quando `tipo` é omitido).
Uma entrada de resumo (`tipo:'WORKFLOW'`) pode omitir `stepId`.

## 3. "Não registrar dados sensíveis desnecessários" (enunciado, literal)

`resultadoMetadata` nunca é o `dados`/`args` reais de um step — apenas metadados DERIVADOS,
calculados por `isaWorkflowEngine.js::resultadoMetadataDe`:

```js
{ ok, temDados, tentativas, duracaoMs }
```

`temDados` é um booleano (`resultado.dados !== undefined/null`) — nunca o CONTEÚDO de `dados`. A
mesma filosofia de minimização já aplicada em `isaAudit.js` (que também nunca guarda `dados`
brutos, só contagens de agentes/tools envolvidos). O campo `erro`, quando presente, guarda apenas
`{nome, mensagem}` — nunca um objeto de erro nativo com stack trace nem dado de negócio embutido.
Verificado por teste explícito (`isaWorkflowEngine.test.js`/`isaWorkflowExamples.e2e.test.js`:
`JSON.stringify(auditoria)` nunca contém um valor de negócio real, ex.: número de proposta/
contrato).

## 4. Uma entrada por step + uma de resumo (nunca omitida, nunca duplicada)

Toda transição de step para um estado TERMINAL (`COMPLETED`/`FAILED`/`CANCELLED`) gera exatamente
UMA entrada de auditoria — inclusive para falhas (o erro é sempre preservado, nunca mascarado; ver
enunciado seção 13, "auditoria inconsistente" como cenário de segurança a testar). Ao final da
execução, uma entrada de resumo (`tipo:'WORKFLOW'`) registra o `status` agregado do workflow
inteiro e uma contagem (`totalSteps`/`completos`/`falhos`). Um step de fan-out gera uma entrada por
FILHO (cada um com seu próprio `stepId` sintético, `${stepIdPai}#${indice}`), além da entrada do
step-pai em si.

`obterAuditoriaWorkflow(workflowId)` devolve todas as entradas de UM workflow, na ordem de
registro; `listarAuditoriasWorkflow()` agrega todas as entradas de todos os workflows já
executados nesta sessão de processo — mesmo padrão de API de `isaAudit.js::listarAuditorias`.

## 5. Correlação (enunciado seção 10/15)

Cada entrada de STEP carrega o `correlationId` PRÓPRIO daquela chamada individual (gerado pela
Policy Layer, distinto a cada tentativa de retry); a entrada de RESUMO carrega o `correlationId` do
WORKFLOW (o mesmo usado na chave de idempotência, ver `WORKFLOW-IDEMPOTENCY.md`) — os dois níveis
de correlação coexistem, nunca um substitui o outro. Isso permite rastrear tanto "todas as chamadas
de agente desta execução de workflow" (via `correlationId` do resumo, presente também em
`executarWorkflow`'s envelope de retorno) quanto "a chamada específica que produziu este resultado"
(via `correlationId` de cada entrada de step).
