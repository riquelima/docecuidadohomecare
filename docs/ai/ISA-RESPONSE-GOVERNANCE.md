# ISA-RESPONSE-GOVERNANCE.md — Missão 026 (Response Integrity + Business Outcome Semantics)

Governança do pipeline de RESPOSTA da ISA após PD-56/PD-57: quem decide
o quê, em qual camada, e como a auditoria registra as quatro camadas do
enunciado seção 2.

## 1. Responsabilidade por camada (nenhuma sobreposição)

| Camada | Módulo responsável | Nunca decide |
|---|---|---|
| TRANSPORTE | `agent-os-core/salutisAgentAdapter.js` | resultado de negócio |
| EXECUÇÃO | `isaOrchestration.js` (`invocarAgentes`), `isaWorkflowEngine.js` (`status` do step) | resultado de negócio |
| DOMÍNIO | ICRM/ICON/IPAD/IESC/IOPS (cada agente de domínio, `{ok, estado}`) | como o canal apresenta o resultado |
| CLASSIFICAÇÃO DE NEGÓCIO | `isaResultModel.js` (`classificarNegocio`/`agregarBusinessOutcome`) — ÚNICA fonte | lógica de domínio (nunca reimplementa regra de negócio, só lê o `estado` que o agente já produziu) |
| CONSOLIDAÇÃO DE RESPOSTA | `isaResponse.js` (`consolidarResposta`/`consolidarRespostaDeWorkflow`) | classificação (delega a `isaResultModel.js`) |
| TRADUÇÃO DE CANAL | `channelResponse.js` | classificação (só mapeia `tipo`→`status` e monta o texto) |
| AUDITORIA | `isaAudit.js`/`isaWorkflowAudit.js` | resposta ao usuário (audita, nunca decide o que o usuário vê) |

Esta separação é o que permite `channelResponse.js` continuar "burro" —
ele nunca precisou aprender a classificar nada; herda a classificação
correta de `isaResponse.js`, que por sua vez delega inteiramente a
`isaResultModel.js`.

## 2. `isaResultModel.js` é PURO — regra de composição

Nenhuma função em `isaResultModel.js` faz I/O, lança exceção esperada,
ou depende de estado mutável — todas são funções puras de
entrada→saída sobre um `resultado` já produzido. Isso é deliberado: a
mesma lógica de classificação é usada em TRÊS pontos (`isaResponse.js`
para DIRECT_TOOL, `isaResponse.js::consolidarRespostaDeWorkflow` para
WORKFLOW, `isaWorkflowEngine.js` para o `businessOutcome` por step) sem
duplicação — qualquer correção futura na regra de negócio muda os três
pontos de uma vez, nunca diverge.

## 3. Auditoria (enunciado seção 6) — cinco campos novos, aditivos

`isaAudit.js::registrarAuditoria` ganhou `transportStatus`/
`executionStatus`/`domainStatus`/`businessOutcome`/`workflowId` — todos
`null` por padrão (nenhum chamador anterior a esta missão passa qualquer
um deles). `isaCore.js::resumoCamadasParaAuditoria` (helper novo, privado)
resume as três camadas + o desfecho final por REQUISIÇÃO (não por item —
o detalhe por item já vive em `resposta.confirmados`/`naoEncontrados`/
`negados`/.../`resultadoWorkflow.steps[].businessOutcome`, a auditoria é
um resumo de trilha, não uma cópia do resultado):

- `businessOutcome` é sempre calculado, via `MAPA_TIPO_PARA_BUSINESS_OUTCOME`
 (equivalência pura entre o vocabulário de RESPOSTA/CANAL — `TIPOS_RESPOSTA`
 — e o de AUDITORIA — `BUSINESS_OUTCOME` — nenhum estado novo, dois nomes
 para a mesma classificação final).
- `transportStatus`/`executionStatus`/`domainStatus` são `null` quando
 aquela camada nunca foi alcançada nesta solicitação (ex.:
 NEEDS_CLARIFICATION nunca tem transporte/execução).
- `workflowId` é o id do workflow executado quando `decisao === 'WORKFLOW'`,
 `null` no caminho DIRECT_TOOL.
- Nenhum dado de negócio bruto é registrado — só os rótulos de estado,
 mesma filosofia de todo o resto de `isaAudit.js` desde a Missão 011.

## 4. Não invenção de semântica nova (enunciado, MODO)

Toda decisão de design desta missão foi checada contra a pergunta "isso
já existe no código real?": `STATUS_INVOCACAO` (Missão 020) não foi
redefinido; `ESTADOS_ICRM`/`ESTADOS_ICON`/`ESTADOS_IPAD` (Missões 015-019)
não ganharam nenhum valor novo — `isaResultModel.js` só os LÊ e agrupa;
`ESTADOS`/`ESTADOS_TERMINAIS_STEP` de `isaWorkflowModel.js` (Missão 021)
não foram alterados — `businessOutcome` é um campo NOVO ao lado, nunca
uma redefinição de `status`.

## 5. Autonomia (enunciado seção 10) — permanece LOW/READ-ONLY

Nenhuma mudança desta missão altera QUEM pode fazer O QUÊ. Toda a
correção é na camada de LEITURA/CLASSIFICAÇÃO do resultado de operações
que já eram, e continuam sendo, exclusivamente de CONSULTA. Nenhuma
tool nova, nenhum agente novo, nenhuma ação de escrita/pagamento/
assinatura/envio/exclusão foi criada ou habilitada. `BPS-005` intocado.
