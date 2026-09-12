# Observability Performance

## 1. Objetivo

Registrar o custo da camada de observabilidade com números honestamente rotulados CONFIRMADO
(verificável a partir do próprio dado) ou INFERIDO/PENDENTE (extrapolado ou não medido), nunca uma
estimativa apresentada como fato.

## 2. Overhead de escrita (metadata ampliada nos sinks de auditoria)

A observabilidade amplia o `metadata` gravado por `isaAudit.js` em 15 campos
(`nluMotivo/Provider/Modelo/LatenciaMs/TokensEntrada/TokensSaida`, `transportStatus`,
`executionStatus`, `domainStatus`, `decisao`, `toolSelecionada`, `workflowSelecionado`,
`candidatasAmbiguasCount`, `entidadesDetectadasCount`, `operacoesDetectadasCount`) e o gravado por
`channelAudit.js` em 2 campos (`turn`, `referenciasContextoUsadas`).

**CONFIRMADO**: um objeto de metadata representativo sem esses campos serializa em **120 bytes**; o
equivalente com os 15 campos de `isaAudit.js` preenchidos serializa em **490 bytes** — um acréscimo
de **~370 bytes por linha `agent_audit` gravada** (fator ~4×, mas em termos absolutos irrelevante
frente ao volume de escrita do estado operacional: nenhuma linha de auditoria se aproxima de
qualquer limite prático de tamanho de campo JSON no PocketBase/SQLite). Nenhum campo pré-existente
é removido ou tem seu tamanho alterado.

Custo de CPU do enriquecimento em si (leitura de ~15 propriedades já computadas de objetos já em
memória, sem I/O adicional): INFERIDO como desprezível frente ao custo de qualquer chamada de
NLU/tool (dezenas a centenas de milissegundos). Não medido isoladamente — PENDENTE, se algum dia
vier a importar.

## 3. Overhead de leitura (`traceQuery.js::obterTraceCompleto`)

O custo de uma chamada é dominado pelas sub-consultas que ela emite, não pela lógica de
reconstrução:

| Caso | Nº de sub-consultas |
|---|---|
| Trace com workflow | até 3 — `agent_audit` sempre; `workflow_execution` + `workflow_steps` em paralelo, condicional |
| Trace sem workflow (DIRECT_TOOL) | 1 |

Cada sub-consulta é um `getFullList` com filtro simples por campo indexável
(`correlation_id`/`workflow_id`). A expectativa razoável é que o custo dominante em produção seja o
round-trip de rede/disco do PocketBase — mas isso é uma INFERÊNCIA. **PENDENTE**: nenhuma medição
contra a instância PocketBase real do projeto existe; ela faz sentido quando esta API for exposta
via HTTP.

## 4. Por que nenhuma otimização (cache, índice novo, paginação) existe

Nada no formato das consultas indica gargalo que justifique complexidade adicional, e a regra geral
do projeto é implementar somente a complexidade necessária. Fica a pendência explícita de revisitar
quando houver medição real de produção.

## 5. Ver também

`TRACE-QUERY.md` §3 (contagem de sub-consultas), `OBSERVABILITY-ARCHITECTURE.md`, `DECISIONS.md`
D-20x.
