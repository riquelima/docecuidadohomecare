# OMNICHANNEL-SECURITY.md — Segurança da Camada de Canal (Missão 012)

> Enunciado, seção 8: autenticação, autorização, rate limiting quando aplicável, validação,
> proteção contra replay, idempotência, least privilege, auditoria, LGPD.

## 1. Autenticação

`apiChannelAdapter.autenticar` — Bearer token contra uma lista de tokens válidos fornecida na
configuração do adaptador (`config.tokensValidos`, obrigatório, **nunca um default silencioso** —
`criarAdapterApi({})` lança). Comparação em **tempo constante** (`crypto.timingSafeEqual`) para
evitar side-channel de tempo de resposta. Falha → HTTP 401, `status: 'nao_autenticado'`, auditado
em `channelAudit.js` como `AUTENTICACAO_NEGADA` — nunca vaza detalhe interno (mensagem genérica
"token ausente ou inválido", nunca revela QUAL token era esperado nem quantos existem).

## 2. Autorização

Duas camadas, nunca confundidas (ver `IDENTITY-INTEGRATION.md` §1): autenticação da REQUISIÇÃO
(acima) vs. autorização da AÇÃO em si, sempre via Policy Layer/Permission Model (`agent-os-core`,
Missões 005/007), acionada dentro de `isaCore.processarSolicitacao` — o adaptador de canal nunca
reimplementa nenhuma decisão de autorização de negócio, apenas repassa o resultado.

## 3. Rate limiting

Janela fixa em memória de processo, por token (`criarRateLimiter`, dentro de
`apiChannelAdapter.js`). Configurável (`limiteRequisicoesPorJanela`/`janelaMs`, default 60/60000ms)
para permitir limites diferentes por ambiente/canal. Excedido → HTTP 429, `status:
'limite_excedido'`, auditado como `LIMITE_EXCEDIDO`. **Escopo desta missão**: um único processo —
rate limit distribuído entre múltiplas instâncias do `agent-runtime` fica para quando houver mais
de um processo em produção (não existe hoje).

## 4. Validação

`channelContract.normalizarEntradaCanal` — fail-closed, mesmo padrão de `isaIngress.js` (Missão
011): campo obrigatório ausente ou malformado nunca é inferido, a entrada é rejeitada com
`ChannelValidationError` (→ HTTP 400). Cobre: canal suportado, message/attachments presentes,
identidade não-ambígua (ver `IDENTITY-INTEGRATION.md` §2).

## 5. Proteção contra replay / idempotência

Mesma implementação cobre os dois: dedup por `channel::channelMessageId` (`channelContract.js`
§4). Uma segunda requisição com o mesmo `channelMessageId` **nunca invoca a ISA/agente de domínio
uma segunda vez** — devolve HTTP 409, `status: 'duplicado'`, com o MESMO `correlationId` da
primeira vez (ver `ISA-CHANNEL-INTEGRATION.md` §3). Testado com verificação explícita de que a tool
do agente é chamada exatamente 1 vez mesmo com 3 requisições idênticas
(`channel.e2e.test.js`/`apiChannelAdapter.test.js`).

## 6. Least privilege

`apiChannelAdapter.js` **nunca importa `agent-os-core`/Tool Registry diretamente** — o único
caminho para qualquer agente de domínio é `isaCore.processarSolicitacao`, que já aplica Policy
Layer + Permission Model + Tool Registry (Missão 005/007/011). Nenhum bypass é possível a partir da
camada de canal.

## 7. Auditoria

Ver `ISA-CHANNEL-INTEGRATION.md` §4 (duas trilhas, `isaAudit.js` + `channelAudit.js`, a segunda
cobrindo desfechos que nunca alcançam a primeira) e `OMNICHANNEL-TESTING.md`. Toda entrada — válida
ou não — deixa um registro auditável com canal, identidade (status, nunca o objeto sensível
completo), intent/route (quando alcançados), agentes/tools envolvidos, resultado, erro, timestamps
e correlationId.

## 8. LGPD

`channelAudit.js` **nunca grava o texto de nenhuma mensagem** — apenas metadados (`tamanho`,
`temAnexos`). Testado explicitamente (`apiChannelAdapter.test.js`: "nunca grava o texto da
mensagem na auditoria de canal", usando uma mensagem com "informação sigilosa" e verificando que a
string não aparece em nenhum registro serializado). Isto espelha a mesma disciplina já aplicada em
`isa/isaAudit.js` (Missão 011), que também nunca grava o conteúdo da mensagem, só intent/route
resumidos. A questão mais ampla de tratamento de dado sensível de paciente por canal externo
permanece **PENDENTE**, fora do escopo técnico desta missão (mesma nota já registrada em
`OMNICHANNEL-ARCHITECTURE.md` §4 desde a Missão 005/009).

## 9. Estado de implementação

Todos os itens da seção 8 do enunciado implementados e testados (ver `OMNICHANNEL-TESTING.md` para
o mapeamento completo teste↔requisito).
