# WHATSAPP-INBOUND.md — Fluxo de Entrada (Missão 013)

> Enunciado, seção 4. Módulo: `whatsappChannelAdapter.js::processarWebhookEntrada`. Ver também
> `WHATSAPP-PROVIDER-DECISION.md` §2 (forma do payload), `IWA-SECURITY.md`, `IWA-OBSERVABILITY.md`.

## 1. Passo a passo

```
1. AUTENTICAR — verificarAssinaturaWebhook (HMAC-SHA256 do corpo bruto, whatsappProvider.js)
 → 401 se ausente/inválida (a requisição em si não é confiável)
2. AUTORIZAR IWA — autorizarExecucaoIwa (iwaFoundation.js, zero-bypass do PRÓPRIO agente)
 → 200-ack (nunca 401) se o IWA estiver desregistrado/inativo — ver IWA-SPECIFICATION.md §4
3. PARSEAR — interpretarPayloadWebhook (whatsappProvider.js)
 → 400 se o payload é malformado mas presente (ex.: mensagem sem `from`)
4. STATUS (delivery: sent/delivered/read/failed) → apenas auditado (STATUS_RECEBIDO), NUNCA
 roteado para a ISA — não é uma mensagem de um usuário, é um retorno assíncrono do provider
 sobre uma mensagem que NÓS enviamos → 200
5. VAZIO (payload sem messages/statuses reconhecíveis) → 200, nada a fazer
6. Para CADA mensagem em `messages[]` — processarUmaMensagem:
 a. RATE LIMIT (criarRateLimiter, reexportado da Missão 012) — mensagem descartada e auditada
 (LIMITE_EXCEDIDO) se excedido, nunca chega à ISA
 b. normalizarEntradaCanal (channelContract.js, Missão 012, inalterado) — traduz o envelope
 IWA (traduzirMensagemWhatsapp) para o contrato omnichannel canônico
 c. verificarDuplicata (channelContract.js, dedup por wamid == channelMessageId) — se já visto,
 audita DUPLICATA e NUNCA invoca a ISA/tool de domínio uma segunda vez
 d. audita RECEBIDO (channelAudit.js)
 e. isaCore.processarSolicitacao (Missão 011, inalterado) — IDENTITY→INTENT→CONTEXT→ROUTING→
 AGENT INVOCATION→RESULT→RESPONSE→AUDIT, exatamente como qualquer outro canal
 f. atualiza sessão (channelSession.js, Missão 012, ponteiro inerte — TD-002)
 g. audita PROCESSADO_ISA
 h. consolidarRespostaCanal (channelResponse.js, Missão 012) — decide o texto/estado final
 i. se resposta exige aprovação humana → sinaliza escalonamento (ver seção 10 do enunciado,
 IWA-SPECIFICATION.md não cobre isto — ver nota de escalonamento abaixo)
 j. enviarRespostaSaida — ver WHATSAPP-OUTBOUND.md
7. Sempre devolve httpStatus 200 para o POST do webhook (ver WHATSAPP-ARCHITECTURE.md §3 —
 distinção entre o ACK do webhook e a resposta real ao usuário)
```

## 2. Casos tratados (enunciado, seção 4)

| Caso | Tratamento |
|---|---|
| Mensagem duplicada | `verificarDuplicata` (dedup por wamid) — tool de domínio chamada no máximo 1 vez, mesmo com N replays; auditado como `DUPLICATA` |
| Replay | Mesmo mecanismo acima — um replay do webhook inteiro (não só de uma mensagem) reprocessa `entry[]`/`changes[]`, mas cada mensagem individual ainda é deduplicada pelo mesmo wamid |
| Mensagem inválida | `interpretarPayloadWebhook` lança `WhatsAppPayloadError` → 400. Mensagem com tipo sem conteúdo reconhecido (ex.: `reaction`) nunca lança — normalizada como texto vazio, tratada como mensagem vazia (linha abaixo) |
| Origem desconhecida | `sender` é sempre o `wa_id` bruto; identidade nunca é inferida (ver `IWA-SPECIFICATION.md`/`IDENTITY-INTEGRATION.md` §2) — resolvida pela ISA (Missão 011, inalterado) como `desconhecido`/`ambíguo`/`não autorizado`, nunca pelo IWA |
| Mídia | Normalizada como `attachments: [{tipo, mediaId, mimeType, baixado:false}]` — conteúdo NUNCA baixado automaticamente no caminho de entrada (ver §3) |
| Mensagens vazias | `extrairConteudoMensagem` retorna `{texto:'', anexos:[]}` para tipos sem payload reconhecido — segue o fluxo normal (a ISA decide se uma intenção vazia é válida, nada de especial no IWA) |
| Timeout | Herdado da ISA (`isaOpts.timeoutMs`, Missão 011/012, inalterado) — classificado como `ERRO`, ainda assim uma resposta é enviada de volta ao usuário via WhatsApp (testado em `whatsapp.e2e.test.js`) |
| Falha do provider | Ver `WHATSAPP-OUTBOUND.md` (falha é no ENVIO da resposta, não na recepção) |

## 3. Mídia — disciplina de não-download automático (PENDENTE, decisão deliberada)

`extrairConteudoMensagem` normaliza um ponteiro de mídia (`mediaId`/`mimeType`/`baixado:false`),
**nunca** o conteúdo. `whatsappProvider.baixarMidia()` existe como função testável e chamável, mas
**não é invocada em nenhum lugar do caminho automático de inbound**. Justificativa: baixar e
armazenar mídia de paciente/cuidadora sem uma estratégia de retenção/LGPD definida seria inventar
uma capacidade de armazenamento de dado sensível não pedida pelo enunciado — a mesma disciplina já
aplicada a texto de mensagem em `channelAudit.js`/`isaAudit.js` (nunca gravar conteúdo). Fica
registrado como **PENDENTE** para uma missão futura que primeiro defina a política de
armazenamento.

## 4. Escalonamento humano — contrato apenas (enunciado, seção 10)

Quando `consolidarRespostaCanal` devolve `STATUS_SAIDA.APROVACAO_NECESSARIA` (a ação identificada
pela ISA exigiria autonomia MEDIUM/HIGH e portanto passaria pelo Approval Layer — fora do escopo
LOW desta fundação), o adaptador define um objeto `escalonamento = {necessario:true, motivo,
canal:'whatsapp'}` e audita um novo evento `ESCALONAMENTO_HUMANO`. **Nenhuma infraestrutura real de
atendimento humano foi criada** (enunciado: "não implementar atendimento humano completo se não
existir infraestrutura") — apenas o contrato de sinalização. O envio da resposta (informando a
pendência ao usuário) ainda acontece normalmente. Testado isoladamente em
`whatsappEscalation.test.js`, com `isaCore.js` mockado (ver `IWA-TESTING.md` §3 — esta fundação só
invoca ações LOW, então um estado real de `APROVACAO_NECESSARIA` não é alcançável ponta-a-ponta sem
mock).

## 5. Estado de implementação

Implementado e testado — `whatsappChannelAdapter.test.js` (18 casos unitários) +
`whatsapp.e2e.test.js` (8 casos, cobrindo os três exemplos literais do enunciado seção 7).
