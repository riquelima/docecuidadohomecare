# ISA-OPERATING-MODEL.md — Missão 037C

> **CONSOLIDAÇÃO.** Mapeia o pipeline conceitual do enunciado (seção 1) contra as ETAPAs reais de
> `isaCore.js` (confirmado por grep de todos os comentários `ETAPA N` do arquivo) e formaliza a
> fronteira entre canais (enunciado seção 27), reafirmando que a CLI é ferramenta de piloto/debug,
> nunca a UX final.

## 1. Pipeline conceitual vs. ETAPAs reais (`isaCore.js`)

| Pipeline do enunciado | ETAPA real | Módulo |
|---|---|---|
| USUÁRIO | ETAPA 1 — INGRESS | `isaIngress.js` |
| (identidade) | ETAPA 2 — IDENTITY | `isaIdentity.js` |
| ENTENDIMENTO / NLU | ETAPA 3 (INTENT+ENTITY+OPERATION) + ETAPA 3.5 (NLU, opt-in) | `isaIntent.js`/`isaEntity.js`/`isaOperation.js`, `isaNluAdapter.js` |
| CONTEXTO | ETAPA 4 — CONTEXT | `isaContext.js`, `isaConversationContext.js` (multi-turno) |
| (roteamento de domínio) | ETAPA 5 — ROUTING | `isaRouting.js` |
| DECISION (implícito: inclui CAPABILITY DISCOVERY) | ETAPA 5.5 — DECISION (TOOL vs. WORKFLOW) | `isaDecisionEngine.js`, `TOOL-VS-WORKFLOW.md` |
| ENTITY RESOLUTION | ETAPA 5.7 (caminho DIRECT_TOOL) + ETAPA 5.7b (caminho WORKFLOW) | `isaEntityResolution.js` |
| PRÉ-CONDIÇÕES | ETAPA 5.8 — WORKFLOW PRECONDITIONS | `isaWorkflowPreconditions.js` |
| POLICY / PERMISSION / RISCO / AUTONOMIA | Dentro de `executarAcaoDeAgente` (agent-os-core), acionado por toda invocação da ETAPA 6/7 | `policyLayer.js`, `permissionModel.js`, `{agent}Scope.js` |
| TOOL / WORKFLOW / AGENTE + EXECUÇÃO | ETAPA 6/7 — AGENT INVOCATION | `isaOrchestration.js::invocarAgentes`, `isaWorkflowEngine.js` |
| BUSINESS OUTCOME | Classificação dentro da ETAPA 8 (parte 1) | `isaResultModel.js`, `isaResponse.js` |
| RESPONSE | ETAPA 8 (parte 1) — RESPONSE | `isaResponse.js`, `channelResponse.js` |
| AUDIT / TRACE / MEMÓRIA | ETAPA 8 (parte 2) — AUDIT | `isaAudit.js`, `isaWorkflowAudit.js`, `traceQuery.js` — "MEMÓRIA" (Second Brain) **não existe ainda**, ver `SECOND-BRAIN-ARCHITECTURE.md` |

**Achado**: o pipeline conceitual do enunciado tem 13 estágios nomeados; o pipeline real tem 13
ETAPAs numeradas (0 a 8, com sub-etapas.5/.7/.7b/.8) — a correspondência é quase 1:1. A única
lacuna de NOMENCLATURA (não de função) é "CAPABILITY DISCOVERY": no pipeline real ela está fundida
dentro da ETAPA 5.5 (DECISION já consulta os catálogos de capability para decidir elegibilidade,
`isaWorkflowSelection.js`/`isaToolSelection.js`) — não é uma etapa própria, mas cumpre a mesma
função. Nenhuma mudança de código proposta — apenas o registro de que o nome "CAPABILITY DISCOVERY"
do enunciado não tem uma ETAPA dedicada, por estar corretamente fundida a DECISION.

## 2. Fronteiras de camada (enunciado seção 13, reaplicadas ao pipeline real)

Ver `SECOND-BRAIN-ARCHITECTURE.md` §3 para a tabela completa — reafirmado aqui apenas o ponto crítico
para este documento: **CLAUDE/LLM nunca é a fonte de verdade em nenhuma ETAPA do pipeline real** —
a ETAPA 3.5 (NLU) é opt-in e sempre passa por `isaNluValidator.js` (allowlist fechado) antes de
influenciar qualquer ETAPA seguinte; nenhuma ETAPA de 5 em diante lê o texto bruto do LLM.

## 3. Canal-agnosticismo (enunciado seção 27)

`OMNICHANNEL-ARCHITECTURE.md` §1 já estabelece o princípio ("o canal não determina o domínio"), e o
pipeline acima é, por desenho, **completamente agnóstico de canal** — nenhuma ETAPA de `isaCore.js`
recebe ou depende do canal de origem (CLI, HTTP, WhatsApp futuro). A prova real: `isaRealPilotCli.mjs`
e `isaConversationalApi.js` (canal HTTP real) chamam a MESMA função de entrada
(`criarAdapterConversacional().processarMensagem`/`isaCore.processarSolicitacao`) — nenhuma lógica
duplicada por canal.

**A CLI é ferramenta de piloto/debug, formalizado aqui** (não era dito explicitamente em nenhum
documento anterior — apenas praticado): `isaRealPilotCli.mjs` conecta ao PocketBase real, mas expõe
uma interface de texto simples sem nenhuma das preocupações de UX de produto (histórico rico,
autenticação de usuário final, formatação para leigo) — está, e deve permanecer, no mesmo grupo
conceitual de `/paciente <id>` avaliado em `PATIENT ENTITY RESOLUTION DESIGN` (Missão 037B, seção
9): útil para verificação técnica, nunca a experiência final do produto. A experiência final
(WhatsApp/Portal/API real) consome o MESMO `response contract` de negócio (`channelResponse.js`),
já unificado desde a Missão 036 (Response Delivery Integrity) — nenhum canal recebe um contrato
diferente.

## 4. Estado real vs. aspiracional (para não confundir arquitetura pronta com produto pronto)

Confirmado, sem retrocesso a nenhuma propriedade já comprovada (`§21` do enunciado, ver relatório
executivo desta missão): o pipeline de 13 estágios está implementado e testado ponta a ponta para
DOIS caminhos reais (`ICRM_CONTRATO_VIA_PROPOSTA`, comprovado em execução real; `DIRECT_TOOL` para
consultas de LEAD/CONTRATO/PACIENTE, comprovado por testes). Os demais domínios (Financeiro,
Documentos, RH, Jurídico, Marketing, etc.) têm ZERO código de agente — o pipeline os suportaria
estruturalmente no dia em que existirem (nenhuma ETAPA é específica de domínio), mas isso não deve
ser lido como "a ISA já opera essas áreas".

## Ver também

`ISA-SPECIFICATION-V2.md`, `ARCHITECTURE-BASELINE-V1.md`, `OMNICHANNEL-ARCHITECTURE.md`,
`SECOND-BRAIN-ARCHITECTURE.md`, `ISA-ENTERPRISE-CAPABILITY-MODEL.md`.
