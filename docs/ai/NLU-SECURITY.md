# NLU Security

> As ameaças que a camada de NLU precisa neutralizar por construção:
> prompt injection; tool injection; workflow injection; agent
> impersonation; unauthorized intent; malformed structured output;
> missing fields; unknown entity; hallucinated agent; hallucinated
> workflow; secret leakage; context leakage.

## Autorização nunca é concedida pelo NLU

Nenhuma mitigação depende de o NLU "se comportar bem" — cada uma é uma
barreira estrutural independente do conteúdo do output do provider:

1. O validador remove campos proibidos ANTES de qualquer outro código ver
 o dado (`isaNluValidator.js`).
2. `isaRouting.js` nunca lê o resultado do NLU — o domínio roteado é
 sempre determinado pelo texto original da mensagem.
3. `isaDecisionEngine.js`/Policy Layer/Permission Model não conhecem o
 NLU — toda execução real exige a mesma cadeia IDENTITY → NETWORK
 IDENTITY → POLICY → PERMISSION → AUDIT.
4. `confidenceMetadata` nunca é lido por nenhum código de decisão —
 impossível usar "confiança alta" para bypassar qualquer checagem.

Isso significa que mesmo um provider **totalmente comprometido** (que
sempre tenta injetar `tool`/`agentId`/`workflowId`/`permissions` em cada
resposta) nunca consegue fazer a ISA executar algo que a mensagem
original, roteada pelo Routing lexical, não autorizaria de qualquer forma — o pior caso é o NLU ser tratado como
indisponível/inválido e o fallback determinístico assumir.
