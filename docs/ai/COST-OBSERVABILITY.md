# COST OBSERVABILITY — Missão 031

## 1. Objetivo

Resolver o enunciado §8 (COST OBSERVABILITY) na medida mínima necessária: tornar o custo de NLU
(a única chamada a um provedor externo pago identificada em todo o pipeline — Missões 020/024)
rastreável por `correlationId`, sem inventar um sistema de billing e sem converter para valor
monetário (fora de escopo, PENDENTE — ver §4).

## 2. O que já existia (CONFIRMADO, sem mudança)

`isaCore.js` já media `resultadoNlu.metricas.latenciaMs` desde a Missão 020 e já gravava
`nluLatenciaMs` em `agent_audit.metadata`. Latência não é custo — é apenas tempo.

## 3. O que esta missão adicionou

`resultadoNlu.metricas` (produzido pelo provider de NLU real, Missão 024) já incluía
`tokensEntrada`/`tokensSaida` — mas esses dois campos NUNCA eram lidos por `isaCore.js` nem gravados
em `agent_audit`. Esta missão fechou essa lacuna, puramente aditiva:

- `isaCore.js` — ambos os pontos de chamada de `registrarAuditoria` (o caminho de clarificação de
 NLU e o caminho principal de fim de pipeline) agora leem
 `resultadoNlu.metricas.tokensEntrada`/`.tokensSaida` e os repassam.
- `isaAudit.js` — `registroCongelado` ganhou `nluTokensEntrada: entrada.nluTokensEntrada ?? null` e
 `nluTokensSaida: entrada.nluTokensSaida ?? null` (opcionais, `null` quando o provider de NLU não
 os fornece — nunca um valor inventado); o sink de persistência (Missão 030) passou a incluir
 ambos no `metadata` gravado.
- `traceQuery.js` — a fase lógica `nlu` projetada de cada trace agora expõe
 `tokensEntrada`/`tokensSaida` junto de `provider`/`modelo`/`latenciaMs` (já existentes).

Teste: `isaAudit.test.js` (+2), `operationalAuditPersistence.test.js` (sink recebe os campos),
`isaCoreNluRealProvider.e2e.test.js` (valores reais do provider fake — 60 tokens de entrada, 12 de
saída — chegam intactos até a auditoria), `traceQuery.test.js`/`traceQueryE2E.test.js` (tokens
aparecem no trace reconstruído).

## 4. O que NÃO foi feito nesta missão (PENDENTE, deliberadamente fora de escopo)

- Conversão de tokens para valor monetário (preço por token varia por provider/modelo/contrato —
 exigiria uma tabela de preços mantida separadamente, fora do enunciado desta missão).
- Agregação de custo por período/paciente/contrato num dashboard (§18 proíbe explicitamente
 "dashboard completo" nesta missão — ver `OBSERVABILITY-ARCHITECTURE.md` §1).
- Custo de execução de tool (CPU/tempo de infraestrutura) — só o custo de chamada a provedor externo
 pago (NLU) foi identificado como aplicável; nenhuma tool de domínio hoje chama um provedor pago
 externo (CONFIRMADO por leitura dos 7 agentes de domínio — todas as tools operam sobre o
 PocketBase local).

Como consultar hoje: `traceQuery.js::obterTraceCompleto(pb, correlationId).isa.fasesLogicas.nlu`
expõe `tokensEntrada`/`tokensSaida` por requisição; agregação por sessão/agente/período é possível
compondo com `listarTracesPorSessionId`/`listarTracesPorAgentId`/`listarCorrelationIdsPorPeriodo` e
somando no lado do chamador — nenhuma função de agregação pronta foi construída (§12: "criar somente
a base de consulta necessária", não o dashboard).

## 5. Ver também

`OBSERVABILITY-ARCHITECTURE.md`, `TRACE-QUERY.md`, `DISTRIBUTED-TRACE-MODEL.md` §6 (latência, uma
métrica irmã).
