# Rate Limit Persistence

## Problema (RT-001)

`apiChannelAdapter.js::criarRateLimiter` (reusado por `isaConversationalApi.js` e
`whatsappChannelAdapter.js`) é uma janela fixa em `Map` de processo. Com N instâncias atrás de um
load balancer, cada uma aplica o limite **isoladamente** — um ator malicioso ou um bug em loop pode
efetivamente multiplicar o limite configurado por N, só distribuindo requisições entre instâncias.

## Solução: `config.rateLimiter` injetável + janela fixa compartilhada via PocketBase

**Default**: os 3 adaptadores criam `criarRateLimiter({limite, janelaMs})` (em memória) quando
nenhum `config.rateLimiter` é passado — o comportamento nesse caso é idêntico ao de antes de a
persistência existir.

**Alternativa opt-in**: `rateLimitStore.js::criarRateLimiterPersistente(pb, {limite, janelaMs})`,
mesma interface (`async permitir(chave)`), sobre `rate_limit_state` (migration 238):

1. **Primeira requisição de uma janela**: `create({chave, janela_inicio, contagem:1})`. O índice
 único em (`chave`, `janela_inicio`) garante que, entre N instâncias tentando criar a MESMA linha
 ao mesmo tempo, exatamente UMA cria com sucesso.
2. **Requisições seguintes da mesma janela**: `update(id, {"contagem+": 1})` — modificador **nativo**
 do PocketBase que vira `UPDATE... SET contagem = contagem + 1` no próprio SQLite, nunca um
 read-modify-write de aplicação (que seria exatamente a mesma race condition que múltiplas
 instâncias tentariam explorar).

Os 3 pontos de chamada ficam dentro de funções `async` e usam
`await rateLimiter.permitir(...)` — transparente tanto para o limitador em memória
(que devolve um boolean síncrono — `await` sobre um valor não-Promise simplesmente o resolve) quanto
para o persistente (que devolve uma Promise real).

## Limite conhecido, documentado (nunca escondido)

A checagem `contagem >= limite` ainda lê o valor **antes** do incremento atômico — há uma janela de
corrida estreita em que chamadas simultâneas exatamente no limiar do limite podem, no pior caso,
ultrapassá-lo em poucas unidades. Isto é uma característica aceita de limitadores de janela fixa
simples — o mesmo princípio de `isaNluRateLimiter.js`: não implementar otimização prematura
complexa. Não é um requisito de exclusão mútua perfeita, ao contrário da idempotência
(`IDEMPOTENCY-PERSISTENCE.md`), onde a unicidade é absoluta.

## Comportamento do PocketBase em que isto se apoia

`PATCH.../records/:id` com `{"contagem+":1}` incrementa o valor no próprio banco, sem
read-modify-write de aplicação. Um segundo `create` com a mesma (`chave`, `janela_inicio`) é
rejeitado com `validation_not_unique` em ambos os campos do índice composto.

## Comportamento garantido

Permite até o limite e nega a partir daí, dentro da mesma janela; chaves diferentes têm contadores
independentes; janelas diferentes têm contadores independentes; a corrida de criação simultânea da
primeira requisição de uma janela nunca duplica a linha. A garantia central: duas instâncias
compartilhando o mesmo `pb` NUNCA ultrapassam JUNTAS o limite configurado — o limite é do conjunto,
nunca por instância.

## Rollback

`migrate down` reverte `rate_limit_state` (migration 238) — é a única das 7 collections com
`deleteRule` não-nulo (linhas antigas são podáveis por design, nunca precisam de histórico
permanente). Em runtime, omitir `config.rateLimiter` volta ao limitador em memória.
