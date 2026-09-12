# OMNICHANNEL-FOUNDATION.md — Fundação Real de Canais para a ISA (Missão 012)

> **Missão 012 — OMNICHANNEL FOUNDATION PARA A ISA.** Implementa, pela primeira vez em código, a
> camada de entrada/saída multicanal desenhada em `OMNICHANNEL-ARCHITECTURE.md` (Missões 005/009,
> CONGELADA na 010) sobre a fundação real da ISA (`ISA-IMPLEMENTATION.md`, Missão 011) — **sem**
> criar dependência de canal e **sem** integrar WhatsApp. Ver também: `CHANNEL-CONTRACT.md`,
> `CHANNEL-ADAPTERS.md`, `SESSION-CONTEXT.md`, `IDENTITY-INTEGRATION.md`,
> `ISA-CHANNEL-INTEGRATION.md`, `OMNICHANNEL-SECURITY.md`, `OMNICHANNEL-TESTING.md`.
>
> **Atualização Missão 013**: a integração real de WhatsApp, deliberadamente NÃO feita nesta
> missão (§4 abaixo), foi implementada na Missão 013 (IWA + WhatsApp) como um segundo adaptador
> real (`apps/agent-runtime/src/isa/channel/whatsapp/`) sobre esta mesma fundação, reutilizando os
> 7 módulos abaixo sem alteração de comportamento (só 3 extensões aditivas — ver
> `WHATSAPP-ARCHITECTURE.md` §5). Ver `WHATSAPP-ARCHITECTURE.md`, `IWA-SPECIFICATION.md`.

## 1. Onde isto se encaixa

```
CANAIS → OMNICHANNEL INGRESS → ISA → AGENTES → WORKFLOW/EVENT/TOOL → SALUTIS CORE
 └── Missão 012 ──────┘ └── Missão 011 (inalterada) ──────────────────┘
```

A fundação ISA da Missão 011 (`INGRESS→IDENTITY→INTENT→CONTEXT→ROUTING→AGENT INVOCATION→RESULT→
RESPONSE→AUDIT`, `apps/agent-runtime/src/isa/*.js`) permanece **exatamente como estava** — nenhum
dos 11 módulos daquela missão foi alterado. A Missão 012 acrescenta uma camada estritamente
ANTERIOR a ela: `apps/agent-runtime/src/isa/channel/` (7 módulos novos), responsável por tudo que é
específico de um canal externo (contrato omnichannel, autenticação, rate limiting, idempotência,
sessão mínima, tradução de saída) — a ISA continua sem saber que canal a originou.

## 2. Decisão de DISCOVER — por que "API/HTTP" (CONFIRMADO, não inferido)

Leitura do repositório real (não suposição):

- **Não existe nenhum framework HTTP (Express/Fastify/etc.) em nenhum `package.json` do monorepo.**
 O único servidor HTTP já em produção é `node:http` puro, em
 `apps/agent-runtime/src/index.js::iniciarServidorMetricas` (`/health`, `/metrics` do IOPS).
- Os únicos `routerAdd` (rotas HTTP custom) do projeto vivem em `apps/pocketbase/pb_hooks/*.pb.js`
 (`captcha-validate.pb.js`, `external-dashboard.pb.js`) — rodam no runtime **Goja** do PocketBase,
 sem Node/npm, sem acesso a `agent-os-core`/`isa/*`. Um hook ali **não alcançaria a ISA**.
- Logo, o adaptador de "baixo risco" verdadeiramente alinhado à arquitetura real é um canal
 **API/HTTP dentro do próprio processo `agent-runtime`**, com o mesmo padrão `node:http` já em
 produção — nunca um novo framework, nunca um hook de PocketBase, nunca WhatsApp (proibido nesta
 missão). Isso preenche a linha "API" de `OMNICHANNEL-ARCHITECTURE.md` §2.1, antes marcada
 **NÃO ESPECIFICADO**.

## 3. Módulos novos (`apps/agent-runtime/src/isa/channel/`)

| Módulo | Papel |
|---|---|
| `channelContract.js` | Contrato canônico de entrada omnichannel + validação + idempotência/dedup (seção 1). |
| `channelAdapter.js` | Interface genérica de adaptador de canal (seção 2). |
| `apiChannelAdapter.js` | Primeiro adaptador real: canal API/HTTP (seção 3), com autenticação + rate limiting. |
| `channelSession.js` | Ponteiro mínimo de sessão/contexto, consciente da trava TD-002 (seção 5). |
| `channelResponse.js` | Contrato de saída do canal (seção 7). |
| `channelAudit.js` | Auditoria de nível de CANAL — complementa `isa/isaAudit.js` (seção 9). |
| `index.js` | Barrel — API pública desta camada. |

## 4. O que NÃO foi feito (enunciado, seção 13 — reafirmado)

Nenhum IWA criado; nenhuma integração real de WhatsApp (o valor `'whatsapp'` já existia como canal
suportado desde a Missão 011 — continua sendo apenas um VALOR de campo aceito pelo contrato, nunca
uma integração); nenhum ICRM; nenhuma frente Marketing/RH/Jurídico/Administrativo criada como
agente; nenhum aumento de autonomia da ISA (o adaptador só chama `isaCore.processarSolicitacao`,
que já aplica LOW); nenhuma memória conversacional avançada (ver `SESSION-CONTEXT.md`); nenhuma
engine de negócio alterada; `BPS-005` intocado; nenhuma dependência do Pixel.

## 5. Estado de implementação

**Fundação real implementada e testada** — 7 módulos novos, 64 testes novos (7 suítes), zero
alteração nos 11 módulos da Missão 011, zero regressão nos 197 testes pré-existentes do monorepo
(agent-runtime + agent-os-core) — total 261 testes verdes. Nenhum processo novo foi colocado em
produção (nenhum `iniciarServidorApi` é chamado automaticamente por nenhum bootstrap existente) —
esta missão entrega a CAPACIDADE em código, não um deploy.
