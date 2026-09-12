# TRACE PROPAGATION — Missão 031

## 1. Objetivo

Documentar, com precisão de arquivo/linha, o bug de propagação de `correlationId` encontrado e
corrigido nesta missão (enunciado §3: "Não permitir que uma etapa substitua silenciosamente o
correlationId recebido") e o design (não um bug) dos níveis de `correlationId` que permanecem
independentes por decisão arquitetural.

## 2. Antes desta missão: o caminho do `correlationId` do canal

1. `channelContract.js::normalizarEntradaCanal` — `bruto.correlationId || isa:channel:<uuid>`.
2. `channelContract.js::paraIsaIngress` — `correlationId: envelopeCanal.correlationId` (CONFIRMADO:
 corretamente copiado para o envelope de entrada da ISA).
3. `isaConversationalApi.js` / `apiChannelAdapter.js` — `config.isaOpts` repassado sem modificação
 até `isaCore.processarSolicitacao(payloadBruto)`.
4. **`isaCore.js` ETAPA 0** — `autorizacaoIsa = autorizarExecucaoIsa();` — **chamada sem nenhum
 argumento**.
5. `isaFoundation.js::autorizarExecucaoIsa()` — chamava
 `autorizarExecucaoAutomatica({ agentId: ISA_AGENT_ID, acao: 'rotear_solicitacao', nivelAcao:
 NIVEIS_AUTONOMIA.LOW })` — também sem `correlationId`.
6. `policyLayer.js::autorizarExecucaoAutomatica` — retornava sempre
 `correlationId: \`corr:${agentId}:${randomUUID()}\`` — **um valor novo, todas as vezes**.

Resultado: `autorizacaoIsa.correlationId` (usado a partir daqui por todo o resto do pipeline da ISA
e do workflow) NUNCA era igual ao `correlationId` recebido do canal no passo 2. A linha `agent_audit`
`source=CHANNEL, evento=RECEBIDO` e a linha `source=ISA` da MESMA requisição carregavam
`correlation_id` diferentes.

Confirmado empiricamente (não apenas por leitura de código): o primeiro rascunho do teste E2E
mandatório (`traceQueryE2E.test.js`) falhava com `trace.estado === 'PARCIAL'` e `trace.request ===
null` antes da correção — prova de que `obterTraceCompleto` não conseguia juntar as duas metades da
jornada.

## 3. Segundo ponto do mesmo bug: workflow não herdava o `correlationId` da ISA

Mesmo depois de a ISA ter o `correlationId` correto (`autorizacaoIsa.correlationId`), a chamada em
`isaCore.js` para `executarWorkflow(missionId, input, opts)` no branch de decisão `WORKFLOW` não
incluía `correlationId` em `opts` — apesar de `isaWorkflowEngine.js::executarWorkflow` já aceitar
`opts.correlationId` desde a Missão 021 (usado para popular `workflow_execution.correlation_id`).
Sem o campo em `opts`, o motor gerava seu próprio `corr:workflow:<uuid>` interno, desconectado tanto
do canal quanto da ISA.

## 4. A correção (3 arquivos, todos aditivos/retrocompatíveis)

| Arquivo | Antes | Depois |
|---|---|---|
| `policyLayer.js` | `autorizarExecucaoAutomatica({ agentId, acao, nivelAcao })` | `autorizarExecucaoAutomatica({ agentId, acao, nivelAcao, correlationId })` — retorna `correlationId: correlationId \|\| \`corr:${agentId}:${randomUUID()}\`` |
| `isaFoundation.js` | `autorizarExecucaoIsa()` | `autorizarExecucaoIsa({ correlationId } = {})` — repassa para `policyLayer.js` |
| `isaCore.js` (ETAPA 0) | `autorizarExecucaoIsa()` | `autorizarExecucaoIsa({ correlationId: payloadBruto && payloadBruto.correlationId })` |
| `isaCore.js` (branch WORKFLOW) | `executarWorkflow(missionId, input, opts)` sem `correlationId` | `executarWorkflow(missionId, input, {...opts, correlationId: autorizacaoIsa.correlationId })` |

Garantia de retrocompatibilidade: o parâmetro é **opcional** em todos os pontos — quando omitido, o
comportamento é byte-a-byte idêntico ao anterior (gera `corr:${agentId}:<uuid>` novo). Verificado por
grep: os únicos outros chamadores de `autorizarExecucaoAutomatica` são as invocações por
sub-agente de domínio em `agentFoundationFactory.js`/`salutisAgentAdapter.js`, que **nunca** passam
`correlationId` — permanecem gerando um novo por chamada, exatamente como antes. Prova por teste:
`policyLayer.test.js` (+2), `isaFoundation.test.js` (+2), `isaCore.e2e.test.js` (+1),
`isaCoreDecisionEngine.e2e.test.js` (+asserções nos 2 testes E2E mandatórios já existentes).

## 5. O que permanece deliberadamente NÃO unificado

| Nível | Por que continua gerando seu próprio `correlationId` |
|---|---|
| Cada sub-invocação de agente de domínio (`agentFoundationFactory.js`) | Design das Missões 011/020/021 — cada chamada `permitido→executar` é uma unidade de autorização independente; unificar exigiria mudar a assinatura de autorização usada por TODOS os 7 agentes de domínio, fora do escopo desta missão (§18: não alterar workflow, não alterar taxonomia) |
| Cada STEP de workflow (`executarAcaoDeAgente`) | Mesma razão — cada step é sua própria unidade de execução e idempotência (Missão 030); a conexão step→workflow→requisição é feita por `workflow_id`, não por `correlationId` compartilhado |

`traceQuery.js` reconstrói a árvore usando `workflow_id` (não `correlationId`) para conectar
`workflow_execution`/`workflow_steps` à requisição pai — funciona corretamente mesmo com
`correlationId`s de step distintos. Ver `DISTRIBUTED-TRACE-MODEL.md` §2.

## 6. Ver também

`OBSERVABILITY-ARCHITECTURE.md` §3-4, `DISTRIBUTED-TRACE-MODEL.md`, `DECISIONS.md` D-199/D-200.
