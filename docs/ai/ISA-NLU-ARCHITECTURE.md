# ISA-NLU-ARCHITECTURE.md — Missão 023 (ISA Natural Language Understanding Foundation)

> Cria a fundação de compreensão de linguagem natural da ISA. Antes desta
> missão, TODA classificação de mensagem (`isaIntent.js`/`isaEntity.js`/
> `isaOperation.js`) era puramente lexical (catálogo de palavras-chave,
> "primeira/todas as correspondências"). Esta missão adiciona uma camada
> OPCIONAL de interpretação por NLU/LLM — sem substituir nada que já
> existia, sem criar um caminho paralelo de execução.

## 0. Princípio absoluto (nunca violado por nenhum módulo desta missão)

> **LLM/NLU INTERPRETA. ISA GOVERNANCE DECIDE. LLM NUNCA EXECUTA TOOL,
> SERVICE, WORKFLOW OU AÇÃO DIRETAMENTE.**

Arquitetura de ponta a ponta exigida pelo enunciado:

```
NATURAL LANGUAGE → NLU/LLM → STRUCTURED REQUEST → VALIDATION → ISA →
 DECISION ENGINE → TOOL/WORKFLOW → POLICY → PERMISSION → EXECUTION → AUDIT
```

## 1. Discovery (código real, convenção CONFIRMADO/INFERIDO/PENDENTE)

| Módulo | Papel | Achado |
|---|---|---|
| `isaCore.js` | Orquestrador (`processarSolicitacao`) | ETAPA 3 (INTENT) computa `intencao`/`entidadesDetectadas`/`operacoesDetectadas` via classificadores lexicais e os repassa a `invocarAgentes`/`decidir` — **CONFIRMADO**: ponto único de injeção seguro para um resultado de NLU, sem tocar em ROUTING/DECISION/INVOCATION. |
| `isaRouting.js` | Roteamento por domínio | `rotear(envelope)` faz SUA PRÓPRIA detecção lexical de domínio direto de `envelope.message` (`MAPA_PALAVRAS_DOMINIO`) — **CONFIRMADO por execução real** (`node -e` contra o módulo): nunca lê `intent`/`entidadesDetectadas`/`operacoesDetectadas`. Logo, o NLU **não pode, por construção**, mudar qual agente/domínio é roteado. |
| `isaDecisionEngine.js`/`isaWorkflowSelection.js` (Missão 022) | Decisão TOOL vs WORKFLOW | Consomem `intent`/`entidadesDetectadas`/`operacoesDetectadas` e `decisaoRoteamento` — **CONFIRMADO**: ao alimentar essas MESMAS variáveis com resultado de NLU (em vez do lexical), o Decision Engine já existente funciona sem nenhuma alteração de código. |
| `isaAudit.js` | Auditoria nível ISA | Padrão aditivo já usado nas Missões 020/022 (`candidatasAmbiguas`, `decisao`,...) — **CONFIRMADO**: mesmo padrão reaproveitado para `nluEstado`/`nluMotivo`. |
| `test/helpers.js` | Convenção de teste | `makeMockPb`/`makeCe` fakeiam APENAS a borda de IO (PocketBase/coverage engine), nunca lógica de negócio — **CONFIRMADO**: `test/nluHelpers.js` (novo) segue a mesma convenção para o "provider de NLU". |
| `agentCredentialsCatalog.js` | Catálogo de credenciais técnicas | Só cataloga NOMES de variável de ambiente, nunca valores — **CONFIRMADO**: nenhum utilitário de varredura de segredo existia no repositório; `isaNluPromptBoundary.js::PADROES_SEGREDO` é novo. |
| `package.json` (raiz e `agent-runtime`) | Dependências | Nenhuma menção a `anthropic`/`openai`/`langchain`/SDK de LLM — **CONFIRMADO** (`grep` executado). A escolha de provider real é genuinamente **PENDENTE**, não uma omissão. |
| `docs/escalas/BPS-005_Cobertura_Substituicao.md` | Regra de negócio de cobertura/substituição | Referenciado por ~18 arquivos — **CONFIRMADO** que nenhum deles (`isaPatientScaleFlow.js`, `patientFlowTools.js`, `iopsAgent.js`, `iescAgent.js`) foi tocado nesta missão. |

## 2. Módulos novos (`apps/agent-runtime/src/isa/`)

| Módulo | Responsabilidade |
|---|---|
| `isaStructuredRequest.js` | O CONTRATO de dado puro (enunciado secão 2) — `CAMPOS_STRUCTURED_REQUEST` (allowlist), `CAMPOS_PROIBIDOS` (denylist), `criarStructuredRequestValidado(...)`. |
| `isaNluValidator.js` | Validador fail-closed (enunciado secão 3) — `validarStructuredRequest(bruto, ctx)`. |
| `isaNluProviderRegistry.js` | Abstração de provider (enunciado secão 1) — catálogo em memória, mesmo padrão de `agentRegistry.js`/`toolRegistry.js`/`isaWorkflowRegistry.js`. |
| `isaNluPromptBoundary.js` | Fronteira de prompt (enunciado secão 4) — `construirPrompt(...)`, varredura de segredo, delimitador imprevisível por chamada. |
| `isaNluAdapter.js` | Orquestrador: provider ativo → validação → `ESTADOS_NLU` (enunciado secão 6). Único ponto que chama `provider.interpretar(...)`. |

Nenhum outro módulo novo foi criado. `isaCore.js`/`isaAudit.js` foram
estendidos de forma **puramente aditiva** (ver `ISA-NLU-INTEGRATION.md`).

## 3. Preservação total (enunciado secão 5 — "não criar caminho paralelo")

`isaRouting.js`, `isaDecisionEngine.js`, `isaWorkflowSelection.js`,
`isaWorkflowEngine.js`, `isaOrchestration.js`, `isaToolSelection.js`,
`isaResponse.js`, `isaPatientScaleFlow.js` e o BPS-005 permanecem
**byte-a-byte inalterados** desde antes desta missão. Isto não é apenas
disciplina — é uma garantia arquitetural por construção: o resultado do
NLU alimenta exclusivamente as MESMAS três variáveis
(`intencao`/`entidadesDetectadas`/`operacoesDetectadas`) que os
classificadores lexicais já preenchiam desde a Missão 020, e nenhum desses
módulos foi alterado para lê-las de um jeito diferente.

## 4. Índice dos documentos desta missão

1. `LLM-PROVIDER-ABSTRACTION.md` — a interface de provider e o framework
 de comparação (sem escolher vendor).
2. `STRUCTURED-REQUEST-CONTRACT.md` — o contrato de saída do NLU.
3. `NLU-VALIDATION.md` — o validador fail-closed.
4. `PROMPT-SECURITY.md` — a fronteira de prompt/segredo.
5. `NLU-SECURITY.md` — matriz de ameaças x mitigação x teste.
6. `NLU-FALLBACK.md` — o fallback determinístico e o curto-circuito de
 `clarificationNeeded`.
7. `ISA-NLU-INTEGRATION.md` — a integração em `isaCore.js`/`isaAudit.js`.
8. `NLU-TESTING.md` — árvore de testes completa.

Ver também `AGENT-REGISTRY.md` §Atualização Missão 023, `DECISIONS.md`
§66-68, `MAPA.md` (Sumário Executivo da Missão 023).
