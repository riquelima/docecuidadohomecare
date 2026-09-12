# Cost Observability

## 1. Objetivo

Tornar o custo de NLU — a única chamada a um provedor externo pago em todo o pipeline —
rastreável por `correlationId`, sem inventar um sistema de billing e sem converter para valor
monetário (fora de escopo, PENDENTE — ver §4).

## 2. O que já existe, sem mudança

`isaCore.js` já media `resultadoNlu.metricas.latenciaMs` e já gravava
`nluLatenciaMs` em `agent_audit.metadata`. Latência não é custo — é apenas tempo.

## 3. O que esta missão adicionou

`resultadoNlu.metricas` (produzido pelo provider de NLU real) já incluía
`tokensEntrada`/`tokensSaida` — mas esses dois campos NUNCA eram lidos por `isaCore.js` nem gravados
em `agent_audit`. Esta missão fechou essa lacuna, puramente aditiva:

- `isaCore.js` — ambos os pontos de chamada de `registrarAuditoria` (o caminho de clarificação de
 NLU e o caminho principal de fim de pipeline) agora leem
 `resultadoNlu.metricas.tokensEntrada`/`.tokensSaida` e os repassam.
- `isaAudit.js` — `registroCongelado` ganhou `nluTokensEntrada: entrada.nluTokensEntrada ?? null` e
 `nluTokensSaida: entrada.nluTokensSaida ?? null` (opcionais, `null` quando o provider de NLU não
 os fornece — nunca um valor inventado); o sink de persistência passou a incluir
 ambos no `metadata` gravado.
- `traceQuery.js` — a fase lógica `nlu` projetada de cada trace agora expõe
 `tokensEntrada`/`tokensSaida` junto de `provider`/`modelo`/`latenciaMs` (já existentes).

## 4. O que NÃO foi feito nesta missão (PENDENTE, deliberadamente fora de escopo)

- Conversão de tokens para valor monetário (preço por token varia por provider/modelo/contrato —
 exigiria uma tabela de preços mantida separadamente, que não existe).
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
