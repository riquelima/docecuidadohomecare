# ISA Response Intelligence — Missão 038

> Consolida `RESPONSE-SEMANTICS.md`/`BUSINESS-OUTCOME-MODEL.md` (Missão 026, PD-56/PD-57) contra a
> moldura TECHNICAL-vs-BUSINESS e os 7 casos exigidos pelo enunciado (seção 15). **Achado central:
> o mecanismo já está implementado** — este documento é consolidação, não nova construção.

## 1. TECHNICAL vs BUSINESS já existe, em 4 camadas

| Camada (código real) | Papel |
|---|---|
| `TRANSPORT_STATUS` | A chamada chegou? (`TRANSPORT_OK`/`TRANSPORT_TIMEOUT`/`TRANSPORT_DENIED`/`TRANSPORT_FAILED`) |
| `EXECUTION_STATUS` | A tool/workflow executou? (reusa `STATUS_INVOCACAO`) |
| `DOMAIN_STATUS` | O domínio respondeu o quê? (`DOMAIN_SUCCESS`/`NOT_FOUND`/`DOMAIN_DENIED`/`DOMAIN_AMBIGUOUS`/`DOMAIN_FAILURE`) |
| `BUSINESS_OUTCOME` | O que isso significa para o negócio? (`SUCCESS`/`NOT_FOUND`/`DENIED`/`AMBIGUOUS`/`TIMEOUT`/`FAILED`/`PENDING`/`PARTIAL`) — via `isaResultModel.js::classificarNegocio`/`agregarBusinessOutcome` |

As 3 primeiras camadas são **TECHNICAL** (para diagnóstico/observabilidade); a última é
**BUSINESS** (para a resposta ao usuário final) — exatamente a separação que o enunciado pede,
já implementada antes desta missão.

## 2. Os 7 casos do enunciado → cobertura real

| Caso exigido | `BUSINESS_OUTCOME` correspondente | Coberto? |
|---|---|---|
| SUCCESS | `SUCCESS` | ✅ |
| NOT_FOUND | `NOT_FOUND` | ✅ |
| AMBIGUOUS | `AMBIGUOUS` | ✅ |
| PRECONDITION_FAILED | Mapeado hoje como `DENIED` ou `FAILED`, dependendo da causa — **não existe um valor próprio de `BUSINESS_OUTCOME` para precondição de workflow falhando** (`isaWorkflowPreconditions.js` tem seu próprio conjunto `ELEGIBILIDADE_WORKFLOW`, ainda não unificado com `BUSINESS_OUTCOME`) | ⚠️ Parcial — gap real, não um valor novo inventado aqui |
| UNAUTHORIZED | `DENIED` | ✅ |
| TECHNICAL_ERROR | `FAILED` (quando a causa é técnica, não de negócio) | ✅ |
| PARTIAL | `PARTIAL` | ✅ |

Único gap real identificado: **PRECONDITION_FAILED** não tem valor próprio — hoje se resolve para
`DENIED`/`FAILED` conforme a causa, perdendo a distinção "a ação seria permitida, mas uma condição
prévia de negócio não foi satisfeita" (ex.: "workflow de cobertura exige que o plantão já exista").
Extensão aditiva recomendada para uma futura missão de baixo risco: adicionar
`BUSINESS_OUTCOME.PRECONDITION_FAILED` como um valor a mais no enum existente, mapeado a partir de
`ELEGIBILIDADE_WORKFLOW` quando a inelegibilidade for a causa raiz — mudança aditiva (não quebra
nenhum consumidor existente, só acrescenta uma classificação hoje ausente).

## 3. Respostas ricas para o caso de sucesso (enunciado, "resposta positiva rica")

Hoje o `BUSINESS_OUTCOME.SUCCESS` carrega o resultado de domínio, mas não há um padrão formal para
enriquecer a resposta com contexto adicional (ex.: "cobertura confirmada — 3 plantões afetados,
nenhum conflito"). É uma extensão de apresentação (camada RESPONSE, não de classificação), aditiva
e de baixo risco, recomendada como próximo passo de UX conversacional — fora do escopo de
implementação desta missão (sem evidência de que já haja consumidor real pedindo esse enriquecimento
no piloto).

## 4. Rastreabilidade

- Base: `RESPONSE-SEMANTICS.md`, `BUSINESS-OUTCOME-MODEL.md` (Missão 026, PD-56/PD-57).
- Gap identificado: falta de `PRECONDITION_FAILED` como valor próprio de `BUSINESS_OUTCOME`.
- Autorização: Missão 038 seção 15.
- Decisão: `DECISIONS.md` §95 (D-287).

## 5. Correção + Implementação — Missão 040 (Rich Business Response)

**Correção**: a afirmação da §2 acima ("`BUSINESS_OUTCOME` não tem valor próprio para
`PRECONDITION_FAILED`") estava **incorreta** — ela olhou apenas `isaResultModel.js`
(`BUSINESS_OUTCOME`, o enum de classificação de UM resultado de tool/step) e não seguiu a cadeia
completa até `isaCore.js`. `PRECONDITION_FAILED` já é uma chave explícita e tratada em
`MAPA_RESULTADO_PRECONDICAO_PARA_TIPO` (mapeada para `TIPOS_RESPOSTA.PENDENCIA`, nunca confundida
com `ERRO`) desde a Missão "035 - Correção Final" — e já vem acompanhada de uma frase de negócio
pronta (`construirMensagemNegocioPrecondicao`), incluindo literalmente o exemplo do enunciado do
master prompt ("O lead... ainda não possui proposta..."). `BUSINESS_OUTCOME` (per-resultado) e
`TIPOS_RESPOSTA` (per-resposta-ISA) são camadas DIFERENTES por desenho — `BUSINESS_OUTCOME` nunca
precisou de `PRECONDITION_FAILED` porque esse é um estado de ELEGIBILIDADE DE WORKFLOW, que nunca
chega a produzir um `resultado` de tool para classificar.

**Gap real identificado (e corrigido)**: o lado SUCESSO não tinha equivalente —
`construirMensagemNegocioPrecondicao` só existia para os casos negativos; um item `confirmados`
(`BUSINESS_OUTCOME.SUCCESS`) nunca carregava nenhuma frase de negócio, caindo no
`status=confirmado`/`${dominio}/${agentId}` genérico que o enunciado do master prompt (seção 6)
explicitamente quer substituir.

**Implementado**: `isaResultModel.js::construirMensagemNegocioConfirmacao(dados)` — tabela FECHADA
por formato conhecido e comprovado em piloto (`resumirProposta`/`resumirContrato`, `icrmAgent.js`/
`iconAgent.js`), nunca por heurística de domínio. Produz literalmente o exemplo do enunciado:
"Encontrei a proposta ISA-PILOT-TEST-PROP-001, que está com status enviada. Ela está vinculada ao
contrato ISA-PILOT-TEST-CONTRATO-001." Para contrato, usa o `status` REAL (`ativo`/`suspenso`/
`encerrado`) — nunca a palavra "vigente" do exemplo ilustrativo do enunciado, que não é um valor
real de campo (evitar traduzir um status real para uma palavra não confirmada é a mesma disciplina
de "nunca inventar fatos" do enunciado). Formato desconhecido → `null`, item permanece idêntico ao
comportamento anterior (zero regressão). Wired em `isaResponse.js::consolidarResposta` — o item só
ganha `mensagemNegocio` quando o formato bate; `isaRealPilotCli.mjs::formatarItem` já lê esse campo
preferencialmente (não precisou de nenhuma mudança no CLI).

**Evidência**: `test/isaResultModel.test.js` +5 testes (34 total no arquivo). Regressão completa:
`agent-os-core` 120/120 (inalterado), `agent-runtime` 113 arquivos/1228 passed+1 skip (de
113/1223+1 — +5, zero regressão).

## 6. Correção — Missão 046A/046B (o ramo `CONFIRMADO` de `channelResponse.js` não usava a `mensagemNegocio` já produzida)

**Gap real identificado (e corrigido)**: a Missão 040 (§5 acima) implementou
`construirMensagemNegocioConfirmacao` e o *wiring* em `isaResponse.js::consolidarResposta` — cada
item `confirmado` passou a carregar `mensagemNegocio` quando o formato é reconhecido. Mas a camada
final que o operador de fato vê, `channelResponse.js::resumoLegivel`, tinha
`primeiraMensagemNegocio(bucket)` implementado em 5 dos 6 ramos de `TIPOS_RESPOSTA` (`PARCIAL`,
`ERRO`, `PENDENCIA`, `NAO_ENCONTRADO`, `NEGADO`, `AMBIGUIDADE`) — só faltava exatamente no ramo
`CONFIRMADO`, o caso de SUCESSO, que continuava caindo direto no fallback genérico
`"${resposta.confirmados.length} acao(oes) confirmada(s)"`, nunca expondo a mensagem de negócio já
calculada. Achado pela Missão 046A (diagnóstico, somente leitura) ao investigar por que uma escrita
real bem-sucedida mostrou texto técnico genérico em vez da frase de negócio esperada.

**Corrigido (Missão 046B)**: `resumoLegivel` no ramo `CONFIRMADO` agora chama
`primeiraMensagemNegocio(resposta.confirmados)` primeiro, mesmo padrão dos outros 5 ramos, com o
fallback antigo preservado quando nenhum item do bucket tem `mensagemNegocio` reconhecida (zero
regressão para os formatos ainda não cobertos pela tabela fechada da Missão 040).

**Evidência**: `test/channelResponse.test.js` +4 testes (preferência por `mensagemNegocio` sobre a
contagem; fallback preservado quando ausente; prioridade multi-ação — o primeiro item com
`mensagemNegocio` reconhecida vence; ausência de vazamento de campos internos —
`agentId`/`tool`/`correlationId`/ids internos/`dados` — na mensagem final). Detalhamento completo
em `DECISIONS.md` §123 e `MAPA.md` §273.

## 7. Decisão (Missão 049) — Business Response Engine NÃO generalizado agora (BACKLOG explícito)

Missão 048 acrescentou um segundo sintetizador dedicado (`isaPatientScaleCoverageResponse.js`, para
`PATIENT_SCALE_COVERAGE_CHAIN`), além do já existente `isaResultModel.js::
construirMensagemNegocioConfirmacao` (caminho DIRECT_TOOL). A Missão 049 avaliou explicitamente
generalizar isso (ex.: um registry `Map<missionId, fn>` em vez do `if`/ternário hardcoded em
`isaCore.js`) e **decidiu não fazer isso agora**: só existem 2 workflows `IMPLEMENTED` em produção e
só 1 usa síntese — não há repetição real para extrair (o gatilho correto para revisitar é um
**terceiro** workflow `IMPLEMENTED` precisando de síntese multi-step). Os dois sintetizadores
existentes também operam sobre formatos de dado genuinamente distintos (item único vs. grafo de
workflow com fan-out), então não há lógica duplicada a eliminar — só uma convenção de disciplina
(tabela fechada, fallback `null` seguro) que já é seguida caso a caso. **Fica registrado como
BACKLOG explícito**, não como pendência esquecida. Detalhe completo em `DECISIONS.md` §128.
