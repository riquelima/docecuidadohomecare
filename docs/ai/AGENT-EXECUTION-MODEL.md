# AGENT-EXECUTION-MODEL.md — Modelo de Execução de Agente (Missão 016)

> Descreve, de ponta a ponta, como uma execução de agente realmente acontece hoje no monorepo —
> tanto pela via "bootstrap próprio" (IOPS/IESC, filas/loop) quanto pela via "via ISA" (ICON,
> consulta síncrona). Nenhum modelo novo foi inventado nesta missão — este documento consolida o
> que já existia disperso em `AGENT-OS-ARCHITECTURE.md` (Missão 003), `ARCHITECTURE-IRMA-ISA.md`
> (Missão 010) e nos comentários de topo de `isaCore.js`/`isaOrchestration.js` (Missão 011).

## 1. Cadeia obrigatória (inalterada desde a Missão 005/007)

```
AGENT → POLICY → PERMISSION → TOOL → SERVICE/ENGINE → RESULT → AUDIT
```

Todo agente de domínio (IOPS/IESC/ICON) segue esta cadeia sem exceção, comprovado por leitura de
código (nenhum destes três importa PocketBase ou um Engine diretamente dentro do núcleo de decisão
— `iopsAgent.js`/`iescAgent.js`/`iconAgent.js` recebem tudo por injeção de dependência) e por teste
(`engineTools.test.js` "REGRESSAO ZERO", `iconTools.test.js` "tool deny").

## 2. Duas formas de disparo — mesma cadeia por baixo

| | IOPS/IESC (Missões 004/006/007) | ICON (Missão 015) |
|---|---|---|
| Disparo | Loop de fila (`queue.js::iniciarLoop`) consumindo `agent_fila_analise`/`agent_gatilho_iesc`, alimentadas por `pb_hooks` | Chamada síncrona via `isaCore.processarSolicitacao` → `isaOrchestration.invocarAgentes` |
| Quem decide "qual tool chamar" | O próprio bootstrap (`index.js`/`iescIndex.js`), hardcoded por processo | `isaOrchestration::escolherToolDeConsulta` — dinâmico, baseado no Tool Registry do agente |
| Quem gera o `correlationId` | `autorizarExecucao{X}()` (Policy Layer), consumido pelo processamento do item de fila | Mesmo — `autorizarExecucaoAutomatica` dentro de `executarAcaoDeAgente` |
| Onde a resposta é consolidada | Nenhuma "resposta" formal — o resultado vira uma linha em `agent_decisoes_cobertura`/`agent_analises_escala` | `isaResponse.js::consolidarResposta` — envelope estruturado devolvido ao chamador da ISA |

**A cadeia AGENT→POLICY→PERMISSION→TOOL→SERVICE/ENGINE→RESULT→AUDIT é idêntica nos dois casos** —
a diferença está inteiramente em COMO a execução é disparada (fila vs. chamada síncrona), nunca em
QUAIS camadas de governança são atravessadas.

## 3. Quem decide qual agente está executando (enunciado, seção 3)

Hoje, em CADA camada, "qual agente" é sempre um parâmetro explícito, nunca um estado ambiente
implícito:

- **Policy Layer** (`autorizarExecucaoAutomatica({agentId,...})`) — `agentId` sempre passado
 explicitamente pelo chamador (a própria `{agent}Foundation.js`).
- **Tool Registry** (`chamarTool(agentId, nome,...)` / `registrarTool(agentId, nome,...)`) —
 namespacing explícito por `agentId`, chave `${agentId}::${nome}`.
- **Client Guard** (`protegerCliente(pbBase, escopo, opts)`) — o `escopo` já é resolvido no momento
 em que `{agent}Foundation.js::protegerCliente{X}` é chamado; não há ambiguidade de "qual agente"
 em tempo de chamada de rede.

**Não existe hoje nenhuma ambiguidade de "qual agente está executando" nas camadas de
governança** — o único lugar onde a identidade do agente PODE divergir da identidade de quem
efetivamente realiza a chamada de rede é a NETWORK IDENTITY (ver `AGENT-SCOPES.md` §3) — um
problema diferente, tratado à parte.

## 4. Domínio de dados que cada agente pode ler

Determinado por `escopo` (`definirEscopo({collection: [acoes]})`), declarado uma vez no momento em
que `criarFundacaoAgente` é chamado (`AGENT-IDENTITY-FOUNDATION.md` §2) — nunca mutável em runtime.
Nenhuma mudança nesta missão: `iopsScope.js`/`iescScope.js`/`iconScope.js` permanecem exatamente
como estavam.

## 5. Quais tools cada agente pode usar

Determinado por `registrarTool(agentId, nome, executar, opts)` — só a própria `{agent}Tools.js`/
`engineTools.js` do agente registra suas tools; `chamarTool` é fail-closed (nunca cai em fallback
implícito) por `agentId` exato. Nesta missão, o único metadado novo é `recebeIdentidade` (ver
`AGENT-ID-PROPAGATION.md`) — puramente descritivo, não afeta a decisão de "quais tools existem para
qual agente".
