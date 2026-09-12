# ISA-CONTEXT.md — Context Resolution (Missão 011)

> **NOVO.** Código: `apps/agent-runtime/src/isa/isaContext.js`. Testes:
> (6 testes). Implementa o enunciado seção 5, reusando
> o mecanismo já congelado em [`CONTEXT-FOUNDATION.md`](CONTEXT-FOUNDATION.md) e auditado em
> [`CONTEXT-ARCHITECTURE.md`](CONTEXT-ARCHITECTURE.md).

## 1. Princípio: ponteiro, nunca conteúdo

Este módulo resolve **referências** de contexto (caminhos de arquivo em `docs/ai/context/`) —
nunca lê, nunca carrega, nunca duplica o conteúdo desses documentos em memória. Mesma convenção já
congelada desde a Missão 005 e reconfirmada em `CONTEXT-ARCHITECTURE.md` §6: a hierarquia
`GLOBAL → SALUTIS → domínio → agente` é "convenção de leitura para humanos, não resolução
automática em runtime" — a ISA formaliza essa mesma convenção em código, para fins de
auditoria/observabilidade, sem contradizer o mecanismo.

## 2. Duas camadas, resolvidas em dois momentos (reflete a ordem real do pipeline)

| Função | Quando é chamada | Retorna |
|---|---|---|
| `resolverContextoBase` | Etapa 4 (CONTEXT), antes do Routing | `{ global, salutis, agenteIsa }` — sempre igual, não depende do domínio |
| `resolverContextoDominio(dominios)` | Depois do Routing (etapa 5) resolver o(s) domínio(s) | `{ [dominio]: { doc, agente } }` |

A camada de domínio só pode ser preenchida depois que o Routing existe — por isso a função é
dividida em duas, refletindo fielmente a ordem do enunciado (CONTEXT antes de ROUTING) sem fingir
que a ISA sabe o domínio antes de saber.

## 3. Mapa de contexto por domínio

7 dominios de agente (`CRM/PATIENTS/CONTRACTS/DOCUMENTS/SCALE/OPERATIONS/FINANCE`), cada um
apontando para seu par `context/DOMAINS/*.md` + `context/AGENTS/*.md` já existente desde a Missão
005. Um domínio fora do mapa (ex.: `MARKETING`, reconhecido pelo Routing como UNSUPPORTED) é
simplesmente omitido do resultado — "não carregar contexto desnecessário" inclui não inventar um
ponteiro para algo que não é domínio de ISA (`AGENT-HIERARCHY.md` §3).

## 4. Sem duplicação — confirmado

Nenhum conteúdo de `context/*.md` foi copiado para dentro de `isaContext.js` — apenas os caminhos.
A fonte de verdade de cada documento continua exclusivamente em `docs/ai/context/`.
