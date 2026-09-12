# DISTRIBUTED TRACE MODEL — Missão 031

## 1. Objetivo

Definir o modelo lógico de "jornada" que `traceQuery.js::obterTraceCompleto` reconstrói a partir das
três coleções da Missão 030 (`agent_audit`, `workflow_execution`, `workflow_steps`) — nenhuma
coleção nova, nenhum campo novo de schema PocketBase.

## 2. A jornada (enunciado §2): SESSION → REQUEST →... → RESPONSE/HANDOFF/ERROR

```
SESSAO (agent_isa_sessoes, Missão 025 — referenciada por sessionId, NUNCA lida por traceQuery.js)
 └─ REQUEST (agent_audit: source=CHANNEL, evento=RECEBIDO)
 └─ ISA (agent_audit: source=ISA)
 ├─ NLU (fase lógica dentro da MESMA linha ISA — nluEstado/Provider/Modelo/Latencia/Tokens)
 ├─ ROTEAMENTO/DECISAO (fase lógica — decisao=DIRECT_TOOL|WORKFLOW|CLARIFICACAO|NEGADO)
 └─ RESULTADO (fase lógica — transportStatus/executionStatus/domainStatus)
 └─ WORKFLOW (agent_audit: source=WORKFLOW_SUMMARY, encontrado via workflow_id;
 detalhes reais em workflow_execution)
 └─ STEP × N (workflow_steps, um por agente/tool invocado)
 └─ AGENT + TOOL + RESULT (campos agent_id/tool/result_metadata da própria linha step)
 └─ BUSINESS_OUTCOME (business_outcome da linha step ou da linha workflow_execution)
 └─ RESPONSE (agent_audit: source=CHANNEL, evento=PROCESSADO_ISA)
 └─ HANDOFF (agent_audit: evento de handoff, quando existente — opcional)
 └─ ERROR (qualquer linha com status de erro/timeout/negação — REQUEST_NEGADO)
```

CONFIRMADO: cada nó acima mapeia para uma linha física já persistida desde a Missão 030 — nenhum
campo novo foi adicionado a nenhuma coleção nesta missão (só a `agent_audit.metadata`, um JSON
livre, ganhou mais chaves — ver `COST-OBSERVABILITY.md`). NLU/ROTEAMENTO/RESULTADO não são linhas
separadas; são projeções (`fasesLogicasDaLinhaIsa`) de sub-objetos já dentro de UMA ÚNICA linha
`agent_audit` (a linha ISA) — não existe uma linha por fase, porque a Missão 030 nunca as separou.

## 3. `estado` do trace: COMPLETO / PARCIAL / NAO_ENCONTRADO

| `estado` | Quando ocorre | Exemplo |
|---|---|---|
| `NAO_ENCONTRADO` | Nenhuma linha `agent_audit` para o `correlationId` | ID digitado errado, ou requisição de antes da Missão 030 |
| `PARCIAL` | Existe ao menos uma linha, mas falta pedaço esperado | Requisição ainda em voo (workflow rodando); `workflow_id` referenciado mas sem `workflow_execution`/`workflow_steps` correspondente (órfão); uma sub-consulta lançou erro (ver `OBSERVABILITY-SECURITY.md` sobre fail-closed) |
| `COMPLETO` | REQUEST + (ISA ou decisão) + RESPONSE presentes, e — se houver `workflow_id` — `workflow_execution`/`workflow_steps` também presentes | Caminho feliz DIRECT_TOOL ou WORKFLOW |

`traceQuery.js` NUNCA lança exceção por dado incompleto — sempre retorna um objeto com `estado` e,
quando `PARCIAL`, uma lista `pendencias: string[]` explicando exatamente o que faltou. Isso é
deliberado: um crash na camada de leitura de observabilidade destruiria o próprio objetivo de
investigação de incidente (enunciado §11).

## 4. Ordenação causal — `STAGE_RANK` (enunciado §6)

Problema real, confirmado no código: a linha `agent_audit` de `source=ISA` é sempre GRAVADA por
último (depois que NLU, decisão e — se houver — o workflow inteiro já terminaram), então seu
`occurred_at` é o TIMESTAMP MAIS TARDIO da requisição, mesmo representando logicamente uma fase
ANTERIOR ao workflow e ao response. Ordenar só por timestamp colocaria a fase ISA depois do
WORKFLOW e do RESPONSE — errado.

Solução: rank fixo por tipo de estágio, usado como chave primária de ordenação (timestamp só
desempata dentro do mesmo rank):

```js
STAGE_RANK = { REQUEST: 0, REQUEST_NEGADO: 1, ISA: 2, WORKFLOW: 3, STEP: 4, RESPONSE: 5, HANDOFF: 6, SESSAO: 7 }
```

`trace.timeline` é a lista ordenada por esse rank; é o campo usado por `INCIDENT-INVESTIGATION.md`
para apresentar a jornada em ordem lógica de leitura humana.

## 5. Detecção de paralelismo entre STEPs (enunciado §6/§14)

`isaWorkflowEngine.js` NÃO persiste sua estrutura de plano de execução (o algoritmo de Kahn que
decide "ondas" de execução paralela) — ela só existe em memória durante a execução. Não havendo essa
estrutura para ler, o único sinal disponível post-hoc é: dois steps do MESMO `workflow_id` cujas
janelas `[startedAt, finishedAt]` se sobrepõem foram **possivelmente** executados em paralelo.

- Implementado em `marcarPossivelParalelismo` — produz `possivelmenteParaleloCom: string[]` por
 step (lista de `stepId`s cuja janela se sobrepõe).
- Rotulado deliberadamente "possível", não "confirmado": duas chamadas sequenciais rápidas o
 suficiente (janelas que se tocam por acidente de relógio) produziriam falso positivo. É um sinal
 de diagnóstico, não uma garantia.
- Quando `startedAt` está ausente (workflow_steps de antes da correção de inferência — ver
 `workflowAuditPersistenceSink.js`), o campo é sempre `[]` (nunca uma suposição sem base).

## 6. Latência (enunciado §7)

`trace.latencia` agrega, quando os dados existem: `totalMs` (REQUEST até RESPONSE, por
`occurred_at`), `nluMs` (da fase lógica NLU dentro da linha ISA), e — quando há workflow —
`trace.workflow.latenciaTotalMs` (`workflow_execution.finished_at - started_at`, CONFIRMADO — campos
reais e medidos, não inferidos) e `duracaoMs` por step (já medido desde a Missão 021,
`resultadoMetadata.duracaoMs`).

`workflow_steps.started_at` é um caso à parte: a Missão 030 nunca o gravava (permanecia sempre
`null`). Esta missão adicionou uma INFERÊNCIA — `startedAt = finishedAt - duracaoMs` — só quando
`duracaoMs` está disponível; caso contrário permanece `null`. Todo consumidor deste campo (incluindo
a detecção de paralelismo do §5) deve tratar `startedAt` como **INFERIDO**, nunca como um timestamp
medido de fato. Ver `workflowAuditPersistenceSink.js::inferirStartedAt` e
`OBSERVABILITY-PERFORMANCE.md`.

## 7. Erros e negações (enunciado §9)

`REQUEST_NEGADO` (rank 1) cobre linhas onde a ISA negou a execução (policy deny, permission deny) —
preservadas com a mensagem de erro original (`TimeoutError`/`PolicyDenyError`/
`PermissaoNegadaError`), nunca reescritas ou resumidas por `traceQuery.js`. Um trace com erro nunca
"esconde" o erro atrás de `estado: 'PARCIAL'` genérico — o erro aparece em `trace.erros[]` com o
tipo e a mensagem originais.

## 8. Ver também

`OBSERVABILITY-ARCHITECTURE.md` (visão geral), `TRACE-PROPAGATION.md` (como o `correlationId` e o
`workflow_id` conectam as linhas), `TRACE-QUERY.md` (assinaturas), `INCIDENT-INVESTIGATION.md`
(exemplo completo usando este modelo).
