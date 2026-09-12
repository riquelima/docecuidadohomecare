# ISA-AUDIT.md — Auditoria (Missão 011)

> **NOVO.** Código: `apps/agent-runtime/src/isa/isaAudit.js`. Testes:
> (4 testes) + verificação end-to-end em
> `test/isaCore.e2e.test.js`. Implementa o enunciado seção 10.

## 1. Escopo desta v0 — mesmo padrão já em produção

Registro **em memória de processo** (`Map`), com `_resetParaTeste` — idêntico ao padrão já
usado por `agentRegistry.js`/`approvalLayer.js` desde a Missão 005/007
(`docs/governanca/DECISIONS.md`: "começar simples, promover para collection quando necessário"). Não
necessário promover para uma collection do PocketBase nesta missão: a ISA não executa nenhuma
operação crítica, autonomia LOW, sem WhatsApp — o volume e a necessidade de persistência entre
reinícios de processo ficam para quando houver operação real.

## 2. Campos obrigatórios (enunciado seção 10) — todos presentes

`agentId` (sempre `'ISA'` nesta trilha de nível ISA) · `correlationId` (o mesmo gerado pela
autorização da própria ISA — `corr:ISA:<uuid>`) · `actorId` (`agente:isa`) · `intent` · `route`
(resumo: estado do roteamento + domínios) · `agentsEnvolvidos` (array de `agentId` invocados) ·
`toolsUsadas` (array de nomes de tool) · `resultado` (resumo tipado da resposta consolidada) ·
`erro` (se houver) · `timestamp`.

Fail-closed: omitir `agentId`/`correlationId`/`actorId`/`intent`/`route` lança erro de programação
— nunca um registro de auditoria incompleto e silencioso.

## 3. Uma entrada por solicitação, não por sub-invocação

Cada chamada a `processarSolicitacao` produz **exatamente uma** entrada de auditoria de nível
ISA, referenciando todos os agentes/tools envolvidos naquela solicitação (inclusive em cenários
multi-domínio). Isso é distinto — e complementar — da trilha própria de cada agente de domínio real
(IOPS/IESC já escrevem seu próprio registro em `timeline_events`, PocketBase, quando de fato
executam algo) — a ISA nunca duplica essa trilha, apenas referencia os `correlationId`/`actorId`
retornados por cada invocação em `resultadosInvocacao`.

## 4. Rastreabilidade mesmo em falha

Toda tentativa é auditada, inclusive quando a própria ISA nega (kill switch/não registrada) ou o
ingress é inválido — nesses casos um `correlationId` de fallback é gerado especificamente para que
a tentativa fique rastreável, mesmo sem uma solicitação válida por trás.

## 5. Observabilidade futura

`listarAuditorias`/`obterAuditoria(correlationId)` são o ponto de consulta hoje — expostos para
uma futura tela/endpoint de observabilidade, não implementados nesta missão.
