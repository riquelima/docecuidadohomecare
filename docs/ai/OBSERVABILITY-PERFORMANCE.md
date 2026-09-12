# OBSERVABILITY PERFORMANCE — Missão 031

## 1. Objetivo

Resolver o enunciado §15 (PERFORMANCE) com números medidos, honestamente rotulados
CONFIRMADO (medido nesta missão) ou INFERIDO/PENDENTE (extrapolado ou não medido), nunca uma
estimativa apresentada como fato.

## 2. Overhead de escrita (metadata ampliada nos sinks de auditoria)

Esta missão ampliou o `metadata` gravado por `isaAudit.js` (12 campos novos:
`nluMotivo/Provider/Modelo/LatenciaMs/TokensEntrada/TokensSaida`, `transportStatus`,
`executionStatus`, `domainStatus`, `decisao`, `toolSelecionada`, `workflowSelecionado`,
`candidatasAmbiguasCount`, `entidadesDetectadasCount`, `operacoesDetectadasCount`) e por
`channelAudit.js` (2 campos: `turn`, `referenciasContextoUsadas`).

**CONFIRMADO (medido, Node 22, `JSON.stringify` local)**: um objeto de metadata representativo antes
desta missão serializa em **120 bytes**; o equivalente depois, com todos os 15 campos novos
preenchidos, serializa em **490 bytes** — um acréscimo de **~370 bytes por linha `agent_audit`
gravada** (fator ~4×, mas em termos absolutos irrelevante frente ao volume de escrita já existente
desde a Missão 030 — nenhuma linha de auditoria hoje se aproxima de qualquer limite prático de
tamanho de campo JSON no PocketBase/SQLite). Nenhum campo pré-existente foi removido ou teve seu
tamanho alterado.

Custo de CPU do enriquecimento em si (leitura de ~15 propriedades já computadas de objetos já em
memória, sem I/O adicional): não medido isoladamente — INFERIDO como desprezível frente ao custo já
existente de qualquer chamada de NLU/tool (dezenas a centenas de milissegundos), mas não confirmado
por benchmark dedicado. PENDENTE se algum dia vier a importar isoladamente.

## 3. Overhead de leitura (`traceQuery.js::obterTraceCompleto`)

**CONFIRMADO (medido nesta missão, benchmark local contra `makeMockTracePb`, mock em memória — NÃO
uma medição de rede/disco contra PocketBase real)**: 500 chamadas consecutivas de
`obterTraceCompleto` sobre um trace representativo (1 requisição, 1 workflow, 5 steps) após 20
chamadas de aquecimento (JIT):

| Métrica | Valor medido |
|---|---|
| Tempo total (500 chamadas) | 18,2 ms |
| Tempo médio por chamada | **0,036 ms** |
| Nº de sub-consultas por chamada (trace com workflow) | até 3 (`agent_audit` sempre; `workflow_execution` + `workflow_steps` em paralelo, condicional) |
| Nº de sub-consultas por chamada (trace sem workflow, DIRECT_TOOL) | 1 |
| Tamanho do payload JSON retornado (trace de 5 steps) | 10.832 bytes |

**Limitação explícita desta medição, rotulada PENDENTE**: o número acima mede só o custo da LÓGICA
de reconstrução (`traceQuery.js`) contra um double em memória — NÃO inclui latência de rede nem I/O
de disco de um PocketBase real. Como cada chamada emite no máximo 3 consultas independentes
(`getFullList` com filtro simples por campo indexável — `correlation_id`/`workflow_id`, ambos já
usados como filtro desde a Missão 030), a expectativa razoável é que o custo dominante em produção
seja o round-trip de rede/disco do PocketBase, não a lógica de `traceQuery.js` — mas isso é uma
INFERÊNCIA, não uma medição contra a instância PocketBase real do projeto. Um benchmark de integração
contra PocketBase real fica como PENDÊNCIA explícita para a próxima missão que expuser esta API via
HTTP.

## 4. Por que nenhuma otimização (cache, índice novo, paginação) foi construída

O enunciado §15 pede para medir e documentar, não necessariamente otimizar preventivamente (§6 do
princípio geral do projeto: "implementar somente a complexidade necessária"). Os números medidos
acima não indicam nenhum gargalo que justifique complexidade adicional nesta missão — decisão restrita
ao mínimo necessário para não violar YAGNI, com PENDÊNCIA explícita registrada para revisitar quando
houver medição real de produção.

## 5. Ver também

`TRACE-QUERY.md` §3 (contagem de sub-consultas), `OBSERVABILITY-ARCHITECTURE.md`, `DECISIONS.md`
D-20x (regressão completa e evidências desta missão).
