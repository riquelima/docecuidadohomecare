# EXECUTION-IDENTITY.md — Identity Context em Execução (Missão 017)

> Complementa `AGENT-EXECUTION-MODEL.md` (Missão 016 — as duas formas de disparo, fila vs. via ISA,
> sobre a mesma cadeia AGENT→POLICY→PERMISSION→TOOL→SERVICE/ENGINE→RESULT→AUDIT) descrevendo,
> especificamente, COMO a identidade de execução (`agent-os-core::agentExecutionContext.js`, criada
> na Missão 016) passou a ser propagada de fato nesta missão.

## 1. O que já existia (Missão 016, sem alteração de comportamento)

`executarComoAgente(agentId, fn)` / `obterAgenteAtual()` — `AsyncLocalStorage`, testado
isoladamente em `agentExecutionContext.test.js` (10 testes, Missão 016, inalterados): nesting
correto, isolamento entre execuções concorrentes, suporte a função síncrona/assíncrona, propagação
de exceção sem vazar contexto.

## 2. O que esta missão conectou (2 pontos genéricos, nenhum arquivo de agente tocado)

| Onde | O que muda | Agentes cobertos |
|---|---|---|
| `agent-os-core/src/salutisAgentAdapter.js::executarAcaoDeAgente` | `chamarTool(...)` passa a rodar dentro de `executarComoAgente(agentId, () => chamarTool(...))` | ICON (via ISA) — e qualquer agente futuro invocado pela ISA |
| `apps/agent-runtime/src/engineTools.js::ceViaToolRegistry`/`precisaCoberturaViaToolRegistry` | Mesmo padrão, para as 4 tools de engine | IOPS, IESC |

Nenhuma linha de `iopsAgent.js`, `iescAgent.js`, `iconAgent.js`, `isaOrchestration.js`, `isaCore.js`
ou de qualquer `{agent}Foundation.js` foi alterada — a mudança é inteiramente nos DOIS pontos de
entrada acima, que já eram os únicos lugares onde `chamarTool` é invocado a partir de infraestrutura
genérica (não de código de domínio).

## 3. Garantias verificadas por teste

- **Identidade acompanha a cadeia real** (`networkIdentity.e2e.test.js`): uma tool que internamente
 usa um cliente de rede resolvido pelo contexto (`networkIdentityClient.js`) recebe o cliente
 CORRETO do agente que a invocou, através da cadeia completa `executarAcaoDeAgente` real (a mesma
 função que `isaOrchestration.js::invocarAgentes` usa).
- **Isolamento entre agentes, inclusive aninhado** (`networkIdentityClient.test.js`, "identidade
 alterada"): um contexto aninhado nunca vaza para fora de si mesmo — ao sair, o contexto anterior é
 restaurado automaticamente. Uma tool não tem acesso à API que criaria ou alteraria um contexto
 (`executarComoAgente` só é chamado pelos dois pontos genéricos da tabela acima, nunca por uma
 tool).
- **Isolamento entre execuções concorrentes** (`networkIdentityClient.test.js`): `Promise.all` com
 dois agentes diferentes nunca faz um enxergar o cliente do outro.
- **Auditoria não regride** (`networkIdentity.e2e.test.js`): `correlationId`/`actorId`, que já
 vinham exclusivamente do Policy Layer (Missão 005, inalterado), continuam corretos por agente após
 a adição do wrap de contexto — o wrap não interfere na auditoria porque `autorizarExecucaoAutomatica`
 roda ANTES do wrap, na mesma ordem de sempre.
- **Kill switch nunca é contornado pela mudança**: `PolicyDenyError` (agente inativo) acontece antes
 de `executarComoAgente`/`chamarTool` serem sequer chamados — nenhuma tool, e portanto nenhum
 cliente de rede, é tocado quando a Policy nega (`networkIdentity.e2e.test.js`).

## 4. O que continua fora desta missão

`iopsAgent.js`/`iescAgent.js`/`iconAgent.js` continuam recebendo `pb`/`ce`/`precisaCobertura` por
injeção de dependência, exatamente como desde as Missões 004-015 — nenhuma dessas assinaturas
mudou. O contexto de execução resolve QUAL cliente de rede um Service/Engine usa quando ele importa
`pb` diretamente pelo alias (não quando recebe por parâmetro) — os dois modelos continuam coexistindo
sem conflito, porque a injeção de dependência sempre tem precedência (o `pb`/`pbProtegido` passado
explicitamente nunca passa pelo dispatcher).
