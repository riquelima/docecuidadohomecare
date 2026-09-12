# IWA-RESPONSE-INTEGRATION.md — Missão 026 (Response Integrity + Business Outcome Semantics)

Como a correção de PD-56/PD-57 alcança o canal WhatsApp (IWA —
`iwaFoundation.js`/`whatsappChannelAdapter.js`) **sem nenhuma alteração
de código no canal WhatsApp em si** — consistente com a proibição
explícita desta missão de "integrar WhatsApp em produção" ou alterar
qualquer engine de negócio.

## 1. Confirmado por leitura direta: o canal WhatsApp reusa a MESMA função de resposta

```
apps/agent-runtime/src/isa/channel/whatsapp/whatsappChannelAdapter.js:31:
 import { consolidarRespostaCanal, respostaRecusadaNoCanal, STATUS_SAIDA } from '../channelResponse.js';
apps/agent-runtime/src/isa/channel/whatsapp/whatsappChannelAdapter.js:376:
 const respostaCanal = consolidarRespostaCanal({ envelopeCanal, resultadoIsa });
```

Isto é IDÊNTICO ao que `apiChannelAdapter.js` e `isaConversationalApi.js`
fazem (ver `CHANNEL-RESPONSE-INTEGRITY.md` seção 1). `channelResponse.js`
é infraestrutura genuinamente compartilhada entre os três canais — a
correção de PD-56/PD-57 nesse único arquivo (mais a correção a montante em
`isaResponse.js`/`isaCore.js`) propaga automaticamente para os três, sem
duplicação e sem qualquer alteração no adaptador WhatsApp.

## 2. O que isso significa na prática para o WhatsApp

Antes desta missão, uma mensagem de WhatsApp perguntando por um contrato
inexistente, ou uma consulta negada por falta de autorização, produzia a
MESMA resposta de texto genérica e enganosa que o canal API produzia
("N ação(ões) confirmada(s)"). Após a correção, o texto traduzido para
WhatsApp (via `resumoLegivel`, o mesmo usado por todos os canais) passa a
dizer corretamente "não encontrado" ou "acesso negado: autorização
insuficiente" — sem que `whatsappChannelAdapter.js`/`whatsappProvider.js`
tenham sido tocados.

## 3. Escopo desta missão em relação ao WhatsApp — reafirmado

Esta correção é estritamente de SEMÂNTICA DE RESPOSTA — não altera:

- `iwaFoundation.js`/`iwaAuthorization.js`/`iwaIdentity.js`/
 `iwaSession.js`/`iwaHandoff.js` (Missões 013-014) — intocados.
- `whatsappProvider.js`/`whatsappChannelAdapter.js` — intocados (ver
 seção 1: nenhuma mudança necessária).
- Nenhuma integração de WhatsApp em produção foi criada ou habilitada —
 a suíte de testes do canal WhatsApp continua rodando 100% contra o
 provider FAKE (`whatsappProvider.test.js`), exatamente como antes.

## 4. Testes

`whatsapp.e2e.test.js` (10), `whatsappChannelAdapter.test.js` (26),
`whatsappProvider.test.js` (28), `whatsappEscalation.test.js` (2) — todos
executados nesta missão como parte da suíte de regressão completa, **zero
alteração, zero regressão** — a prova de que a correção realmente é
transparente para este canal.
