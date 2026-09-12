# IDEMPOTENCY PERSISTENCE — Missão 030

## Problema (RT-001, enunciado §5)

`salutisAgentAdapter.js::executarAcaoDeAgente` (agent-os-core) usava um `Map` de processo
(`cacheIdempotencia`) para deduplicar execuções pela mesma chave lógica. Duas instâncias do
`agent-runtime` (ex.: dois pods atrás de um load balancer) tinham `Map`s **completamente
independentes** — a MESMA chave de idempotência podia ser aceita duas vezes, uma em cada instância,
executando a ação de negócio duas vezes. Isso é exatamente o cenário que o enunciado proíbe:
"processo A ≠ processo B mas ambos enxergam a mesma chave de idempotência."

## Solução: `IdempotencyStore` injetável + garantia atômica real via índice único

`salutisAgentAdapter.js` foi refatorado para depender de uma interface (`has`/`get`/`set`,
assíncrona) em vez do `Map` diretamente:

```js
criarIdempotencyStoreMemoria() // default — mesmo Map de sempre, atrás da nova interface
definirIdempotencyStore(store) // injeta uma implementação alternativa
obterIdempotencyStoreAtual() // inspeção/teste
```

`pocketbaseIdempotencyStore.js` (agent-runtime) implementa `criarIdempotencyStorePocketBase(pb,
{claimStaleMs = 30000})` sobre `idempotency_keys` (migration 237):

- **`set`/claim**: `pb.collection('idempotency_keys').create({cache_key, status:'IN_PROGRESS',...})`.
 O índice **único** em `cache_key` é o mecanismo de atomicidade — não uma otimização. Duas
 instâncias tentando criar a MESMA chave ao mesmo tempo: uma cria, a outra recebe
 `validation_not_unique` e trata isso como "outro processo já está executando" (nunca re-executa).
- **`has`/`get`**: lê a linha existente; se `status === 'COMPLETED'`, retorna o resultado cacheado
 (nunca reexecuta); se `status === 'IN_PROGRESS'` e mais recente que `claimStaleMs`, trata como
 "ainda em progresso em outro processo" (nunca reexecuta); se `IN_PROGRESS` e mais velho que
 `claimStaleMs`, trata como **claim abandonado** (o executor original provavelmente crashou) e
 permite reclamar — mesmo padrão usado por sistemas de idempotência em produção (ex.: Stripe).
- Nunca persiste o payload de negócio bruto (`valor.dados` completo) — só o suficiente para
 servir um cache-hit (separação Business Data / Agent Operational State,
 `OPERATIONAL-STATE-ARCHITECTURE.md` §2).
- **Atualização (ISA-055 Frente R)**: achado real — a projeção original descartava TODO `dados`,
 incluindo os poucos campos de controle (`ok`/`estado`/`motivo`) que `isaResultModel.js` usa para
 classificar domínio/negócio (`classificarDominio`/`classificarNegocio`). Um replay servido do
 cache perdia essa classificação (`dominio === null` → `BUSINESS_OUTCOME.FAILED`, mesmo quando a
 execução original teve sucesso de negócio) — uma regressão funcional introduzida pela própria
 proteção de privacidade. Corrigido: `set()` agora extrai e persiste uma projeção mínima e segura
 (`classificacaoDominio`: somente `ok`/`estado`/`motivo`, nunca o restante de `dados`) e
 `projetarResultado()` a reconstrói como `dados` no resultado servido do cache — a classificação
 de domínio/negócio sobrevive ao replay sem que nenhum payload de negócio seja persistido.

## Prova empírica (não apenas simulada)

A unicidade de `cache_key` foi validada contra um binário PocketBase 0.38.0 **real**, rodando de
verdade em um diretório de dados descartável: um `create` duplicado retorna
`{status:400, data:{data:{cache_key:{code:'validation_not_unique'}}}}` — exatamente o formato que
`pocketbaseIdempotencyStore.js` trata como "perdeu a corrida, não é um erro real."

## Testes (`test/pocketbaseIdempotencyStore.test.js`, 13 testes)

Cache-hit em `COMPLETED`; claim ainda válido em `IN_PROGRESS` (nunca reexecuta); claim expirado
(`claimStaleMs`) é reclamável; corrida simultânea de duas "instâncias" tentando `set` a mesma chave
— exatamente uma vence. +4 testes (ISA-055 Frente R): classificação de domínio sobrevive ao
replay servido do cache; nenhum campo de `dados` além de `ok`/`estado`/`motivo` é persistido
(prova negativa contra vazamento de payload de negócio). `test/salutisAgentAdapter.test.js` (+4 testes): default continua sendo o
`Map` em memória; store customizado é genuinamente usado quando injetado; store inválido (sem
`has`/`get`/`set`) é rejeitado com erro claro; `_resetCacheIdempotenciaParaTeste()` continua
funcionando com qualquer store.

## Rollback

`migrate down` reverte `idempotency_keys` (migration 237). Em runtime,
`definirIdempotencyStore(criarIdempotencyStoreMemoria())` volta ao comportamento pré-Missão-030 sem
reiniciar o processo.
