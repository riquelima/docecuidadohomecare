# WORKFLOW-DECISION-ENGINE.md — Missão 022 (Workflow Decision Engine, PD-50)

> Resolve a pendência PD-50 (Missão 021, `ISA-WORKFLOW-ORCHESTRATION.md` §2,
> `DECISIONS.md` D-125): a fundação de workflow multi-agente (Missão 021)
> expunha apenas `executarWorkflow(missionId,...)` chamado **explicitamente**
> — nada decidia, a partir de uma mensagem em linguagem natural, se uma
> solicitação deveria virar uma chamada de TOOL única ou disparar um
> WORKFLOW multi-agente. Esta missão cria essa camada.

## 1. Discovery (código real, `docs/ai` convenção CONFIRMADO/INFERIDO/PENDENTE)

Todos os módulos abaixo foram lidos por completo no repositório real antes de
qualquer linha de código nova — nenhuma suposição.

| Módulo | Papel | Achado |
|---|---|---|
| `isaCore.js` | Orquestrador do pipeline (`processarSolicitacao`) | ETAPA 5 (ROUTING) seguida diretamente por ETAPA 6/7 (AGENT INVOCATION via `invocarAgentes`) — **CONFIRMADO**: nenhuma etapa de decisão intermediária existia. |
| `isaIntent.js`/`isaEntity.js`/`isaOperation.js` | Classificadores lexicais (Missão 020) | Geram `intent`/`entidadesDetectadas`/`operacoesDetectadas`, já repassados a `invocarAgentes` — **CONFIRMADO**: dado suficiente para uma camada de decisão, nenhum classificador novo necessário além do gap de entidade abaixo. |
| `isaRouting.js` | Roteamento por domínio (`ROUTED`/`MULTI_DOMAIN`/`NEEDS_CLARIFICATION`/`UNSUPPORTED`) | `MULTI_DOMAIN` já existia desde a Missão 011/020 e já disparava `invocarAgentes` para TODOS os destinos de forma **independente** — **CONFIRMADO**: é exatamente o sinal que separa "um domínio" (candidato a TOOL) de "vários domínios" (candidato a WORKFLOW). |
| `isaToolSelection.js` | Seleção de QUAL tool dentro de UM agente (Missão 020, PD-49) | Opera estritamente DEPOIS de um agente já escolhido — **CONFIRMADO**: nunca decide entre agentes/workflows; esta missão não duplica nada dele. |
| `isaWorkflowRegistry.js`/`isaWorkflowEngine.js`/`isaWorkflowExamples.js` | Fundação de workflow (Missão 021) | `registrarWorkflow(missionId, {descricao, steps})` **sem nenhum metadado de capability** — **CONFIRMADO**: extensão aditiva necessária (`capability` opcional) para o Decision Engine saber quais workflows existem, cobrem quais agentes/entidades, e estão de fato prontos (`IMPLEMENTED`) para seleção automática. |
| `isaAudit.js` | Auditoria nível ISA | `CAMPOS_OBRIGATORIOS` fixos + campos opcionais aditivos (`candidatasAmbiguas`, Missão 020) — **CONFIRMADO**: mesmo padrão aditivo reutilizado para os campos novos desta missão. |
| `isaResponse.js` | Consolidação de resposta de INVOCAÇÃO de tool | Vocabulário (`TIPOS_RESPOSTA`) não cobre "workflow executado"/"workflow não implementado" — **CONFIRMADO**: deixado intocado; a consolidação do caminho de decisão vive em `isaCore.js` (`consolidarRespostaDecisao`), nunca duplicando/alterando este módulo. |
| `agentRegistry.js`/`toolRegistry.js` (agent-os-core) | `obterAgente`/`listarToolsDoAgente` | Já expõem exatamente o necessário para uma checagem GROSSEIRA de "agente existe e tem ao menos uma tool" — **CONFIRMADO**: reusados sem duplicação para `TOOL_NOT_IMPLEMENTED`. |

### Classificação dos workflows atualmente registrados

| missionId | Status ANTES desta missão | Status DEPOIS (capability declarado) |
|---|---|---|
| `ICRM_CONTRATO_VIA_PROPOSTA` (Exemplo A, Missão 021) | EXAMPLE ONLY (sem capability, nunca selecionável por nada além de chamada explícita) | **IMPLEMENTED** (`isaWorkflowExamples.js`) |
| `PATIENT_SCALE_COVERAGE_CHAIN` (Exemplo B, Missão 021) | EXAMPLE ONLY | **IMPLEMENTED** |

Nenhum outro workflow existe no catálogo — não há SPECIFICATION-only nem
outro EXAMPLE_ONLY além dos dois acima nesta missão.

## 2. Arquitetura entregue

```
MESSAGE → INTENT → ENTITY → OPERATION → CONTEXT → ROUTING → DECISION → TOOL ou WORKFLOW → EXECUTION → RESULT → AUDIT
 ↑
 isaDecisionEngine.js::decidir()
 (NOVO — Missão 022)
```

Módulos novos, todos em `apps/agent-runtime/src/isa/`:

- **`isaDecisionModel.js`** — modelo de dado puro: `DECISOES` (enum de 6
 valores) + `criarDecisao(...)` (envelope congelado, sempre com `motivo`
 não vazio e `candidatos` presente — nunca uma decisão "muda" sem
 explicação, enunciado secão 2/11).
- **`isaWorkflowCapability.js`** — `STATUS_WORKFLOW`
 (`IMPLEMENTED`/`SPECIFICATION`/`EXAMPLE_ONLY`) + `validarCapability(...)`
 — valida e normaliza o metadado OPCIONAL de capability de um workflow.
- **`isaWorkflowSelection.js`** — `gerarCandidatos(...)` (elegibilidade +
 ranking determinístico de 6 tiers) + `possuiAmbiguidade(...)`.
- **`isaDecisionEngine.js`** — `decidir(...)`: a função pura que aplica a
 regra objetiva ROUTED→DIRECT_TOOL / MULTI_DOMAIN→seleção de workflow /
 passthrough para NEEDS_CLARIFICATION/UNSUPPORTED. **Nunca invoca
 agente/tool/workflow** (enunciado secão 9).

Módulos existentes estendidos de forma **puramente aditiva**:

- **`isaWorkflowRegistry.js`** — `capability` agora é um segundo argumento
 OPCIONAL de `registrarWorkflow`; `obterCapacidade`/`listarCapacidades`
 novos.
- **`isaWorkflowExamples.js`** — os dois exemplos ganham `capability:
 {status: IMPLEMENTED,...}` (sem isso, nenhum dos dois seria
 selecionável pelo Decision Engine).
- **`isaEntity.js`** — `ESCALA`/`COBERTURA` adicionadas ao catálogo (gap
 identificado no discovery: sem elas, o Caso B do enunciado secão 10 não
 podia ser classificado como multi-entidade).
- **`isaAudit.js`** — 7 campos opcionais novos (default `null`/`[]`).
- **`isaCore.js`** — nova ETAPA 5.5 (DECISION), ativada apenas por
 `opts.usarDecisionEngine === true` (ver `ISA-DECISION-ORCHESTRATION.md`).

## 3. Garantias (enunciado, regra central desta missão)

> "Não substituir o Tool Routing existente. Não substituir o Workflow
> Engine. Criar a camada de decisão entre ambos."

- `isaOrchestration.js::invocarAgentes` **não foi alterado**.
- `isaWorkflowEngine.js::executarWorkflow`/`planejarWorkflow` **não foram
 alterados**.
- `isaToolSelection.js` **não foi alterado** — continua resolvendo QUAL
 tool dentro de UM agente já escolhido, seja pelo caminho legado ou pelo
 caminho DIRECT_TOOL do Decision Engine.
- `isaDecisionEngine.js` nunca chama `executarAcaoDeAgente`/
 `executarWorkflow`/`chamarTool` — só devolve um envelope de decisão.
 Verificado por teste explícito (`isaDecisionEngine.test.js` — "não
 invoca nenhuma tool/agente").
- Quando `opts.usarDecisionEngine` está ausente/`false`, `isaCore.js`
 segue exatamente o código das Missões 020/021 — verificado pelos 758
 testes pré-existentes (696 agent-runtime + a suíte completa) passando
 sem nenhuma alteração de asserção.

Ver `TOOL-VS-WORKFLOW.md` (regra objetiva), `WORKFLOW-SELECTION.md`
(elegibilidade), `WORKFLOW-RANKING.md` (os 6 tiers), `WORKFLOW-AMBIGUITY.md`
(quando a ISA se recusa a escolher), `ISA-DECISION-ORCHESTRATION.md`
(integração em `isaCore.js`), `DECISIONS.md` §63-65, `MAPA.md` (Sumário
Executivo da Missão 022).

## Atualização — Missão 035 (Workflow Preconditions + Business Absence Semantics)

`isaDecisionEngine.js` permanece byte-a-byte inalterado por esta missão — sua garantia
estrutural de nunca invocar nenhum agente é exatamente o motivo pelo qual a verificação de
elegibilidade de input (que às vezes exige uma leitura real) vive em um módulo separado
(`isaWorkflowPreconditions.js`), chamado por `isaCore.js` DEPOIS que `decidir()` já
retornou `DECISOES.WORKFLOW` com um `missionId` selecionado — nunca dentro do Decision
Engine. `ELEGIBILIDADE_WORKFLOW` (`WORKFLOW_ELIGIBLE`/`WORKFLOW_INELIGIBLE`) é um enum
deliberadamente próprio, distinto de `isaDecisionModel.js::DECISOES` — responde uma
pergunta diferente ("este candidato JÁ escolhido pode rodar agora?"), nunca substituindo
a pergunta original do Decision Engine ("qual candidato cobre os domínios?"). Ver
`WORKFLOW-ELIGIBILITY.md` para o detalhamento completo.
