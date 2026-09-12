# EXECUTION-IDENTITY.md — Identity Context em Execução (Missão 017)

> Complementa `AGENT-EXECUTION-MODEL.md` (Missão 016 — as duas formas de disparo, fila vs. via ISA,
> sobre a mesma cadeia AGENT→POLICY→PERMISSION→TOOL→SERVICE/ENGINE→RESULT→AUDIT) descrevendo,
> especificamente, COMO a identidade de execução (`agent-os-core::agentExecutionContext.js`, criada
> na Missão 016) passou a ser propagada de fato nesta missão.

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

- Uma tool não tem acesso à API que criaria ou alteraria um contexto (`executarComoAgente` só é chamado pelos dois pontos genéricos da tabela acima, nunca por uma tool).

## 4. O que continua fora desta missão

`iopsAgent.js`/`iescAgent.js`/`iconAgent.js` continuam recebendo `pb`/`ce`/`precisaCobertura` por
injeção de dependência, exatamente como desde as Missões 004-015 — nenhuma dessas assinaturas
mudou. O contexto de execução resolve QUAL cliente de rede um Service/Engine usa quando ele importa
`pb` diretamente pelo alias (não quando recebe por parâmetro) — os dois modelos continuam coexistindo
sem conflito, porque a injeção de dependência sempre tem precedência (o `pb`/`pbProtegido` passado
explicitamente nunca passa pelo dispatcher).
