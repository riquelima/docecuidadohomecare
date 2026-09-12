# ISA Write Idempotency — Missão 041, Frente A

> Correção de enquadramento + implementação. A Missão 040 (`ISA-WRITE-CAPABILITY-ROADMAP.md`,
> §1) e a própria Missão 041 (enunciado, Frente A) partiram da premissa de que **não existe**
> uma camada de idempotência para escrita de domínio — apenas dedup de "mensagem de canal" — e
> que ela precisaria ser construída do zero. A investigação de código desta missão (evidência
> abaixo) mostra que essa premissa está **parcialmente errada**: o mecanismo atômico
> cross-processo já existe, é genérico e está provado desde a Missão 030. O gap real era mais
> estreito. Este documento registra a correção e a peça que de fato faltava.

## 1. O que já existia (FACT + TESTED, Missão 030 — nada disto foi criado nesta missão)

`executarAcaoDeAgente` (`apps/agent-os-core/src/salutisAgentAdapter.js`) é a primitiva de
execução **compartilhada por toda ação de agente** (não uma peça específica de canal/mensagem).
Assinatura real:

```js
executarAcaoDeAgente({ agentId, tool, acao, nivelAcao, args, idempotencyKey, timeoutMs, maxTentativas, retryDelayMs })
```

Se o chamador passa `idempotencyKey`, a função compõe `chaveCache =
\`${agentId}::${tool}::${idempotencyKey}\`` e consulta um `IdempotencyStore` injetável **antes**
de reexecutar a tool; em sucesso, grava o resultado nessa chave (nunca em falha — uma tentativa
falha deixa o claim `IN_PROGRESS` até expirar, por design, não por lacuna).

A implementação padrão (`criarIdempotencyStoreMemoria`) é um `Map` em processo. A implementação
real para produção multi-processo é `pocketbaseIdempotencyStore.js` (Missão 030, RT-001),
apoiada na collection `idempotency_keys` (migration `1787700300_237`) com **índice único em
`cache_key`** — o claim atômico entre processos é garantido pelo próprio SQLite subjacente ao
PocketBase (uma violação de unicidade decide a corrida, nunca lógica de aplicação). O teste
`pocketbaseIdempotencyStore.test.js` já prova isso, inclusive com uma corrida real
(`Promise.all` de duas instâncias) — **reexecutado nesta missão, 9/9 passando**, incluindo o
caso `corrida real (Promise.all, duas instancias) — exatamente UMA vence, a outra perde`.

**Correção de fato**: isso não é "dedup de mensagem de canal". O único chamador real hoje
(`isaWorkflowEngine.js:170`) usa `idempotencyKey` para não duplicar a execução do MESMO passo de
workflow dentro da MESMA execução (`\`${workflowId}::${stepId}::${correlationIdWorkflow}\``) — já
é uma ação de domínio (uma chamada de tool), só que com uma chave estreita demais para ser
reaproveitada com segurança fora desse caso específico.

## 2. O gap real, estreito, que esta missão fecha

Não faltava o mecanismo atômico. Faltava uma **convenção seguraa para construir a chave**
(`idempotencyKey`) de uma escrita de domínio genérica, amarrando-a a quatro dimensões que o
enunciado da Missão 041 exige explicitamente ("replay security"): **ator diferente, capability
diferente, alvo diferente, payload incompatível** nunca podem reaproveitar silenciosamente o
resultado em cache de uma escrita anterior sem relação com eles.

Sem essa convenção, uma futura tool de escrita poderia (por engano, não por má-fé) compor uma
`idempotencyKey` ingênua demais — por exemplo, apenas o nome da capability — e dois atores
diferentes agindo sobre alvos diferentes colidiriam na mesma chave de cache, com o segundo
recebendo silenciosamente o resultado do primeiro. Esse é o risco real de "replay indevido".

## 3. O que foi implementado (IMPLEMENTED + TESTED)

Novo módulo puro e aditivo: `apps/agent-os-core/src/domainWriteIdempotency.js`, exportado pelo
barrel `apps/agent-os-core/src/index.js`. **Não altera** `salutisAgentAdapter.js`, a migration do
PocketBase, ou qualquer mecanismo existente — apenas produz uma string a ser passada, sem
modificação, como o `idempotencyKey` de `executarAcaoDeAgente`.

- `gerarFingerprintPayload(payload)` — hash SHA-256 (hex, 32 chars) de uma serialização estável
 (chaves de objeto ordenadas, recursiva) do payload. Mesmo conteúdo, qualquer ordem de
 inserção de chaves → mesmo fingerprint sempre. `undefined`/`null` → mesmo fingerprint
 determinístico ("nenhum payload").
- `construirIdempotencyKeyEscrita({ actorId, capability, target, payload, nonceNegocio? })` —
 compõe `\`${actorId}::${capability}::${target}::${fingerprint}[::${nonceNegocio}]\``.
 Fail-closed: `actorId`/`capability`/`target` ausentes ou vazios lançam
 `DomainWriteIdempotencyError` (mesmo padrão de `permissionModel.js`/`policyLayer.js`/
 `approvalLayer.js` — nunca compõe uma chave parcial). `nonceNegocio` é um escape-hatch
 explícito, opcional, para quando o próprio domínio precisa de uma dimensão extra de distinção
 (ex.: duas correções legítimas e diferentes, no mesmo alvo, com o mesmo payload textual).
- Guard de tamanho: a coluna `cache_key` (migration 237) tem `max: 300`, e
 `executarAcaoDeAgente` ainda prefixa com `\`${agentId}::${tool}::\``. Uma chave que
 ultrapassaria `LIMITE_TAMANHO_CHAVE` (220 chars, com margem para esse prefixo) **lança**, em
 vez de truncar silenciosamente — truncar poderia colidir duas chaves logicamente distintas.
- Guard de profundidade (ISA-055 Frente X): a serialização estável usada por
 `gerarFingerprintPayload` é recursiva — um `payload` aninhado além de
 `LIMITE_PROFUNDIDADE_SERIALIZACAO` (50 níveis) **lança** `DomainWriteIdempotencyError`
 fail-closed, em vez de estourar a pilha de chamadas com um `RangeError` nativo não tratado.
 Nenhum payload de negócio realista (hoje sempre um objeto raso, ex.:
 `{observacoes:'<string>'}`) se aproxima desse limite — a guarda existe para proteger o reuso
 futuro deste módulo por qualquer nova escrita de domínio.

### Cobertura de teste (, 21 casos)

Determinismo (mesma entrada → mesma chave, independente da ordem de chaves do payload); não
colisão para ator diferente, capability diferente, alvo diferente, payload diferente e
`nonceNegocio` diferente (as exatas quatro dimensões do enunciado + o escape-hatch); tratamento
determinístico de payload ausente vs. `{}` (nunca a mesma chave); fail-closed para cada campo
obrigatório ausente ou vazio; guard de tamanho excedido lança em vez de truncar.

## 4. Evidência de execução (regressão completa, Missão 041)

| Pacote | Antes (baseline Missão 040) | Depois (Missão 041, Frente A) |
|---|---|---|
| `agent-os-core` | 120/120 | **137/137** (+17, zero regressão) |
| `agent-runtime` | 113 arquivos / 1228 + 1 skip | **113 arquivos / 1228 + 1 skip** (inalterado — nenhum arquivo deste pacote foi tocado) |

`node --check` limpo em `domainWriteIdempotency.js`, `index.js` (barrel) e no novo arquivo de
teste. Suíte executada via harness isolado (mesmo padrão das Missões 038/039/040 — `device_bash`
não roda `vitest` nativamente por incompatibilidade de binário nativo do `node_modules`
instalado via npm do Windows).

## 5. O que este módulo explicitamente NÃO faz (fora de escopo, por design)

Não decide SE uma escrita deve ocorrer (isso é `policyLayer`/`permissionModel`/
`isaAutonomyProfileModel`). Não decide SE precisa de aprovação (isso é `approvalLayer`). Não
persiste nada por si só (isso continua sendo o `IdempotencyStore` injetado em
`executarAcaoDeAgente`). Não está acoplado a nenhuma tool/capability específica — qualquer
escrita de domínio futura (Frente B e além) pode reusar a mesma função sem modificação.

## 6. Correção necessária em documento anterior

 (Missão 040, §1) afirma que "hoje `idempotencyStore.js`
(Missão 030) cobre dedup de MENSAGEM de canal (...) não idempotência de uma ESCRITA de domínio" —
ver nota de correção acrescentada naquele documento (§4) apontando para este documento.

## 7. Taxonomia de evidência

- FACT/TESTED: mecanismo atômico `executarAcaoDeAgente`+`IdempotencyStore` (Missão 030),
 incluindo a prova de corrida real, reexecutada e passando nesta missão.
- IMPLEMENTED/TESTED: `domainWriteIdempotency.js` e seus 17 testes, nesta missão.
- PROPOSED: nenhuma proposta pendente nesta frente — Frente A está fechada como IMPLEMENT.
