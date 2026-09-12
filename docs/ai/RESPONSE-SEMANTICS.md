# Response Semantics

Referência de topo para o princípio **transporte não é resultado de
negócio**, e para PD-56/PD-57, os dois modos de falha que ele evita.

## 1. O problema que o princípio evita

Sem essa separação, a fundação ISA confundiria três coisas distintas sob
um único sinal — o sucesso de TRANSPORTE:

- Classificar um item como `confirmados` apenas por `resultado.status === STATUS_INVOCACAO.OK && resultado.ok && resultado.dados !== undefined`, sem inspecionar `resultado.dados.ok`/`resultado.dados.estado` — o resultado de NEGÓCIO que ICRM/ICON/IPAD emitem. Uma consulta com transporte OK mas `ACESSO_NEGADO`/`NAO_ENCONTRADO`/`CRITERIO_AUSENTE` no domínio cairia em `confirmados` (PD-56).
- O ramo `WORKFLOW` de `isaCore.js::consolidarRespostaDecisao` devolver
 `confirmados: Object.freeze([])` **mesmo para um workflow 100%
 bem-sucedido** — o canal nunca saberia o que o workflow de fato
 produziu (PD-57).
- `channelResponse.js` não ler `resultadoWorkflow` — herdaria
 literalmente o `confirmados` vazio de PD-57.

## 2. O princípio

> HTTP 200 ≠ consulta encontrada. Tool executada ≠ operação concluída.
> Workflow finalizado ≠ resultado positivo.

Nenhuma resposta ao usuário final pode afirmar sucesso de negócio apenas
porque a requisição HTTP, o agente ou a tool terminaram sem erro técnico.
No nível HTTP isso já vale por arquitetura: `apiChannelAdapter.js`
devolve `httpStatus: 200` para QUALQUER `resultadoIsa` processado
(comentário no próprio arquivo: "Erro de NEGÓCIO/policy... não é erro de
TRANSPORTE — a chamada HTTP em si foi bem sucedida"). O **corpo** da
resposta (o JSON — `status`/`response.mensagem`/`actions`) precisa
refletir essa mesma honestidade, que é o que PD-56/PD-57 quebrariam.

## 3. As quatro camadas (ver `BUSINESS-OUTCOME-MODEL.md` para o modelo completo)

| Camada | Pergunta | Fonte |
|---|---|---|
| TRANSPORTE | A chamada técnica terminou sem erro de infraestrutura? | `executarAcaoDeAgente` — `resultado.ok`/`resultado.erro.nome` |
| EXECUÇÃO | O roteamento/decisão chegou a TENTAR chamar uma tool? | `isaOrchestration.js::STATUS_INVOCACAO` |
| DOMÍNIO | A lógica de NEGÓCIO da própria tool teve sucesso? | `{ok, estado}` de ICRM/ICON/IPAD |
| NEGÓCIO | Classificação única de mais alto nível para o usuário final | `isaResultModel.js::classificarNegocio` (combina as três acima) |

## 4. Onde o princípio é aplicado

- `isaResultModel.js` — única fonte de classificação (ver
 `BUSINESS-OUTCOME-MODEL.md`).
- `isaResponse.js::consolidarResposta` — usa `classificarNegocio` antes
 de decidir o balde de um resultado; dois baldes/tipos novos, aditivos
 (`naoEncontrados`/`NAO_ENCONTRADO`, `negados`/`NEGADO`).
- `isaResponse.js::consolidarRespostaDeWorkflow` — mesma regra de
 negócio aplicada a cada folha (step ou filho de fan-out) de um
 workflow (ver `WORKFLOW-RESULT-SEMANTICS.md`).
- `isaCore.js::consolidarRespostaDecisao` — o ramo `WORKFLOW` usa
 `consolidarRespostaDeWorkflow`, nunca um `confirmados: []` fixo.
- `channelResponse.js` — mapeamento dos dois `tipo`/`status`
 adicionais e dois campos de nível superior (`naoEncontrados`/
 `negados`) — ver `CHANNEL-RESPONSE-INTEGRITY.md`.
- `isaAudit.js` — cinco campos opcionais
 (`transportStatus`/`executionStatus`/`domainStatus`/`businessOutcome`/
 `workflowId`).

## 5. Retrocompatibilidade

Nenhum campo/balde/tipo é renomeado ou removido por esse modelo.
`confirmados`/`erros`/`pendencias`/`ambiguidades`/`aprovacoesNecessarias`
mantêm a MESMA forma e o MESMO significado; a diferença é que um item de
domínio NEGADO/NAO_ENCONTRADO vai para o balde correspondente em vez de
`confirmados`. Em `channelResponse.js`,
`actions`/`approvals`/`errors`/`response.mensagem` mantêm a mesma forma;
`STATUS_SAIDA` tem dois valores a mais
(`acesso_negado`/`nao_encontrado`), e nenhum valor existente muda de
string. Ver `CONVERSATIONAL-RESULTS.md`.

## 6. Ver também

`BUSINESS-OUTCOME-MODEL.md`, `WORKFLOW-RESULT-SEMANTICS.md`,
`CHANNEL-RESPONSE-INTEGRITY.md`, `ISA-RESPONSE-GOVERNANCE.md`,
`CONVERSATIONAL-RESULTS.md`, `IWA-RESPONSE-INTEGRATION.md`.
