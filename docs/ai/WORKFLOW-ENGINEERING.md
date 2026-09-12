# WORKFLOW-ENGINEERING.md — Missão 021 (Multi-Agent Workflow Foundation)

> Documento técnico principal desta missão: DISCOVERY completo (o que já existia, classificado
> CONFIRMADO por leitura direta de código), a decisão arquitetural de não generalizar o
> WorkflowEngine do `apps/web` (com o racional completo, não apenas a conclusão), e o desenho dos
> 6 módulos novos que compõem a fundação. Os demais documentos desta missão (`WORKFLOW-MODEL.md`,
> `WORKFLOW-DEPENDENCIES.md`, `WORKFLOW-FAILURE-HANDLING.md`, `WORKFLOW-IDEMPOTENCY.md`,
> `WORKFLOW-AUDIT.md`, `ISA-WORKFLOW-ORCHESTRATION.md`) aprofundam cada seção específica; este é o
> índice técnico e o registro do discovery que os fundamenta.

## 1. Objetivo da missão

Antes desta missão, a ISA sabia executar **um único nível** de invocação: `INTENT → ENTITY →
OPERATION → CONTEXT → DOMAIN → AGENT → TOOL → POLICY → PERMISSION → EXECUTION → RESULT → AUDIT`
(Missão 020, `TOOL-ROUTING.md`), para um ou mais **destinos independentes** (`isaOrchestration.
js::invocarAgentes`, Missão 016/020). Não existia nenhum mecanismo genérico para coordenar **múltiplas
etapas DEPENDENTES** (o resultado de uma etapa alimenta o input da próxima) sem escrever uma função
específica para cada combinação de agentes — o único precedente (`isaPatientScaleFlow.js`, Missão
018) é, pelo desenho do seu próprio autor, deliberadamente hardcoded para IPAD→IESC→IOPS.

Esta missão entrega essa fundação genérica: um motor de workflow (`isaWorkflowEngine.js`) que
executa QUALQUER definição de steps com dependências (DAG), sem jamais mencionar um agentId ou
tool específico em seu próprio código-fonte — a combinação concreta de agentes é sempre DADO,
registrado em `isaWorkflowRegistry.js`.

## 2. Discovery (CONFIRMADO por leitura direta, nunca assumido)

| Item investigado | Achado | Classificação |
|---|---|---|
| `apps/web/src/lib/workflowEngine/` | WorkflowEngine completo e maduro (`workflowRegistry.js`, `workflowExecutor.js`, `workflowDefinitions.js`, ~16k linhas) — mas é um motor de **processo de negócio no browser** (React/Vite), sem nenhum conceito de Agente, Tool Registry, Policy Layer ou Permission Model; execução estritamente linear (sem grafo de dependência/paralelismo); runtime completamente distinto (frontend vs. `agent-runtime`/Node). | CONFIRMADO (lido por completo) |
| `apps/agent-runtime/src/queue.js` | Fila de polling simples para itens do IOPS/IESC — não é um motor de workflow, não tem noção de "step"/"dependência". | CONFIRMADO |
| `apps/agent-runtime/src/isa/isaPatientScaleFlow.js` | Cadeia dependente IPAD→IESC→IOPS já implementada e testada (Missão 018), mas **deliberadamente separada** de `isaOrchestration.js` — comentário de cabeçalho do próprio arquivo: "DELIBERADAMENTE SEPARADO... resolve uma CADEIA DEPENDENTE" vs. `invocarAgentes`, que resolve "destinos INDEPENDENTES". Chama `agent-os-core::executarAcaoDeAgente` diretamente, por nome de tool explícito, para cada uma de suas 3 etapas hardcoded. | CONFIRMADO |
| `agent-os-core/src/salutisAgentAdapter.js::executarAcaoDeAgente` | Ponto único de entrada AGENT→POLICY→PERMISSION→TOOL→AUDIT já em produção (Missão 006/007/017): timeout configurável, retry linear com classificação de erro permanente (`PolicyDenyError`/`PermissaoNegadaError` nunca retryados), cache de idempotência em memória (`${agentId}::${tool}::${idempotencyKey}`), correlationId/actorId **gerados a cada tentativa** pela Policy Layer. | CONFIRMADO (lido por completo, ver `AGENT-OS-ARCHITECTURE.md`) |
| `agent-os-core/src/isaAudit.js` (Missão 011/020) | Chaveado 1:1 por `correlationId` de UMA solicitação ISA (`Map<correlationId, registro>`) — não é naturalmente extensível para "um workflow, N correlationIds" sem mudar sua forma. | CONFIRMADO |
| `agent-os-core/src/policyLayer.js` / `permissionModel.js` | `PolicyDenyError`/`PermissaoNegadaError` — negação de autorização/permissão, nunca retryada pelo adapter (`ehErroPermanente`). Agente inexistente ou com kill switch (`ativo:false`) também produz `PolicyDenyError` (fail-closed). | CONFIRMADO |
| `agent-os-core/src/toolRegistry.js` | `obterTool(agentId, nome)` retorna `null` (nunca lança) se a tool não existir para aquele agente EXATO; `chamarTool` lança `Error` explícito ("tool não registrada para o agente") — nunca há fallback implícito para uma tool "parecida". | CONFIRMADO |
| `isaOrchestration.js::construirArgsComIdentidade` | Função pura de propagação de identidade (Missão 016) — não dependia de nenhum estado interno do módulo, apta a reuso direto. | CONFIRMADO |

**Conclusão do discovery**: nenhum componente existente resolve "múltiplos steps dependentes,
genérico, com Policy/Permission por step, sem lógica de agente específico embutida". A fundação
desta missão é, portanto, **nova**, mas construída inteiramente sobre os pontos de entrada já
existentes (`executarAcaoDeAgente`, `obterTool`, `construirArgsComIdentidade`) — nenhum caminho
paralelo de autorização/execução foi criado.

## 3. Por que NÃO generalizar `apps/web/src/lib/workflowEngine/` (enunciado seção 18)

O enunciado exige justificar, não apenas decidir: "não criar um novo WorkflowEngine se o existente
puder ser generalizado com segurança." A resposta é não, por três razões estruturais, não de
preferência:

1. **Runtime incompatível.** O motor do `apps/web` roda no browser, como parte da UI React — não
 tem acesso a `agent-os-core` (Node, sem bundler), ao Agent Registry, ao Tool Registry nem à
 Policy Layer, todos exclusivos do `agent-runtime`. "Generalizar" exigiria portar o motor inteiro
 para Node ou duplicar sua lógica — nenhuma das duas opções é "generalizar com segurança".
2. **Modelo de domínio incompatível.** Um "workflow" do `apps/web` é um processo de NEGÓCIO
 (ex.: aprovação de contrato) executado por USUÁRIOS humanos através de telas — não tem conceito
 de agente, tool, correlationId de execução automática, nem de Policy Layer. Encaixar o conceito
 de "step de agente com Policy/Permission" nesse modelo seria, na prática, reescrever o motor.
3. **Execução estritamente linear.** O motor real não tem grafo de dependência nem paralelismo —
 exatamente a capacidade central exigida por esta missão (seção 3, "A→B" e "A+B→C").

A alternativa adotada — reusar os PONTOS DE ENTRADA (`executarAcaoDeAgente`, `obterTool`,
`construirArgsComIdentidade`) em vez do motor de negócio do `apps/web` — cumpre a letra do
princípio "workflow coordena, agent decide, tool executa, service/engine contém a regra" sem
duplicar nenhuma garantia de segurança já existente.

## 4. Também não estender `isaAudit.js` nem criar um segundo cache de idempotência

- `isaAudit.js` é uma allowlist de campos fechada, chaveada 1:1 por `correlationId` de uma única
 chamada ISA (Missão 011/020). Um workflow tem N steps, cada um com seu PRÓPRIO `correlationId`
 (gerado pela Policy Layer a cada chamada) — não cabe no mesmo esquema sem mudar sua forma.
 Decisão: módulo **novo**, `isaWorkflowAudit.js`, chaveado por `workflowId` → array de entradas
 (uma por step + um resumo), nunca uma mudança em `isaAudit.js` (ver `WORKFLOW-AUDIT.md`).
- Idempotência: a fundação **reusa** o cache já existente em `salutisAgentAdapter.js`
 (`cacheIdempotencia`, chave `${agentId}::${tool}::${idempotencyKey}`) — `isaWorkflowEngine.js`
 apenas escolhe o VALOR de `idempotencyKey` (`${workflowId}::${stepId}::${correlationId-do-
 workflow}`); nenhum cache paralelo foi criado (ver `WORKFLOW-IDEMPOTENCY.md`).

## 5. Os 6 módulos novos (todos em `apps/agent-runtime/src/isa/`)

| Módulo | Responsabilidade única | Dependências |
|---|---|---|
| `isaWorkflowModel.js` | Forma de dado congelada de step/workflow, enum `ESTADOS`, erros `WorkflowDefinitionError`/`EntradaInvalidaError`. Zero lógica de execução, zero conhecimento de grafo/agente. | nenhuma |
| `isaWorkflowGraph.js` | `planejarExecucao(steps)` — valida o grafo (ciclo, dependência inexistente, auto-dependência, `stepId` duplicado) e devolve as "ondas" de execução (Kahn's algorithm), determinístico. Zero conhecimento de agente/tool. | `isaWorkflowModel.js` (erro) |
| `isaWorkflowAudit.js` | Registro em memória, por `workflowId`, de uma entrada por step + um resumo — nunca guarda `dados` brutos. | nenhuma |
| `isaWorkflowRegistry.js` | Catálogo `missionId → definição de steps`. Valida o grafo NO MOMENTO DO REGISTRO (fail-closed). É o único lugar onde uma combinação concreta de agentes é dado. | `isaWorkflowGraph.js` |
| `isaWorkflowEngine.js` | O motor: `planejarWorkflow`/`executarWorkflow`/`cancelarWorkflow`. Nunca menciona um agentId/tool específico. Chama `executarAcaoDeAgente` (agent-os-core) e `construirArgsComIdentidade` (`isaOrchestration.js`) — os MESMOS pontos de entrada já usados pelo resto da ISA. | `isaWorkflowModel.js`, `isaWorkflowGraph.js`, `isaWorkflowRegistry.js`, `isaWorkflowAudit.js`, `isaOrchestration.js`, `agent-os-core` |
| `isaWorkflowExamples.js` | Os DOIS exemplos de validação (enunciado seção 12) como DADO — o único arquivo que sabe que existe um "ICRM→ICON" ou "IPAD→IESC→IOPS". | `isaWorkflowRegistry.js`, foundations dos 5 agentes, `patientFlowTools.js` |

## 6. Garantia central: zero bypass de Policy/Permission/Identity (enunciado seção 5)

Cada step, sem exceção, passa por `agent-os-core::executarAcaoDeAgente` — a MESMA função que
`isaOrchestration.js` já usa para roteamento independente e que `isaPatientScaleFlow.js` já usa
para a cadeia hardcoded. Isso é uma garantia ARQUITETURAL, não uma checagem adicional dentro do
motor: `isaWorkflowEngine.js` não tem (e nunca teve) nenhum caminho de código que chame uma tool
ou um Service diretamente. Ver prova por teste em `isaWorkflowEngine.test.js` (kill switch, agente
não registrado, negação de permissão) e em `isaWorkflowExamples.e2e.test.js` (as mesmas negações
contra os agentes reais ICRM/ICON/IPAD).

## 7. Fidelidade ao Exemplo B sem lógica especial na engine (enunciado seção 12)

`isaPatientScaleFlow.js` (Missão 018) já resolve IPAD→IESC→IOPS com um detalhe estrutural
importante: o número de chamadas ao IOPS é **dinâmico** — uma por `achado` do IESC com
`resultado === 'lacuna_parcial'`. Reproduzir essa fidelidade num motor 100% genérico exigiu um
mecanismo novo, também genérico: um step pode declarar `fanOut: { origem, selecionarItens,
montarArgsItem }` — a contagem de filhos e o argumento de cada um são inteiramente DADO fornecido
pela definição do workflow (`isaWorkflowExamples.js`), nunca uma contagem fixa nem um agente
mencionado dentro de `isaWorkflowEngine.js`. Ver `WORKFLOW-MODEL.md` §4 e `WORKFLOW-DEPENDENCIES.md`
§3.

## 8. Testes e evidência

79 testes novos (ver `MULTIAGENT-WORKFLOW-FOUNDATION.md` §4 para a árvore completa), incluindo os
dois E2E obrigatórios (`isaWorkflowExamples.e2e.test.js`) contra o código de domínio REAL (ICRM/
ICON/IPAD/IESC/IOPS), mais a suíte completa pré-existente re-executada sem nenhuma regressão — 804
testes totais no monorepo (108 `agent-os-core` + 696 `agent-runtime`), contra os 725 da Missão 020.
