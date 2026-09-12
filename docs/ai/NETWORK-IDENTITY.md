# Network Identity

> A terceira noção de identidade nomeada em `AGENT-SCOPES.md` — AGENT IDENTITY / DOMAIN
> AUTHORIZATION / **NETWORK IDENTITY**. Fecha PD-39.

## 1. O problema que a Network Identity resolve

`apps/agent-runtime/src/aliasLoader.mjs` mapeia o especificador ESM `@/lib/pocketbaseClient`. Sem um
dispatcher por agente, esse alias resolveria SEMPRE para `pocketbaseClientOverride.js` — um cliente
PocketBase SINGLETON, autenticado (`ensureAuthenticated`) com a conta técnica do **IOPS**
(`AGENT_IOPS_TECH_EMAIL`/`AGENT_IOPS_TECH_PASSWORD`, via `env.js::loadEnv()`).

Isso atinge qualquer módulo de `apps/web/src` que importa `pb` **diretamente** (em vez de recebê-lo
por injeção de dependência), porque o alias resolve para o MESMO arquivo não importa quem fez o
import:

| Módulo que usa `pb` direto | Quem importa (transitivamente) | Agente afetado |
|---|---|---|
| `apps/web/src/lib/escalaEngine/resolver.js` (linha 21) | `escalaEngine/generator.js` → `index.js` (IOPS) **e** `iescIndex.js` (IESC) | **IOPS e IESC** |
| `apps/web/src/services/contratosService.js` (linha 12) | `iconIndex.js::iniciarToolsIcon()` | **ICON** |
| `apps/web/src/services/contratoDocumentoService.js` (linha 30) | `iconIndex.js::iniciarToolsIcon()` | **ICON** |

O alcance é mais amplo do que o escopo original de `PD-39` ("conta técnica própria do ICON") sugeria:
a causa raiz (`aliasLoader.mjs` → singleton) é genérica e vaza também para o **IESC**, pelo caminho
do `escalaEngine`. O `coverageEngine` nunca é afetado: dos 9 arquivos em
`apps/web/src/lib/coverageEngine/`, **nenhum** importa `@/lib/pocketbaseClient`.

## 2. ARQUITETURA

```
ISA (isaOrchestration.js::invocarAgentes)
 -> Agent Identity (Agent Registry)
 -> agent-os-core::executarAcaoDeAgente (salutisAgentAdapter.js)
 -> Policy Layer (autorizarExecucaoAutomatica) — DENY aqui nunca toca rede
 -> agent-os-core::executarComoAgente(agentId, fn)
 -> Tool Registry::chamarTool(agentId, tool,...)
 -> Service/Engine real (ex.: contratosService.js, escalaEngine/resolver.js)
 -> import pb from '@/lib/pocketbaseClient'
 -> aliasLoader.mjs
 -> networkIdentityClient.js (o dispatcher)
 -> agent-os-core::obterAgenteAtual()
 -> networkIdentityRegistry.js::obterClienteDeRede(agentId)
 -> cliente PocketBase daquele agente
```

Dois pontos de entrada genéricos ligam `executarComoAgente` ao fluxo real. Nenhum agente de domínio
precisa conhecer o dispatcher — `iopsAgent.js`, `iescAgent.js`, `iconAgent.js`,
`isaOrchestration.js`, `isaCore.js` e os `{agent}Foundation.js` não carregam nenhuma lógica de
identidade de rede:

1. `agent-os-core/src/salutisAgentAdapter.js::executarAcaoDeAgente` — cobre ICON (e qualquer futuro
 agente invocado pela ISA) genericamente, porque TODA invocação de agente pela ISA passa por aqui.
2. `apps/agent-runtime/src/engineTools.js::ceViaToolRegistry`/`precisaCoberturaViaToolRegistry` —
 cobre IOPS/IESC (que não são invocados pela ISA, e sim por loop/fila próprios).

**Nenhum cliente PocketBase novo é criado.** Cada agente já tem o seu (`pocketbaseClientOverride.js::pb`
para o IOPS; `criarClienteAgente(...)` para IESC/ICON) — a identidade de rede apenas REGISTRA essa
referência em `networkIdentityRegistry.js`, uma linha aditiva no bootstrap de cada agente
(`index.js`/`iescIndex.js`/`iconIndex.js`).

## 3. CREDENTIAL RESOLUTION — separação mantida

`agentId` ≠ credential reference ≠ credential value — preservado exatamente como em
`AGENT-CREDENTIALS.md`: `networkIdentityRegistry.js` guarda uma REFERÊNCIA ao cliente já
autenticado (um objeto `{pb, ensureAuthenticated}`), nunca um nome de variável nem muito menos um
valor de senha. Nenhuma tool ou Service tem acesso a este registro — só o bootstrap de cada agente
(código confiável, nunca uma tool) chama `registrarClienteDeRede`.

**`.env` por agente é suficiente para esta fase.** O mecanismo de credencial em si (`.env` por
agente, `env.js::loadEnvPara`) não muda por causa da identidade de rede — o problema nunca foi COMO
a credencial é lida, e sim QUAL cliente já autenticado é usado por código que não recebe o cliente
por parâmetro. Nenhum cofre externo é usado, e nenhum secret hardcoded existe no caminho descrito
aqui (ver `AGENT-CREDENTIALS.md` §4). PD-44 permanece como avaliação futura, não urgente.

## 4. IDENTITY CONTEXT — a conexão entre identidade e rede

`agent-os-core::agentExecutionContext.js` (`executarComoAgente`/`obterAgenteAtual`) é consumido por
`networkIdentityClient.js`. É essa ligação que faz a identidade acompanhar toda a cadeia: **ISA →
Agent Invocation (`executarAcaoDeAgente`) → Tool (`chamarTool`, dentro do contexto) → Service/Engine
(usa `pb` do alias) → Network Client (`networkIdentityClient.js` resolve pelo contexto ativo)**.
`agentId`/`actorId`/`correlationId` não mudam de forma neste caminho —
`correlationId`/`actorId` continuam vindo exclusivamente de `autorizarExecucaoAutomatica` (Policy
Layer), nunca do dispatcher de rede.

Nenhuma tool tem acesso a `armazenamento` (a variável de `AsyncLocalStorage`) nem a qualquer função que a modifique — só `executarComoAgente`, chamado exclusivamente pelos dois pontos de entrada da seção 2 (código de infraestrutura, nunca uma tool).

## 5. IOPS / IESC / ICON — identidade de rede própria

Todos os três registram o PRÓPRIO cliente (o que já existe, nenhum novo) em
`networkIdentityRegistry.js`, no bootstrap:

- `index.js` (IOPS): `registrarClienteDeRede(IOPS_AGENT_ID, { pb, ensureAuthenticated })` — o
 singleton de `pocketbaseClientOverride.js`.
- `iescIndex.js` (IESC): `registrarClienteDeRede(IESC_AGENT_ID, { pb, ensureAuthenticated })` — o
 cliente construído por `criarClienteAgente({techEmailVar:'AGENT_IESC_TECH_EMAIL',...})`.
- `iconIndex.js` (ICON): `registrarClienteDeRede(ICON_AGENT_ID, { pb, ensureAuthenticated })` — o
 cliente construído por `criarClienteAgente({techEmailVar:'AGENT_ICON_TECH_EMAIL',...})`.

Um agente SEM cliente de rede registrado (identidade de rede ausente/inválida) recebe **DENY** (`NetworkIdentityError`) — nunca usa silenciosamente o cliente de outro agente (nem o do IOPS como fallback implícito).

**PENDENTE**: a conta técnica real do ICON
(`AGENT_ICON_TECH_EMAIL`/`AGENT_ICON_TECH_PASSWORD` em `agentes_tecnicos`) nunca foi provisionada
(fato também registrado em `AGENT-CREDENTIALS.md`) — o mecanismo de identidade de rede própria do
ICON existe, mas o bootstrap real (`iconIndex.js`) nunca foi exercitado contra um PocketBase real.

## 6. CLIENT GUARD — defesa em profundidade

A cadeia completa é: **AGENT IDENTITY** (Agent Registry) → **NETWORK IDENTITY**
(`networkIdentityClient.js`) → **DOMAIN AUTHORIZATION** (`clientGuard.js::protegerCliente`) →
**POLICY** (`policyLayer.js`) → **PERMISSION** (`permissionModel.js`) → **TOOL**
(`toolRegistry.js`).

Qualquer inconsistência resulta em DENY:
- Identidade de rede ausente/inválida → `NetworkIdentityError`.
- Agente inativo/não registrado → `PolicyDenyError` (Policy Layer) — a rede nunca é tocada quando a
 Policy nega.

## 7. Limites

A identidade de rede não introduz nenhum cofre de segredos externo, não altera
`coverageEngine`/`escalaEngine`, não toca `BPS-005`, não cria nenhum agente de domínio, não aumenta
a autonomia de ninguém e não integra WhatsApp em produção.
