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
