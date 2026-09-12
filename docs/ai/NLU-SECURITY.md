# NLU-SECURITY.md — Missão 023 (ISA NLU Foundation)

> Enunciado secão 10 (SECURITY): "testar: prompt injection; tool
> injection; workflow injection; agent impersonation; unauthorized
> intent; malformed structured output; missing fields; unknown entity;
> hallucinated agent; hallucinated workflow; secret leakage; context
> leakage."

Matriz completa: cada ameaça, a mitigação arquitetural que a neutraliza
por construção, e o teste automatizado que a comprova.

| Ameaça | Mitigação | Teste |
|---|---|---|
| Prompt injection | Delimitador imprevisível por chamada; seção do usuário sempre `NAO_CONFIAVEL` e por último; nunca promovida a seção de sistema | `isaNluPromptBoundary.test.js` ("SEGURANCA — instruction hierarchy / prompt injection") |
| Tool injection | `tool`/`toolId` na denylist — removidos do StructuredRequest antes de qualquer código a jusante | `isaNluValidator.test.js`, `isaNluAdapter.test.js`, `isaCoreNlu.e2e.test.js` ("tool/agentId/workflowId injetados... pipeline usa só os campos legítimos") |
| Workflow injection | `workflowId` na denylist; `workflowHint` (mesmo quando presente) nunca é dereferenciado contra `isaWorkflowRegistry.js` por nenhum código desta missão | `isaCoreNlu.e2e.test.js` ("workflowHint alucinado/hostil nunca é dereferenciado — hallucinated workflow") |
| Agent impersonation | `agentId` na denylist; o AGENTE realmente invocado é sempre decidido por `isaRouting.js`/`isaOrchestration.js` a partir do texto da mensagem, nunca do output do NLU | `isaCoreNlu.e2e.test.js` ("agent impersonation: NLU tentando apontar para um agentId de outro domínio não muda o agente realmente invocado") |
| Unauthorized intent | `intent` só é aceito se pertencer a `isaIntent.js::INTENCOES` (catálogo fechado); mesmo um intent válido mas de alto risco (ex.: `PAGAR`) permanece subordinado a Routing/Policy/Permission — nenhuma execução de escrita existe para nenhum agente nesta missão | `isaNluValidator.test.js` ("rejeita intent que não existe no catálogo"); `isaCoreNlu.e2e.test.js` (Exemplo 4, "Quero pagar o fornecedor X.") |
| Malformed structured output | `validarStructuredRequest` nunca lança para dado malformado — sempre `{valido:false}` → `ESTADOS_NLU.INVALIDO` → fallback lexical | `isaNluValidator.test.js`, `isaNluAdapter.test.js` ("output completamente malformado") |
| Missing fields | `intent` ausente → inválido → fallback; qualquer outro campo ausente usa default seguro (nunca lança, nunca bloqueia o pipeline) | `isaNluValidator.test.js` ("rejeita intent ausente"); `isaCoreNlu.e2e.test.js` ("campo faltando... fallback lexico assume") |
| Unknown entity/operation | Rastreadas separadamente em `entidadesDesconhecidas`/`operacoesDesconhecidas` — nunca descartadas em silêncio, nunca promovidas ao array confiável | `isaNluValidator.test.js` ("entidade/operação desconhecida — nunca é descartada em silêncio nem promovida a confiável") |
| Hallucinated agent | Ver "Agent impersonation" acima — mesma mitigação | `isaCoreNlu.e2e.test.js` |
| Hallucinated workflow | Ver "Workflow injection" acima — mesma mitigação | `isaCoreNlu.e2e.test.js` |
| Secret leakage | `isaNluPromptBoundary.js::PADROES_SEGREDO` bloqueia a montagem INTEIRA do prompt se qualquer padrão de segredo conhecido aparecer em qualquer seção | `isaNluPromptBoundary.test.js` ("SEGURANCA — vazamento de segredo") |
| Context leakage | Contexto passado ao NLU (`isaCore.js`, ETAPA 3.5) é estritamente `{identidade, canal}` — nunca o payload bruto do ingress, nunca dado de outro domínio não relacionado à solicitação atual | `isaCoreNlu.e2e.test.js` ("Identity propagation") |

## Autorização nunca é concedida pelo NLU (enunciado secão 9/12)

Nenhuma das mitigações acima depende de o NLU "se comportar bem" — cada
uma é uma barreira estrutural independente do conteúdo do output do
provider:

1. O validador remove campos proibidos ANTES de qualquer outro código ver
 o dado (`isaNluValidator.js`).
2. `isaRouting.js` nunca lê o resultado do NLU — o domínio roteado é
 sempre determinado pelo texto original da mensagem.
3. `isaDecisionEngine.js`/Policy Layer/Permission Model permanecem
 **inalterados** — toda execução real continua exigindo a mesma cadeia
 IDENTITY → NETWORK IDENTITY → POLICY → PERMISSION → AUDIT de sempre.
4. `confidenceMetadata` nunca é lido por nenhum código de decisão —
 impossível usar "confiança alta" para bypassar qualquer checagem.

Isso significa que mesmo um provider **totalmente comprometido** (que
sempre tenta injetar `tool`/`agentId`/`workflowId`/`permissions` em cada
resposta) nunca consegue fazer a ISA executar algo que a mensagem
original, roteada pelo Routing lexical já existente, não autorizaria de
qualquer forma — o pior caso é o NLU ser tratado como
indisponível/inválido e o fallback determinístico assumir.
