# WORKFLOW-PRECONDITIONS.md — Missão 035 (Workflow Preconditions + Business Absence Semantics)

## 1. Problema

O "segundo erro real do piloto" (, relatório "SECOND ISA
PILOT ERROR DIAGNOSED") mostrou uma lacuna arquitetural: o Decision Engine (Missão 022)
sabe decidir **qual** workflow cobre os domínios roteados (`isaWorkflowSelection.js`),
mas nunca verificava se esse workflow **de fato tinha o que precisava** para rodar nesta
solicitação específica. A mensagem "ISA, me mostre a proposta do lead GL003 Lead 002 e
verifique se existe um contrato correspondente." selecionava corretamente
`ICRM_CONTRATO_VIA_PROPOSTA` (Missão 021) — mas esse workflow sempre exigiu
`ctx.inputInicial.propostaId`, um dado que a conversa nunca tinha (só `leadId`, via
contexto multi-turno, Missão 025). O resultado: o workflow **iniciava**, falhava
tecnicamente (`EntradaInvalidaError` no 1º step → `DependenciaFalhou` no 2º) e reportava
"falha ao processar: 2 erro(s)" — uma cascata técnica para uma causa que, na realidade,
era uma AUSÊNCIA DE NEGÓCIO simples e já conhecida de antemão: este lead, especificamente,
não tem proposta.

## 2. Princípio central

Não basta `INTENT + ENTITY + DOMAIN → WORKFLOW`. É preciso:

```
INTENT + ENTITY + CONTEXT + CAPABILITIES + REQUIRED INPUTS + PRECONDITIONS → WORKFLOW ELIGIBLE
```

## 3. Onde a camada vive

Uma camada NOVA, entre a escolha do workflow (`isaDecisionEngine.js`, **byte-a-byte
inalterado** por esta missão) e sua execução (`isaWorkflowEngine.js::executarWorkflow`,
também **inalterado**):

```
ROUTING → DECISION (qual workflow cobre os domínios?)
 → WORKFLOW PRECONDITIONS (esse workflow PODE rodar agora?) ← NOVO (Missão 035)
 → WORKFLOW ENGINE (executa, se elegível)
```

Implementada em `apps/agent-runtime/src/isa/isaWorkflowPreconditions.js`, invocada por
`isaCore.js` na ETAPA 5.8 (nova), **só** dentro do ramo `decisao.decisao ===
DECISOES.WORKFLOW` — nunca antes da decisão (mesma disciplina já aplicada à ETAPA 5.7,
Entity Resolution, Missão 034: nenhuma leitura de domínio pode ocorrer para um caminho
que o Decision Engine não escolheu).

## 4. Modelo de pré-condição

Cada workflow `IMPLEMENTED` pode declarar, em seu `capability` (`isaWorkflowCapability.js`,
campo OPCIONAL e ADITIVO `requiredInputs`), a lista de nomes de argumento que
`ctx.inputInicial` precisa conter para o workflow poder ao menos **começar**:

```js
{
 requiredInputs: ['propostaId'],
}
```

Em tempo de solicitação, a camada compara essa lista contra `availableInputs` (as chaves
de `entradaWorkflow` — já mescladas com o contexto multi-turno pelo canal, ANTES de
chegar aqui) e produz um veredito:

```js
{
 requiredInputs: ['propostaId'],
 availableInputs: ['leadId'],
 satisfiable: false,
 reason: 'REQUIRED_INPUT_MISSING' | 'STATIC_SATISFIED_OR_LOOKUP_PENDING' | 'NOT_APPLICABLE',
}
```

## 5. Duas fases deliberadamente separadas

Regra do enunciado (seção 7): "não fazer leituras de domínio desnecessárias antes do
workflow ser considerado elegível; mas também não assumir que toda pré-condição pode ser
checada sem consultar o domínio."

- **FASE 1 — `avaliarElegibilidadeEstatica`** — pura, síncrona, **nunca invoca nenhum
 agente**. Para cada `requiredInput`: já está disponível (RESOLVED direto) → tem uma
 estratégia de derivação registrada cujo input de origem está disponível
 (`LOOKUP_PENDENTE`, decidido só na Fase 2) → ou não há nenhum caminho plausível
 (`WORKFLOW_INELIGIBLE` **imediato**, zero leitura).
- **FASE 2 — `resolverPrecondicoesWorkflow`** — só roda para os inputs que a Fase 1
 marcou `LOOKUP_PENDENTE`. Faz uma invocação REAL e AUTORIZADA (reusa
 `isaOrchestration.js::invocarAgentes` — mesma Policy Layer/Permission Model/auditoria
 de sempre, nunca um segundo caminho de invocação, mesmo racional de
 `isaEntityResolution.js`, Missão 034) e classifica o resultado: `RESOLVED` (exatamente
 1 match), `NOT_FOUND` (zero — ausência de negócio real), `AMBIGUOUS` (2+, nunca
 escolhido arbitrariamente), `UNAUTHORIZED`/`TECHNICAL_ERROR`.

## 6. Estratégias de derivação (tabela fechada)

`ESTRATEGIAS_DERIVACAO` em `isaWorkflowPreconditions.js` lista, hoje, **um único caso**,
o real e diagnosticado nesta missão:

```js
propostaId: {
 origemInput: 'leadId',
 agentId: 'ICRM',
 tool: 'localizarPropostasPorLead', // NOVA tool, ver seção 7
 argOrigem: 'leadId',
 campoResultado: 'propostas',
 entidadeDetectada: 'PROPOSTA',
}
```

Mesma disciplina de `isaEntityResolution.js::RESOLVEDORES`: escopo fechado, nunca
generalizado "por simetria" — adicionar um segundo caso exige uma decisão explícita, com
um caso real e auditado, exatamente como este.

## 7. `ICRM.localizarPropostasPorLead` — 7ª tool do ICRM

Nova tool read-only, adicionada em `icrmAgent.js`/`icrmTools.js`. **Nenhuma capacidade
nova de fato**: `propostas: ['read']` já está no escopo do ICRM desde a Missão 019
(`icrmScope.js`), e `proposalsService.js::propostas.listar` (Service real) já aceitava um
`filter` arbitrário — esta tool só EXPÕE, via o Tool Registry, uma consulta que o Service
já suportava (`lead_id = "<id>"`), exatamente como `localizarLead`/`iconAgent.js::
localizarContratos` já fazem para `codigo`/`numero`. Restrita a identidade INTERNA — mesma
restrição de `localizarLead`, mesmo motivo: `propostas.lead_id` é texto livre, não uma
relation indexada a nenhuma identidade externa (`icrmAuthorization.js`, item 3 — só
`paciente_id` é um vínculo indexado e confiável).

## 8. Nenhum atalho hardcoded

O mecanismo é 100% genérico: `isaWorkflowPreconditions.js` nunca lê um `missionId`
específico. `avaliarElegibilidadeEstatica`/`resolverPrecondicoesWorkflow` operam
inteiramente sobre `requiredInputs`/`entradaWorkflow`/`ESTRATEGIAS_DERIVACAO` — nenhuma
linha do tipo `if (missionId === 'ICRM_CONTRATO_VIA_PROPOSTA')`. Prova estrutural: as
duas funções não recebem `missionId` como parâmetro nenhum.

Ver também `WORKFLOW-ELIGIBILITY.md` (decisão ELIGIBLE/INELIGIBLE), `WORKFLOW-INPUT-
CAPABILITY.md` (o campo `requiredInputs`) e `BUSINESS-ABSENCE-SEMANTICS.md` (como o
resultado vira uma resposta em linguagem de negócio).

## Atualização — Missão "035 — Correção Final" (Entity Resolution no Workflow)

Correção de uma lacuna diagnosticada no re-teste real do piloto: até esta correção, a
`entradaWorkflow` avaliada por `avaliarElegibilidadeEstatica` só continha o que
`isaConversationContext.js::resolverArgsComContexto` já trazia de TURNOS ANTERIORES —
uma referência textual do MESMO turno (ex.: "lead GL003 Lead 002") nunca virava
`entradaWorkflow.leadId`, porque a Entity Resolution (`isaEntityResolution.js`, Missão
034) só estava conectada ao ramo `DECISOES.DIRECT_TOOL`. `isaCore.js` agora roda uma nova
ETAPA 5.7b, ANTES da ETAPA 5.8 aqui descrita: quando a avaliação estática inicial já
encontra um requiredInput `AUSENTE`, tenta resolver — via a MESMA
`isaEntityResolution.js`, restrita exatamente ao `origemInput` que faltava (nunca
"qualquer entidade da mensagem") — antes de decidir `WORKFLOW_INELIGIBLE`. Ver
`DECISIONS.md` §92 (D-252 a D-257) para o detalhamento completo e
`BUSINESS-ABSENCE-SEMANTICS.md` para o novo campo `mensagemNegocio`.
