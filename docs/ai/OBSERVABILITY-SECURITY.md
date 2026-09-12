# Observability Security

## 1. Objetivo

Controlar quem pode consultar o trace sem nenhuma conta técnica nova, nenhuma regra de RBAC nova e
nenhuma coleção nova — reusando a fronteira de acesso que o estado operacional já estabelece.

## 2. A fronteira de acesso vem das migrations

As três coleções lidas por `traceQuery.js` têm a MESMA regra de acesso, verbatim:

| Coleção | Migration | `listRule` / `viewRule` |
|---|---|---|
| `agent_audit` | `1787700000_234_created_agent_audit.js` | `"@request.auth.is_agente_isa = true"` |
| `workflow_execution` | `1787700100_235_created_workflow_execution.js` | `"@request.auth.is_agente_isa = true"` |
| `workflow_steps` | `1787700200_236_created_workflow_steps.js` | `"@request.auth.is_agente_isa = true"` |

Ou seja: o próprio PocketBase JÁ impede qualquer conta técnica que não seja `agente:isa` de listar
ou visualizar essas três coleções — inclusive todas as contas técnicas de domínio (ICRM/IPAD/
ICON/IESC/IOPS/IWA), que nunca tiveram `is_agente_isa = true`. Essa é exatamente a fronteira de
autorização da consulta — CONFIRMADO como suficiente, sem exigir nenhuma mudança de schema ou de
regra.

## 3. Por que `traceQuery.js` nunca recebe um "actorId" ou token para decidir sozinho

Design deliberado: nenhuma função de `traceQuery.js` aceita `actorId`, `token` ou qualquer
credencial — todas recebem apenas um `pb` **já autenticado** pelo chamador. Isso significa que
`traceQuery.js` nunca reimplementa a decisão "quem pode ver o quê" — essa decisão fica 100% no
PocketBase (`listRule`/`viewRule`), a fonte de verdade única; o isolamento cross-agent que ela
produz está descrito em `OPERATIONAL-STATE-SECURITY.md` (HTTP 404 para contas técnicas sem
`is_agente_isa`). Duplicar essa lógica dentro de `traceQuery.js` criaria dois lugares para a mesma
regra divergir.

## 4. O que isso implica para um futuro endpoint HTTP de consulta (PENDENTE)

Nenhum endpoint HTTP expõe `traceQuery.js` hoje, e não existe dashboard de trace. Se um endpoint
vier a expor essas funções, ele deve autenticar a requisição como `agente:isa` (ou uma conta técnica
futura com `is_agente_isa = true` e escopo equivalente) antes de chamar qualquer função deste módulo
— nunca expor essas funções a um `pb` anônimo ou a uma conta de domínio.

## 5. Ver também

`OBSERVABILITY-ARCHITECTURE.md`, `TRACE-QUERY.md`, `OPERATIONAL-STATE-ARCHITECTURE.md` (contas
técnicas e migrations 231/232/234/235/236), `OBSERVABILITY-PRIVACY.md` (minimização de conteúdo, uma
camada diferente e complementar a esta).
