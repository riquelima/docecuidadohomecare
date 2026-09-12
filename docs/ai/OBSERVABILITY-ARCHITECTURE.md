# Observability Architecture

## 1. Objetivo

Resolver RT-003 (Red Team): "Observabilidade fragmentada, sem API de consulta agregada". Sem uma API
de consulta, um incidente ("a ISA respondeu errado para o correlationId X") só pode ser investigado
abrindo, manualmente e em ordem incerta, três coleções PocketBase distintas (`agent_audit`,
`workflow_execution`, `workflow_steps`), sem nenhuma função que reconstrua a jornada completa de uma
requisição. A camada de observabilidade é essa API de consulta — **sem** coleção nova, sem alterar
nenhum workflow de negócio, sem aumentar autonomia e sem tocar em dado de negócio.

Princípio que governa toda a camada: **"Observabilidade não executa negócio. Observabilidade
observa. Nunca deve: autorizar; alterar; executar tool; alterar workflow; alterar autonomia."**
`traceQuery.js` (ver `TRACE-QUERY.md`) é 100% leitura — nenhuma de suas funções tem efeito colateral
em qualquer coleção.

## 2. O que a camada de observabilidade acrescenta ao estado operacional

| Capacidade | Onde vive |
|---|---|
| Escrita da trilha de execução | Estado operacional: `agent_audit`, `workflow_execution`, `workflow_steps` — a observabilidade não cria nenhuma coleção |
| Cada evento sabe seu próprio `correlationId` | Estado operacional, individualmente por evento |
| O `correlationId` do CANAL e o usado pela ISA/workflow são o MESMO valor | Observabilidade — propagação explícita (ver §3) |
| Reconstrução da jornada completa de um `correlationId` | `traceQuery.js::obterTraceCompleto` |
| Ordenação causal (não só por timestamp) | `STAGE_RANK` (ver `DISTRIBUTED-TRACE-MODEL.md`) |
| Detecção de paralelismo entre steps | Best-effort (ver `DISTRIBUTED-TRACE-MODEL.md`) |
| Custo (tokens de NLU) na trilha | `nluTokensEntrada`/`nluTokensSaida` (ver `COST-OBSERVABILITY.md`) |
| Minimização de dado sensível na CONSULTA (defesa em profundidade) | `minimizar()` (ver `OBSERVABILITY-PRIVACY.md`) |

## 3. Propagação do `correlationId` do canal

A pergunta que o modelo precisa responder com um "sim" é: o `correlationId` gerado no canal é o
mesmo usado pela ISA e pelo workflow? Sem propagação explícita, a resposta é **não** — e o trace
quebra ao meio:

- `channelContract.js::normalizarEntradaCanal` gera `bruto.correlationId || isa:channel:<uuid>` e
 `channelContract.js::paraIsaIngress` o encaminha até a entrada de
 `isaCore.processarSolicitacao`.
- `isaFoundation.js::autorizarExecucaoIsa` chama `policyLayer.js::autorizarExecucaoAutomatica`, que
 **gera** um `corr:ISA:<uuid>` quando nenhum valor lhe é dado. Se a ETAPA 0 de `isaCore.js`
 chamasse `autorizarExecucaoIsa()` sem argumento, o valor recebido do canal seria descartado em
 silêncio — exatamente o que a regra "nenhuma etapa substitui silenciosamente o correlationId
 recebido" proíbe.
- O efeito prático de descartar: o evento `RECEBIDO` (canal) e o evento `ISA` / o
 `workflow_execution` da mesma requisição ficam com `correlationId` **diferentes**, e
 `obterTraceCompleto` não consegue juntar as duas metades da mesma jornada.

Por isso a propagação é explícita e aditiva (ver `TRACE-PROPAGATION.md` para o detalhamento):
`policyLayer.js::autorizarExecucaoAutomatica` e `isaFoundation.js::autorizarExecucaoIsa` aceitam um
`correlationId` **opcional**; quando ausente, geram um novo, como sempre. `isaCore.js` ETAPA 0 passa
`payloadBruto.correlationId`, e a chamada a `executarWorkflow(...)` em `isaCore.js` propaga
`opts.correlationId`.

## 4. Os quatro níveis de `correlationId` (por design, não todos unificados)

| Nível | Quem gera | Escopo | Herda do nível acima? |
|---|---|---|---|
| Canal | `channelContract.js` / `apiChannelAdapter.js` | 1 requisição de canal | É a origem |
| ISA / Workflow | `isaFoundation.js` → `policyLayer.js` | 1 solicitação da ISA | **Sim** — herda o do canal quando fornecido |
| Cada sub-invocação de agente de domínio (`agentFoundationFactory.js`/`salutisAgentAdapter.js`) | `policyLayer.js::autorizarExecucaoAutomatica` (sem `correlationId` passado) | 1 chamada `permitido→executar` | Não — independente por design |
| Cada STEP de workflow (`executarAcaoDeAgente`) | Gerado fresco por chamada | 1 step | Não — independente por design |

Os níveis 3 e 4 são **deliberadamente** independentes — cada sub-chamada e cada step tem seu próprio
`correlationId` de baixo nível (útil para correlacionar logs internos daquele agente específico).
`traceQuery.js` não tenta unificá-los; ele reconstrói a árvore usando `workflow_id` como a chave que
conecta o nível 2 (ISA/workflow) aos steps — nunca assumindo que o `correlationId` de um step seja
igual ao da requisição pai. Ver `DISTRIBUTED-TRACE-MODEL.md` §2.

## 5. Diagrama de dependências (texto)

```
CHANNEL (correlationId gerado ou recebido)
 -> isaCore.processarSolicitacao(payloadBruto.correlationId)
 -> autorizarExecucaoIsa({ correlationId }) [propaga em vez de descartar]
 -> NLU / roteamento / decisão
 -> DIRECT_TOOL: agentFoundationFactory (correlationId PRÓPRIO por sub-chamada)
 -> WORKFLOW: executarWorkflow(missionId, input, { correlationId }) [propagado]
 -> workflow_execution (mesmo correlationId da ISA)
 -> cada STEP (correlationId PRÓPRIO por step)
 -> agent_audit (RECEBIDO / ISA / WORKFLOW_SUMMARY / PROCESSADO_ISA / erro / handoff)
 => traceQuery.js::obterTraceCompleto(pb, correlationId) reconstrói tudo isso
```

## 6. Limites da camada

A observabilidade não toca ISA/IWA/ICRM/IPAD/ICON/IESC/IOPS como agentes de negócio, não toca o
Workflow Engine (`isaWorkflowEngine.js`), o Decision Engine ou a NLU, e lê — nunca escreve — o
Operational State. Seu único acréscimo a Policy/Permission/Identity é o parâmetro aditivo
`correlationId`. Nenhum agente tem `autonomiaAtual`/`autonomiaMaxima` alterado por causa dela —
todos permanecem LOW/LOW. Nenhuma coleção PocketBase nova.

## 7. Ver também

- `DISTRIBUTED-TRACE-MODEL.md` — o modelo de jornada (estágios, `STAGE_RANK`, paralelismo).
- `TRACE-PROPAGATION.md` — detalhamento da propagação do `correlationId`.
- `TRACE-QUERY.md` — API de consulta (`traceQuery.js`), assinaturas e semântica de falha.
- `OBSERVABILITY-SECURITY.md` — autorização de consulta (reuso de `listRule`/`viewRule`).
- `OBSERVABILITY-PRIVACY.md` — minimização de dado sensível na consulta.
- `OBSERVABILITY-PERFORMANCE.md` — custo de leitura e do payload de metadata ampliado.
- `COST-OBSERVABILITY.md` — tokens de NLU na trilha de auditoria.
- `INCIDENT-INVESTIGATION.md` — cenário de investigação de incidente ponta a ponta.
- `OPERATIONAL-STATE-ARCHITECTURE.md` — as três coleções que a observabilidade lê.
- `DECISIONS.md` §83 (D-199 em diante).
