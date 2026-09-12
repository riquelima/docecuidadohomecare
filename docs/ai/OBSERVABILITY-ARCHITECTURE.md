# OBSERVABILITY ARCHITECTURE — Missão 031

## 1. Objetivo

Resolver RT-003 (Red Team, Missão 028A): "Observabilidade fragmentada, sem API de consulta
agregada". Antes desta missão, um incidente ("a ISA respondeu errado para o correlationId X") só
podia ser investigado abrindo, manualmente e em ordem incerta, três coleções PocketBase distintas
(`agent_audit`, `workflow_execution`, `workflow_steps`, Missão 030) sem nenhuma função que
reconstruísse a jornada completa de uma requisição. Esta missão constrói essa API de consulta —
**sem** criar nova coleção, sem alterar nenhum workflow de negócio, sem aumentar autonomia e sem
tocar em dado de negócio.

Princípio que governa toda a missão (citado verbatim do enunciado, repetido aqui porque é o teste
de aceitação de qualquer código novo): **"Observabilidade não executa negócio. Observabilidade
observa. Nunca deve: autorizar; alterar; executar tool; alterar workflow; alterar autonomia."**
`traceQuery.js` (ver `TRACE-QUERY.md`) é 100% leitura — nenhuma de suas funções tem efeito colateral
em qualquer coleção.

## 2. O que já existia (Missão 030) vs o que faltava (RT-003)

| | Missão 030 (Operational State Foundation) | Missão 031 (Observability Foundation) |
|---|---|---|
| Escreve trilha de execução | Sim — `agent_audit`, `workflow_execution`, `workflow_steps` | Inalterado — nenhuma coleção nova |
| Cada evento sabe seu próprio `correlationId` | Sim, individualmente | — |
| Um `correlationId` de CANAL e o `correlationId` usado pela ISA/workflow são o MESMO valor | **Não confirmado — na prática, não** (ver §3) | **Sim, corrigido nesta missão** |
| Existe função que reconstrói a jornada completa de um `correlationId` | Não | Sim — `traceQuery.js::obterTraceCompleto` |
| Existe ordenação causal (não só por timestamp) | Não | Sim — `STAGE_RANK` (ver `DISTRIBUTED-TRACE-MODEL.md`) |
| Existe detecção de paralelismo entre steps | Não | Sim, best-effort (ver `DISTRIBUTED-TRACE-MODEL.md`) |
| Existe custo (tokens de NLU) na trilha | Parcial (latência sim, tokens não) | Sim — `nluTokensEntrada`/`nluTokensSaida` (ver `COST-OBSERVABILITY.md`) |
| Existe minimização de dado sensível na CONSULTA (defesa em profundidade) | Só na escrita | Sim — `minimizar()` (ver `OBSERVABILITY-PRIVACY.md`) |

## 3. Descoberta crítica desta missão: o `correlationId` do canal era descartado

A investigação do enunciado §2 (DISCOVERY) partiu da pergunta "o `correlationId` gerado no canal é
o mesmo usado pela ISA e pelo workflow?". A resposta, confirmada empiricamente por teste E2E (não
por leitura de código isolada), foi **não, até esta missão**:

- `channelContract.js::normalizarEntradaCanal` gera `bruto.correlationId || isa:channel:<uuid>` e
 `channelContract.js::paraIsaIngress` o encaminha corretamente até a entrada de
 `isaCore.processarSolicitacao`.
- Mas `isaCore.js` ETAPA 0 chamava `autorizarExecucaoIsa()` **sem argumento nenhum**, e
 `isaFoundation.js::autorizarExecucaoIsa` chamava `policyLayer.js::autorizarExecucaoAutomatica`,
 que **sempre** gerava um `corr:ISA:<uuid novo>` — descartando silenciosamente o valor recebido do
 canal. Isso violava diretamente o enunciado §3: "Não permitir que uma etapa substitua
 silenciosamente o correlationId recebido."
- Resultado prático: o evento `RECEBIDO` (canal) e o evento `ISA`/o `workflow_execution` da mesma
 requisição tinham `correlationId` **diferentes** — tornando `obterTraceCompleto` incapaz de juntar
 as duas metades da mesma jornada.

Correção (aditiva, retrocompatível — ver `TRACE-PROPAGATION.md` para o detalhamento completo):
`policyLayer.js::autorizarExecucaoAutomatica` e `isaFoundation.js::autorizarExecucaoIsa` passaram a
aceitar um `correlationId` **opcional**; quando ausente, comportamento idêntico ao anterior (gera um
novo). `isaCore.js` ETAPA 0 agora passa `payloadBruto.correlationId`. Um segundo ponto do mesmo bug
foi corrigido em paralelo: a chamada a `executarWorkflow(...)` em `isaCore.js` não propagava
`opts.correlationId` — também corrigido.

Este achado foi CONFIRMADO (não INFERIDO) via um teste E2E que falhava com `trace.estado ===
'PARCIAL'` antes da correção e passou a `'COMPLETO'` depois — ver `traceQueryE2E.test.js`.

## 4. Os quatro níveis de `correlationId` (por design, não todos unificados)

| Nível | Quem gera | Escopo | Esta missão alterou? |
|---|---|---|---|
| Canal | `channelContract.js` / `apiChannelAdapter.js` | 1 requisição de canal | Não — já correto |
| ISA / Workflow | `isaFoundation.js` → `policyLayer.js` | Agora **herda** o do canal quando fornecido | **Sim — bug corrigido** |
| Cada sub-invocação de agente de domínio (`agentFoundationFactory.js`/`salutisAgentAdapter.js`) | `policyLayer.js::autorizarExecucaoAutomatica` (sem `correlationId` passado) | 1 chamada `permitido→executar` | Não — design intencional desde Missões 011/020/021, preservado |
| Cada STEP de workflow (`executarAcaoDeAgente`) | Gerado fresco por chamada | 1 step | Não — design intencional, preservado |

Os níveis 3 e 4 são **deliberadamente** independentes — cada sub-chamada e cada step tem seu próprio
`correlationId` de baixo nível (útil para correlacionar logs internos daquele agente específico).
`traceQuery.js` não tenta unificá-los; ele reconstrói a árvore usando `workflow_id` como a chave que
conecta o nível 2 (ISA/workflow) aos steps — nunca assumindo que o `correlationId` de um step seja
igual ao da requisição pai. Ver `DISTRIBUTED-TRACE-MODEL.md` §2.

## 5. Diagrama de dependências (texto)

```
CHANNEL (correlationId gerado ou recebido)
 -> isaCore.processarSolicitacao(payloadBruto.correlationId)
 -> autorizarExecucaoIsa({ correlationId }) [Missão 031: propaga em vez de descartar]
 -> NLU / roteamento / decisão
 -> DIRECT_TOOL: agentFoundationFactory (correlationId PRÓPRIO por sub-chamada, inalterado)
 -> WORKFLOW: executarWorkflow(missionId, input, { correlationId }) [Missão 031: propagado]
 -> workflow_execution (mesmo correlationId da ISA)
 -> cada STEP (correlationId PRÓPRIO por step, inalterado)
 -> agent_audit (RECEBIDO / ISA / WORKFLOW_SUMMARY / PROCESSADO_ISA / erro / handoff)
 => traceQuery.js::obterTraceCompleto(pb, correlationId) reconstrói tudo isso
```

## 6. Compatibilidade preservada (enunciado §17)

Nenhuma mudança nesta missão em ISA/IWA/ICRM/IPAD/ICON/IESC/IOPS como agentes de negócio, no
Workflow Engine (`isaWorkflowEngine.js` não foi tocado), no Decision Engine, na NLU, no
Operational State (Missão 030, apenas lido), em Policy/Permission/Identity além do parâmetro
aditivo `correlationId`. Nenhum agente teve `autonomiaAtual`/`autonomiaMaxima` alterado — todos
permanecem LOW/LOW. Nenhuma coleção PocketBase nova.

## 7. Ver também

- `DISTRIBUTED-TRACE-MODEL.md` — o modelo de jornada (estágios, `STAGE_RANK`, paralelismo).
- `TRACE-PROPAGATION.md` — detalhamento do bug de propagação e da correção.
- `TRACE-QUERY.md` — API de consulta (`traceQuery.js`), assinaturas e semântica de falha.
- `OBSERVABILITY-SECURITY.md` — autorização de consulta (reuso de `listRule`/`viewRule`).
- `OBSERVABILITY-PRIVACY.md` — minimização de dado sensível na consulta.
- `OBSERVABILITY-PERFORMANCE.md` — custo medido de leitura e do payload de metadata ampliado.
- `COST-OBSERVABILITY.md` — tokens de NLU na trilha de auditoria.
- `INCIDENT-INVESTIGATION.md` — cenário de investigação de incidente ponta a ponta.
- `OPERATIONAL-STATE-ARCHITECTURE.md` — as três coleções lidas por esta missão (nenhuma nova).
- `DECISIONS.md` §83 (D-199 em diante) e `MAPA.md` entrada 236.
