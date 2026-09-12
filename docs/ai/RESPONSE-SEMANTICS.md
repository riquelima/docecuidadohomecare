# RESPONSE-SEMANTICS.md — Missão 026 (Response Integrity + Business Outcome Semantics)

PD-56/PD-57. Este documento é a referência de topo para o **princípio**
que rege toda a Missão 026: **transporte não é resultado de negócio**.

## 1. O problema (discovery, confirmado por leitura direta do código real)

Até esta missão, a fundação ISA confundia três coisas distintas sob um
único sinal — o sucesso de TRANSPORTE:

- `isaResponse.js::consolidarResposta` classificava um item como
 `confirmados` sempre que `resultado.status === STATUS_INVOCACAO.OK &&
 resultado.ok && resultado.dados !== undefined` — **nunca** inspecionava
 `resultado.dados.ok`/`resultado.dados.estado`, o resultado de NEGÓCIO
 que ICRM/ICON/IPAD já emitem desde as Missões 015-019. Uma consulta com
 transporte OK mas `ACESSO_NEGADO`/`NAO_ENCONTRADO`/`CRITERIO_AUSENTE` no
 domínio caía em `confirmados` (PD-56). Prova documentada, ANTES desta
 missão, em `iconIsa.e2e.test.js`/`icrmIsa.e2e.test.js` (comentário:
 "isaResponse.js não entende semântica de domínio").
- `isaCore.js::consolidarRespostaDecisao`, ramo `WORKFLOW`, sempre
 devolvia `confirmados: Object.freeze([])`, **mesmo para um workflow
 100% bem-sucedido** — o canal nunca soube o que um workflow de fato
 produziu (PD-57).
- `channelResponse.js` nunca lia `resultadoWorkflow` — herdava
 literalmente o `confirmados` vazio de PD-57.

## 2. O princípio

> HTTP 200 ≠ consulta encontrada. Tool executada ≠ operação concluída.
> Workflow finalizado ≠ resultado positivo.

Nenhuma resposta ao usuário final pode afirmar sucesso de negócio apenas
porque a requisição HTTP, o agente ou a tool terminaram sem erro técnico.
Isto **já era verdade arquiteturalmente no nível HTTP** — confirmado por
leitura de `apiChannelAdapter.js`: `httpStatus: 200` é devolvido para
QUALQUER `resultadoIsa` processado (comentário no próprio arquivo: "Erro
de NEGÓCIO/policy... não é erro de TRANSPORTE — a chamada HTTP em si foi
bem sucedida"). O que faltava era o **corpo** da resposta (o JSON —
`status`/`response.mensagem`/`actions`) refletir essa mesma honestidade,
o que PD-56/PD-57 quebravam.

## 3. As quatro camadas (ver `BUSINESS-OUTCOME-MODEL.md` para o modelo completo)

| Camada | Pergunta | Fonte (já existente, nenhum estado novo) |
|---|---|---|
| TRANSPORTE | A chamada técnica terminou sem erro de infraestrutura? | `executarAcaoDeAgente` — `resultado.ok`/`resultado.erro.nome` |
| EXECUÇÃO | O roteamento/decisão chegou a TENTAR chamar uma tool? | `isaOrchestration.js::STATUS_INVOCACAO` (Missão 020) |
| DOMÍNIO | A lógica de NEGÓCIO da própria tool teve sucesso? | `{ok, estado}` de ICRM/ICON/IPAD (Missões 015-019) |
| NEGÓCIO | Classificação única de mais alto nível para o usuário final | `isaResultModel.js::classificarNegocio` (Missão 026, combina as três acima) |

## 4. Onde isso foi corrigido

- `isaResultModel.js` (NOVO) — única fonte de classificação (ver
 `BUSINESS-OUTCOME-MODEL.md`).
- `isaResponse.js::consolidarResposta` — usa `classificarNegocio` antes
 de decidir o balde de um resultado; dois baldes/tipos novos, aditivos
 (`naoEncontrados`/`NAO_ENCONTRADO`, `negados`/`NEGADO`).
- `isaResponse.js::consolidarRespostaDeWorkflow` (NOVO) — mesma regra de
 negócio aplicada a cada folha (step ou filho de fan-out) de um
 workflow (ver `WORKFLOW-RESULT-SEMANTICS.md`).
- `isaCore.js::consolidarRespostaDecisao` — ramo `WORKFLOW` agora usa
 `consolidarRespostaDeWorkflow` em vez de `confirmados: []` fixo.
- `channelResponse.js` — mapeamento aditivo dos dois `tipo`/`status`
 novos; dois campos de nível superior aditivos (`naoEncontrados`/
 `negados`) — ver `CHANNEL-RESPONSE-INTEGRITY.md`.
- `isaAudit.js` — cinco campos opcionais/aditivos novos
 (`transportStatus`/`executionStatus`/`domainStatus`/`businessOutcome`/
 `workflowId`).

## 5. O que NÃO mudou (retrocompatibilidade, enunciado seção 5)

Nenhum campo/balde/tipo existente foi renomeado ou removido.
`confirmados`/`erros`/`pendencias`/`ambiguidades`/`aprovacoesNecessarias`
continuam com a MESMA forma e o MESMO significado para os itens que já
pertenciam a eles antes — a única mudança é que um item de dominio
NEGADO/NAO_ENCONTRADO, que antes caía incorretamente em `confirmados`,
agora vai para o balde novo correspondente. `channelResponse.js`'s
`actions`/`approvals`/`errors`/`response.mensagem` continuam com a mesma
forma; `STATUS_SAIDA` ganhou dois valores novos
(`acesso_negado`/`nao_encontrado`), nenhum valor existente mudou de
string. Toda a suíte de regressão pré-existente (1029 testes) passa sem
alteração de comportamento, exceto os testes que **provavam
incorretamente** o bug PD-56 (atualizados como consequência DIRETA e
pretendida da correção — ver `CONVERSATIONAL-RESULTS.md`).

## 6. Ver também

`BUSINESS-OUTCOME-MODEL.md`, `WORKFLOW-RESULT-SEMANTICS.md`,
`CHANNEL-RESPONSE-INTEGRITY.md`, `ISA-RESPONSE-GOVERNANCE.md`,
`CONVERSATIONAL-RESULTS.md`, `IWA-RESPONSE-INTEGRATION.md`.
