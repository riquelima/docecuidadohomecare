# SESSION-CONTEXT.md — Mecanismo Mínimo de Sessão (Missão 012)

> Módulo: `apps/agent-runtime/src/isa/channel/channelSession.js`. Testes:
> `channelSession.test.js` (7 casos). Avaliação de TD-002 exigida pelo enunciado, seção 5.

## 1. O que este módulo É

Um **ponteiro efêmero, em memória de processo**, do último `correlationId`/dominío visto para uma
chave de sessão (`canal + identidade` ou `canal + sender`). Serve apenas para uma futura missão
poder correlacionar uma mensagem de seguimento rápido à conversa anterior, para fins de
**auditoria/observabilidade** — nunca para decidir automaticamente uma ação de negócio.

## 2. O que este módulo NÃO é (avaliação de TD-002, obrigatória pelo enunciado)

`TD-002` (`DECISIONS.md`, `AUTONOMY-GOVERNANCE.md` §2) registra que o histórico do WorkflowEngine
só existe em memória, sem persistência de auditoria — e que isso **bloqueia explicitamente "a
memória multi-turno da ISA"** (`ISA-SPECIFICATION-V2.md` §7) até ser resolvido. Construir uma
memória conversacional real (histórico de mensagens, resumo de conversa, contexto acumulado) nesta
missão violaria tanto essa trava quanto o NÃO FAZER do enunciado ("não criar memória avançada sem
necessidade"). Por isso, `channelSession.js` deliberadamente:

- **Nunca guarda o conteúdo de nenhuma mensagem** — só `ultimoCorrelationId` e `ultimoDominio`
 (array de domínios da última decisão de roteamento). Testado explicitamente
 (`channelSession.test.js`: "nunca guarda conteúdo de mensagem").
- **É perdido a cada restart do processo** — nunca é uma fonte de verdade, nunca persiste em
 PocketBase.
- **Nenhuma etapa da ISA lê ou decide com base nele hoje** — é escrito depois de cada requisição
 (`apiChannelAdapter.js`), mas nada no pipeline da Missão 011 o consulta. É scaffolding preparado
 para uma missão futura, condicionado à resolução de TD-001/TD-002.

## 3. Separação de `Salutis transactional state` (enunciado, seção 5)

Este módulo nunca guarda nem referencia um registro de negócio (atendimento, contrato, fatura,
etc.) — apenas metadados de roteamento da própria ISA. Estado transacional real continua
exclusivamente nas collections do Salutis Core, lido sempre via Service/Engine, nunca duplicado
aqui.

## 4. API

`montarChaveSessao({channel, identidade, sender})` — prioriza identidade CONFIRMADO (Missão 011)
sobre `sender` bruto sobre uma chave anônima fixa. `obterSessao(chave)` / `atualizarSessao(chave,
dados)` (só aceita `ultimoCorrelationId`/`ultimoDominio` — qualquer outro campo é ignorado, para
impedir que uma chamada futura descuidada comece a empilhar conteúdo aqui). `listarSessoes()` /
`_resetParaTeste()`.

## 5. Estado de implementação

Implementado e testado (7 casos). **Explicitamente bloqueado** de evoluir para memória
conversacional real até TD-001/TD-002 serem resolvidos (mesma trava já registrada em
`AUTONOMY-GOVERNANCE.md` §2 e `ISA-SPECIFICATION-V2.md` §7) — ver `PENDÊNCIAS` no relatório final
da Missão 012.
