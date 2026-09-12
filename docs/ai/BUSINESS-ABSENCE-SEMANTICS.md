# BUSINESS-ABSENCE-SEMANTICS.md — Missão 035 (Workflow Preconditions + Business Absence Semantics)

## 1. O que é "ausência de negócio"

Distinta de uma falha técnica. "O lead existe, mas ainda não tem proposta" não é um erro
— é um fato de negócio verificável, tão válido quanto "o lead existe e tem proposta".
Antes desta missão, a ISA não tinha vocabulário para essa distinção no caminho WORKFLOW:
uma ausência de input virava, mecanicamente, uma falha técnica de execução
(`EntradaInvalidaError`/`DependenciaFalhou`), reportada ao usuário como "2 erro(s)".

## 2. Categorias de resultado (nunca colapsadas em "ERRO")

`isaWorkflowPreconditions.js::RESULTADO_PRECONDICAO`:

| Resultado | Significado |
|------------------------|--------------------------------------------------------------------------|
| `RESOLVED` | Input disponível (estático) ou derivado com sucesso (1 match). |
| `NOT_FOUND` | Leitura real confirmou zero resultados — ausência de negócio genuína. |
| `AMBIGUOUS` | Leitura real encontrou 2+ candidatos — ISA nunca escolhe sozinha. |
| `PRECONDITION_FAILED` | Input ausente e sem nenhum caminho plausível de derivação. |
| `NOT_APPLICABLE` | Workflow não declara nenhum `requiredInput` — nada a checar. |
| `UNAUTHORIZED` | A leitura de derivação foi negada pela autorização (nunca contornada). |
| `TECHNICAL_ERROR` | Falha técnica genuína na leitura de derivação (nunca mascarada como NOT_FOUND). |

## 3. Tradução para linguagem de negócio (nunca códigos técnicos)

Enunciado seção 13: "a ISA deve falar em termos de negócio, evitando... 'InputInicial
inválido', 'DependenciaFalhou', '2 erros'". `isaCore.js::MAPA_RESULTADO_PRECONDICAO_PARA_TIPO`
traduz cada resultado para o vocabulário JÁ EXISTENTE de `isaResponse.js::TIPOS_RESPOSTA`
— nenhum tipo novo inventado:

```
NOT_FOUND → TIPOS_RESPOSTA.NAO_ENCONTRADO
AMBIGUOUS → TIPOS_RESPOSTA.AMBIGUIDADE
UNAUTHORIZED → TIPOS_RESPOSTA.NEGADO
TECHNICAL_ERROR → TIPOS_RESPOSTA.ERRO
PRECONDITION_FAILED → TIPOS_RESPOSTA.PENDENCIA
```

Os códigos internos (`EntradaInvalidaError`, `DependenciaFalhou`, os próprios valores de
`RESULTADO_PRECONDICAO`) continuam existindo — só nunca vazam para o vocabulário de
resposta ao usuário/canal. Eles seguem visíveis na auditoria (`workflowCandidate`/
`preconditionStatus`/`preconditionReason`), para quem precisa depurar tecnicamente.

## 4. Sem cascata falsa

Regra (enunciado seção 11): "o usuário NÃO deve receber '2 erros' quando há uma condição
de negócio única bloqueando a sequência." Quando a pré-condição determina
`WORKFLOW_INELIGIBLE`, `isaWorkflowEngine.js::executarWorkflow` **nunca é chamado** — não
há "primeiro erro" nem "segundo erro" porque não há execução nenhuma para falhar. Um
único resultado (`resultadoPrecondicaoNegocio`), uma única resposta.

## 5. Integração com `isaResultModel.js` (nenhum estado novo inventado)

Regra (enunciado seção 10): "não inventar um novo estado sem necessidade". As quatro
camadas (transporte/execução/domínio/negócio) para o caso "workflow não iniciado por
pré-condição":

```
transportStatus = TRANSPORT_OK (nada falhou tecnicamente — nunca sequer tentamos)
executionStatus = NOT_EXECUTED (novo rótulo, distinto de NOT_ATTEMPTED — ver nota)
domainStatus = <BUSINESS_OUTCOME já existente: NOT_FOUND/AMBIGUOUS/DENIED/PENDING/FAILED>
businessOutcome = <o mesmo valor de domainStatus>
```

Nota sobre `executionStatus`: `NOT_ATTEMPTED` já existia (usado quando `resultadoWorkflow`
é `null` por um `WorkflowNaoEncontrado` — falha de infraestrutura). `NOT_EXECUTED` é o
único rótulo textual novo desta missão, e é puramente descritivo — necessário para não
reaproveitar `NOT_ATTEMPTED` (que soa como "não tentamos verificar", quando na verdade
tentamos e CONCLUÍMOS, com uma leitura real, que o workflow não devia rodar). Nenhum valor
de `BUSINESS_OUTCOME`/`TRANSPORT_STATUS`/`DOMAIN_STATUS` foi criado.

## 6. Dependência não satisfazível ≠ segunda falha técnica

Enunciado seção 11: para o caso proposta-inexistente→contrato-não-pode-ser-consultado,
registrar como "dependência não satisfazível", nunca como uma segunda falha técnica. Como
o workflow nunca inicia quando `WORKFLOW_INELIGIBLE`, o próprio `DependenciaFalhou` do
2º step **nunca chega a ser produzido** — não há uma "segunda falha" para mascarar, ela
simplesmente deixa de existir.

## 7. Atualização — Missão "035 — Correção Final" (BUSINESS MESSAGE, campo `mensagemNegocio`)

Antes desta correção, `motivo` (o código interno — `REQUIRED_INPUT_MISSING`,
`REQUIRED_ENTITY_NOT_FOUND`, `REQUIRED_ENTITY_AMBIGUOUS`, `REQUIRED_ENTITY_UNAUTHORIZED`)
chegava a vazar, sem tradução, até quem consumia a resposta (o piloto real reportou
literalmente "pendência: REQUIRED_INPUT_MISSING" ao usuário). `isaCore.js::
respostaPrecondicaoNegocio` agora inclui um campo aditivo `mensagemNegocio` — uma frase de
negócio construída SOMENTE a partir de dados já calculados nesta mesma solicitação: o
substantivo do requiredInput bloqueado (via a entidade de negócio conhecida, ou o nome do
próprio input), os demais `capability.entities` já declarados em `isaWorkflowExamples.js`
(o que fica consequentemente bloqueado), e a referência textual já resolvida/auditada em
`resolucoesEntidade` quando aplicável — nunca um ID ou fato de negócio inventado. `motivo`
continua presente, inalterado, para depuração técnica.

Exemplo real (`ICRM_CONTRATO_VIA_PROPOSTA`, lead GL003-LEAD-002 sem proposta): "O lead
GL003-LEAD-002 ainda não possui proposta. Portanto, não há contrato correspondente." —
gerada por um algoritmo genérico (não um template por `missionId`).
