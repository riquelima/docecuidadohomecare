# INCIDENT INVESTIGATION — Missão 031

## 1. Objetivo

Demonstrar, com um cenário concreto (enunciado §11: "Uma resposta da ISA estava errada. Dado um
correlationId, deve ser possível identificar: mensagem recebida, decisão de NLU, decisão de
roteamento, agente, tool, resultado, resultado de negócio, resposta enviada — sem abrir dezenas de
logs desconexos"), que `traceQuery.js` resolve isso hoje.

## 2. Cenário

Um responsável relata: "a ISA respondeu algo estranho para o correlationId
`isa:channel:e2e-cenario-b`, sobre uma verificação de paciente e cobertura de escala". É exatamente
o Cenário B do teste E2E mandatório (`traceQueryE2E.test.js`) — usado aqui como demonstração real,
não hipotética, porque roda de ponta a ponta contra o pipeline completo (ISA + IPAD + IESC + IOPS),
não contra um mock construído à mão para o exemplo.

## 3. Passo único de investigação

```js
const trace = await obterTraceCompleto(pb, 'isa:channel:e2e-cenario-b');
```

Uma única chamada — nenhum log a abrir manualmente, nenhuma correlação feita à mão entre coleções.

## 4. O que `trace` responde, campo a campo, mapeado às perguntas do enunciado §11

| Pergunta do enunciado | Campo do trace | O que aparece |
|---|---|---|
| Mensagem recebida | `trace.request` | Evento `RECEBIDO`, canal, `sessionId` — nunca o texto bruto (minimizado, ver `OBSERVABILITY-PRIVACY.md`) — mas o `turn`/metadados de intenção sim |
| Decisão de NLU | `trace.isa.fasesLogicas.nlu` | `{ estado, provider, modelo, latenciaMs, tokensEntrada, tokensSaida }` — qual provider decidiu, quanto custou, quanto demorou |
| Decisão de roteamento | `trace.isa.fasesLogicas.roteamentoDecisao` | `{ decisao: 'WORKFLOW', workflowSelecionado }` — por que foi um workflow e não uma tool direta |
| Agente(s) envolvido(s) | `trace.workflow.steps[].agentId` | `IPAD`, depois `IESC`, depois `IOPS` — nesta ordem |
| Tool(s) usada(s) | `trace.workflow.steps[].tool` | O nome exato da tool chamada por cada agente |
| Resultado de cada etapa | `trace.workflow.steps[].resultado` / `.duracaoMs` | Sucesso/falha e latência de cada step individualmente |
| Resultado de negócio | `trace.workflow.businessOutcome` (e por step) | `SUCCESS`/outro enum de negócio — nunca o payload de negócio bruto |
| Resposta enviada | `trace.response` | Evento `PROCESSADO_ISA` — confirma que a resposta foi de fato entregue ao canal, e quando |
| Ordem real dos eventos | `trace.timeline` | `['REQUEST','ISA','WORKFLOW','STEP','STEP','STEP','RESPONSE']` — ordem causal, não por timestamp bruto (ver `DISTRIBUTED-TRACE-MODEL.md` §4) |
| Erros/negações, se houver | `trace.erros` | Preservados verbatim (tipo + mensagem original), nunca resumidos |

## 5. Se a investigação encontrar um `PARCIAL`

Exemplo real coberto por teste (`traceQuery.test.js`): um `workflow_id` referenciado pela linha ISA,
mas sem `workflow_execution` correspondente (órfão — por exemplo, o processo caiu entre gravar a
decisão e iniciar o workflow). `trace.estado === 'PARCIAL'` e `trace.pendencias` explicita, em texto,
exatamente qual peça está faltando — o investigador sabe imediatamente ONDE olhar em seguida (por
exemplo, `isaWorkflowRecovery.js`/logs de processo, Missão 030), em vez de receber um erro genérico
ou um objeto silenciosamente incompleto.

## 6. Por que isso resolve RT-003 sem abrir "dezenas de logs desconexos"

Antes desta missão, a mesma investigação exigiria: (1) buscar manualmente em `agent_audit` por
`correlation_id` do canal; (2) descobrir que a linha ISA tem um `correlation_id` DIFERENTE (o bug
descrito em `TRACE-PROPAGATION.md`) e não encontrar nada; (3) mesmo corrigido o bug, juntar
manualmente `workflow_execution` e `workflow_steps` por `workflow_id`, calculando latências e ordem
à mão. `obterTraceCompleto` faz as três coisas numa chamada, já ordenada, já com latências
calculadas, já com paralelismo sinalizado.

## 7. Ver também

`traceQueryE2E.test.js` (o cenário real usado aqui, executável), `TRACE-QUERY.md`,
`DISTRIBUTED-TRACE-MODEL.md`, `OBSERVABILITY-PRIVACY.md`.
