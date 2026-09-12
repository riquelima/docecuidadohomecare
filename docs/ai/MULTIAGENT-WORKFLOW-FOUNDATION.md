# MULTIAGENT-WORKFLOW-FOUNDATION.md — Missão 021 (Multi-Agent Workflow Foundation)

> Documento-resumo desta missão — visão executiva + índice para os documentos técnicos detalhados
> (`WORKFLOW-ENGINEERING.md`, `WORKFLOW-MODEL.md`, `WORKFLOW-DEPENDENCIES.md`,
> `WORKFLOW-FAILURE-HANDLING.md`, `WORKFLOW-IDEMPOTENCY.md`, `WORKFLOW-AUDIT.md`,
> `ISA-WORKFLOW-ORCHESTRATION.md`).

## 1. O que foi entregue

Uma fundação genérica, em `apps/agent-runtime/src/isa/`, para executar workflows multi-agente com
DEPENDÊNCIAS explícitas (uma etapa alimenta a próxima), sem nenhuma lógica de combinação de
agentes hardcoded dentro do motor de execução:

- `isaWorkflowModel.js` — modelo de dado (estados, erros, `criarStep`/`criarWorkflow`).
- `isaWorkflowGraph.js` — validação de grafo + planejamento determinístico (Kahn's algorithm).
- `isaWorkflowAudit.js` — auditoria por workflow (nova, separada de `isaAudit.js`).
- `isaWorkflowRegistry.js` — catálogo `missionId → definição de steps` (fail-closed no registro).
- `isaWorkflowEngine.js` — o motor: planeja, executa por ondas, trata retry/timeout/cancelamento/
 fan-out, nunca menciona um agentId/tool específico.
- `isaWorkflowExamples.js` — os dois workflows de validação (Exemplo A: ICRM→ICON; Exemplo B:
 IPAD→IESC→IOPS com fan-out dinâmico) como DADO.

## 2. Garantias preservadas (nenhuma nova, todas reusadas)

- Todo step passa por `agent-os-core::executarAcaoDeAgente` — AGENT→IDENTITY→POLICY→PERMISSION→
 TOOL→AUDIT, o MESMO caminho já usado por `isaOrchestration.js`/`isaPatientScaleFlow.js`. Zero
 bypass possível (garantia arquitetural, não uma checagem nova).
- Identidade propagada via `isaOrchestration.js::construirArgsComIdentidade` (exportada nesta
 missão, reusada sem duplicação).
- Idempotência via o cache já existente em `salutisAgentAdapter.js` — nenhum cache paralelo.
- Classificação de erro permanente vs. transiente reusa o critério do adapter
 (`PolicyDenyError`/`PermissaoNegadaError`), estendida com três nomes próprios da camada de
 workflow (`EntradaInvalidaError`/`DependenciaFalhou`/`WorkflowNaoEncontrado`).

## 3. Compatibilidade (enunciado seção 16)

Nenhum arquivo pré-existente foi alterado, exceto UMA linha em `isaOrchestration.js`
(`construirArgsComIdentidade` passou de função privada do módulo para exportada — sem nenhuma
mudança de comportamento; ver `DECISIONS.md` D-119). `isaPatientScaleFlow.js`, `isaAudit.js`, e
todos os 6 agentes de domínio (IOPS/IESC/IPAD/ICON/ICRM/IWA) permanecem byte-a-byte inalterados.
Nenhum aumento de autonomia — os dois workflows de exemplo usam exclusivamente tools já
registradas como `modo:'read'` desde suas próprias missões de origem.

## 4. Testes — árvore completa (79 novos)

| Arquivo | Testes | Cobre |
|---|---|---|
| `isaWorkflowModel.test.js` | 12 | Estados, `criarStep`/`criarWorkflow`, erros de definição |
| `isaWorkflowGraph.test.js` | 13 | Sequência, paralelo, dependência composta, diamante, ciclo, duplicidade de `stepId`, determinismo |
| `isaWorkflowAudit.test.js` | 8 | Campos obrigatórios, isolamento por `workflowId`, minimização de dado sensível |
| `isaWorkflowRegistry.test.js` | 8 | Registro, validação fail-closed no registro, duplicidade de `missionId` |
| `isaWorkflowEngine.test.js` | 26 | Workflow simples/sequencial/paralelo/dependente, propagação e validação de output, retry (transiente e permanente), timeout, cancelamento (antes e no meio), idempotência/duplicidade, agente indisponível, auditoria, correlação, propagação de identidade, agregação de status |
| `isaWorkflowExamples.e2e.test.js` | 12 | Os DOIS E2E obrigatórios (ICRM→ICON, IPAD→IESC→IOPS) contra código real, incluindo cenários de segurança (policy deny, tool/agente errado, agente indisponível, auditoria consistente, falha parcial de fan-out) |

Mais a suíte completa pré-existente (725 testes da Missão 020) re-executada em lote, sem nenhuma
regressão — **804 testes totais no monorepo** (108 `agent-os-core` + 696 `agent-runtime`).

## 5. Índice dos documentos técnicos desta missão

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
7. [`ISA-WORKFLOW-ORCHESTRATION.md`](ISA-WORKFLOW-ORCHESTRATION.md) — o que foi entregue (plano
 determinístico) vs. o que fica PENDENTE (seleção de workflow por linguagem natural).

Ver também `AGENT-REGISTRY.md` §Atualização Missão 021, `AGENT-TOPOLOGY.md` §10,
`DECISIONS.md` §60-62, `MAPA.md` (Sumário Executivo da Missão 021).
