# TOOL-GOVERNANCE.md — Governança de Tools e Cadeia de Execução (Missão 007, Etapas 2/3)

> **IMPLEMENTADO.** Documenta (a) a migração de IOPS/IESC do import direto de Engine para o Tool
> Registry, e (b) a cadeia obrigatória `AGENT→POLICY→PERMISSION→TOOL→SERVICE/ENGINE→RESULT→AUDIT` já
> em vigor desde a Missão 005, agora com um segundo ponto de aplicação real (Etapa 2) além do
> Salutis Agent Adapter (Missão 006). Ver também `TOOL-REGISTRY.md` (referência de API) e
> `AGENT-GOVERNANCE.md` (Policy Layer).

## 1. Discovery (feito antes de qualquer alteração, conforme exigido pelo enunciado)

Mapeamento de **todas** as chamadas diretas a Services/Engines restantes em `apps/agent-runtime`
antes desta etapa (grep + leitura completa de `iopsAgent.js`/`iescAgent.js`/`index.js`/`iescIndex.js`):

| Chamada direta | Onde | Natureza |
|---|---|---|
| `ce.buscarDisponiveis(...)` | `iopsAgent.js::avaliarTurno` | leitura de candidatos (coverageEngine) |
| `ce.calcularRanking(...)` | `iopsAgent.js::avaliarTurno` | cálculo de ranking (coverageEngine) |
| `ce.explicar(...)` | `iopsAgent.js::avaliarTurno` | explicabilidade da decisão (coverageEngine) |
| `precisaCobertura(...)` | `iopsAgent.js::processarItemFila` / `iescAgent.js::analisarPacienteData` | decisão de necessidade de cobertura (escalaEngine) |

**Nenhuma outra chamada de Service/Engine de negócio existia fora dessas 4.** Chamadas a
`pb.collection(x)` (acesso a dado via PocketBase) ficam **fora** deste escopo — já eram governadas
pelo Client Guard/Permission Model desde a Missão 005 e continuam exatamente como estavam; esta etapa
trata exclusivamente da camada de Service/Engine de domínio.

## 2. Como a migração foi feita sem alterar o núcleo já testado

`iopsAgent.js`/`iescAgent.js` sempre receberam `ce`/`precisaCobertura` **por injeção de dependência**
(desenho original da Missão 004, preservado sem exceção nas Missões 005/006) — nunca um `import`
estático do Engine real dentro desses dois arquivos. Isso torna a migração inteiramente uma mudança
de **bootstrap**: `index.js` (IOPS) e `iescIndex.js` continuam importando o Engine real
dinamicamente, mas agora (a) registram-no no Tool Registry uma única vez
(`registrarToolsEngine(agentId, {ce, precisaCobertura})`) e (b) passam adiante um **wrapper** com a
mesma forma (`ceViaToolRegistry(agentId)` / `precisaCoberturaViaToolRegistry(agentId)`), cujos
métodos chamam `chamarTool(agentId, nome,...args)` por baixo. **Zero linha de `iopsAgent.js` ou
`iescAgent.js` foi alterada** para esta migração (a única mudança nesses dois arquivos, o `await`
descrito em §4, foi uma correção de bug pré-existente, não parte da migração em si).

Código novo: `apps/agent-runtime/src/engineTools.js`. Cada agente registra sua **própria** cópia das
mesmas 4 tools (`IOPS::buscarDisponiveis`, `IESC::buscarDisponiveis`, etc.) — chave
`${agentId}::${nome}` já desenhada para isso desde a Missão 005 (`TOOL-REGISTRY.md` §"Chave de
registro"), preservando isolamento/allowlist por agente mesmo apontando para a mesma função real.

## 3. Cadeia obrigatória de execução (Etapa 3 — Policy/Authorization sem bypass)

```
AGENT (iopsAgent.js/iescAgent.js)
 │
 ▼
POLICY — autorizarExecucaoIops/autorizarExecucaoIesc → autorizarExecucaoAutomatica
 │ (agent-os-core/policyLayer.js — nega por padrão, gera correlationId/actorId)
 ▼
PERMISSION — protegerClienteIops/Iesc (Client Guard) → permissionModel.js
 │ (nega por padrão qualquer collection/ação fora do escopo declarado)
 ▼
TOOL — chamarTool(agentId, nome,...args) (toolRegistry.js)
 │ (fail-closed: lança se a tool não estiver registrada PARA ESTE agentId)
 ▼
SERVICE/ENGINE — coverageEngine/escalaEngine reais (nunca reimplementados)
 │
 ▼
RESULT — retorno síncrono ou assíncrono do Engine, propagado ao chamador
 │
 ▼
AUDIT — timeline_events (actor, correlationId, decisao_id/analise_id — Etapa 5)
```

**Nenhum ponto desta cadeia pode ser pulado por um agente**: o cliente PocketBase que o código de
domínio recebe é sempre o proxy do Client Guard (nunca o cliente cru), e o Engine que o código de
domínio recebe é sempre o wrapper do Tool Registry (nunca o `import` direto) — não existe um caminho
de código, em `iopsAgent.js`/`iescAgent.js`, que alcance dado ou Engine sem atravessar as duas
camadas. Isso é verificado por teste (`engineTools.test.js`, "REGRESSAO ZERO" — ver §5) e por leitura
de código (nenhum `import` estático de `coverageEngine`/`escalaEngine`/`pocketbase` dentro desses dois
arquivos).

**Negar por padrão em cada camada, independentemente**: `permissionModel.js` nega por escopo ausente;
`toolRegistry.js` nega por tool não registrada; `policyLayer.js` nega por nível de autonomia excedido
ou agente inativo. As três negações são fail-closed e independentes — a falha de uma não abre uma
brecha nas outras (defesa em profundidade, mesmo princípio de `AGENT-GOVERNANCE.md` §10/D-023).

## 4. Achado crítico durante a migração: mismatch síncrono/assíncrono (auto-descoberto)

`chamarTool` é **sempre** `async` (contrato do Tool Registry desde a Missão 005 — sempre retorna uma
Promise, mesmo quando a função real por trás é síncrona). O `coverageEngine.calcularRanking`/
`.explicar` **reais são síncronos**, e `iopsAgent.js::avaliarTurno` os chamava **sem `await`**
(correto enquanto `ce` era o Engine real direto — passou a estar incorreto assim que `ce` se tornou o
wrapper do Tool Registry, porque `rank`/`explic` viravam objetos `Promise` não resolvidos, e
`rank.ok`/`rank.dados` retornavam `undefined`).

Detectado pelo próprio teste de regressão desta etapa (`engineTools.test.js`), **antes** de qualquer
execução real, com a asserção `expected '' to be 'cd_2'`. **Corrigido** adicionando `await` antes das
duas chamadas em `avaliarTurno` — seguro porque `await` sobre um valor que já não é uma Promise
resolve imediatamente para esse valor (sem alterar o comportamento dos testes pré-existentes que usam
duplos de teste síncronos). Registrado como **D-028** em `DECISIONS.md`.

## 5. Testes (Etapa 8, cobertura desta etapa)

 (8 testes): registro idempotente e isolado por agente;
`chamarTool` fail-closed para tool não registrada; e dois blocos `REGRESSAO ZERO` provando que
`processarItemFila` (IOPS) e `analisarPacienteData` (IESC) produzem **resultados idênticos** ao
rodarem com o Engine real direto vs. com o wrapper do Tool Registry — é este segundo bloco que
capturou o bug do §4. 69/69 testes de `apps/agent-runtime` passando após a correção (verificado nesta
sessão).

## 6. O que esta etapa explicitamente NÃO fez

Nenhum novo Service/Engine foi criado ou duplicado (`registrarToolsEngine` sempre recebe a função real
por parâmetro, nunca reimplementa nada); nenhuma permissão nova foi concedida a IOPS/IESC além do que
já existia via `iopsScope.js`/`iescScope.js`; nenhum bypass do Policy Layer foi introduzido — a cadeia
completa (§3) é obrigatória em todo caminho de execução, sem exceção "de conveniência".
