# WORKFLOW-RESULT-SEMANTICS.md — Missão 026 (Response Integrity + Business Outcome Semantics)

PD-57. Como `isaWorkflowEngine.js` e `isaResponse.js` preservam, para um
workflow (Missão 021/022), o status geral, o resultado por step, a falha
parcial, o erro e o resultado de domínio — enunciado seção 4.

## 1. Descoberta importante: a FIAÇÃO entre steps já era honesta

Antes de qualquer mudança, o discovery confirmou que `isaWorkflowExamples.js`
já validava, em CADA `buildInput`/`selecionarItens` de fan-out, tanto o
sucesso de TRANSPORTE (`resultadoAnterior.ok !== true`) quanto o de
DOMÍNIO (`resultadoAnterior.dados.ok !== true`) antes de deixar um step
dependente avançar. Ou seja: **um step nunca recebe dado de um
predecessor cujo domínio falhou** — essa parte já era correta e não foi
alterada.

O que faltava era o STEP relatar seu PRÓPRIO desfecho de negócio, e o
WORKFLOW agregar isso corretamente.

## 2. `status` de um step continua sendo EXECUÇÃO pura — deliberadamente

`status` (`COMPLETED`/`FAILED`/`PARTIAL`/`CANCELLED`,
`isaWorkflowModel.js::ESTADOS`) responde "o step rodou até o fim (ou foi
bloqueado antes de rodar)?" — nunca "o resultado foi bom para o
negócio?". Isso já era INTENCIONAL e testado explicitamente ANTES desta
missão: `isaWorkflowExamples.e2e.test.js` tem um caso — "consultarProposta
nega dominio (ok:false) mas step continua COMPLETED" — com o comentário
`// sucesso de TRANSPORTE`. A Missão 026 preserva esse contrato
byte-a-byte (nenhum teste de `status` foi alterado) e adiciona um campo
NOVO, SEPARADO, ao lado dele.

## 3. `businessOutcome` — o campo novo, por step e por workflow

Em cada registro de step (`executarInstanciaStep`, `executarStepFanOut`,
os caminhos de `DependenciaFalhou`/`EntradaInvalidaError`/`CANCELLED`) e
no envelope do workflow como um todo (`executarWorkflow`), um campo
`businessOutcome` (`isaResultModel.js::BUSINESS_OUTCOME`) é adicionado —
puramente aditivo, nenhum campo existente muda de nome/tipo/valor:

| Situação do step | `status` | `businessOutcome` |
|---|---|---|
| Rodou e domínio teve sucesso | `COMPLETED` | `SUCCESS` |
| Rodou mas domínio NAO_ENCONTRADO/ACESSO_NEGADO/etc. | `COMPLETED` | `NOT_FOUND`/`DENIED`/`AMBIGUOUS`/`FAILED` (conforme o `estado`) |
| Nunca rodou (dependência falhou, input inválido, timeout, erro técnico) | `FAILED` | `FAILED` |
| Cancelado (cancelamento cooperativo) | `CANCELLED` | `PENDING` (trabalho ainda não feito, nunca uma falha de negócio) |
| Fan-out (pai) | agregação de execução dos filhos | `agregarBusinessOutcome` sobre o `businessOutcome` de CADA filho (nunca classificado a partir do `result` sintético `{ok, filhos}` do pai, que não carrega `dados` de domínio nenhum) |
| Workflow como um todo | `calcularStatusWorkflow` (inalterado) | `calcularBusinessOutcomeWorkflow` = `agregarBusinessOutcome` sobre o `businessOutcome` de todos os steps de TOPO |

## 4. `isaResponse.js::consolidarRespostaDeWorkflow` — a correção de PD-57 no nível de resposta

Antes: `isaCore.js::consolidarRespostaDecisao`, ramo `WORKFLOW`, sempre
devolvia `confirmados: Object.freeze([])`, e o `tipo` era derivado
SOMENTE de `resultadoWorkflow.status` (COMPLETED→CONFIRMADO,
PARTIAL→PARCIAL, FAILED/CANCELLED→ERRO) — mesmo quando um step, dentro de
um workflow `COMPLETED` (execução), teve uma falha de DOMÍNIO.

Agora: cada FOLHA do workflow (um step comum, ou cada filho de um step de
fan-out — o resultado sintético `{ok, filhos}` do pai nunca é
classificado diretamente) é classificada pela MESMA regra de negócio do
caminho DIRECT_TOOL (`classificarNegocio`) e agregada nos MESMOS
baldes/`tipo` de `isaResponse.js` (`confirmados`/`naoEncontrados`/
`negados`/`erros`/`pendencias`/`ambiguidades`) via a função
`derivarTipo` COMPARTILHADA entre os dois caminhos — nunca duas
implementações divergentes da mesma regra de prioridade. Um step
`CANCELLED` vira `pendencias` (trabalho não feito, não uma falha); um
step `FAILED` por erro de EXECUÇÃO (sem `result`) vira `erros`.

## 5. Exemplo concreto (testado em `isaResponseIntegrity.e2e.test.js`, cenário 5)

Workflow `ICRM_CONTRATO_VIA_PROPOSTA`: `consultarProposta` encontra a
proposta (domínio SUCCESS) mas o `contratoId` associado aponta para um
contrato que não existe — `consultarContrato` roda (transporte OK) e
recebe `NAO_ENCONTRADO` do ICON.

- `resultadoWorkflow.status` = `'COMPLETED'` (os dois steps rodaram até o
 fim — nenhum foi bloqueado; conceito de EXECUÇÃO, inalterado).
- `resultadoWorkflow.businessOutcome` = `'PARTIAL'` (um sucesso, um
 not-found).
- `resposta.tipo` = `TIPOS_RESPOSTA.PARCIAL`; `resposta.confirmados`
 tem 1 item (a proposta); `resposta.naoEncontrados` tem 1 item (o
 contrato) — nunca `CONFIRMADO` para os dois, como ocorria antes de
 PD-57 ser corrigido.

## 6. Testes

`isaWorkflowEngine.test.js` (26, inalterados — `status` nunca mudou),
`isaWorkflowExamples.e2e.test.js` (12, inalterados), `isaCoreDecisionEngine.e2e.test.js`
(15, inalterados — os workflows "caminho feliz" continuam `CONFIRMADO`,
agora por um cálculo correto de negócio, não só por transporte),
`isaResponseIntegrity.e2e.test.js` cenários 5 e 6 (workflow PARTIAL/FAILED,
novos nesta missão), `isaConversationalApi.e2e.test.js` (novo describe
"resultado tecnico do turno 1 nunca vira resultado de negocio falso no
turno 2", ver `CONVERSATIONAL-RESULTS.md`).
