# WORKFLOW-RANKING.md — Missão 022 (Workflow Decision Engine, PD-50)

> Enunciado secão 4: "aplicar ranking determinístico, priorizando:
> 1. exact intent match; 2. entities; 3. operation; 4. capabilities;
> 5. specificity; 6. context. Não usar probabilidade opaca nesta missão."

## Os 6 tiers, exatamente nesta ordem (`isaWorkflowSelection.js::gerarCandidatos`)

Cada candidato ganha um **vetor** de 6 números inteiros (nunca um score
único combinado/opaco) — o desempate é **lexicográfico**: o tier 1 decide
primeiro; só quando dois candidatos empatam no tier 1 o tier 2 é
consultado, e assim por diante.

| Tier | Nome | Cálculo | Fonte do dado |
|---|---|---|---|
| 1 | Intent exato | `1` se `capability.intents` inclui o `intent` classificado da mensagem, senão `0` | `isaIntent.js::classificarIntencao` |
| 2 | Entidades em comum | `\|capability.entities ∩ entidadesDetectadas\|` | `isaEntity.js::classificarEntidades` |
| 3 | Operações em comum | `\|capability.operations ∩ operacoesDetectadas\|` | `isaOperation.js::classificarOperacoes` |
| 4 | Capabilities em comum | `\|capability.capabilities ∩ capabilitiesSolicitadas\|` (vazio por padrão — nunca inventado; só populado se um chamador futuro passar `capabilitiesSolicitadas` explicitamente) | Input do chamador |
| 5 | Specificity | `capability.specificity` (número declarado no registro do workflow, maior primeiro) | `isaWorkflowExamples.js` (ou qualquer workflow futuro) |
| 6 | Contexto | Quantos `requiredAgents` do workflow estão de fato presentes nos destinos já roteados (sinal REAL e computável — nunca um campo inventado só para preencher a tabela) | `decisaoRoteamento.destinos` |

Desempate final (quando os 6 tiers empatam por completo): ordem
alfabética de `missionId` — puramente para garantir que a ordem de saída
seja **sempre a mesma** entre execuções (nunca dependente da ordem de
inserção no `Map` interno do registry, nunca de `Math.random`).

## Por que "não probabilidade opaca" é satisfeito

- Nenhum peso é multiplicado/somado entre tiers — não existe uma fórmula
 do tipo `0.4*intent + 0.3*entidades +...` que exigiria calibração ou
 esconderia por que um workflow venceu.
- Cada tier é auditável isoladamente: o `score` completo de cada
 candidato é armazenado em `decisao.candidatos[].score` e chega até a
 auditoria ISA (`candidatosDecisao`), então um humano pode ver
 EXATAMENTE qual tier decidiu.
- Nenhum tier usa histórico de execuções passadas, contagem de uso, nem
 qualquer sinal que mudaria silenciosamente ao longo do tempo — a mesma
 entrada sempre produz a mesma saída (determinismo puro).

## Exemplo verificado (teste `isaWorkflowSelection.test.js`)

Dois workflows fictícios `SEM_INTENT`/`COM_INTENT`, ambos elegíveis, mas
só `COM_INTENT` declara o `intent` classificado da mensagem em
`capability.intents` → `COM_INTENT` vence no tier 1, sem nunca precisar
consultar os tiers 2-6.
