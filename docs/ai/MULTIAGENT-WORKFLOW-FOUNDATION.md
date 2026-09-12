# Multiagent Workflow Foundation

> Visão executiva da fundação de workflow multi-agente + índice para os documentos técnicos
> detalhados (`WORKFLOW-ENGINEERING.md`, `WORKFLOW-MODEL.md`, `WORKFLOW-DEPENDENCIES.md`,
> `WORKFLOW-FAILURE-HANDLING.md`, `WORKFLOW-IDEMPOTENCY.md`, `WORKFLOW-AUDIT.md`,
> `ISA-WORKFLOW-ORCHESTRATION.md`).

## 1. O que a fundação é

Uma fundação genérica, em `apps/agent-runtime/src/isa/`, para executar workflows multi-agente com
DEPENDÊNCIAS explícitas (uma etapa alimenta a próxima), sem nenhuma lógica de combinação de
agentes hardcoded dentro do motor de execução:

- `isaWorkflowModel.js` — modelo de dado (estados, erros, `criarStep`/`criarWorkflow`).
- `isaWorkflowGraph.js` — validação de grafo + planejamento determinístico (Kahn's algorithm).
- `isaWorkflowAudit.js` — auditoria por workflow, separada de `isaAudit.js`.
- `isaWorkflowRegistry.js` — catálogo `missionId → definição de steps` (fail-closed no registro).
- `isaWorkflowEngine.js` — o motor: planeja, executa por ondas, trata retry/timeout/cancelamento/
 fan-out, nunca menciona um agentId/tool específico.
- `isaWorkflowExamples.js` — os dois workflows de validação (Exemplo A: ICRM→ICON; Exemplo B:
 IPAD→IESC→IOPS com fan-out dinâmico) como DADO.

## 2. Garantias — todas reusadas das camadas já existentes

- Todo step passa por `agent-os-core::executarAcaoDeAgente` — AGENT→IDENTITY→POLICY→PERMISSION→
 TOOL→AUDIT, o MESMO caminho já usado por `isaOrchestration.js`/`isaPatientScaleFlow.js`. Zero
 bypass possível (garantia arquitetural, não uma checagem nova).
- Identidade propagada via `isaOrchestration.js::construirArgsComIdentidade`, reusada sem
 duplicação.
- Idempotência via o cache já existente em `salutisAgentAdapter.js` — nenhum cache paralelo.
- Classificação de erro permanente vs. transiente reusa o critério do adapter
 (`PolicyDenyError`/`PermissaoNegadaError`), estendida com três nomes próprios da camada de
 workflow (`EntradaInvalidaError`/`DependenciaFalhou`/`WorkflowNaoEncontrado`).

## 3. Compatibilidade e limites

A fundação é aditiva: seu único acoplamento a código pré-existente é `construirArgsComIdentidade`,
que `isaOrchestration.js` exporta em vez de manter privado ao módulo — sem nenhuma mudança de
comportamento; ver `DECISIONS.md` D-119. `isaPatientScaleFlow.js`, `isaAudit.js` e os 6 agentes de
domínio (IOPS/IESC/IPAD/ICON/ICRM/IWA) não são tocados pelo motor. Nenhum aumento de autonomia: os
dois workflows de exemplo usam exclusivamente tools registradas como `modo:'read'`.

## 4. Índice dos documentos técnicos

1. [`WORKFLOW-ENGINEERING.md`](WORKFLOW-ENGINEERING.md) — discovery completo + decisão de não
 generalizar o WorkflowEngine do `apps/web` + desenho dos 6 módulos.
2. [`WORKFLOW-MODEL.md`](WORKFLOW-MODEL.md) — estados, forma de step/workflow, extensão de fan-out.
3. [`WORKFLOW-DEPENDENCIES.md`](WORKFLOW-DEPENDENCIES.md) — grafo, planejamento, propagação/
 validação de resultado, gating por dependência falhada.
4. [`WORKFLOW-FAILURE-HANDLING.md`](WORKFLOW-FAILURE-HANDLING.md) — catálogo de falhas, retry,
 timeout, cancelamento cooperativo.
5. [`WORKFLOW-IDEMPOTENCY.md`](WORKFLOW-IDEMPOTENCY.md) — reuso do cache do adapter, a chave
 `workflowId::stepId::correlationId`.
6. [`WORKFLOW-AUDIT.md`](WORKFLOW-AUDIT.md) — módulo novo, forma de entrada, minimização de dado.
7. [`ISA-WORKFLOW-ORCHESTRATION.md`](ISA-WORKFLOW-ORCHESTRATION.md) — o plano determinístico que
 existe vs. o que fica PENDENTE (seleção de workflow por linguagem natural).

Ver também `AGENT-REGISTRY.md`, `AGENT-TOPOLOGY.md` §10 e `DECISIONS.md` §60-62.
