# Omnichannel Architecture

> A camada de entrada multicanal do Salutis Agent OS: WhatsApp, Telegram, E-mail, SMS, Formulários,
> Portal, API, Webhook e canais futuros — sem que o canal determine o domínio.

## 1. Princípio central

**O canal não determina o domínio.** Uma mensagem de WhatsApp pode ser sobre CRM (lead novo),
Cobertura (cuidadora avisando indisponibilidade), Financeiro (dúvida de fatura) ou Documentos
(solicitação de recibo) — o canal é só o meio de transporte da intenção. Tratar "canal WhatsApp"
como "agente de CRM" (ver [`context/AGENTS/IWA.md`](context/AGENTS/IWA.md)) quebraria esse princípio
na primeira mensagem que não fosse sobre lead.

## 2. Pipeline

O pipeline canônico do sistema é o de 16 etapas descrito em `ARCHITECTURE-BASELINE-V1.md` §7.1:

```
INGRESS → IDENTITY → INTENT → ENTITY → OPERATION → CONTEXT → ROUTING → DECISION →
TOOL/WORKFLOW → AGENT → POLICY → PERMISSION → EXECUTION → BUSINESS OUTCOME → RESPONSE → AUDIT
```

As etapas que a camada multicanal governa são as da entrada:

- **INGRESS** — recepção bruta da mensagem/evento, específica de cada canal (webhook do WhatsApp,
 IMAP/webhook de e-mail, submissão de formulário, chamada de API). Responsabilidade: normalizar o
 payload bruto do canal para um envelope comum (`{canal, remetente, conteudo, timestamp,
 metadadosDoCanal}`) — a partir daqui, nenhuma camada seguinte precisa saber de qual canal veio.
- **IDENTITY** — resolve o remetente para uma entidade real do Salutis Care OS (Cliente, Cuidadora,
 Paciente/Responsável, ou "desconhecido" — caso de lead novo). Nunca cria a entidade aqui; apenas
 identifica ou marca como não identificado.
- **INTENT** — classifica a intenção da mensagem (o que a pessoa quer). Para o canal WhatsApp é o
 papel do IWA (interpretação de texto/áudio), mas a etapa em si é agnóstica de canal.
- **CONTEXT** — anexa contexto relevante (conversa em andamento, domínio provável, histórico
 recente) — análogo ao `workflowContext.js` dos workflows humanos
 (`ARCHITECTURE-IRMA-ISA.md` §3).
- **ROUTING** — decide qual agente de domínio (ou múltiplos, via Workflow) trata a intenção.
 Responsabilidade da **ISA**, não do agente de canal — mesma regra de `ISA.md`: nunca implementa
 regra de negócio própria, delega sempre.
- **ISA/IRMA** — a ISA trata o caso operacional comum; a IRMA só entra se a mensagem for sobre o
 próprio Agent OS (ex.: um erro reportado sobre o funcionamento de um agente — caso raro,
 meta-nível).
- **AGENT** — o agente de domínio (ICRM, IOPS, IFIN,...) executa dentro de suas fronteiras e do seu
 nível de autonomia registrado (`AGENT-GOVERNANCE.md`).
- **TOOL/WORKFLOW** — a ação concreta, sempre via Tool Registry/Service real, nunca reimplementada.

O fim da cadeia são os componentes internos do Salutis Care OS (Services, Engines, PocketBase).
"Salutis Core" é nome de componente interno de backend, nunca produto nem camada independente
(`ARCHITECTURE-BASELINE-V1.md` §12).

## 2.1 Tabela formal de canais

Todo canal listado abaixo entra pela mesma etapa INGRESS e é indistinguível a partir de CONTEXT —
nenhum ganha tratamento especial em ISA/IRMA ou em qualquer agente de domínio. "Agente de canal"
abaixo é sempre um SUB-AGENT (ver `AGENT-TAXONOMY.md` §2.3), nunca um AGENT de domínio.

| Canal | Agente de INGRESS/INTENT | Estado | Observação |
|---|---|---|---|
| WhatsApp | IWA (Intelligence WhatsApp Agent) | **IMPLEMENTADO (fundação)** | Único canal com agente nomeado; a fundação existe, mas não está em operação real com usuários finais — ver `WHATSAPP-ARCHITECTURE.md` |
| Telegram | (futuro, ex.: "ITEL") | **NÃO ESPECIFICADO** | Citado apenas como exemplo de extensão em §3 — nenhum desenho formal ainda |
| E-mail | (futuro) | **NÃO ESPECIFICADO** | Previsto como canal secundário; sem agente de INGRESS próprio desenhado |
| SMS | (futuro) | **NÃO ESPECIFICADO** | Idem — canal secundário previsto |
| Formulários | (futuro) | **NÃO ESPECIFICADO** | Ingresso via submissão web — normalizaria para o mesmo envelope comum |
| Portal | (futuro) | **NÃO ESPECIFICADO** | Ingresso via ação de usuário autenticado dentro do próprio Salutis Care OS |
| API | Adaptador de canal API/HTTP (`apiChannelAdapter.js`) | **IMPLEMENTADO** | Primeiro canal real: `apps/agent-runtime/src/isa/channel/`, `node:http` puro (mesmo padrão de `index.js::iniciarServidorMetricas`), autenticado (Bearer), com rate limit/idempotência/auditoria — ver `OMNICHANNEL-FOUNDATION.md` |
| Webhook | (futuro) | **NÃO ESPECIFICADO** | Ingresso por evento de terceiro (ex.: gateway de pagamento) — mesmo pipeline |
| Canais futuros (não listados) | (a nomear quando nascer) | — | Regra de nascimento idêntica a qualquer SUB-AGENT: nunca antes do canal ser uma decisão de produto real |

"Canal previsto" não é sinônimo de "agente já especificado": a matriz completa, com a auditoria de
quais canais têm código, está em `ARCHITECTURE-BASELINE-V1.md` §7.2.

## 3. WhatsApp como canal principal, sem dependência arquitetural

WhatsApp é o primeiro canal a ganhar um agente de INGRESS/INTENT real (IWA), por decisão de produto
— não porque a arquitetura dependa dele. Qualquer camada a partir de CONTEXT/ROUTING é idêntica para
qualquer canal futuro (Telegram, e-mail, Portal): adicionar um canal novo significa escrever um novo
agente de INGRESS/INTENT específico daquele canal (ex.: um futuro "ITEL" para Telegram), nunca
alterar ISA, IRMA, ou qualquer agente de domínio.

## 4. Fronteiras

- Um agente de canal (IWA e futuros equivalentes) nunca decide o domínio final — apenas prepara a
 intenção para a ISA rotear.
- Um agente de canal nunca escreve diretamente numa collection de domínio — a escrita, quando
 autorizada, é sempre feita pelo agente de domínio de destino.
- Mensagem com conteúdo sensível de paciente por canal externo é sujeita à mesma restrição de LGPD
 registrada em `AUTONOMY-GOVERNANCE.md` §6 (PENDENTE, fora do escopo técnico).

## 5. Estado de implementação

Dois canais têm código: API/HTTP (`apiChannelAdapter.js`) e WhatsApp (fundação IWA). Os demais são
especificação de arquitetura, para orientar o desenho de futuros agentes de canal de forma
consistente com a fundação (`agent-os-core`). Um agente de canal novo registra-se no Agent Registry
como `camada: ESPECIALISTA` e usa o mesmo Permission Model/Policy Layer que o IOPS usa.

## 6. Congelamento

**CONGELADO — camada transversal oficial.** O pipeline e a tabela de canais (§2.1) são a referência
estável: mudar o pipeline ou adicionar/remover um canal da lista exige decisão explícita da IRMA em
`DECISIONS.md` (`GOVERNANCE-FREEZE.md` §16). O pipeline é coerente com
`AGENT-HIERARCHY.md`/`ISA-SPECIFICATION-V2.md` §16 (canais de interação), e o adaptador de canal
alimenta o mesmo INGRESS já desenhado, através de `CHANNEL-CONTRACT.md`.
