# IWA-SECURITY.md — Segurança do Canal WhatsApp (Missão 013, atualizado na 014)

> Enunciado (Missão 013), seção 8: assinatura do webhook, autenticação, autorização, secrets, replay
> protection, rate limiting, LGPD, exposição de dados, isolamento por identidade, auditoria. Mesma
> estrutura de `OMNICHANNEL-SECURITY.md` (Missão 012), estendida para o que é específico do
> WhatsApp. **Atualização Missão 014**: §7 (identidade) foi superseded — ver `IWA-IDENTITY.md` para
> a implementação real de identidade/autorização; este documento mantém as demais seções
> inalteradas e continua sendo a fonte de verdade para assinatura/secrets/replay/rate limit/LGPD
> de transporte.

## 1. Assinatura do webhook

`verificarAssinaturaWebhook` (`whatsappProvider.js`) — HMAC-SHA256 do **corpo bruto** (nunca do
JSON reserializado) contra o App Secret, comparação em **tempo constante**
(`crypto.timingSafeEqual`). Assinatura ausente, malformada (sem prefixo `sha256=`) ou incorreta →
401, nunca revela qual assinatura era esperada. Testado com corpo alterado após a assinatura ser
calculada (detecta adulteração em trânsito).

## 2. Autenticação vs. autorização (dois níveis, nunca confundidos — herdado de
`IDENTITY-INTEGRATION.md` §1, Missão 012)

| Nível | O que valida | Falha → |
|---|---|---|
| Autenticação da REQUISIÇÃO | Assinatura HMAC do webhook — "esta requisição veio mesmo da Meta?" | 401 |
| Autorização da AÇÃO (Policy Layer) | `autorizarExecucaoIwa` — "o IWA está registrado e ativo para processar isto agora?" | 200-ack (nunca 401 — ver `IWA-SPECIFICATION.md` §4, a requisição é legítima, só a ação está bloqueada por governança) |
| Autorização de negócio (dentro da ISA) | Policy Layer/Permission Model/Tool Registry por trás de `isaCore.processarSolicitacao` (Missão 005/007/011, inalterado) | Envelope `NEGADO` estruturado, nunca uma exceção que vaza para o transporte |

## 3. Secrets

`appSecret`, `accessToken`, `phoneNumberId`, `verifyToken` são sempre parâmetros de configuração
injetados no adaptador (`criarAdapterWhatsapp(config)`) — **nunca hardcoded, nunca com default
silencioso**. Ausência de qualquer um deles faz a fábrica do adaptador lançar na criação, nunca em
tempo de requisição (fail-fast na inicialização, mesmo princípio de `apiChannelAdapter.js`
exigindo `tokensValidos`).

## 4. Replay protection / idempotência

Mesmo mecanismo da Missão 012 (`D-058`, `OMNICHANNEL-SECURITY.md` §5): dedup por
`channel::channelMessageId`, aqui instanciado com `channelMessageId = wamid` (o `id` único de cada
mensagem WhatsApp). Uma segunda entrega do mesmo wamid (replay de rede do lado da Meta, ou reenvio
malicioso) nunca invoca a tool de domínio uma segunda vez — testado explicitamente com verificação
de que o mock da tool é chamado exatamente 1 vez e o `fetch` de saída também exatamente 1 vez,
mesmo com o mesmo webhook entregue duas vezes.

## 5. Rate limiting

Reutiliza `criarRateLimiter` da Missão 012 (tornado `export`, ver `WHATSAPP-ARCHITECTURE.md` §5) —
mesma limitação já documentada: janela fixa em memória de um único processo
(`OMNICHANNEL-SECURITY.md` §3), rate limit distribuído entre múltiplas instâncias do
`agent-runtime` continua **PENDENTE** (PD-29, Missão 012, sem alteração).

## 6. LGPD / exposição de dados

- `channelAudit.js` (estendido nesta missão) nunca grava o texto de nenhuma mensagem WhatsApp —
 testado explicitamente em `whatsapp.e2e.test.js` ("nunca grava o texto da mensagem em nenhuma
 das duas trilhas de auditoria"), usando uma mensagem com conteúdo sensível simulado e verificando
 a ausência da string em ambas as trilhas serializadas (`isaAudit.js` + `channelAudit.js`).
- Mídia recebida nunca é baixada automaticamente (ver `WHATSAPP-INBOUND.md` §3) — nenhum dado
 binário de paciente/cuidadora é armazenado por este código.
- `sender` (o `wa_id`/telefone) é o único dado pessoal que atravessa o pipeline sem transformação —
 necessário para responder; nunca persistido fora dos mecanismos já existentes da ISA (Missão
 011, inalterados).

## 7. Isolamento por identidade — SUPERSEDIDO pela Missão 014

> Esta seção descrevia o estado da Missão 013 (identidade "conhecida" PENDENTE). A Missão 014
> implementou a resolução real — ver `IWA-IDENTITY.md` (fonte de verdade atual) e
> `docs/governanca/DECISIONS.md` §39 (D-070 a D-074). Resumo do que mudou:

`traduzirMensagemWhatsapp` agora recebe um 4º parâmetro opcional (`identityResolvida`), preenchido
pelo adaptador **somente** quando `iwaIdentity.resolverIdentidadeWhatsapp` (Missão 014) classifica o
remetente como CONHECIDO — nunca a partir do conteúdo da mensagem. As 5 categorias do enunciado
(CONHECIDO/DESCONHECIDO/AMBÍGUO/DESABILITADO/NÃO AUTORIZADO — a Missão 013 previa 4, "desabilitado"
é novo na Missão 014) são todas resolvidas por `iwaIdentity.js`, e um segundo gate
(`iwaAuthorization.js`) decide, a partir SOMENTE desse status, se a mensagem alcança a ISA —
"negar por default": só CONHECIDO/DESCONHECIDO passam.

**O número de telefone reconhecido nunca, por si só, concede acesso a dado privado** — a
autorização de qualquer leitura/escrita de domínio continua exclusivamente sob o Policy
Layer/Permission Model da ISA (Missão 005/007/011), nunca inferida a partir do canal. Ver
`IWA-IDENTITY.md` §4-5 para o detalhamento completo dos dois gates independentes.

## 8. Auditoria

Duas trilhas, mesma disciplina de `ISA-CHANNEL-INTEGRATION.md` §4 (Missão 012): `isaAudit.js`
(nível de agente/ação, inalterado) e `channelAudit.js` (nível de canal, estendido com
`STATUS_RECEBIDO`/`OUTBOUND_ENVIADO`/`OUTBOUND_FALHA`/`ESCALONAMENTO_HUMANO`). Toda entrada — válida
ou não — deixa um registro auditável com `correlationId`, `agentId` (`IWA`), canal, resultado,
timestamps.

## 9. Zero bypass

`autorizarExecucaoIwa()` roda como o primeiro passo que toca conteúdo em
`processarWebhookEntrada`, antes de qualquer parsing de JSON — nenhum caminho de código alcança a
ISA sem passar por essa checagem. Testado explicitamente: IWA desregistrado ou inativo nunca
resulta em nenhuma chamada de `fetch` (nem de entrada nem de saída) e nunca invoca
`isaCore.processarSolicitacao`. **Missão 014**: um segundo bypass estrutural foi adicionado — o
gate de identidade (`iwaAuthorization.js`) roda DEPOIS do zero-bypass do IWA mas SEMPRE ANTES de
`isaCore.processarSolicitacao`, negando por default (evento `AUTORIZACAO_NEGADA`,
`channelAudit.js`) qualquer identidade AMBÍGUA/DESABILITADA/NÃO AUTORIZADA.

## 10. Estado de implementação

Todos os itens da seção 8 do enunciado implementados e testados — ver `IWA-TESTING.md` para o
mapeamento completo requisito↔teste.
