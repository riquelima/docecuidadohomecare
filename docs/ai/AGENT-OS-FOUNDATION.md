# Fundação Técnica do Agent OS

> **IMPLEMENTADO** — apenas os componentes de fundação; nenhuma operação completa de agente vive
> aqui. Complementa, sem substituir, `docs/ai/ARCHITECTURE-IRMA-ISA.md` (arquitetura-alvo, DESIGN) e
> `docs/ai/RUNTIME-DECISION.md` (Opção C, decisão de infraestrutura).

## 1. Por que um workspace próprio (`apps/agent-os-core`) em vez de estender `apps/agent-runtime`

`apps/agent-runtime` é especializado no piloto IOPS — acoplado a `pocketbaseClientOverride.js`,
`env.js` e `queue.js` específicos de Cobertura. Extrair a fundação genérica de dentro dele criaria
risco de regressão sobre o único componente real do sistema. Em vez disso, a fundação é um **pacote
irmão, sem dependência de domínio**, e `agent-runtime` *depende dele* (relação unidirecional:
domínio → fundação, nunca o inverso).

**Padrões reaproveitados do código real** (não inventados):

- `apps/web/src/lib/workflowEngine/workflowRegistry.js` — registro declarativo, `Object.freeze`,
 comentário "nenhum workflow pode ser hardcoded, toda orquestração começa aqui" → modelo direto para
 `agentRegistry.js`.
- `apps/web/src/lib/permissions.js` — matriz `PERMISSIONS[role][module] → actions[]`, "fonte única
 de verdade" → modelo direto para `permissionModel.js`.

Isso fecha o gap **G-11** (Policy/Permission Layer inexistente como componente separado).

## 2. Componentes implementados

| Componente | Arquivo | Responsabilidade |
|---|---|---|
| Agent Registry | `agent-os-core/src/agentRegistry.js` | Registro declarativo de agentes (id, camada, domínio, autonomia atual/máxima, ativo); kill switch em memória (`definirAtivo`) |
| Permission Model | `agent-os-core/src/permissionModel.js` | Matriz `escopo[collection] → ações[]` por agente; `podeAgente()`/`exigirPermissao()` |
| Tool Registry | `agent-os-core/src/toolRegistry.js` | Mapa `agentId::toolName → função real de Service`; fail-closed (lança se tool não registrada) |
| Policy Layer | `agent-os-core/src/policyLayer.js` | Checkpoint único de autorização; gera `correlationId`/`actorId`; recusa estruturalmente ação cujo `nivelAcao` exceda `autonomiaAtual` do agente |
| Client Guard | `agent-os-core/src/clientGuard.js` | Proxy fail-closed sobre um cliente PocketBase-shaped, aplicando o Permission Model por método/collection antes de delegar à chamada real |
| Salutis Agent Adapter | `agent-os-core/src/salutisAgentAdapter.js` | Contrato único de entrada para um runtime/harness externo executar uma ação de agente (`executarAcaoDeAgente`) — envelope estruturado (`ok/dados/erro`), timeout, retry com backoff linear, classificação de erro permanente vs. transitório, idempotência best-effort em memória. Não depende de nenhum SDK de runtime externo |

Ver detalhe de API completo em [`AGENT-REGISTRY.md`](AGENT-REGISTRY.md) e
[`TOOL-REGISTRY.md`](TOOL-REGISTRY.md).

## 3. Componentes formalizados apenas em documento

Workflow Integration, Event Integration, State, Memory/Context e Observability avançada
reaproveitam infraestrutura já real e não exigem código próprio na fundação:

- **Event Integration**: `pb_hooks` + fila (`agent_fila_analise`) — a
 fundação não reimplementa, apenas autoriza (Policy Layer) antes do consumo da fila (ver
 `iopsFoundation.js`).
- **Workflow Integration**: `workflowEngine` real (22 workflows) — nenhum agente de autonomia LOW
 dispara workflow; quando um agente MEDIUM+ precisar, a chamada deve passar
 pelo mesmo Tool Registry, nunca invocar o `workflowEngine` diretamente sem tool registrada.
- **State/Memory/Context**: nenhum agente atual precisa de memória entre
 execuções além do que a fila/collection já persiste (`agent_fila_analise`,
 `agent_decisoes_cobertura`) — um mecanismo genérico é deliberadamente adiado
 (evita construir abstração sem um segundo caso de uso real para validá-la).
- **Observability**: reaproveita `apps/agent-runtime/src/metrics.js` — não duplicado.

## 4. Agent Lifecycle

Nascimento sempre em `autonomiaAtual = LOW` (imposto por `registrarAgente()` — não há como registrar
um agente já acima de LOW sem que `autonomiaMaxima` também permita, e a fundação não expõe nenhuma
função que eleve autonomia fora de uma mudança de código revisada). Desativação: `definirAtivo(id,
false)` — kill switch em memória, complementar (não substituto) ao kill switch de banco
(`IOPS-IMPLEMENTATION.md` §"Kill switch").

## 5. Casos reais de uso: IOPS e IESC

- **IOPS**: ver [`../AGENTS/IOPS.md`](context/AGENTS/IOPS.md) e
 `IOPS-IMPLEMENTATION.md` §8.2 (adaptação à fundação) — primeiro agente a usar `agent-os-core`,
 adaptado à fundação depois de já existir em produção-piloto.
- **IESC**: ver [`IESC-SPECIFICATION.md`](IESC-SPECIFICATION.md) — segundo agente de
 domínio, e o **primeiro a nascer já usando `agent-os-core` desde o primeiro commit**, sem passar por
 um período "sem fundação" como o IOPS. Confirma que a fundação é reutilizável por um
 segundo consumidor sem precisar de nenhuma alteração nos cinco componentes originais.
