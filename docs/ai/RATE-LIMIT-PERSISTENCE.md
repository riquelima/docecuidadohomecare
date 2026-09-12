# RATE LIMIT PERSISTENCE — Missão 030

## Problema (RT-001, enunciado §6)

`apiChannelAdapter.js::criarRateLimiter` (Missão 012, reusado por `isaConversationalApi.js` e
`whatsappChannelAdapter.js`) é uma janela fixa em `Map` de processo. Com N instâncias atrás de um
load balancer, cada uma aplica o limite **isoladamente** — um ator malicioso ou um bug em loop pode
efetivamente multiplicar o limite configurado por N, só distribuindo requisições entre instâncias.

## Solução: `config.rateLimiter` injetável + janela fixa compartilhada via PocketBase

**Default inalterado**: os 3 adaptadores continuam criando `criarRateLimiter({limite, janelaMs})`
(em memória) quando nenhum `config.rateLimiter` é passado — zero regressão.

**Alternativa opt-in**: `rateLimitStore.js::criarRateLimiterPersistente(pb, {limite, janelaMs})`,
mesma interface (`async permitir(chave)`), sobre `rate_limit_state` (migration 238):

1. **Primeira requisição de uma janela**: `create({chave, janela_inicio, contagem:1})`. O índice
 único em (`chave`, `janela_inicio`) garante que, entre N instâncias tentando criar a MESMA linha
 ao mesmo tempo, exatamente UMA cria com sucesso.
2. **Requisições seguintes da mesma janela**: `update(id, {"contagem+": 1})` — modificador **nativo**
 do PocketBase que vira `UPDATE... SET contagem = contagem + 1` no próprio SQLite, nunca um
 read-modify-write de aplicação (que seria exatamente a mesma race condition que múltiplas
 instâncias tentariam explorar).

Os 3 pontos de chamada já eram `if (!rateLimiter.permitir(...))` dentro de funções `async` — a
mudança para `await rateLimiter.permitir(...)` é transparente tanto para o limitador em memória
(que devolve um boolean síncrono — `await` sobre um valor não-Promise simplesmente o resolve) quanto
para o persistente (que devolve uma Promise real).

## Limite conhecido, documentado (nunca escondido)

A checagem `contagem >= limite` ainda lê o valor **antes** do incremento atômico — há uma janela de
corrida estreita em que chamadas simultâneas exatamente no limiar do limite podem, no pior caso,
ultrapassá-lo em poucas unidades. Isto é uma característica aceita de limitadores de janela fixa
simples (mesmo princípio já documentado desde a Missão 024 em `isaNluRateLimiter.js`: "não
implementar otimização prematura complexa") — nunca um requisito de exclusão mútua perfeita, ao
contrário da idempotência (`IDEMPOTENCY-PERSISTENCE.md`), onde a unicidade é absoluta.

## Prova empírica

O modificador `contagem+` e a rejeição por unicidade em (`chave`, `janela_inicio`) foram validados
contra um PocketBase 0.38.0 real: `PATCH.../records/:id` com `{"contagem+":1}` incrementou
`1 → 2` no próprio banco; um segundo `create` com a mesma (`chave`, `janela_inicio`) foi rejeitado
com `validation_not_unique` em ambos os campos do índice composto.

## Testes (`test/rateLimitStore.test.js`, 5 testes)

Permite até o limite, nega a partir daí, na mesma janela; chaves diferentes têm contadores
independentes; **prova central** (enunciado §6) — duas instâncias (`criarRateLimiterPersistente`
chamado duas vezes, simulando dois processos) compartilhando o mesmo `pb` NUNCA juntas ultrapassam o
limite configurado (6 chamadas intercaladas entre as duas instâncias com limite 3 → resultado exato
`[true,true,true,false,false,false]`, nunca `3` aprovações POR instância); corrida de criação
simultânea da primeira requisição de uma janela nunca duplica a linha; janelas diferentes têm
contadores independentes. `test/apiChannelAdapter.test.js` (+1 teste): `config.rateLimiter`
substitui o limitador em memória de forma transparente para o adaptador.

## Rollback

`migrate down` reverte `rate_limit_state` (migration 238) — é a única das 7 collections com
`deleteRule` não-nulo (linhas antigas são podáveis por design, nunca precisam de histórico
permanente). Em runtime, omitir `config.rateLimiter` volta ao limitador em memória.
