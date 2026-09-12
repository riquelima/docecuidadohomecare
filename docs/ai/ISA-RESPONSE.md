# ISA-RESPONSE.md — Response Consolidation (Missão 011)

> **NOVO.** Código: `apps/agent-runtime/src/isa/isaResponse.js`. Testes cobertos em
> e `test/isaCore.e2e.test.js`. Implementa o
> enunciado seção 9.

## 1. Princípio: nunca afirmar execução sem evidência

Um item só entra no balde `confirmados` se `ok === true` **e** a tool retornou `dados` reais — nunca
por suposição de que "deve ter funcionado".

## 2. Categorias (exclusivas por item, agregadas em tipo geral)

| Tipo geral | Quando |
|---|---|
| `INFORMACAO_FALTANTE` | Roteamento `NEEDS_CLARIFICATION` — nenhuma invocação ocorreu |
| `PENDENCIA` | Roteamento `UNSUPPORTED`, ou todos os destinos ficaram `AGENTE_NAO_IMPLEMENTADO`/`SEM_TOOL_DISPONIVEL` |
| `APROVACAO_NECESSARIA` | Toda invocação falhou por exigir aprovação humana (Policy Layer negou HIGH/CRITICAL e registrou solicitação via `approvalLayer`) |
| `CONFIRMADO` | Todos os destinos confirmados com evidência real |
| `ERRO` | Nenhum confirmado e há pelo menos um erro genuíno (não pendência, não aprovação) |
| `PARCIAL` | Mistura — alguns confirmados, outros pendentes/com erro |

Por item, o resultado individual sempre carrega seu próprio `status` (`isaOrchestration.js`) —
a consolidação em `isaResponse.js` só agrupa, nunca perde a granularidade por destino.

## 3. Por que "aprovação necessária" é detectável sem acoplamento

`temAprovacaoPendente` verifica a mensagem do `PolicyDenyError` retornado (substring
`'solicitacao registrada:'`, produzida por `policyLayer.js` quando o nível de risco é HIGH/CRITICAL
e uma solicitação de aprovação foi de fato registrada) — nunca reimplementa a lógica de decisão de
`policyLayer.js`/`approvalLayer.js`, apenas reconhece o resultado já produzido por eles.

## 4. Resultado parcial — exemplo real testado

Solicitação multi-domínio com um destino confirmado (agente implementado, tool retornou dado real)
e outro `AGENTE_NAO_IMPLEMENTADO` consolida como `PARCIAL`, com o item confirmado em
`resposta.confirmados` e o pendente em `resposta.pendencias` — nunca um "sucesso" ou "falha" total
que esconda a granularidade real.
