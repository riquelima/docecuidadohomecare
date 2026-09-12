# WORKFLOW-AMBIGUITY.md — Missão 022 (Workflow Decision Engine, PD-50)

> Enunciado secão 6: "quando houver mais de UMA alternativa relevante →
> NEEDS_CLARIFICATION. Registrar candidatas, motivo, score/ranking,
> sinais usados. Nunca escolher arbitrariamente."

## Definição objetiva de "ambiguidade real" (`isaWorkflowSelection.js::possuiAmbiguidade`)

Depois que `gerarCandidatos` ordena os candidatos elegíveis (ver
`WORKFLOW-RANKING.md`), há ambiguidade **se e somente se** o segundo
colocado empata **EXATAMENTE**, tier a tier, com o primeiro colocado —
ou seja, o ranking determinístico não conseguiu produzir nenhuma
diferença entre os dois. Um segundo candidato com QUALQUER tier inferior
ao do primeiro NÃO é ambiguidade — o ranking já resolveu.

```
possuiAmbiguidade(candidatos):
 se candidatos.length < 2: retorna false (0 ou 1 candidato — nunca ambíguo)
 melhor = candidatos[0].score
 retorna true se ALGUM candidatos[1..] tem score IDÊNTICO a `melhor`, tier a tier
```

## O que acontece quando há ambiguidade

`isaDecisionEngine.js::decidirMultiDominio` retorna
`DECISOES.NEEDS_CLARIFICATION` com:

- `motivo`: texto fixo explicando que dois ou mais workflows IMPLEMENTED
 empataram no ranking (nunca "erro genérico").
- `candidatos`: TODOS os candidatos elegíveis avaliados, cada um com
 `missionId`, `score` (o vetor de 6 tiers) e `requiredAgents` — nunca só
 o vencedor "quase" escolhido.
- `sinais`: o `intent`/`entidadesDetectadas`/`operacoesDetectadas`/
 `estadoRoteamento` que produziram essa situação.

Esse envelope de decisão chega intacto até:

1. **A resposta ao chamador** (`isaCore.js::consolidarRespostaDecisao`):
 `resposta.tipo = TIPOS_RESPOSTA.AMBIGUIDADE`,
 `resposta.ambiguidades = [{motivo, candidatos}]` — mesma categoria
 (`AMBIGUIDADE`) já usada desde a Missão 020 para ambiguidade de TOOL
 dentro de um agente, agora também cobrindo ambiguidade de WORKFLOW
 entre agentes.
2. **A auditoria ISA** (`isaAudit.js`): `decisao: 'NEEDS_CLARIFICATION'`,
 `candidatosDecisao`, `motivoSelecao` — todos os campos exigidos pelo
 enunciado secão 6 ficam auditados, nunca só na resposta ao usuário.

## Garantia central: nenhuma invocação ocorre

Quando a decisão é `NEEDS_CLARIFICATION` (seja de ambiguidade de workflow,
seja passthrough do próprio roteamento), `isaCore.js` **não chama**
`invocarAgentes` nem `executarWorkflow` — `resultadosInvocacao` permanece
`[]` e `resultadoWorkflow` permanece `null`. Verificado por teste
(`isaCoreDecisionEngine.e2e.test.js`, cenário "ambiguidade entre
workflows").

## Teste de prova (missionIds fictícios, nunca os workflows reais)

`isaDecisionEngine.test.js` registra dois workflows fictícios `W1`/`W2`
com o MESMO capability completo (`requiredAgents`, `entities`, `intents`,
`specificity` idênticos) cobrindo os mesmos dois agentes roteados —
`decidir(...)` retorna `NEEDS_CLARIFICATION` com os dois missionIds em
`candidatos`, nunca escolhendo um deles "porque foi registrado primeiro"
(a ordem de registro no `Map` nunca influencia a decisão — o desempate
final por `missionId` alfabético só se aplica quando NÃO há ambiguidade,
isto é, quando o ranking já diferenciou os candidatos).
