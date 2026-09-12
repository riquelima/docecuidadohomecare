# ISA-API.md — Missão 025 (ISA Conversational Runtime + Session Real)

## 1. Endpoint

`POST /api/isa/message` — reusa o adapter API da Missão 012
(`criarAdapter`/`channelContract.js`/`channelResponse.js`/`channelAudit.js`/
`criarRateLimiter`) através de um adaptador NOVO,
`isaConversationalApi.js::criarAdapterConversacional`, que ADICIONA a
camada SESSION (secão 1) e CONTEXT RETRIEVAL (secão 2/3) entre a
validação de entrada e a chamada à ISA — nunca reimplementa
autenticação/rate-limit/idempotência.

`apiChannelAdapter.js::criarAdapterApi` (síncrono, sem sessão) permanece
em produção sem nenhuma alteração — compatibilidade total, "não quebrar
funcionalidades existentes".

## 2. Autenticação

`Authorization: Bearer <token>` — comparação timing-safe contra a lista
de tokens válidos configurada (`config.tokensValidos`). Sem header ou
token inválido → `401`.

## 3. Entrada

```json
{
 "message": "Mostre a proposta da Maria.",
 "sessionId": "opcional — omitir para nova conversa",
 "externalConversationId": "opcional",
 "identity": { "tipo": "colaborador", "id": "colab-1" },
 "channelMessageId": "opcional — para idempotência/replay",
 "argsPorAgente": { "ICRM": [{ "propostaId": "prop-1" }] },
 "entradaWorkflow": { "pacienteId": "pac-1" }
}
```

`argsPorAgente`/`entradaWorkflow` explícitos nunca são sobrescritos pelo
pré-preenchimento de contexto de sessão (ver `MULTI-TURN-CONTEXT.md` §4).

### Ações de sessão (enunciado secão 7)

```json
{ "action": "reset", "sessionId": "..." }
{ "action": "end", "sessionId": "..." }
```

Não exigem `message`. Exigem `sessionId` (`400` se ausente) e ownership
(`404` genérico se a sessão não existe OU pertence a outro
dono/canal — ver `SESSION-SECURITY.md` "Ownership").

## 4. Saída (enunciado secão 10 — contrato mínimo, deliberadamente sem `dados`/`actions`)

```json
{
 "messageId": "msg:...",
 "sessionId": "sess...",
 "correlationId": "isa:channel:...",
 "response": { "mensagem": "1 acao(oes) confirmada(s)", "tipo": "CONFIRMADO", "motivo": null, "pendencias": [] },
 "status": "confirmado",
 "auditRef": { "auditId": "isa:audit:...", "correlationId": "corr:ISA:..." },
 "turn": 1,
 "novaSessao": true,
 "motivoNovaSessao": null
}
```

**Nota importante, descoberta durante os testes desta missão**:
`response` nunca inclui o `dados`/`actions` retornado pelas tools de
domínio (`channelResponse.js::consolidarRespostaCanal`, Missão 012, só
copia `response`/`status`/`auditRef` — nunca `actions` — para o corpo do
canal). `response.mensagem` é sempre um RESUMO genérico ("N acao(oes)
confirmada(s)"), nunca o conteúdo resolvido. Um chamador que precise do
dado real de negócio (número da proposta, status do contrato) precisa de
uma extensão futura deste contrato — fora do escopo desta missão (ver
`ISA-CONVERSATIONAL-ARCHITECTURE.md` §5, PENDÊNCIA).

`status` (`STATUS_SAIDA`, `channelResponse.js`): `confirmado` \| `parcial`
\| `erro` \| `pendente` \| `aprovacao_necessaria` \| `informacao_faltante`
\| `negado` \| `entrada_invalida` \| `duplicado` \| `nao_autenticado` \|
`limite_excedido` \| `sessao_reiniciada` \| `sessao_encerrada`.

## 5. Códigos HTTP

`200` processado (inclui negações de negócio — ver nota acima) · `400`
entrada inválida / `action` sem `sessionId` · `401` não autenticado ·
`404` sessão não encontrada/não pertence ao chamador (ações reset/end) ·
`409` duplicata (replay) · `429` limite de requisições excedido.

## 6. Servidor HTTP de referência

`iniciarServidorApiConversacional(adapter, {port})` — servidor `node:http`
fino, mesma decisão da Missão 012: não iniciado automaticamente por
nenhum bootstrap (nenhum processo novo em produção nesta missão).

## 7. Arquivos

`apps/agent-runtime/src/isa/channel/isaConversationalApi.js`.
