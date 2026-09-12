# WHATSAPP-OUTBOUND.md — Fluxo de Saída (Missão 013)

> Enunciado, seção 5. Módulos: `whatsappChannelAdapter.js::enviarRespostaSaida`,
> `whatsappProvider.js::enviarMensagem`/`classificarErroEnvio`. Ver também
> `WHATSAPP-PROVIDER-DECISION.md` §4/§9.

## 1. Fluxo

```
ISA (consolidarRespostaCanal, Missão 012) → formatarSaida (sempre texto livre — ver §4)
 → whatsappProvider.enviarMensagem (POST autenticado à Graph API)
 → sucesso: audita OUTBOUND_ENVIADO (com o wamid de saída devolvido pelo provider)
 → falha: classificarErroEnvio → PERMANENTE (nunca retry) ou TRANSITÓRIO (retry com backoff,
 até `maxTentativasEnvio`, default configurável) → audita OUTBOUND_FALHA em cada tentativa
```

## 2. Garantias exigidas pelo enunciado

| Garantia | Implementação |
|---|---|
| `correlationId` | O envelope de saída carrega o `correlationId` de nível de CANAL (mesmo princípio de `ISA-CHANNEL-INTEGRATION.md` §3/D-057, Missão 012) — usado para casar a auditoria de canal com a auditoria interna da ISA (`auditRef`) na mesma correlationId, testado em `whatsapp.e2e.test.js` ("auditoria completa cobre canal + ISA para a mesma correlationId") |
| `messageId` | O wamid devolvido pelo provider no envio (`dados.messages[0].id`) é registrado na auditoria `OUTBOUND_ENVIADO` — não inventado, só usado se o provider realmente o devolver |
| Idempotência | O envio de saída não é re-disparado para a mesma invocação de `processarUmaMensagem` — uma mensagem de entrada duplicada (dedup por wamid, `WHATSAPP-INBOUND.md` §2) nunca chega a esta etapa uma segunda vez, então nunca há um segundo envio de saída para o mesmo evento de entrada |
| Auditoria | `OUTBOUND_ENVIADO` (sucesso) / `OUTBOUND_FALHA` (cada tentativa falha, com a classificação do erro) — nunca grava o texto da mensagem enviada (mesma disciplina de LGPD de `channelAudit.js`, ver `IWA-SECURITY.md` §8) |
| Retry classificado | `classificarErroEnvio` — ver §3 |
| Tratamento de falha | Mesmo após esgotar as tentativas, `enviarRespostaSaida` nunca lança para fora do fluxo de webhook — o ACK ao webhook (`httpStatus:200`) já foi decidido independentemente do resultado do envio de saída (ver `WHATSAPP-ARCHITECTURE.md` §3) |
| Nunca envia sem autorização/policy | O envio só acontece depois que `isaCore.processarSolicitacao` (Policy Layer + Permission Model, Missão 005/007/011) já decidiu o conteúdo da resposta — o adaptador nunca decide sozinho enviar uma mensagem proativa fora desse fluxo |

## 3. Classificação de retry (`classificarErroEnvio`)

Mirrora a filosofia de `agent-os-core/salutisAgentAdapter.js::ehErroPermanente`
(`erro instanceof PolicyDenyError || erro instanceof PermissaoNegadaError` — erros de governança são
sempre definitivos, nunca "tente de novo"). Aplicado a erros do provider:

- **PERMANENTE** (nunca retry): `131030` (destinatário inválido), `131031` (janela de 24h
 expirada — precisa de template, retry nunca resolveria), `132000`/`132001` (template
 inválido/não aprovado).
- **TRANSITÓRIO** (retry com backoff): `130429` (rate limit da conta), `131053` (rate limiting por
 ASN), falha de rede (exceção lançada pelo `fetch`, nunca propagada — sempre capturada e
 classificada como TRANSITÓRIO), e **qualquer código desconhecido** — decisão deliberada de
 segurança: nunca tratar um erro não catalogado como definitivo, para não desistir
 silenciosamente de entregar uma mensagem por um erro que talvez seja transitório.

`enviarMensagem` **nunca lança** — sempre devolve `{ok, dados, erro, classificacao}` estruturado,
mesmo padrão de `isaCore.processarSolicitacao` ("nunca lança por falha de negócio, sempre retorna
envelope estruturado").

## 4. Templates fora da janela de 24h — PENDENTE (não inventado)

`formatarSaida` produz sempre `{type:'text', text:{preview_url:false, body}}` — mensagem de texto
livre. O fallback automático para uma mensagem de `template` quando a janela de 24h expirou
(`WHATSAPP-PROVIDER-DECISION.md` §4) **não foi implementado**: exigiria um catálogo de templates
já aprovados pela Meta, que não existe no projeto — implementá-lo seria inventar uma capacidade do
provider não confirmada para este ambiente. `enviarMensagem`/`whatsappProvider.js` já suportam o
formato de payload de template (função testada isoladamente), mas nenhuma lógica de fallback
automático decide usá-lo. Registrado como pendência explícita (ver relatório final, PENDÊNCIAS).

## 5. Estado de implementação

Implementado e testado — sucesso, falha permanente (1 tentativa, sem retry), falha transitória
(retry até `maxTentativasEnvio`, testado com 2 tentativas), auditoria de ambos os desfechos,
correlationId consistente entre as duas trilhas de auditoria (`whatsappChannelAdapter.test.js`,
`whatsapp.e2e.test.js`).
