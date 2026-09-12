# Omnichannel Foundation

> A fundação real, em código, da camada de entrada/saída multicanal desenhada em
> `OMNICHANNEL-ARCHITECTURE.md`, assentada sobre a fundação da ISA
> (`ISA-IMPLEMENTATION.md`) — **sem** criar dependência de canal. Ver também:
> `CHANNEL-CONTRACT.md`, `CHANNEL-ADAPTERS.md`, `SESSION-CONTEXT.md`, `IDENTITY-INTEGRATION.md`,
> `ISA-CHANNEL-INTEGRATION.md`, `OMNICHANNEL-SECURITY.md`.
>
> O WhatsApp é o segundo adaptador real (`apps/agent-runtime/src/isa/channel/whatsapp/`) sobre esta
> mesma fundação, reutilizando os 7 módulos abaixo com apenas 3 extensões aditivas — ver
> `WHATSAPP-ARCHITECTURE.md` §5 e `IWA-SPECIFICATION.md`.

## 1. Onde isto se encaixa

```
CANAIS → OMNICHANNEL INGRESS → ISA → AGENTES → WORKFLOW/EVENT/TOOL → SALUTIS CARE OS
 └── camada de canal ─┘ └── fundação ISA ────────────────────────────┘
```

A fundação ISA (`INGRESS→IDENTITY→INTENT→CONTEXT→ROUTING→AGENT INVOCATION→RESULT→RESPONSE→AUDIT`,
`apps/agent-runtime/src/isa/*.js`) não conhece canal nenhum. A camada de canal é estritamente
ANTERIOR a ela: `apps/agent-runtime/src/isa/channel/` (7 módulos), responsável por tudo que é
específico de um canal externo (contrato omnichannel, autenticação, rate limiting, idempotência,
sessão mínima, tradução de saída) — a ISA continua sem saber que canal a originou.

## 2. Por que o primeiro adaptador é "API/HTTP" (CONFIRMADO, não inferido)

Leitura do repositório real:

- **Não existe nenhum framework HTTP (Express/Fastify/etc.) em nenhum `package.json` do monorepo.**
 O único servidor HTTP já em produção é `node:http` puro, em
 `apps/agent-runtime/src/index.js::iniciarServidorMetricas` (`/health`, `/metrics` do IOPS).
- Os únicos `routerAdd` (rotas HTTP custom) do projeto vivem em `apps/pocketbase/pb_hooks/*.pb.js`
 (`captcha-validate.pb.js`, `external-dashboard.pb.js`) — rodam no runtime **Goja** do PocketBase,
 sem Node/npm, sem acesso a `agent-os-core`/`isa/*`. Um hook ali **não alcançaria a ISA**.
- Logo, o adaptador de menor risco alinhado à arquitetura real é um canal **API/HTTP dentro do
 próprio processo `agent-runtime`**, com o mesmo padrão `node:http` já em produção — nunca um novo
 framework, nunca um hook de PocketBase. É o que preenche a linha "API" de
 `OMNICHANNEL-ARCHITECTURE.md` §2.1.

## 3. Módulos (`apps/agent-runtime/src/isa/channel/`)

| Módulo | Papel |
|---|---|
| `channelContract.js` | Contrato canônico de entrada omnichannel + validação + idempotência/dedup (seção 1). |
| `channelAdapter.js` | Interface genérica de adaptador de canal (seção 2). |
| `apiChannelAdapter.js` | Primeiro adaptador real: canal API/HTTP (seção 3), com autenticação + rate limiting. |
| `channelSession.js` | Ponteiro mínimo de sessão/contexto, consciente da trava TD-002 (seção 5). |
| `channelResponse.js` | Contrato de saída do canal (seção 7). |
| `channelAudit.js` | Auditoria de nível de CANAL — complementa `isa/isaAudit.js` (seção 9). |
| `index.js` | Barrel — API pública desta camada. |

## 4. Limites da fundação

A camada de canal não cria agente de domínio, não cria frente Marketing/RH/Jurídico/Administrativo
como agente e não aumenta a autonomia da ISA — o adaptador só chama
`isaCore.processarSolicitacao`, que já aplica LOW. Não há memória conversacional avançada (ver
`SESSION-CONTEXT.md`), nenhuma engine de negócio é alterada, `BPS-005` fica intocado e nada aqui
depende do Pixel.

## 5. Estado de implementação

A fundação existe em código: 7 módulos, sem alteração nos módulos da fundação ISA. Nenhum processo
é colocado em produção por ela — nenhum `iniciarServidorApi` é chamado automaticamente por nenhum
bootstrap existente. O que existe é a CAPACIDADE em código, não um deploy.
