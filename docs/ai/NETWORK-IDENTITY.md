# NETWORK-IDENTITY.md — Network Identity (Missão 017)

> Missão 017 — NETWORK IDENTITY + IWA FACTORY MIGRATION. Fecha PD-39 (Missão 015/016): a terceira
> noção de identidade nomeada em `AGENT-SCOPES.md` (Missão 016) — AGENT IDENTITY / DOMAIN
> AUTHORIZATION / **NETWORK IDENTITY** — que até esta missão permanecia PENDENTE.

## 1. DISCOVERY (CONFIRMADO — leitura direta de código, não inferido)

Antes desta missão, `apps/agent-runtime/src/aliasLoader.mjs` mapeava o especificador ESM
`@/lib/pocketbaseClient` SEMPRE para `pocketbaseClientOverride.js` — um cliente PocketBase
SINGLETON, autenticado (`ensureAuthenticated`) com a conta técnica do **IOPS**
(`AGENT_IOPS_TECH_EMAIL`/`AGENT_IOPS_TECH_PASSWORD`, via `env.js::loadEnv()`).

Isso afetava qualquer módulo de `apps/web/src` que importa `pb` **diretamente** (em vez de recebê-lo
por injeção de dependência), porque o alias resolve para o MESMO arquivo não importa quem fez o
import:

| Módulo que usa `pb` direto | Quem importa (transitivamente) | Agente afetado |
|---|---|---|
| `apps/web/src/lib/escalaEngine/resolver.js` (linha 21) | `escalaEngine/generator.js` → `index.js` (IOPS) **e** `iescIndex.js` (IESC) | **IOPS e IESC** |
| `apps/web/src/services/contratosService.js` (linha 12) | `iconIndex.js::iniciarToolsIcon()` | **ICON** |
| `apps/web/src/services/contratoDocumentoService.js` (linha 30) | `iconIndex.js::iniciarToolsIcon()` | **ICON** |

**Achado novo desta missão** (não documentado nas Missões 015/016): o problema já afetava o **IESC**
também, não só o ICON — `PD-39` (Missão 015) tinha sido registrado com escopo "conta técnica própria
do ICON", mas a causa raiz (`aliasLoader.mjs` → singleton) é genérica e já vazava para o IESC pelo
caminho do `escalaEngine`. Confirmado por leitura: `apps/web/src/lib/coverageEngine/*.js` (9
arquivos) foram varridos e **nenhum** importa `@/lib/pocketbaseClient` — o coverageEngine nunca foi
afetado, só o escalaEngine.

**Confirmado**: zero teste pré-existente (das Missões 002-016) exercitava `aliasLoader.mjs`,
`pocketbaseClientOverride.js` ou a resolução real do alias `@/` — nenhum `vitest.config.*` existe em
`apps/agent-runtime`, e nenhum arquivo de teste importava `env.js`/`pocketbaseClientOverride.js`
direta ou transitivamente. Isso significa que as mudanças desta missão não tinham nenhuma rede de
segurança automatizada pré-existente — os testes novos desta missão (`networkIdentityRegistry.test.js`,
`networkIdentityClient.test.js`, `networkIdentity.e2e.test.js`) são os PRIMEIROS desta área.

## 2. ARQUITETURA

```
ISA (isaOrchestration.js::invocarAgentes)
 -> Agent Identity (Agent Registry — Missão 005)
 -> agent-os-core::executarAcaoDeAgente (salutisAgentAdapter.js)
 -> Policy Layer (autorizarExecucaoAutomatica) — DENY aqui nunca toca rede
 -> agent-os-core::executarComoAgente(agentId, fn) [NOVO nesta missão]
 -> Tool Registry::chamarTool(agentId, tool,...)
 -> Service/Engine real (ex.: contratosService.js, escalaEngine/resolver.js)
 -> import pb from '@/lib/pocketbaseClient'
 -> aliasLoader.mjs [1 linha alterada nesta missão]
 -> networkIdentityClient.js [NOVO — o dispatcher]
 -> agent-os-core::obterAgenteAtual() (Missão 016, agora conectado)
 -> networkIdentityRegistry.js::obterClienteDeRede(agentId) [NOVO]
 -> cliente PocketBase JÁ EXISTENTE daquele agente
```

Dois pontos de entrada genéricos ligam `executarComoAgente` ao fluxo real — **nenhum outro arquivo
foi tocado** (`iopsAgent.js`/`iescAgent.js`/`iconAgent.js`/`isaOrchestration.js`/`isaCore.js`/nenhum
`{agent}Foundation.js` permanecem sem alteração de lógica):

1. `agent-os-core/src/salutisAgentAdapter.js::executarAcaoDeAgente` — cobre ICON (e qualquer futuro
 agente invocado pela ISA) genericamente, porque TODA invocação de agente pela ISA passa por aqui.
2. `apps/agent-runtime/src/engineTools.js::ceViaToolRegistry`/`precisaCoberturaViaToolRegistry` —
 cobre IOPS/IESC (que não são invocados pela ISA, e sim por loop/fila próprios).

**Nenhum cliente PocketBase novo é criado.** Cada agente já tinha o seu (`pocketbaseClientOverride.js::pb`
para o IOPS desde a Missão 004; `criarClienteAgente(...)` para IESC/ICON desde as Missões 006/015) —
esta missão só REGISTRA essa referência já existente em `networkIdentityRegistry.js`, uma linha
aditiva no bootstrap de cada agente (`index.js`/`iescIndex.js`/`iconIndex.js`).

## 3. CREDENTIAL RESOLUTION — separação mantida

`agentId` ≠ credential reference ≠ credential value — preservado exatamente como em
`AGENT-CREDENTIALS.md` (Missão 016): `networkIdentityRegistry.js` guarda uma REFERÊNCIA ao cliente
já autenticado (um objeto `{pb, ensureAuthenticated}`), nunca um nome de variável nem muito menos um
valor de senha. Nenhuma tool ou Service tem acesso a este registro — só o bootstrap de cada agente
(código confiável, nunca uma tool) chama `registrarClienteDeRede`.

**Avaliação do enunciado (seção 3): "avaliar se `.env` é suficiente para esta fase"** — CONFIRMADO
suficiente. O mecanismo de credencial em si (`.env` por agente, `env.js::loadEnvPara`) não mudou
nesta missão — o problema nunca foi COMO a credencial é lida, e sim QUAL cliente já autenticado é
usado por código que não recebe o cliente por parâmetro. Nenhum cofre externo foi introduzido —
avaliado e explicitamente não justificado nesta missão (nenhum secret hardcoded foi encontrado nesta
nem na missão anterior; ver `AGENT-CREDENTIALS.md` §4). PD-44 (Missão 016) permanece como avaliação
futura, não urgente.

## 4. IDENTITY CONTEXT — a conexão que faltava

`agent-os-core::agentExecutionContext.js` (`executarComoAgente`/`obterAgenteAtual`, criado e testado
na Missão 016, deliberadamente **não conectado** a nada de rede naquela missão) é agora consumido por
`networkIdentityClient.js` — esta é a conexão que a Missão 016 identificou como necessária e adiou
por prudência (não alterar o arquivo de rede já em uso pelo IOPS Shadow sem um desenho completo).

A identidade agora acompanha: **ISA → Agent Invocation (`executarAcaoDeAgente`) → Tool
(`chamarTool`, dentro do contexto) → Service/Engine (usa `pb` do alias) → Network Client
(`networkIdentityClient.js` resolve pelo contexto ativo)**. `agentId`/`actorId`/`correlationId` não
mudam de forma neste caminho — `correlationId`/`actorId` continuam vindo exclusivamente de
`autorizarExecucaoAutomatica` (Policy Layer), nunca do dispatcher de rede.

**"Nunca permitir que uma tool altere a identidade de execução"** (enunciado, seção 4) — verificado
por teste (`networkIdentityClient.test.js`, "identidade alterada"): um contexto aninhado
(`executarComoAgente` chamado de dentro de outro) fica ISOLADO ao seu próprio escopo — ao sair do
aninhamento, o contexto externo é restaurado automaticamente (comportamento nativo de
`AsyncLocalStorage.run`, já testado isoladamente na Missão 016 em `agentExecutionContext.test.js`).
Nenhuma tool tem acesso a `armazenamento` (a variável de `AsyncLocalStorage`) nem a qualquer função
que a modifique — só `executarComoAgente`, chamado exclusivamente pelos dois pontos de entrada da
seção 2 (código de infraestrutura, nunca uma tool).

## 5. IOPS / IESC / ICON — identidade de rede própria

Todos os três passam a registrar o PRÓPRIO cliente (já existente, nenhum novo) em
`networkIdentityRegistry.js`, no bootstrap:

- `index.js` (IOPS): `registrarClienteDeRede(IOPS_AGENT_ID, { pb, ensureAuthenticated })` — o
 singleton de `pocketbaseClientOverride.js`, o mesmo de sempre.
- `iescIndex.js` (IESC): `registrarClienteDeRede(IESC_AGENT_ID, { pb, ensureAuthenticated })` — o
 cliente já construído por `criarClienteAgente({techEmailVar:'AGENT_IESC_TECH_EMAIL',...})` desde
 a Missão 006.
- `iconIndex.js` (ICON): `registrarClienteDeRede(ICON_AGENT_ID, { pb, ensureAuthenticated })` — o
 cliente já construído por `criarClienteAgente({techEmailVar:'AGENT_ICON_TECH_EMAIL',...})` desde
 a Missão 015.

**Escopo mínimo / ausência de acesso cruzado / kill switch / auditoria** — todos preservados sem
alteração: escopo mínimo continua sendo `permissionModel.js::definirEscopo` (Domain Authorization,
inalterado); kill switch continua sendo `definirAtivo`/Policy Layer, que nega ANTES de qualquer
chamada de tool ou rede (provado em `networkIdentity.e2e.test.js`, "agente inativo: PolicyDenyError
acontece ANTES de qualquer chamada de rede — tool/cliente nunca são tocados"); auditoria
(`correlationId`/`actorId`) continua vindo do Policy Layer, verificada intacta em
`networkIdentity.e2e.test.js` ("auditoria permanece correta por agente, mesmo com Network Identity
no meio da cadeia").

**Prova de ausência de acesso cruzado** (`networkIdentityClient.test.js`,
`networkIdentity.e2e.test.js`): um agente, executando dentro do próprio contexto, só consegue
alcançar o próprio cliente de rede — nunca o de outro agente. Um agente SEM cliente de rede
registrado (identidade de rede ausente/inválida) recebe **DENY** (`NetworkIdentityError`) — nunca
usa silenciosamente o cliente de outro agente (nem o do IOPS como fallback implícito).

**PENDENTE, sem alteração desta missão**: a conta técnica real do ICON
(`AGENT_ICON_TECH_EMAIL`/`AGENT_ICON_TECH_PASSWORD` em `agentes_tecnicos`) nunca foi provisionada
(fato já registrado em `AGENT-CREDENTIALS.md`, Missão 016) — o mecanismo de identidade de rede
própria do ICON está pronto e testado, mas o bootstrap real (`iconIndex.js`) nunca foi exercitado
contra um PocketBase real nesta nem em nenhuma missão anterior.

## 6. CLIENT GUARD — defesa em profundidade (enunciado, seção 7)

A cadeia completa agora é: **AGENT IDENTITY** (Agent Registry) → **NETWORK IDENTITY**
(`networkIdentityClient.js`, esta missão) → **DOMAIN AUTHORIZATION** (`clientGuard.js::protegerCliente`,
inalterado) → **POLICY** (`policyLayer.js`, inalterado) → **PERMISSION** (`permissionModel.js`,
inalterado) → **TOOL** (`toolRegistry.js`, inalterado).

Qualquer inconsistência resulta em DENY, testado explicitamente:
- Identidade de rede ausente/inválida → `NetworkIdentityError` (novo, esta missão).
- Fora do escopo de domínio → `PermissaoNegadaError` (Client Guard, Missão 005 — testado nesta
 missão em composição com Network Identity: `networkIdentity.e2e.test.js`, "Client Guard, aplicado
 sobre o cliente resolvido por Network Identity, ainda bloqueia ação fora do escopo").
- Agente inativo/não registrado → `PolicyDenyError` (Policy Layer, Missão 005 — testado em
 composição: rede nunca é tocada quando a Policy nega).

## 7. NÃO FEITO nesta missão (fora de escopo, enunciado seção 11)

Nenhum cofre de segredos externo foi introduzido; nenhuma engine foi alterada
(`coverageEngine`/`escalaEngine` — zero linha tocada, confirmado por diff); `BPS-005` não foi
tocado; nenhum agente de domínio novo foi criado; nenhuma autonomia foi aumentada; WhatsApp em
produção não foi integrado.
