# Multi-Instance Readiness

## Escopo

O modelo de estado operacional do Agent Runtime não depende de memória
local. Runtime A + Runtime B podem compartilhar estado operacional sem
duplicação, perda de estado, bypass de idempotência, ou conflito de
workflow. A garantia é sobre o **modelo**, não sobre um cluster: nenhuma
das duas instâncias guarda estado que a outra não veja, porque tudo que
importa está no armazenamento compartilhado.

## Garantia por categoria

| Categoria | Mecanismo que impede bypass por memória local | Por que se sustenta |
|---|---|---|
| Audit | `agent_audit` é append-only — nenhuma escrita de uma instância pode sobrescrever/perder a de outra | Estrutural: o índice nunca exige unicidade em `agent_audit` — cada evento é uma linha nova |

## Por que "nenhuma duplicação" está garantido

Toda escrita que precisa de exclusividade (idempotência, rate limit, workflow_execution,
workflow_steps, handoff, approval) usa um **índice único** do PocketBase como mecanismo de
atomicidade — nunca um lock de aplicação, nunca um `if (!existe) create()` ingênuo que teria uma
janela de corrida entre o `if` e o `create`. Quando duas instâncias tentam criar a mesma linha ao
mesmo tempo, o SQLite decide qual `create` vence; a que perde recebe um erro estruturado
(`validation_not_unique`) que cada store trata explicitamente (nunca como uma falha genérica) —
tipicamente caindo para um `update`/reclaim sobre a linha vencedora.

## Por que "nenhuma perda de estado" está garantido

Todo o estado com significado de negócio operacional (audit, workflow lifecycle/steps, handoff,
approval) é escrito no PocketBase, que é o único armazenamento compartilhado entre instâncias — nunca
um `Map` local. Uma instância que morre não leva consigo nenhum estado que outra precise: o próximo
processo a rodar `recuperarExecucoesPendentes` (ou simplesmente reprocessar uma requisição com o
mesmo `correlationId`) vê exatamente o que a instância morta deixou.

## Limite conhecido (nunca escondido)

O rate limiter persistido tem uma janela de corrida estreita documentada em
`RATE-LIMIT-PERSISTENCE.md` (leitura de `contagem` antes do incremento atômico) — aceito
deliberadamente como suficiente para o estágio atual, na regra de implementar somente a
complexidade necessária, e nunca apresentado como garantia de exclusão mútua perfeita.

## O que esta prontidão NÃO afirma

Nenhum cluster real (múltiplos processos `agent-runtime` de fato rodando simultaneamente) existe —
a garantia é inteiramente no nível do modelo. Validação sob carga real multi-processo permanece em
aberto (`PD-030-2`, ver `DECISIONS.md`).
