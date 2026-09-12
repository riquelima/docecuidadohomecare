# WORKFLOW-ELIGIBILITY.md — Missão 035 (Workflow Preconditions + Business Absence Semantics)

## 1. ELIGIBLE vs. INELIGIBLE — distinto de WORKFLOW vs. WORKFLOW_NOT_IMPLEMENTED

O Decision Engine (Missão 022, `isaDecisionModel.js::DECISOES`) já distinguia:

- `WORKFLOW_NOT_IMPLEMENTED` — **nenhum** workflow `IMPLEMENTED` cobre os domínios
 roteados (não existe candidato nenhum).
- `WORKFLOW` — um candidato venceu o ranking determinístico.

Esta missão adiciona uma pergunta seguinte, respondida DEPOIS que `decisao.decisao ===
DECISOES.WORKFLOW` já foi decidido: **esse candidato pode de fato rodar, para ESTA
solicitação específica?**

```
ELEGIBILIDADE_WORKFLOW (isaWorkflowPreconditions.js)
 WORKFLOW_ELIGIBLE — os requiredInputs estão disponíveis/derivados
 WORKFLOW_INELIGIBLE — pelo menos um requiredInput não pôde ser satisfeito
```

Deliberadamente um enum PRÓPRIO (não uma extensão de `isaDecisionModel.js::DECISOES`) —
`isaDecisionEngine.js` permanece byte-a-byte inalterado (ver seção 2).

## 2. Por que não dentro de `isaDecisionEngine.js`

`isaDecisionEngine.js` tem uma garantia estrutural desde a Missão 022: **nunca invoca
nenhum agente** (seu próprio cabeçalho: "este módulo NUNCA chama
`executarAcaoDeAgente`/`executarWorkflow` diretamente"). A Fase 2 da pré-condição
(`resolverPrecondicoesWorkflow`) PRECISA, às vezes, de uma leitura real (ex.: "este lead
tem proposta?") — violaria essa garantia se vivesse ali. Por isso a elegibilidade é
decidida por um módulo separado (`isaWorkflowPreconditions.js`), chamado por `isaCore.js`
DEPOIS do Decision Engine já ter decidido `WORKFLOW`, nunca dentro dele. Mesma separação
de responsabilidade já usada para a Entity Resolution (Missão 034): decisão de ROTA
(pura) vs. resolução de DADO (pode invocar).

## 3. Onde a decisão acontece — ETAPA 5.8 em `isaCore.js`

```
ETAPA 5.5 DECISION (isaDecisionEngine.js — decide DIRECT_TOOL/WORKFLOW/...)
ETAPA 5.7 ENTITY RESOLUTION (só no ramo DIRECT_TOOL — Missão 034)
ETAPA 5.8 WORKFLOW PRECONDITIONS (só no ramo WORKFLOW — Missão 035, NOVA)
ETAPA 6/7 AGENT INVOCATION / WORKFLOW EXECUTION
```

Quando `WORKFLOW_INELIGIBLE`: `executarWorkflow` **nunca é chamado**;
`resultadoPrecondicaoNegocio` é preenchido e `consolidarRespostaDecisao` produz a resposta
de negócio diretamente (ver `BUSINESS-ABSENCE-SEMANTICS.md`). Quando `WORKFLOW_ELIGIBLE`:
`executarWorkflow` é chamado exatamente como antes desta missão, com
`entradaWorkflowResolvida` (a mesma `entradaWorkflow` recebida, com qualquer input
derivado na Fase 2 já mesclado) — o Workflow Engine (`isaWorkflowEngine.js`) não sabe, e
não precisa saber, que uma pré-condição rodou antes dele.

## 4. Não altera a semântica de execução existente

Enunciado seção 9: "o motor continua executando workflows válidos. A pré-condição deve
ser avaliada ANTES da execução." `isaWorkflowEngine.js::executarWorkflow` está
**byte-a-byte inalterado** por esta missão — continua executando exatamente os mesmos
steps, na mesma ordem, com a mesma lógica de dependência/retry/fan-out/auditoria de
sempre. A única mudança é que ele deixa de ser chamado nos casos em que não faria sentido
chamá-lo.

## 5. Zero elevação de autonomia

A leitura de derivação (Fase 2) usa a MESMA `invocarAgentes`/`executarAcaoDeAgente`/Policy
Layer/Permission Model de qualquer outra invocação da ISA — LOW/read-only, mesma
autonomia de sempre. Nenhuma nova permissão, nenhum novo nível de autonomia, nenhum novo
caminho de autorização.
