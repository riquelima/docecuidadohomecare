# ISA-WORKFLOW-ORCHESTRATION.md — Missão 021 (Multi-Agent Workflow Foundation)

> Cobre o enunciado seção 11: "a ISA deve conseguir gerar um plano de execução multiagente
> estruturado... não criar planejamento probabilístico, a estrutura deve ser determinística e
> auditável." Este documento declara explicitamente o que foi entregue nesta missão e o que fica
> PENDENTE para uma missão futura — nenhuma capacidade é assumida sem estar implementada e testada.

## 1. O que esta missão entrega (CONFIRMADO, testado)

`isaWorkflowEngine.js::planejarWorkflow(missionId)` gera, de forma 100% determinística (delegando a
`isaWorkflowGraph.js::planejarExecucao`, ver `WORKFLOW-DEPENDENCIES.md` §2), um plano estruturado:

```js
{
 missionId,
 steps: [{ stepId, agentId, tool, dependencies },...],
 ordemExecucao: [[stepId,...], [stepId,...],...], // ondas de execução paralela
}
```

Este plano pode ser inspecionado ANTES de qualquer execução real (nenhum agente é chamado por
`planejarWorkflow`) — satisfaz "estrutura determinística e auditável" de forma literal: o mesmo
`missionId` sempre produz o mesmo plano, e o plano em si já revela toda a topologia de
agentes/tools/dependências envolvida, sem nenhuma inferência probabilística (não há NLU, não há
LLM, não há heurística de similaridade em nenhum lugar deste módulo).

`executarWorkflow(missionId, inputInicial, opts)` executa esse plano do início ao fim, com toda a
auditoria descrita em `WORKFLOW-AUDIT.md` — um consumidor (ISA, um endpoint HTTP futuro, um teste)
só precisa conhecer o `missionId` de uma definição já registrada em `isaWorkflowRegistry.js`.

## 2. O que esta missão NÃO entrega (PENDENTE, declarado explicitamente)

**Seleção automática de QUAL workflow executar a partir de uma mensagem em linguagem natural** —
distinto de `isaToolSelection.js` (Missão 020), que escolhe uma ÚNICA tool dentro de UM agente a
partir de intent/entidade/operação detectados na mensagem. Estender esse mecanismo para escolher
entre MÚLTIPLAS DEFINIÇÕES DE WORKFLOW (ex.: reconhecer que "quero ver o contrato dessa proposta"
deveria disparar `MISSION_ID_ICRM_ICON` em vez de rotear normalmente para o ICRM) exigiria um
classificador novo, fora do escopo desta missão (que é a FUNDAÇÃO de execução, não a camada de
decisão "qual workflow disparar"). Nenhum código desta missão tenta essa inferência — `isaCore.js`/
`isaRouting.js`/`isaIntent.js` permanecem exatamente como estavam ao final da Missão 020, sem
nenhuma alteração.

**Wiring de `isaCore.js::processarSolicitacao` para invocar `executarWorkflow` automaticamente** —
não construído nesta missão. O ponto de entrada real, hoje, é chamar `executarWorkflow(missionId,
...)` diretamente (como os testes E2E fazem) — o mesmo padrão de "API explícita, sem inferência
automática" já usado por `isaPatientScaleFlow.js::consultarSituacaoPacienteEEscala` desde a Missão
018 (que também não é disparado automaticamente por uma mensagem livre; é chamado explicitamente
por quem já sabe que quer aquele fluxo específico).

Esta é uma decisão deliberada de escopo, não um esquecimento: o enunciado desta missão pede
explicitamente para "não transformar os exemplos em lógica especial dentro da engine" e para
manter a fundação genérica — inventar uma heurística de seleção de workflow por linguagem natural
sem um discovery e um desenho próprios seria exatamente o tipo de "invenção" que o modo de atuação
desta missão proíbe ("Não invente. Código real é fonte primária."). Fica registrado como candidato
a uma **próxima missão** (ver seção "PRÓXIMA MISSÃO" do relatório final).

## 3. Como um consumidor (ISA ou outro) usa a fundação hoje

```js
import { executarWorkflow, planejarWorkflow } from 'apps/agent-runtime/src/isa/isaWorkflowEngine.js';
import { MISSION_ID_ICRM_ICON } from 'apps/agent-runtime/src/isa/isaWorkflowExamples.js';

const plano = planejarWorkflow(MISSION_ID_ICRM_ICON); // inspeção, nenhuma chamada de agente
const resultado = await executarWorkflow(MISSION_ID_ICRM_ICON, { propostaId: 'prop-1' }, { identidade });
// resultado.status, resultado.steps, resultado.audit (ver obterAuditoriaWorkflow(resultado.workflowId))
```

Nenhuma etapa deste fluxo depende de `isaCore.js`/`isaRouting.js` — a fundação é utilizável de
forma independente, exatamente como o enunciado pede ("fundação genérica para execução de
workflows multiagente dependentes"), deixando a decisão de COMO/QUANDO disparar um `missionId`
específico para uma camada de orquestração futura (seja a ISA, seja um endpoint dedicado).

## Atualização — Missão 030 (Operational State Foundation, persistência e recovery)

O ciclo de vida de execução descrito acima (`executarWorkflow`) ganhou, nesta missão, dois hooks
aditivos e opcionais — `definirStoreExecucaoPersistente(store)` — chamados no início e no fim de
`executarWorkflow`, persistindo o ciclo de vida em `workflow_execution`/`workflow_steps` quando
configurado. **Nenhuma linha do laço de execução dos steps foi alterada** — a fundação existente
(planejamento, dependências, fan-out, auditoria) permanece 100% como descrita acima.

Isso habilita **recovery real após crash/restart**: reinvocar `executarWorkflow` com o MESMO
`workflowId`/`correlationId` (suporte já existente desde a Missão 021, usado aqui sem nenhuma
mudança) combinado com a idempotência agora persistível (`agent-os-core`) faz com que um step já
`COMPLETED` nunca seja re-executado — provado de ponta a ponta em
`test/workflowRecoveryIntegration.test.js`. A rotina de startup `isaWorkflowRecovery.js::
recuperarExecucoesPendentes` automatiza essa reinvocação para toda execução encontrada em `RUNNING`.

Ver `WORKFLOW-PERSISTENCE.md` e `RUNTIME-RECOVERY.md` para o detalhamento completo. Nenhuma mudança
de topologia, nenhum agente novo, nenhum aumento de autonomia.

## Atualização — Missão 035 (Workflow Preconditions + Business Absence Semantics)

Antes de `executarWorkflow` ser chamado para o `missionId` que o Decision Engine
selecionou, `isaCore.js` (ETAPA 5.8) verifica, via `isaWorkflowPreconditions.js`, se os
`requiredInputs` declarados no capability do workflow (Missão 035, `isaWorkflowCapability.js`)
estão disponíveis ou deriváveis para esta solicitação. `isaWorkflowEngine.js` permanece
byte-a-byte inalterado — continua executando exatamente os mesmos workflows válidos, na
mesma ordem, com a mesma lógica de dependência/retry/fan-out; a única mudança é que ele
deixa de ser invocado quando a pré-condição determina que o workflow não pode rodar para
esta solicitação (ver `WORKFLOW-PRECONDITIONS.md`).
