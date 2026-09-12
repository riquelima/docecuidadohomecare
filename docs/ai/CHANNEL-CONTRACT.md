# CHANNEL-CONTRACT.md — Contrato Canônico de Entrada Omnichannel (Missão 012)

> Módulo: `apps/agent-runtime/src/isa/channel/channelContract.js`. Testes:
> `test/channelContract.test.js` (14 casos). Ver também `ISA-INGRESS-CONTRACT.md` (Missão 011, o
> contrato que fica IMEDIATAMENTE DEPOIS deste, inalterado).

## 1. Por que dois contratos (e não um só)

```
CANAL (bruto) → [channelContract.js — ESTE CONTRATO] → envelope omnichannel
 → paraIsaIngress() → subconjunto isaIngress → isaCore.processarSolicitacao
```

O contrato de ingress da ISA (`isaIngress.js`, Missão 011) foi **congelado** por aquela missão e
não sabe nada de `messageId`/`channelMessageId`/`recipient`/`metadata`/idempotência — esses campos
são responsabilidade exclusiva da camada de CANAL, nunca da ISA. Em vez de alterar o contrato já
testado da Missão 011 (risco de regressão em 66 testes), a Missão 012 acrescenta este contrato
ESTRITAMENTE ANTERIOR, e projeta (`paraIsaIngress`) apenas os campos que a ISA já sabia consumir.

## 2. Campos do contrato (enunciado, seção 1)

| Campo | Obrigatório | Gerado se ausente | Observação |
|---|---|---|---|
| `messageId` | não | sim (`msg:<uuid>`) | Identificador da mensagem no domínio omnichannel. |
| `channel` | **sim** | não | Um dos 9 valores de `CANAIS_SUPORTADOS` (reexportado de `isaIngress.js` — lista única, nunca duplicada). |
| `channelMessageId` | não | não | Chave de idempotência — SEM ela, nunca há dedup (nunca inventado). |
| `sender` | não | não | Endereço bruto do canal (telefone, e-mail, etc.). |
| `recipient` | não | não | Quem recebeu no canal (ex.: número de WhatsApp da empresa, endpoint chamado). |
| `identity` | não | não | `{tipo, id, organizacaoId?}` — ver `IDENTITY-INTEGRATION.md`. |
| `message` / `attachments` | pelo menos um | — | Mesma regra de `isaIngress.js`. |
| `timestamp` | não | sim (ISO agora) | |
| `correlationId` | não | sim (`isa:channel:<uuid>`) | **Este** é o correlationId que o contrato de SAÍDA devolve (`CHANNEL-CONTRACT.md`/`channelResponse.js`) — nunca o interno da ISA. |
| `metadata` | não | `{}` | Livre, nunca interpretado por esta camada. |

## 3. Validação (fail-closed)

`ChannelValidationError` é lançada para: `channel` ausente/não suportado; nem `message` nem
`attachments`; `identity` **ambígua** (só `tipo` OU só `id`, nunca os dois juntos ou nenhum) — este
último caso NUNCA é silenciosamente corrigido/reduzido a `null`, é rejeitado explicitamente (ver
`IDENTITY-INTEGRATION.md` §2).

## 4. Idempotência/deduplicação

Registro em memória de processo (mesmo padrão de `isaAudit.js`), chave `channel::channelMessageId`.
`channelMessageId` ausente **nunca** é deduplicado (dedup exige um identificador estável fornecido
pelo canal — nunca inventado por este contrato). `verificarDuplicata(channel, channelMessageId)`
devolve o PRIMEIRO envelope visto para aquela chave; o adaptador (`apiChannelAdapter.js`) usa isso
para decidir se uma requisição é um replay (ver `OMNICHANNEL-SECURITY.md` §3).

## 5. Estado de implementação

Implementado e testado (`channelContract.test.js`, 14 casos: validação, defaults/geração,
idempotência, classificação de identidade, projeção `paraIsaIngress`).
