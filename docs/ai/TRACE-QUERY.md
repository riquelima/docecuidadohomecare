# TRACE QUERY — Missão 031

## 1. Objetivo

Documentar a API pública de `apps/agent-runtime/src/isa/traceQuery.js` — a "API de consulta
agregada" que RT-003 pedia. Módulo 100% leitura: nenhuma função escreve em nenhuma coleção; todas
recebem um `pb` já autenticado (nunca decidem autorização sozinhas — ver `OBSERVABILITY-SECURITY.md`).

## 2. Funções exportadas

| Função | Assinatura | Retorna |
|---|---|---|
| `obterTraceCompleto` | `(pb, correlationId)` | Jornada completa de UM `correlationId`: `{ estado, correlationId, request, isa, workflow, response, handoff, erros, timeline, latencia, pendencias }` |
| `obterTraceDeWorkflow` | `(pb, workflowId)` | Igual ao acima, mas partindo de um `workflow_id` conhecido (útil quando o incidente é relatado por ID de workflow, não de requisição) |
| `listarTracesPorSessionId` | `(pb, sessionId, { desde, ate })` | Lista de `correlationId`s + metadados de turno, ordenados, de uma sessão de conversa (Missão 025) |
| `listarTracesPorAgentId` | `(pb, agentId, { desde, ate })` | Lista de `correlationId`s onde um agente (`agent_id` em `agent_audit`/`workflow_steps`) participou |
| `listarCorrelationIdsPorPeriodo` | `(pb, { desde, ate })` | Todos os `correlationId`s distintos com atividade no período |
| `listarCorrelationIdsPorStatus` | `(pb, { status, businessOutcome, desde, ate })` | Filtro por status/outcome — base para "todas as requisições que falharam esta semana" |

Todas lançam (fail-closed) apenas em erro de **argumento** (`pb` ausente/inválido,
`correlationId`/`workflowId`/`agentId`/`sessionId` ausente) — nunca por dado de negócio ausente ou
malformado (isso vira `PARCIAL`, não exceção).

## 3. `obterTraceCompleto` — semântica de leitura

1. Busca todas as linhas `agent_audit` com `correlation_id = <id>`.
2. Se vazio → `estado: 'NAO_ENCONTRADO'`.
3. Projeta a linha `source=CHANNEL, evento=RECEBIDO` como `request`; a linha `source=ISA` como
 `isa` (decompondo `metadata` nas fases lógicas NLU/roteamento/resultado —
 `fasesLogicasDaLinhaIsa`); linhas `evento=PROCESSADO_ISA` como `response`; linhas de handoff como
 `handoff`; linhas de erro/negação como `erros`.
4. Se a linha ISA (ou `WORKFLOW_SUMMARY`) referenciar um `workflow_id`, dispara EM PARALELO
 (`Promise.all`) duas consultas adicionais: `workflow_execution` e `workflow_steps` filtrados por
 esse `workflow_id` — no máximo **3 consultas totais** por chamada (1 sempre + até 2 condicionais).
5. Monta `timeline` ordenada por `STAGE_RANK` (ver `DISTRIBUTED-TRACE-MODEL.md` §4), calcula
 `latencia`, marca paralelismo entre steps, aplica `minimizar()` (ver `OBSERVABILITY-PRIVACY.md`)
 em TODO o objeto antes de retornar.
6. Decide `estado` final: `COMPLETO` só se as peças esperadas (request + isa/decisão + response, e —
 se há `workflow_id` — a `workflow_execution`/`workflow_steps` correspondentes) estiverem todas
 presentes; caso contrário `PARCIAL` com `pendencias` explicando o quê falta.

## 4. Fail-closed-to-`PARCIAL` (não fail-closed-to-throw) na leitura

`listarComFiltro` (helper interno usado por toda consulta) NUNCA deixa uma exceção de sub-consulta
propagar para fora de `obterTraceCompleto` — ela é capturada e vira uma entrada em `pendencias`, e o
`estado` final cai para `PARCIAL`. Esta é uma escolha deliberada, DIFERENTE da disciplina
fail-closed-throw usada no lado de ESCRITA (Missão 030: `isaAudit.js`/`channelAudit.js`/etc. lançam
se um campo obrigatório faltar). O motivo: a consulta de observabilidade existe justamente para
investigar incidentes (§11) — se ela também lançasse exceção diante de dado incompleto, o próprio
propósito da ferramenta seria anulado no exato momento em que ela é mais necessária (um sistema
parcialmente quebrado). Verificado por teste (`traceQuery.test.js`, cenário "uma sub-consulta
falha, resiliência").

## 5. Exemplo de uso (investigação de incidente)

```js
import { obterTraceCompleto } from './src/isa/traceQuery.js';
const trace = await obterTraceCompleto(pb, 'isa:channel:abc-123');
if (trace.estado === 'NAO_ENCONTRADO') { /* ID errado ou requisição pré-Missão-030 */ }
console.log(trace.timeline.map(e => e.estagio)); // ['REQUEST','ISA','WORKFLOW','STEP','STEP','RESPONSE']
console.log(trace.isa.fasesLogicas.nlu); // { estado, provider, modelo, latenciaMs, tokensEntrada, tokensSaida }
console.log(trace.workflow.steps); // [{ stepId, agentId, tool, resultado, duracaoMs, possivelmenteParaleloCom }]
```

## 6. Testes

`test/traceQuery.test.js` (23 testes, mock em memória — `test/traceQueryHelpers.js::makeMockTracePb`)
cobre: argumentos inválidos, DIRECT_TOOL feliz, WORKFLOW feliz + paralelismo, `obterTraceDeWorkflow`,
`NAO_ENCONTRADO`, 3 variações de `PARCIAL`, erro/timeout/negação preservados verbatim, handoff,
privacidade/minimização, isolamento entre traces, as 4 funções de listagem. `test/traceQueryE2E.test.js`
(2 testes, enunciado §13 mandatório) roda uma requisição REAL de ponta a ponta através do adapter
conversacional completo (ISA + ICRM/ICON e ISA + IPAD/IESC/IOPS) e reconstrói o trace a partir dos
sinks reais — não apenas do mock.

## 7. Ver também

`OBSERVABILITY-ARCHITECTURE.md`, `DISTRIBUTED-TRACE-MODEL.md`, `OBSERVABILITY-SECURITY.md`,
`OBSERVABILITY-PRIVACY.md`, `OBSERVABILITY-PERFORMANCE.md`.
