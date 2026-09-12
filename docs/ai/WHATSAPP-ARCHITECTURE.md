# WHATSAPP-ARCHITECTURE.md — Arquitetura do Canal WhatsApp (Missão 013)

> Implementa, pela primeira vez em código, o canal WhatsApp real sobre o Channel Adapter genérico
> da Missão 012 (`CHANNEL-ADAPTERS.md`) e a fundação ISA da Missão 011 (`ISA-IMPLEMENTATION.md`) —
> **sem alterar nenhum dos dois**. Ver também `WHATSAPP-PROVIDER-DECISION.md`,
> `WHATSAPP-INBOUND.md`, `WHATSAPP-OUTBOUND.md`, `IWA-SPECIFICATION.md`.

## 1. Onde isto se encaixa

```
WHATSAPP → IWA → OMNICHANNEL CONTRACT → ISA → ROUTING → AGENT(S) → RESULT → ISA → IWA → WHATSAPP
 └──────────── Missão 013 (nova) ────────────┘ └── Missão 011 (inalterada) ──┘
 sobre Missão 012 (inalterada)
```

O fluxo do enunciado (seção "Fluxo") é implementado como:

```
Webhook Meta (POST) → whatsappProvider.interpretarPayloadWebhook (traduz payload bruto)
 → whatsappChannelAdapter.processarWebhookEntrada
 1. autenticar (assinatura HMAC) → 401 se inválida
 2. autorizarExecucaoIwa (zero-bypass do PRÓPRIO IWA) → 200-ack se IWA inativo
 3. interpretarPayloadWebhook (whatsappProvider.js) → 400 se malformado
 4. STATUS (delivery) → apenas auditado, nunca roteado → 200
 5. VAZIO → 200 (nada a fazer)
 6. por mensagem: rate limit → normalizarEntradaCanal (Missão 012,
 inalterado) → verificarDuplicata (Missão 012, inalterado) →
 isaCore.processarSolicitacao (Missão 011, inalterado) →
 consolidarRespostaCanal (Missão 012, inalterado) → enviarRespostaSaida
 → sempre HTTP 200 (ack rápido — ver §3)
```

Nenhum dos 11 módulos de `apps/agent-runtime/src/isa/*.js` (Missão 011) foi alterado. Dos 7
módulos de `apps/agent-runtime/src/isa/channel/*.js` (Missão 012), apenas dois receberam extensão
**aditiva** (nunca destrutiva — ver §5) e um terceiro (`channelAudit.js`) ganhou 4 novos valores de
enum. Três módulos novos vivem em `apps/agent-runtime/src/isa/channel/whatsapp/`.

## 2. Módulos novos (`apps/agent-runtime/src/isa/channel/whatsapp/`)

| Módulo | Papel | Único módulo que conhece o formato bruto do provider? |
|---|---|---|
| `iwaFoundation.js` | Identidade/registro do agente IWA no Agent Registry (mirror exato de `isaFoundation.js`, Missão 011) — ver `IWA-SPECIFICATION.md` §2. | Não |
| `whatsappProvider.js` | Fronteira única com o payload real da Meta Cloud API: assinatura, parsing de webhook, extração de conteúdo, classificação de erro de envio, chamadas HTTP de envio/download de mídia. | **Sim — o único.** |
| `whatsappChannelAdapter.js` | Orquestração: satisfaz a interface `channelAdapter.js` (Missão 012) e implementa o fluxo assíncrono inbound/outbound (§3). Nunca lê o payload bruto diretamente — sempre via `whatsappProvider.js`. | Não |
| `index.js` | Barrel — API pública do diretório. | — |

### Isolamento de provider (enunciado seção 1: "Não acoplar a ISA ao provider")

`whatsappProvider.js` é o **único** módulo de toda a missão que conhece a forma exata do payload
Meta (`entry[].changes[].value.messages[]`, códigos de erro, formato de assinatura, etc.).
`whatsappChannelAdapter.js` — e, por transitividade, a ISA inteira — nunca importa nada de
`graph.facebook.com` nem monta/lê um payload Meta diretamente. Uma futura migração para um BSP
(ver `WHATSAPP-PROVIDER-DECISION.md` §1) exigiria reescrever apenas `whatsappProvider.js`,
preservando `whatsappChannelAdapter.js`, `iwaFoundation.js`, toda a camada `isa/channel/*.js` da
Missão 012 e toda a fundação ISA da Missão 011.

## 3. Webhook assíncrono vs. API síncrona (diferença estrutural em relação à Missão 012)

O `apiChannelAdapter.js` da Missão 012 é **síncrono**: a resposta da ISA volta no mesmo corpo HTTP
da requisição (`processarRequisicao` devolve a resposta final). O webhook do WhatsApp **não
funciona assim** — a Meta só precisa de um ACK 2xx rápido no POST; a resposta real ao usuário viaja
por uma chamada de API **separada e posterior** (`whatsappProvider.enviarMensagem`, de volta à
Graph API). Por isso `processarWebhookEntrada` sempre devolve `httpStatus: 200` (ou 401/400 para
falhas de autenticação/parsing) com um corpo interno mínimo de confirmação — a resposta "de
verdade" ao usuário é enviada via `enviarRespostaSaida`, function separada, chamada depois do ack
lógico já estar decidido. Esta é a razão pela qual os dois adaptadores (`apiChannelAdapter.js` e
`whatsappChannelAdapter.js`) não compartilham um único ponto de entrada "processarRequisicao"
estilo requisição-resposta.

## 4. Reuso da Missão 012 (enunciado seção 3 — "não duplicar")

| Reutilizado sem alteração | Módulo de origem |
|---|---|
| Contrato canônico de entrada (`normalizarEntradaCanal`, `paraIsaIngress`, `verificarDuplicata`) | `channelContract.js` |
| Ponteiro de sessão (`montarChaveSessao`, `atualizarSessao`) | `channelSession.js` |
| Contrato de resposta (`consolidarRespostaCanal`, `STATUS_SAIDA`) | `channelResponse.js` |
| Rate limiter (janela fixa em memória) | `apiChannelAdapter.js` — `criarRateLimiter` tornado `export` nesta missão (extensão aditiva, mesmo corpo/assinatura) para ser reutilizado em vez de reimplementado |
| Interface genérica de adaptador (`criarAdapter`) | `channelAdapter.js` |
| Fundação de identidade/intent/routing/orquestração/audit da ISA | `isa/isaCore.js`, `isaIdentity.js`, `isaIntent.js`, `isaRouting.js`, `isaOrchestration.js`, `isaAudit.js`, `isaResponse.js` (Missão 011, todos inalterados) |

## 5. Extensões aditivas em módulos da Missão 012

- `channelAudit.js`: `EVENTOS_AUDITORIA_CANAL` ganhou `STATUS_RECEBIDO`, `OUTBOUND_ENVIADO`,
 `OUTBOUND_FALHA`, `ESCALONAMENTO_HUMANO` — os 6 valores pré-existentes (`RECEBIDO`,
 `ENTRADA_INVALIDA`, `AUTENTICACAO_NEGADA`, `LIMITE_EXCEDIDO`, `DUPLICATA`, `PROCESSADO_ISA`)
 permanecem intactos.
- `apiChannelAdapter.js`: `function criarRateLimiter` passou a `export function criarRateLimiter`
 — mesmo corpo, mesma assinatura, agora reutilizável fora do módulo.
- `channel/index.js`: `criarRateLimiter` adicionado ao barrel de reexportação.

Nenhuma outra linha de nenhum dos 7 módulos da Missão 012 foi tocada.

## 6. Estado de implementação

Fundação real implementada e testada — 3 módulos novos (`iwaFoundation.js`, `whatsappProvider.js`,
`whatsappChannelAdapter.js`) + 3 extensões aditivas em 2 módulos pré-existentes, 62 testes novos (5
suítes), zero alteração de comportamento nos 11 módulos da Missão 011 e nos 7 módulos da Missão
012, zero regressão nos 261 testes pré-existentes do monorepo — total 323 testes verdes (ver
`IWA-TESTING.md`).
