# WHATSAPP-PROVIDER-DECISION.md — DISCOVER de Provedor WhatsApp (Missão 013)

> Enunciado, seção 1: "verificar opções viáveis de integração WhatsApp; avaliar API oficial
> Meta/WhatsApp e/ou provedor compatível; webhook; autenticação; envio; recebimento; templates;
> mídia; status de entrega; retries; rate limits; custos; requisitos operacionais. Escolher UMA
> arquitetura recomendada. Não acoplar a ISA ao provider." Convenção de evidência: ver `MAPA.md`
> ("Convenção de evidência"). Nada abaixo foi inventado — cada item é CONFIRMADO (fonte citada),
> INFERIDO (marcado como tal) ou PENDENTE.

## 1. Opções avaliadas

| Opção | Avaliação |
|---|---|
| **WhatsApp Business Platform (Meta Cloud API)** direto | **ESCOLHIDA.** API oficial, gratuita de uso (cobra por mensagem entregue, não por chamada de API), sem intermediário comercial. Requer conta Business Manager + número verificado (requisito operacional, PENDENTE de execução pelo cliente/produto, fora do escopo técnico desta missão). |
| BSP (Business Solution Provider — ex.: 360dialog, Twilio, Gupshup) | **NÃO escolhida nesta missão.** Adiciona camada comercial/custo extra e um segundo contrato de SLA sem necessidade técnica comprovada — a Cloud API oficial já cobre webhook, envio, templates e mídia sem intermediário. Mantida como alternativa futura (ver §5, isolamento de provider) caso o produto precise de recursos de BSP (ex.: multi-número gerenciado, suporte comercial 24/7). |
| WhatsApp Business App (não-API, uso manual) | Descartada — não expõe webhook nem API programática; incompatível com automação. |
| Twilio API for WhatsApp | Não escolhida — é um BSP com camada adicional sobre a Cloud API; mesma razão da linha acima. |

Nenhum `package.json` do monorepo referencia WhatsApp/Meta/Twilio/360dialog (CONFIRMADO via
`grep` recursivo); nenhuma variável de ambiente WhatsApp existe em nenhum `.env.example`
(CONFIRMADO). Não há decisão de produto pré-existente registrada além de
 ("WhatsApp (Principal)" como canal operacional planejado,
"Integração WhatsApp Business", "Templates homologados") — nenhum provider específico citado ali.

## 2. Webhook (CONFIRMADO — cruzado entre múltiplas fontes)

- **Handshake GET** (verificação do endpoint pela Meta, uma vez, ao configurar o webhook):
 `?hub.mode=subscribe&hub.verify_token=<token>&hub.challenge=<valor>`. O endpoint deve responder
 200 ecoando **o valor bruto de `hub.challenge`** (nunca envolto em JSON) quando `hub.mode ===
 'subscribe'` e `hub.verify_token` bate com o token configurado; caso contrário, 403.
- **Payload POST** (evento real): `object` (deve ser `'whatsapp_business_account'`) → `entry[]` →
 `changes[]` → `value`. `value` contém `messaging_product`, `metadata`
 (`display_phone_number`, `phone_number_id`), `contacts[]` (`profile.name`, `wa_id`) e — de forma
 mutuamente exclusiva por evento — `messages[]` (mensagem recebida) OU `statuses[]` (atualização
 de entrega de uma mensagem enviada por nós).
- **Mensagem recebida** (`messages[i]`): `from` (telefone/`wa_id` do remetente), `id` (o
 identificador único da mensagem, "wamid", usado para deduplicação/idempotência), `timestamp`
 (string, segundos UNIX), `type` (`text`/`image`/`audio`/`document`/`location`/`reaction`/...) e
 um campo específico do tipo (ex.: `text.body`).
- **Status de entrega** (`statuses[i]`): `id` (o wamid da mensagem que enviamos), `status`
 (`sent`/`delivered`/`read`/`failed`), `timestamp`, `recipient_id`, `errors[]` quando `failed`.

## 3. Autenticação/assinatura do webhook (CONFIRMADO)

`X-Hub-Signature-256: sha256=<hex>` — HMAC-SHA256 do **corpo bruto da requisição** (nunca do JSON
reserializado, que pode diferir em espaçamento/ordem de chaves), calculado com o App Secret da
aplicação Meta. Verificação deve ser em **tempo constante** (`crypto.timingSafeEqual`), mesmo
padrão já usado em `apiChannelAdapter.autenticar` (Missão 012) e em toda a fundação de segurança
do projeto.

## 4. Envio (outbound) (CONFIRMADO)

`POST https://graph.facebook.com/v{apiVersion}/{PHONE_NUMBER_ID}/messages`,
`Authorization: Bearer {accessToken}` — recomenda-se um **token de System User permanente**
(Business Manager) em vez do token de usuário de 24h, para não exigir renovação manual em produção
(INFERIDO como boa prática operacional; não confirmado como exigência técnica). Corpo para
mensagem livre: `{messaging_product:'whatsapp', to, type:'text', text:{preview_url:false, body}}`.
Corpo para template: `{type:'template', template:{name, language:{code}, components:[...]}}`.

### Janela de atendimento de 24 horas (CONFIRMADO)

Mensagem de **texto livre** só pode ser enviada dentro de 24h da última mensagem recebida do
cliente. Fora dessa janela, apenas **templates pré-aprovados pela Meta** podem ser enviados. Esta
missão implementa o envio de texto livre; o fallback automático para template fora da janela é
**PENDENTE** — não existe catálogo de templates aprovados no projeto para implementar contra
(nada inventado, ver `WHATSAPP-OUTBOUND.md` §4).

## 5. Mídia (CONFIRMADO — fluxo de dois passos)

Mensagem recebida com mídia carrega `messages[i].{type}.id` (media id) + `mime_type` — nunca o
conteúdo binário diretamente. Download exige duas chamadas autenticadas: (1)
`GET https://graph.facebook.com/v{X}/{media_id}` com Bearer token → devolve uma URL temporária
(`lookaside.fbsbx.com`, validade curta, ~5 minutos segundo relatos de terceiros — INFERIDO, sem
confirmação em documentação oficial de primeira mão); (2) `GET` autenticado nessa URL → bytes
brutos. Esta missão implementa a função (`whatsappProvider.baixarMidia`), mas **nunca a invoca
automaticamente** no caminho de entrada — ver `WHATSAPP-INBOUND.md` §3 e NÃO FAZER.

## 6. Rate limits / tiers (CONFIRMADO, cruzado entre fontes de terceiros confiáveis)

- Limite de vazão por app: ordem de ~80 mensagens/segundo (varia por conta).
- Limite por par remetente-destinatário: ordem de ~1 mensagem/6 segundos.
- **Tiers de mensagens/24h**, ligados à qualidade e verificação do número: Tier 1 = 1.000/dia,
 Tier 2 = 10.000/dia, Tier 3 = 100.000/dia, Ilimitado (contas totalmente verificadas). Número novo
 começa em 250 mensagens/24h.
- Estes números variam por documentação/período e por conta — tratados aqui como ORDEM DE
 GRANDEZA para dimensionar retry/backoff, nunca como limite hardcoded no código (o código nunca
 assume um valor fixo de tier — ver `whatsappProvider.classificarErroEnvio`, que reage ao erro
 retornado pela API, não a um contador local de tier).

## 7. Custos (CONFIRMADO, com data de mudança de política)

Desde novembro/2024: conversas de categoria **Service** (respostas dentro da janela de 24h a uma
mensagem do cliente) são gratuitas e ilimitadas. Desde julho/2025: cobrança passou a ser **por
mensagem de template entregue**, não mais por "janela de conversa" — aplica-se às categorias
Marketing/Utility/Authentication. Esta mudança de modelo de cobrança não afeta o código desta
missão (nenhuma lógica de billing/custo é implementada — fora do escopo, ver NÃO FAZER); registrada
aqui apenas como contexto operacional para o produto.

## 8. Requisitos operacionais (PENDENTE — fora do escopo técnico desta missão)

Conta Business Manager verificada; número de telefone dedicado; App Meta com produto "WhatsApp"
configurado; App Secret e token de acesso (System User) provisionados como secret (nunca hardcoded
— ver `IWA-SECURITY.md` §3); templates submetidos e aprovados pela Meta antes de qualquer envio
fora da janela de 24h. Nenhum desses itens pode ser executado a partir do código — são ações da
equipe de produto/operações na plataforma da Meta.

## 9. Códigos de erro usados para classificação de retry (CONFIRMADO com ressalva)

| Código | Significado | Classificação |
|---|---|---|
| `131030` | Destinatário inválido/não permitido (ex.: número não é WhatsApp válido, ou fora da lista de destinatários de teste) | PERMANENTE — nunca retry |
| `131031` | Janela de 24h expirada (precisa de template, não de retry) | PERMANENTE — nunca retry |
| `132000`/`132001` | Template inválido/não aprovado (números de código plausíveis para esta família de erro — **menos rigorosamente confirmados** que os demais desta tabela; tratados com a mesma classificação PERMANENTE por serem erros de configuração, nunca transitórios) | PERMANENTE |
| `130429` | Limite de taxa (rate limit) da conta | TRANSITÓRIO — retry com backoff |
| `131053` | Rate limiting por ASN do provedor de rede (confirmado em relato público de terceiros, ex.: issue de GitHub) | TRANSITÓRIO |
| Qualquer código desconhecido | — | **TRANSITÓRIO por padrão** (decisão de segurança: nunca descartar uma mensagem definitivamente por um erro não catalogado — ver `whatsappProvider.classificarErroEnvio`) |

## 10. Decisão final

**Arquitetura recomendada e implementada**: integração direta com a **WhatsApp Business Platform
(Meta Cloud API)**, dentro do processo `agent-runtime` já existente, isolada atrás de um único
módulo de provider (`whatsappProvider.js` — ver `WHATSAPP-ARCHITECTURE.md` §2) para que uma futura
migração para um BSP (se o produto decidir) exija reescrever apenas esse módulo, nunca a ISA nem o
Channel Adapter genérico da Missão 012.
