# SESSION-MODEL.md — Missão 025 (ISA Conversational Runtime + Session Real)

## 1. Objetivo

Definir o modelo de sessão conversacional da ISA — o registro que separa
**identidade** (quem está falando), **contexto conversacional** (o que já
foi resolvido nesta conversa) e **dados transacionais Salutis** (que
continuam vivendo exclusivamente nas collections de domínio — `pacientes`,
`contratos`, `propostas`, etc., nunca duplicados aqui). Enunciado secão 1.

"Nunca usar apenas memória do processo como fonte única de verdade para
sessão real" — resolvido com uma collection PocketBase real
(`agent_isa_sessoes`), não um `Map` em memória (ver §5).

## 2. Campos (mínimo exigido pelo enunciado, todos implementados)

| Campo | Tipo | Descrição |
|---|---|---|
| `sessionId` | string | O próprio `id` autogerado do registro PocketBase (15 chars). Nunca um campo separado. |
| `channel` | string | Canal de origem (`'api'` nesta missão — outros canais, ex. `'whatsapp'`, reusam o mesmo modelo). |
| `externalConversationId` | string\|null | Id da conversa no canal externo (ex.: número de WhatsApp), quando aplicável. |
| `actorId` | string\|null | Id da identidade JÁ RESOLVIDA pela ISA (`isaIdentity.js`) — nunca a alegação bruta do chamador. |
| `identity` (`actorTipo`+`actorId`+`actorStatus`) | — | Ver §3 — campo composto, nunca um blob de identidade genérico. |
| `startedAt` | ISO datetime | Criação da sessão. Imutável. |
| `lastActivityAt` | ISO datetime | Atualizado a cada turno — base do TTL de expiração (`SESSION-PRIVACY.md`). |
| `turnCount` | number | Incrementado em `registrarTurno` — nunca pelo cliente. |
| `status` | enum | `ATIVA` \| `ENCERRADA` \| `EXPIRADA` (`ESTADOS_SESSAO`, `isaSession.js`). |
| `context` | array (JSON) | Referências opacas `{tipo, id, agentId, turno, resolvidoEm}` — ver `MULTI-TURN-CONTEXT.md`. Nunca conteúdo de negócio. |

## 3. Separação identidade / contexto / dados transacionais

- **Identidade**: `actorTipo`/`actorId`/`actorStatus`, resolvida a cada
 turno por `isaIdentity.js::resolverIdentidade` a partir do envelope
 ATUAL (nunca herdada implicitamente da sessão — ver
 `SESSION-SECURITY.md` §2, "identity mismatch"). A sessão apenas
 REGISTRA a identidade com a qual foi criada, para checagem de
 ownership; ela nunca é a fonte de verdade da identidade de um turno
 futuro.
- **Contexto conversacional**: `context` — só referências opacas
 `{tipo, id}` já autorizadas por uma tool de domínio real num turno
 anterior (ver `MULTI-TURN-CONTEXT.md`).
- **Dados transacionais**: nunca residem na sessão. Uma referência
 `{tipo: 'CONTRATO', id: 'ctr-1'}` é só um PONTEIRO — reusá-la num turno
 futuro sempre dispara uma nova chamada real a `ICON.consultarContrato`,
 que reautoriza do zero (ver `MULTI-TURN-CONTEXT.md` §"Reautorização
 sempre").

## 4. Ciclo de vida (`isaSession.js`)

```
resolverSessao() — cria OU reusa (ownership+TTL-aware), nunca decide
 silenciosamente por conveniência (ver SESSION-SECURITY.md)
registrarTurno() — incrementa turnCount, atualiza lastActivityAt/context
encerrarSessao() — ENCERRADA, motivo registrado, nunca reutilizável
resetarSessao() — ENCERRA a atual + CRIA uma sessão NOVA (nunca "limpa"
 a mesma linha — impossível reintroduzir contexto antigo
 por bug futuro)
obterSessaoDoDono()— único ponto de leitura por sessionId para ações
 explícitas (reset/end); nunca distingue "não existe"
 de "é de outro dono" na resposta
```

## 5. Por que uma collection PocketBase, e por que isso NÃO viola
 `ISA-SPECIFICATION-V2.md` §7 / TD-002

`ISA-SPECIFICATION-V2.md` §7 proíbe a ISA de ter memória persistente
própria até que TD-002 (histórico de execução do WorkflowEngine, hoje
apenas em memória de processo, `docs/ai/GOVERNANCE-FREEZE.md`) seja
resolvido — "usar o mesmo mecanismo que `workflowContext.js` usará quando
TD-002 for resolvido, nunca um mecanismo de memória paralelo".

A preocupação REAL de TD-002 é **idempotência/duplicação de AÇÕES DE
ESCRITA** do WorkflowEngine após um reinício de processo (ex.: um step já
concluído ser reexecutado e cobrar duas vezes). Isso é estruturalmente
IRRELEVANTE para `agent_isa_sessoes`, por três razões:

1. A ISA permanece **estritamente READ-ONLY** nesta missão — não há
 nenhuma ação de escrita para duplicar.
2. Uma referência de sessão reusada **NUNCA pula autorização** — ela só
 preenche o VALOR de um argumento (`propostaId`, `contratoId`,
 `pacienteId`); a chamada resultante passa pelo MESMO
 `executarAcaoDeAgente` → Policy Layer → `buscarEAutorizar` de sempre.
 No pior caso (sessão comprometida/desatualizada), o resultado é
 "não encontrado"/"acesso negado" — nunca uma execução indevida.
3. Há precedente já aceito no próprio código: `agent_fila_analise`
 (IOPS, Missão 004) e `agent_analises_escala` (IESC, Missão 007) já são
 collections de **bookkeeping próprio de agente**, distintas do
 histórico de execução do WorkflowEngine que TD-002 endereça — e nunca
 foram gateadas por TD-002.

Ver `ISA-CONVERSATIONAL-ARCHITECTURE.md` §2 e `DECISIONS.md` D-151 para o
registro completo desta decisão.

## 6. Arquivos

`apps/pocketbase/pb_migrations/1787600200_233_created_agent_isa_sessoes.js`
(collection) · `apps/agent-runtime/src/isa/isaSessionStore.js` (I/O) ·
`apps/agent-runtime/src/isa/isaSession.js` (ciclo de vida) ·
`apps/agent-runtime/src/isa/isaSessionBootstrap.js` (conta técnica
`agente:isa`) · `test/isaSessionStore.test.js`, `test/isaSession.test.js`.
