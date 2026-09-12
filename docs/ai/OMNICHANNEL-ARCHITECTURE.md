# OMNICHANNEL-ARCHITECTURE.md — Camada de Entrada Multicanal (Missões 005/009, CONGELADA na 010)

> **DESIGN** (nenhum canal real conectado até a Missão 009). Formaliza a camada de ingresso pedida
> pelo enunciado: WhatsApp, Telegram, E-mail, SMS, Formulários, Portal, API, Webhook, e canais
> futuros — sem que o canal determine o domínio. **Revisão Missão 009**: §2.1 adicionado (tabela
> formal de todos os canais nomeados pelo enunciado, com estado real de cada um — nenhum
> implementado, apenas WhatsApp com decisão de produto e agente especificado); §6 adicionado
> (checklist de auditoria desta missão).

## 1. Princípio central

**O canal não determina o domínio.** Uma mensagem de WhatsApp pode ser sobre CRM (lead novo),
Cobertura (cuidadora avisando indisponibilidade), Financeiro (dúvida de fatura) ou Documentos
(solicitação de recibo) — o canal é só o meio de transporte da intenção. Misturar "canal WhatsApp" =
"agente de CRM" (erro do desenho original de `AGENT-TOPOLOGY.md` §3, corrigido nesta missão — ver
[`context/AGENTS/IWA.md`](context/AGENTS/IWA.md)) quebraria esse princípio na primeira mensagem que
não fosse sobre lead.

## 2. Pipeline

```
INGRESS → IDENTITY → INTENT → CONTEXT → ROUTING → ISA/IRMA → AGENT → WORKFLOW/EVENT/TOOL → SALUTIS CORE
```

- **INGRESS** — recepção bruta da mensagem/evento, específica de cada canal (webhook do WhatsApp,
 IMAP/webhook de e-mail, submissão de formulário, chamada de API). Responsabilidade: normalizar o
 payload bruto do canal para um envelope comum (`{canal, remetente, conteudo, timestamp,
 metadadosDoCanal}`) — a partir daqui, nenhuma camada seguinte precisa saber de qual canal veio.
- **IDENTITY** — resolve o remetente para uma entidade real do Salutis Core (Cliente, Cuidadora,
 Paciente/Responsável, ou "desconhecido" — caso de lead novo). Nunca cria a entidade aqui; apenas
 identifica ou marca como não identificado.
- **INTENT** — classifica a intenção da mensagem (o que a pessoa quer) — hoje seria o papel de
 IWA para o canal WhatsApp especificamente (interpretação de texto/áudio), mas a etapa em si é
 agnóstica de canal.
- **CONTEXT** — anexa contexto relevante (conversa em andamento, domínio provável, histórico
 recente) — análogo ao `workflowContext.js` já existente para workflows humanos
 (`ARCHITECTURE-IRMA-ISA.md` §3).
- **ROUTING** — decide qual agente de domínio (ou múltiplos, via Workflow) deve tratar a intenção.
 Responsabilidade de **ISA** (não do agente de canal) — mesma regra de `ISA.md`: "nunca implementa
 regra de negócio própria — delega sempre".
- **ISA/IRMA** — ISA trata o caso operacional comum; IRMA só entra se a mensagem for sobre o próprio
 Agent OS (ex.: um erro reportado sobre o funcionamento de um agente — caso raro, meta-nível).
- **AGENT** — o agente de domínio (ICRM, IOPS, IFIN,...) executa dentro de suas fronteiras e nível
 de autonomia já registrado (`AGENT-GOVERNANCE.md`).
- **WORKFLOW/EVENT/TOOL** — a ação concreta, sempre via Tool Registry/Service real, nunca
 reimplementada.
- **SALUTIS CORE** — PocketBase + Engines + Services + Collections, sistema real.

## 2.1 Tabela formal de canais (Missão 009 — CONFIRMADO/DESIGN)

Todo canal listado abaixo entra pela mesma etapa INGRESS e é indistinguível a partir de CONTEXT —
nenhum ganha tratamento especial em ISA/IRMA ou em qualquer agente de domínio. "Agente de canal"
abaixo é sempre um SUB-AGENT (ver `AGENT-TAXONOMY.md` §2.3), nunca um AGENT de domínio.

| Canal | Agente de INGRESS/INTENT | Estado | Observação |
|---|---|---|---|
| WhatsApp | IWA (Intelligence WhatsApp Agent) | **DESIGN, especificado** | Decisão de produto já registrada (`ROADMAP_OFICIAL.md` v1.6.0/v2.0.0); único canal com agente nomeado até agora |
| Telegram | (futuro, ex.: "ITEL") | **NÃO ESPECIFICADO** | Citado apenas como exemplo de extensão em §3 — nenhum desenho formal ainda |
| E-mail | (futuro) | **NÃO ESPECIFICADO** | Previsto no roadmap como canal secundário; sem agente de INGRESS próprio desenhado |
| SMS | (futuro) | **NÃO ESPECIFICADO** | Idem — canal secundário previsto no roadmap |
| Formulários | (futuro) | **NÃO ESPECIFICADO** | Ingresso via submissão web — normalizaria para o mesmo envelope comum |
| Portal | (futuro) | **NÃO ESPECIFICADO** | Ingresso via ação de usuário autenticado dentro do próprio Salutis Core |
| API | Adaptador de canal API/HTTP (`apiChannelAdapter.js`) | **IMPLEMENTADO (Missão 012)** | Primeiro canal real: `apps/agent-runtime/src/isa/channel/`, `node:http` puro (mesmo padrão de `index.js::iniciarServidorMetricas`), autenticado (Bearer), com rate limit/idempotência/auditoria — ver `docs/ai/OMNICHANNEL-FOUNDATION.md` |
| Webhook | (futuro) | **NÃO ESPECIFICADO** | Ingresso por evento de terceiro (ex.: gateway de pagamento) — mesmo pipeline |
| Canais futuros (não listados) | (a nomear quando nascer) | — | Regra de nascimento idêntica a qualquer SUB-AGENT: nunca antes do canal ser uma decisão de produto real |

**Nenhum destes canais foi implementado nesta ou em missões anteriores.** Esta tabela existe para que
uma futura missão não precise reconstruir a lista a partir do enunciado — e para deixar explícito que
"canal citado no enunciado" não é sinônimo de "agente já especificado": apenas WhatsApp tem as duas
coisas hoje.

## 3. WhatsApp como canal principal, sem dependência arquitetural

WhatsApp é tratado como o primeiro canal a ganhar um agente de INGRESS/INTENT real (IWA), por
decisão de produto já registrada (`ROADMAP_OFICIAL.md` v1.6.0/v2.0.0) — não porque a arquitetura
dependa dele. Qualquer camada a partir de CONTEXT/ROUTING é idêntica para qualquer canal futuro
(Telegram, e-mail, Portal) — adicionar um canal novo significa escrever um novo agente de
INGRESS/INTENT específico daquele canal (ex.: um futuro "ITEL" para Telegram), nunca alterar ISA,
IRMA, ou qualquer agente de domínio.

## 4. Fronteiras

- Um agente de canal (IWA e futuros equivalentes) nunca decide o domínio final — apenas prepara a
 intenção para ISA rotear.
- Um agente de canal nunca escreve diretamente numa collection de domínio — a escrita, quando
 autorizada, é sempre feita pelo agente de domínio de destino.
- Mensagem com conteúdo sensível de paciente por canal externo é sujeita à mesma restrição de LGPD
 já registrada em `AUTONOMY-GOVERNANCE.md` §6 (PENDENTE, fora do escopo técnico).

## 5. Estado de implementação

**Nenhum código implementado até a Missão 009.** É especificação de arquitetura para orientar o
desenho de IWA e de futuros agentes de canal, consistente com a fundação (`agent-os-core`) já
implementada — quando IWA for implementado, ele registra-se no Agent Registry como
`camada: ESPECIALISTA` e usa o mesmo Permission Model/Policy Layer que IOPS já usa hoje.

## 6. Checklist de auditoria (Missão 009)

- [x] Canal não determina domínio — princípio reafirmado em §1, sem exceção introduzida por nenhum
 canal novo listado em §2.1.
- [x] Todos os 8 canais nomeados no enunciado desta missão (WhatsApp, Telegram, E-mail, SMS,
 Formulários, Portal, API, Webhook) estão formalmente listados, cada um com estado real explícito —
 nenhum marcado como implementado além do que já era verdade (nenhum).
- [x] IWA permanece classificado como SUB-AGENT que reporta a ISA, nunca a ICRM (`AGENT-TAXONOMY.md`
 §2.3, `context/AGENTS/IWA.md`) — nenhuma reversão da correção da Missão 005.
- [x] Nenhum agente de canal novo foi criado nesta missão (restrição explícita do enunciado —
 "não integrar WhatsApp").

## 7. Congelamento (Missão 010)

**CONGELADO — camada transversal oficial.** O pipeline `INGRESS → IDENTITY → INTENT → CONTEXT →
ROUTING → ISA/IRMA → AGENT → WORKFLOW/EVENT/TOOL → SALUTIS CORE` e a tabela de canais (§2.1) são, a
partir desta missão, a referência estável — mudar o pipeline ou adicionar/remover um canal da lista
exige decisão explícita de IRMA em `DECISIONS.md` (`GOVERNANCE-FREEZE.md` §16). Nenhuma mudança de
substância nesta missão: nenhum canal foi implementado, IWA permanece SPECIFICATION ONLY, WhatsApp
não foi integrado — reafirmação explícita das restrições do enunciado desta missão.

Checklist de auditoria (Missão 010, adicional ao §6):

- [x] Pipeline de 9 etapas inalterado e coerente com `AGENT-HIERARCHY.md`/`ISA-SPECIFICATION-V2.md`
 §16 (canais de interação).
- [x] "Canal não define domínio" reafirmado sem exceção.
- [x] Nenhum novo agente de canal criado; IWA permanece o único especificado.

## 8. Missão 012 — primeiro canal real (API/HTTP)

Atualização de conteúdo da tabela §2.1 (linha "API"), não do PIPELINE nem da LISTA de canais (que
seguem congelados desde a Missão 010, `§7`) — nenhum canal foi adicionado ou removido, apenas o
estado real de um canal já listado desde a Missão 009 mudou de "NÃO ESPECIFICADO" para
"IMPLEMENTADO". Decisão registrada em `DECISIONS.md` (Missão 012). Nenhuma alteração no princípio
"canal não determina domínio" (§1) nem no pipeline de 9 etapas (§2) — o adaptador de canal apenas
alimenta o mesmo INGRESS já desenhado, através da camada nova `docs/ai/CHANNEL-CONTRACT.md`.

Checklist de auditoria (Missão 012, adicional ao §6):

- [x] Pipeline de 9 etapas inalterado — nenhum módulo de `isa/*.js` (Missão 011) foi modificado.
- [x] "Canal não define domínio" reafirmado — o adaptador API não sabe nada de domínio, só entrega
 o envelope normalizado à ISA.
- [x] Nenhum canal novo adicionado à tabela §2.1 — API já estava listada desde a Missão 009.
- [x] Nenhuma integração WhatsApp — `'whatsapp'` continua sendo apenas um valor de campo aceito
 pelo contrato, sem nenhum adaptador ou lógica própria.

## Atualização Missão 027 (Architecture Baseline V1 — correção de staleness + pipeline)

**Correção 1 (WhatsApp)**: a linha 57 acima ("WhatsApp | IWA | **DESIGN, especificado**") estava
correta na Missão 009, mas ficou desatualizada a partir da Missão 013, quando IWA foi efetivamente
implementado (`isa/channel/whatsapp/`: adapter, provider, identity, authorization, handoff, session
— 8 módulos reais, suíte de testes própria). **Estado real confirmado nesta missão: WhatsApp é
IMPLEMENTADO (fundação, Missões 013/014) — não está em operação real com usuários finais.** Ver
`ARCHITECTURE-BASELINE-V1.md` §7.2 para a matriz completa de canais (Telegram/E-mail/SMS/
Formulário/Portal/Webhook genérico permanecem DESIGN, sem código, confirmado por auditoria
exaustiva).

**Correção 2 (pipeline)**: o pipeline de 9 etapas do §2 acima (`INGRESS → IDENTITY → INTENT →
CONTEXT → ROUTING → ISA/IRMA → AGENT → WORKFLOW/EVENT/TOOL → SALUTIS CORE`) foi o congelamento
correto para o estado do sistema nas Missões 009/012. A partir desta missão, o **pipeline canônico**
passa a ser o de 16 etapas em `ARCHITECTURE-BASELINE-V1.md` §7.1: `INGRESS → IDENTITY → INTENT →
ENTITY → OPERATION → CONTEXT → ROUTING → DECISION → TOOL/WORKFLOW → AGENT → POLICY → PERMISSION →
EXECUTION → BUSINESS OUTCOME → RESPONSE → AUDIT` — evolução aditiva (ENTITY/OPERATION desde a
Missão 020, DECISION desde a Missão 022, POLICY/PERMISSION/EXECUTION como etapas distintas,
BUSINESS OUTCOME desde a Missão 026), nunca uma substituição de princípio. O pipeline de 9 etapas
do §2 permanece como registro histórico.

**Correção 3 (nomenclatura)**: o final da cadeia do §2 ("→ SALUTIS CORE") usava "Salutis Core" como
se fosse uma etapa/camada arquitetural do pipeline. Corrigido: essa etapa final deve ser lida como
"→ componentes internos do SALUTIS CARE OS" (Services/Engines/PocketBase) — "Salutis Core" é nome
de componente interno de backend, nunca produto ou camada independente
(`ARCHITECTURE-BASELINE-V1.md` §12). Nenhum outro trecho deste documento precisou de correção nesse
ponto.

Reafirmado sem alteração: "o canal não determina o domínio" (§1).
