# AGENT-OS-FOUNDATION.md — Fundação Técnica do Agent OS (Missão 005, estendida na Missão 006)

> **IMPLEMENTADO** (parcialmente, por desenho explícito do enunciado da missão — apenas os
> componentes de fundação, nenhuma operação completa de agente). Convenção
> CONFIRMADO/INFERIDO/PENDENTE em `MAPA.md`. Complementa, sem substituir,
> `docs/ai/ARCHITECTURE-IRMA-ISA.md` (arquitetura-alvo, DESIGN) e `docs/ai/RUNTIME-DECISION.md`
> (Opção C, decisão de infraestrutura, Missão 003).
>
> **Atualização Missão 006**: a fundação ganhou um sexto componente (`salutisAgentAdapter.js`, §2) e
> um segundo consumidor real além do IOPS — o IESC (§6). Nenhum dos cinco componentes originais da
> Missão 005 foi modificado; a extensão é puramente aditiva. Detalhe completo em
> `OPENCLAW-INTEGRATION.md` (o adapter existe para permitir que um runtime externo, como o OpenClaw,
> chame ações de agente Salutis por um contrato estável, sem o Salutis depender do SDK desse runtime).

## 1. Por que um novo workspace (`apps/agent-os-core`) em vez de estender `apps/agent-runtime`

**Verificação de reuso feita antes de criar (exigida pelo enunciado da missão)**: o único código de
agente que já existia (`apps/agent-runtime`, Missão 004) é especializado no piloto IOPS —
acoplado a `pocketbaseClientOverride.js`, `env.js`, `queue.js` específicos de Cobertura. Extrair a
fundação genérica de dentro dele criaria risco de regressão sobre o único componente real e testado
do sistema (GATE 4 do piloto). Em vez disso, a fundação nasce como **pacote irmão, sem dependência
de domínio**, e `agent-runtime` passa a *depender dele* (relação de dependência unidirecional:
domínio → fundação, nunca o inverso).

**Padrões reaproveitados do código real** (não inventados) — verificados por leitura direta antes de
implementar:

- `apps/web/src/lib/workflowEngine/workflowRegistry.js` — registro declarativo, `Object.freeze`,
 comentário "nenhum workflow pode ser hardcoded, toda orquestração começa aqui" → modelo direto para
 `agentRegistry.js`.
- `apps/web/src/lib/permissions.js` — matriz `PERMISSIONS[role][module] → actions[]`, "fonte única
 de verdade" → modelo direto para `permissionModel.js`.

Isso fecha o gap **G-11** (Policy/Permission Layer inexistente como componente separado), registrado
em `GAPS-DEPENDENCIES-RISKS.md` desde a Missão 003.

## 2. Componentes implementados

| Componente | Arquivo | Responsabilidade |
|---|---|---|
| Agent Registry | `agent-os-core/src/agentRegistry.js` | Registro declarativo de agentes (id, camada, domínio, autonomia atual/máxima, ativo); kill switch em memória (`definirAtivo`) |
| Permission Model | `agent-os-core/src/permissionModel.js` | Matriz `escopo[collection] → ações[]` por agente; `podeAgente()`/`exigirPermissao()` |
| Tool Registry | `agent-os-core/src/toolRegistry.js` | Mapa `agentId::toolName → função real de Service`; fail-closed (lança se tool não registrada) |
| Policy Layer | `agent-os-core/src/policyLayer.js` | Checkpoint único de autorização; gera `correlationId`/`actorId`; recusa estruturalmente ação cujo `nivelAcao` exceda `autonomiaAtual` do agente |
| Client Guard | `agent-os-core/src/clientGuard.js` | Proxy fail-closed sobre um cliente PocketBase-shaped, aplicando o Permission Model por método/collection antes de delegar à chamada real |
| Salutis Agent Adapter *(Missão 006)* | `agent-os-core/src/salutisAgentAdapter.js` | Contrato único de entrada para um runtime/harness externo executar uma ação de agente (`executarAcaoDeAgente`) — envelope estruturado (`ok/dados/erro`), timeout, retry com backoff linear, classificação de erro permanente vs. transitório, idempotência best-effort em memória. Não depende de nenhum tipo/SDK do OpenClaw — ver `OPENCLAW-INTEGRATION.md` |

Ver detalhe de API completo em [`AGENT-REGISTRY.md`](AGENT-REGISTRY.md),
[`TOOL-REGISTRY.md`](TOOL-REGISTRY.md) e `OPENCLAW-INTEGRATION.md` (adapter).

## 3. Componentes formalizados apenas em documento (não implementados nesta missão)

Workflow Integration, Event Integration, State, Memory/Context, Observability avançada — o
enunciado da missão restringe implementação a "apenas os componentes necessários da fundação".
Estes reaproveitam infraestrutura já real e não precisaram de novo código:

- **Event Integration**: `pb_hooks` + fila (`agent_fila_analise`), já real desde a Missão 004 — a
 fundação não reimplementa, apenas passa a autorizar (Policy Layer) antes do consumo da fila (ver
 `iopsFoundation.js`).
- **Workflow Integration**: `workflowEngine` real (22 workflows) — nenhum agente desta missão dispara
 workflow (autonomia LOW não inclui isso); quando um agente MEDIUM+ precisar, a chamada deve passar
 pelo mesmo Tool Registry, nunca invocar o `workflowEngine` diretamente sem tool registrada.
- **State/Memory/Context**: nenhum agente implementado nesta missão precisa de memória entre
 execuções além do que a fila/collection já persiste (`agent_fila_analise`,
 `agent_decisoes_cobertura`) — deliberadamente não construído um mecanismo genérico ainda
 (evitaria construir abstração sem um segundo caso de uso real para validá-la).
- **Observability**: reaproveita `apps/agent-runtime/src/metrics.js` (Missão 004) — não duplicado.

## 4. Agent Lifecycle

Nascimento sempre em `autonomiaAtual = LOW` (imposto por `registrarAgente()` — não há como registrar
um agente já acima de LOW sem que `autonomiaMaxima` também permita, e a fundação não expõe nenhuma
função que eleve autonomia fora de uma mudança de código revisada). Desativação: `definirAtivo(id,
false)` — kill switch em memória, complementar (não substituto) ao kill switch de banco já existente
desde a Missão 004 (`IOPS-IMPLEMENTATION.md` §"Kill switch").

## 5. Testes

**Missão 005**: 36/36 testes (`apps/agent-os-core/test/*.test.js`): `agentRegistry` (9),
`permissionModel` (7), `clientGuard` (7), `policyLayer` (7), `toolRegistry` (6). Cobrem:
registro/duplicidade/autonomia inválida, matriz de permissão, proxy fail-closed (allow/deny,
incluindo bug de throw síncrono corrigido — ver `DECISIONS.md` §13), autorização/negação por Policy
Layer, fail-closed de tool não registrada.

**Missão 006**: `apps/agent-os-core` passa a **46/46** (+10 em `test/salutisAgentAdapter.test.js` —
caminho feliz, erro de programação, negação por agente inativo/autonomia insuficiente, tool não
registrada, timeout, retry até sucesso, retry até esgotar tentativas, idempotência com/sem chave
repetida). `apps/agent-runtime` passa a **58/58** (34 novos testes de IESC + 1 teste de regressão
sobre o IOPS — ver `DECISIONS.md` D-023 — somados aos 23 já existentes da Missão 005). Nenhum teste
pré-existente foi alterado ou removido em nenhuma das duas missões.

## 6. Casos reais de uso: IOPS e IESC

- **IOPS** (Missão 004/005): ver [`../AGENTS/IOPS.md`](context/AGENTS/IOPS.md) e
 `IOPS-IMPLEMENTATION.md` §8.2 (adaptação à fundação) — primeiro agente a usar `agent-os-core`,
 adaptado à fundação depois de já existir em produção-piloto.
- **IESC** (Missão 006): ver [`IESC-SPECIFICATION.md`](IESC-SPECIFICATION.md) — segundo agente de
 domínio, e o **primeiro a nascer já usando `agent-os-core` desde o primeiro commit**, sem passar por
 um período "sem fundação" como o IOPS. Confirma que a fundação da Missão 005 é reutilizável por um
 segundo consumidor sem precisar de nenhuma alteração nos cinco componentes originais.
