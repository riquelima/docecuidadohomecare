# IWA-SPECIFICATION.md — Identidade do Agente IWA (Missão 013)

> Enunciado, seção 2 ("IWA IDENTITY"). Módulo: `apps/agent-runtime/src/isa/channel/whatsapp/
> iwaFoundation.js` (mirror exato de `isaFoundation.js`, Missão 011 — mesmo padrão de registro,
> sincronização e zero-bypass). Ver também `docs/ai/context/AGENTS/IWA.md`, `AGENT-REGISTRY.md`.

## 1. O que o IWA É e NÃO é

O enunciado é explícito: **"O IWA NÃO é agente de CRM. Ele é uma PORTA DE ENTRADA E SAÍDA do
ecossistema Salutis e pode encaminhar mensagens para qualquer domínio autorizado através da
ISA."** Esta missão implementa exatamente essa correção, já registrada em `AGENT-TOPOLOGY.md` §3
desde a Missão 005 (ver `context/AGENTS/IWA.md`): IWA reporta a **ISA**, nunca a ICRM, e não possui
domínio de negócio próprio.

IWA **não decide** para qual domínio uma mensagem vai — apenas normaliza e entrega à ISA
(INGRESS→IDENTITY→INTENT→CONTEXT→**ROUTING**, e o ROUTING continua sendo decisão exclusiva da
ISA/`isaRouting.js`, Missão 011, inalterado).

## 2. Registro no Agent Registry

`registrarIWA()` chama `agentRegistry.registrarAgente` (Missão 002/005, `agent-os-core`) com:

| Campo | Valor |
|---|---|
| `id` | `IWA` |
| `nome` | Intelligence WhatsApp Agent |
| `camada` | `CAMADAS_AGENTE.ESPECIALISTA` — valor pré-existente no enum (`agentRegistry.js`, comentário original `// IWA, ICOB,...`), confirmando que este é o slot já reservado para IWA desde antes desta missão, não um valor novo |
| `dominio` | `'omnichannel (canal WhatsApp — nenhum dominio de negocio proprio)'` |
| `autonomiaAtual` / `autonomiaMaxima` | `LOW` / `LOW` — enunciado seção 14: "O IWA deve permanecer LOW" |
| `ativo` | `true` |
| `parent` | `'ISA'` |
| `papelRbac` | `'agente_sistema'` |
| `versao` | Identifica esta missão como fundação webhook inbound/outbound sobre o Channel Adapter da Missão 012 |

`registrarIWA()` é **idempotente** — uma segunda chamada devolve o registro já existente, nunca
lança nem duplica (mesma regra de `isaFoundation.registrarISA`, testado em `iwaFoundation.test.js`).

## 3. Lifecycle e kill switch

`sincronizarAtivo(ativoNoBanco)` — mesmo padrão de `isaFoundation.sincronizarAtivo`: espelha o
campo `ativo` de uma fonte externa (ex.: uma collection de governança) para o estado em memória do
Agent Registry. `ativoNoBanco !== false` reativa; qualquer valor falso desativa. Este é o mecanismo
de **rollback** desta missão (enunciado, critério de conclusão item 12) — desativar o IWA não exige
deploy nem reversão de código, apenas `sincronizarAtivo(false)`.

## 4. Zero-bypass (`autorizarExecucaoIwa`)

Mirror exato de `isaFoundation.autorizarExecucaoIsa` (Missão 011): chama
`autorizarExecucaoAutomatica({agentId:'IWA', acao:'processar_mensagem_whatsapp',
nivelAcao:NIVEIS_AUTONOMIA.LOW})`. Lança `PolicyDenyError` (fail-closed) quando o IWA não está
registrado ou está inativo. É o **primeiro passo que toca conteúdo** em
`processarWebhookEntrada` — roda logo após a verificação de assinatura do webhook e antes de
qualquer parsing de JSON (ver `WHATSAPP-INBOUND.md` §1, `IWA-SECURITY.md` §2).

### Distinção de dois níveis (herdada de `IDENTITY-INTEGRATION.md` §1, Missão 012)

A validade da assinatura do webhook (requisição confiável ou não — 401 se inválida) é
**completamente separada** da autorização de Policy Layer do próprio IWA (200-ack mesmo se o IWA
estiver inativo). Um IWA desativado ainda responde 200 à Meta — a requisição É legitimamente da
Meta, só a ação de processá-la é que está bloqueada por governança; devolver 401 aqui dispararia a
lógica de retry automático de webhook da Meta para uma condição que só um humano pode corrigir
(reativar o agente), o que é o comportamento errado.

## 5. Permissions / Policy / Audit

IWA usa o **mesmo** Permission Model, Policy Layer e Tool Registry de `agent-os-core` (Missões
005/007) — nenhum mecanismo de permissão paralelo foi criado. IWA não é dono de nenhuma tool de
domínio (não registra nenhuma `tool` própria) — sua única "ação" governada é
`processar_mensagem_whatsapp`, sempre LOW. A auditoria de nível de agente (`isaAudit.js`, Missão
011) continua sendo escrita por `isaCore.processarSolicitacao` normalmente — IWA adiciona uma
segunda trilha, de nível de CANAL (`channelAudit.js`, Missão 012, estendido nesta missão — ver
`IWA-OBSERVABILITY.md`), nunca substitui a primeira.

## 6. Estado de implementação

**IMPLEMENTADO** (antes: SPECIFICATION ONLY / DESIGN, `AGENT-REGISTRY.md`/
`context/AGENTS/IWA.md`, Missão 005). `camada: ESPECIALISTA`, `autonomiaAtual: LOW`,
`autonomiaMaxima: LOW`, `parent: ISA` — exatamente como especificado, nenhum desvio. 7 testes em
`iwaFoundation.test.js` (registro/idempotência/rollback/zero-bypass), todos verdes.
