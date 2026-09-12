# MULTI-INSTANCE READINESS — Missão 030

## Escopo (enunciado §11)

"Não é necessário criar cluster real nesta missão, mas o modelo não pode depender de memória local."
Este documento demonstra **conceitualmente** — com prova automatizada onde possível — que Runtime A
+ Runtime B podem compartilhar estado operacional sem duplicação, perda de estado, bypass de
idempotência, ou conflito de workflow. Nenhum cluster real foi criado; a prova é sobre o **modelo**,
usando um `pb` fake compartilhado entre duas instâncias independentes do mesmo store — o que é
suficiente para demonstrar que nenhuma das duas guarda estado que a outra não veja.

## Prova por categoria

| Categoria | Mecanismo que impede bypass por memória local | Prova automatizada |
|---|---|---|
| Idempotência | Índice único em `cache_key` — a atomicidade vem do SQLite, não de nenhum `Map` de nenhum processo | `test/pocketbaseIdempotencyStore.test.js` (corrida simultânea de `set`) + validado contra PocketBase real |
| Rate limit | Índice único em (`chave`,`janela_inicio`) + modificador nativo `contagem+` | `test/rateLimitStore.test.js` — teste "PROVA CENTRAL": duas instâncias, limite 3, 6 chamadas intercaladas → exatamente `[true,true,true,false,false,false]`, nunca 3 aprovações POR instância |
| Workflow lifecycle | `workflow_execution.workflow_id` único; `workflow_steps` upsert por (`workflow_id`,`step_id`) | `test/workflowRecoveryIntegration.test.js` — "processo B" reinvoca o workflow de "processo A" pelo mesmo `pb` e vê o estado real (`PARTIAL`) que A deixou |
| Audit | `agent_audit` é append-only — nenhuma escrita de uma instância pode sobrescrever/perder a de outra | Estrutural (índice nunca exige unicidade em `agent_audit` — cada evento é uma linha nova) |
| Handoff | `handoff_id` único, upsert | `test/handoffPersistence.test.js` |
| Approval | `approval_id` único, upsert | `test/approvalPersistence.test.js` (agent-os-core) |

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
deliberadamente como suficiente para o estágio atual (enunciado §6: "implementar somente a
complexidade necessária"), nunca apresentado como uma garantia de exclusão mútua perfeita.

## O que esta missão NÃO faz (nunca antecipado)

Nenhum cluster real (múltiplos processos `agent-runtime` de fato rodando simultaneamente) foi
criado ou testado nesta missão — a prova é inteiramente no nível do modelo (dois stores
independentes, um `pb` compartilhado). Um teste de carga real multi-processo fica registrado como
pendência futura (`PD-030-2`, ver `DECISIONS.md`), fora do escopo desta fundação.
