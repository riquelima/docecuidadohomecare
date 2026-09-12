# ARCHITECTURE-BASELINE-V1.md — Baseline Arquitetural Oficial da Empresa Agêntica (Missão 027)

> **Documento oficial único e consolidado.** Este arquivo é a referência-mestra da arquitetura da
> Empresa Agêntica do **SALUTIS CARE OS** a partir da Missão 027. Onde este documento e qualquer
> outro arquivo em `docs/ai/` divergirem em topologia, nomenclatura, status de agente ou pipeline
> omnichannel, **este documento prevalece** — os demais arquivos foram atualizados nesta missão com
> uma seção "Atualização Missão 027" apontando para cá, mas o texto histórico de cada um (Missões
> 005-026) foi preservado intacto por disciplina de auditoria (nunca reescrito por cima).
>
> **Natureza desta missão: AUDITORIA + CONSOLIDAÇÃO DOCUMENTAL.** Nenhum código funcional, engine,
> schema, WorkflowEngine ou Agent OS foi alterado. Nenhum agente novo foi criado. Nenhuma autonomia
> foi elevada. Nenhuma integração de WhatsApp em produção foi iniciada. Todo fato de código citado
> abaixo foi confirmado por leitura direta do repositório nesta missão (Missão 027), nunca assumido.
>
> Fonte obrigatória: estado real do repositório + `docs/ai/` das Missões 009-026, especialmente
> `AGENT-REGISTRY.md`, `AGENT-TOPOLOGY.md`, `AGENT-HIERARCHY.md`, `AGENT-TAXONOMY.md`,
> `AGENT-LIFECYCLE.md`, `AGENT-GOVERNANCE.md`, `AUTONOMY-MATRIX.md`, `OMNICHANNEL-ARCHITECTURE.md`,
> `CONTEXT-ARCHITECTURE.md`, `IRMA-SPECIFICATION.md`, `ISA-SPECIFICATION-V2.md`,
> `RESPONSE-SEMANTICS.md`, `BUSINESS-OUTCOME-MODEL.md` (Missão 026).

---

## 0. Como ler este documento

Cada seção declara, para cada afirmação, se ela é: **CÓDIGO** (confirmado por leitura direta de
`apps/agent-runtime/src` ou `apps/agent-os-core/src` nesta missão), **DOCUMENTO** (afirmação já
registrada em `docs/ai/` e aqui apenas consolidada) ou **DESIGN/GAP** (intenção arquitetural ainda
sem código — registrada honestamente como pendência, nunca apresentada como fato implementado).

---

## 1. ESTADO GERAL — Produção distinguida de Foundation

Regra fixada nesta missão: **não se declara "sistema em produção" apenas porque componentes
existem.** Status registrado separadamente por dimensão:

| Dimensão | Status | Evidência |
|---|---|---|
| Infraestrutura técnica (Agent OS core: Registry/Policy/Permission/Tool Registry/Audit) | **IMPLEMENTADA** | `apps/agent-os-core/src` — testada, 108 testes |
| Agentes (ISA, ICRM, IPAD, ICON, IESC, IOPS, IWA) | **IMPLEMENTADOS (fundação, autonomia LOW)** | Ver §5 |
| Omnichannel | **PARCIAL** — só API e WhatsApp têm adaptador real; 6 dos 8 canais do enunciado original são DESIGN | Ver §7 |
| WhatsApp | **IMPLEMENTADO EM FUNDAÇÃO (Missão 013/014)** — **não está em operação real com usuários finais nesta missão**; nenhuma integração de produção foi iniciada ou alterada por esta missão 027 | `isa/channel/whatsapp/` |
| LLM/NLU | **IMPLEMENTADO** — provider Anthropic Claude Haiku 4.5 ativo, abstração multi-provider real em código | Ver §8 |
| Sessões | **IMPLEMENTADO** (`isaSession.js`, `channelSession.js`, Missões 013/014/025) | — |
| Operação real (uso por pacientes/cuidadoras/coordenadoras de fato, fora de testes automatizados) | **NÃO INICIADA** | Nenhuma evidência de tráfego de produção em nenhum documento ou teste |

Conclusão desta seção: a Empresa Agêntica tem uma **fundação de engenharia real e testada**
(centenas de testes, 7 agentes com código de produção), mas está **em modo shadow/fundação em toda
a linha** — nenhum agente decide autonomamente uma ação de negócio sem ser LOW/somente-leitura, e
nenhum canal opera com usuário final real fora de ambiente de teste.

---

## 2. ARQUITETURA OFICIAL VALIDADA

### 2.1 IRMA — Intelligence Resource Master

Master/pai de todos. **DESIGN — nenhum código de IRMA implementado** (confirmado por grep exaustivo
nesta missão: nenhum `IRMA_AGENT_ID`, nenhuma `registrarIRMA()`, em nenhum lugar de
`apps/agent-runtime/src` ou `apps/agent-os-core/src`). IRMA existe apenas como:
- string literal `parent: 'IRMA'` no registro real da ISA (`isaFoundation.js`) — **CÓDIGO**;
- especificação completa em `IRMA-SPECIFICATION.md` — **DOCUMENTO**.

Escopo de IRMA (reafirmado, sem mudança de substância): estratégia; governança; arquitetura;
engenharia; segurança; qualidade; Agent Factory; evolução da Empresa Agêntica. **IRMA nunca opera
negócio diretamente.**

### 2.2 ISA — Intelligence Service Assistencial

**IMPLEMENTADA (fundação, Missão 011)** — **CÓDIGO** confirmado: `isaFoundation.js::registrarISA()`,
`autonomiaAtual`/`autonomiaMaxima`: LOW/LOW, `parent: 'IRMA'`.

Formalização IRMA × ISA (reafirmada nesta missão, com a redação exata pedida pelo enunciado):

> **ISA é o principal interlocutor operacional** do SALUTIS CARE OS — coordena os agentes de
> domínio, interage operacionalmente com humanos, entende solicitações, orquestra e consolida
> resultados.
>
> **IRMA é autoridade superior e interlocutor estratégico** — estratégia, governança, arquitetura,
> engenharia, segurança, qualidade, Agent Factory e evolução da Empresa Agêntica. IRMA não decide
> operação de negócio; ISA não decide estratégia/governança/arquitetura.

Isso não é uma mudança de comportamento — é a formalização, com a redação canônica, de uma divisão
que já era respeitada em código (ISA nunca implementa regra de negócio; ver `isaFoundation.js` e
`AGENT-REGISTRY.md`).

### 2.3 Agentes de domínio sob a ISA

| Agente | Domínio | Status real |
|---|---|---|
| ICRM | CRM (Leads, Estudo Comercial, Propostas, Follow-up) | IMPLEMENTADO |
| IPAD | Pacientes/Assistencial | IMPLEMENTADO |
| ICON | Contratos | IMPLEMENTADO |
| IDOC | Documentos | **SPECIFICATION ONLY** — nenhum código |
| IESC | Escalas | IMPLEMENTADO (shadow) |
| IOPS | Operação/Cobertura | IMPLEMENTADO (shadow) |
| IFIN | Financeiro | **SPECIFICATION ONLY** — nenhum código |

**IFIN é irmão de IOPS.** Nenhuma relação hierárquica no código, na topologia ou em qualquer
documento coloca IFIN abaixo de IOPS — confirmado: nem IFIN nem IOPS aparecem um como `parent` do
outro em nenhum lugar do repositório. Ambos são domínios-filhos diretos de ISA, no mesmo nível.

### 2.4 IWA — canal, não subordinado ao ICRM

IWA é **SUB-AGENT de canal/entrada omnichannel (WhatsApp)**, com `parent: 'ISA'` — **CÓDIGO**
confirmado em `iwaFoundation.js`. IWA nunca decide domínio; entrega a intenção triada à ISA para
roteamento (`OMNICHANNEL-ARCHITECTURE.md` §1: "canal não determina domínio"). **IWA não é, nunca
foi e não deve ser modelado como subordinado ao ICRM** — esse é um erro de leitura possível dado que
ambos compartilham o prefixo "I" e ambos lidam com "conversas"; a relação real é WhatsApp
(canal) → IWA (agente de canal, filho de ISA) → ISA (roteamento) → ICRM (se e somente se a
intenção for de domínio CRM).

### 2.5 Frentes corporativas diretamente sob IRMA

IEN (Engenharia & Desenvolvimento), IOP (Operação & Suporte), IQA (Qualidade), IMG (Marketing &
Growth), IRH (Recursos Humanos), IJUR (Jurídico/Compliance), IDAT (Dados & Inteligência), ISEC
(Segurança), IADM (Administrativo).

**Confirmado nesta missão por grep exaustivo: nenhuma das 9 frentes corporativas existe em código
como agente** (nenhum `{X}_AGENT_ID`, nenhuma `registrar{X}()` em `apps/agent-runtime/src` ou
`apps/agent-os-core/src`). Isso está correto e deve permanecer assim — `AGENT-TAXONOMY.md` §4/§5/§7
já registra explicitamente que **frentes corporativas nunca devem ser modeladas como AGENT** (erro
comum nomeado no próprio documento). São **DESIGN puro**, unidades de responsabilidade
organizacional, não unidades de execução de software.

---

## 3. TOPOLOGIA CONSOLIDADA (diagrama único e canônico)

Esta é a **árvore oficial única** — substitui, para fins de autoridade, tanto o diagrama do §4 de
`AGENT-TOPOLOGY.md` (que omitia as frentes corporativas) quanto o do §1 de `AGENT-HIERARCHY.md`
(que já as incluía, mas em formato divergente do de `AGENT-TOPOLOGY.md`). Os dois arquivos foram
atualizados nesta missão para apontar para este diagrama como fonte única de verdade.

```
IRMA (Master — DESIGN, nenhum código)
 │
 ├── ISA (Mãe operacional — IMPLEMENTADA, LOW/LOW)
 │ ├── ICRM (Domínio — CRM) [IMPLEMENTADO]
 │ ├── IPAD (Domínio — Pacientes/Assistencial) [IMPLEMENTADO]
 │ ├── ICON (Domínio — Contratos) [IMPLEMENTADO]
 │ ├── IDOC (Domínio — Documentos) [SPECIFICATION ONLY]
 │ ├── IESC (Domínio — Escalas) [IMPLEMENTADO, shadow]
 │ ├── IOPS (Domínio — Operação/Cobertura) [IMPLEMENTADO, shadow]
 │ ├── IFIN (Domínio — Financeiro, IRMÃO de IOPS) [SPECIFICATION ONLY]
 │ └── IWA (SUB-AGENT — canal WhatsApp, reporta a ISA, NÃO a ICRM) [IMPLEMENTADO]
 │
 ├── IEN (Engenharia & Desenvolvimento) — frente corporativa, NÃO é agent [DESIGN]
 ├── IOP (Operação & Suporte) — frente corporativa, NÃO é agent [DESIGN]
 ├── IQA (Qualidade) — frente corporativa, NÃO é agent [DESIGN]
 ├── IMG (Marketing & Growth) — frente corporativa, NÃO é agent [DESIGN]
 ├── IRH (Recursos Humanos) — frente corporativa, NÃO é agent [DESIGN]
 ├── IJUR (Jurídico/Compliance) — frente corporativa, NÃO é agent [DESIGN]
 ├── IDAT (Dados & Inteligência) — frente corporativa, NÃO é agent [DESIGN]
 ├── ISEC (Segurança) — frente corporativa, NÃO é agent [DESIGN]
 └── IADM (Administrativo) — frente corporativa, NÃO é agent [DESIGN]
```

Regras estruturais confirmadas e congeladas:
1. IFIN é filho direto de ISA, irmão de IOPS — nunca subordinado a IOPS.
2. IWA é filho direto de ISA (canal), nunca subordinado a ICRM.
3. As 9 frentes corporativas são filhas diretas de IRMA e **nunca** são `tipo: AGENT`.
4. Nenhum agente de domínio é filho de outro agente de domínio (ICRM, IPAD, ICON, IDOC, IESC, IOPS,
 IFIN são todos irmãos entre si, todos filhos de ISA).

---

## 4. AGENT TAXONOMY — congelada

Os 9 termos, validados e congelados (definições completas em `AGENT-TAXONOMY.md`, sem alteração de
substância nesta missão):

| Termo | Definição resumida |
|---|---|
| UNIDADE DE INTELIGÊNCIA | Categoria mais ampla — qualquer nó com raciocínio próprio (agrega AGENT e SUB-AGENT) |
| AGENT | Unidade de inteligência com identidade própria no Agent Registry, autonomia e escopo de permissão próprios |
| SUB-AGENT | Agente especializado que reporta a um AGENT (ex.: IWA reporta a ISA) — tem identidade própria, mas escopo mais estreito |
| SERVICE | Camada de acesso a dado/negócio já existente (`apps/web/src/services/*`) — nunca um agente |
| SKILL | Capacidade reutilizável de raciocínio/execução dentro de um agente |
| TOOL | Função registrada no Tool Registry, com contrato de entrada/saída e modo (`read`/`write`) auditável |
| WORKFLOW | Definição de múltiplos steps/dependências/fan-out encadeando tools de um ou mais agentes |
| EVENT | Fato de domínio já ocorrido, consumível por um agente (fila, gatilho, `timeline_events`) |
| DOMAIN | Área de negócio (CRM, Pacientes, Contratos, Escalas, Cobertura, Financeiro, Documentos) — nunca um agente em si |

**Confirmação explícita (correção de staleness, ver §11.2):** funções corporativas (IEN, IOP, IQA,
IMG, IRH, IJUR, IDAT, ISEC, IADM) **não são e não devem se tornar AGENT ou SUB-AGENT** — são
DOMAIN organizacional, não unidade de execução. Nenhuma das 9 possui `tipo: AGENT` em nenhum
documento após esta missão.

---

## 5. ESTADO REAL DOS AGENTES (quadro oficial)

Convenção de status usada (`AGENT-LIFECYCLE.md` E0-E8, resumida em 4 categorias pedidas pelo
enunciado): **IMPLEMENTED** (código real, registrado no Agent Registry, com tools/testes),
**SPECIFICATION ONLY** (documento completo, zero código), **DESIGN** (ideia arquitetural, sem
especificação formal fechada), **SHADOW** (implementado, mas só observa/recomenda — nunca decide
ação real de negócio sozinho).

| Agent | Parent (código real) | Domain | Status | Lifecycle | Autonomy | Implemented? | Network Identity? | Tools (nº real) | Workflows | Channel | Observações |
|---|---|---|---|---|---|---|---|---|---|---|---|
| **IRMA** | — (topo) | Governança/estratégia | SPECIFICATION ONLY | E1 | — | Não | Não | — | — | — | Nenhum código; existe só como `parent:'IRMA'` na ISA e em docs |
| **ISA** | `IRMA` (CÓDIGO, `isaFoundation.js`) | Orquestração cross-domínio | IMPLEMENTED (fundação) | E1→E2 | LOW/LOW | Sim | Não (orquestra, não acessa dado de domínio diretamente) | 0 (não registra tool própria — sua função é o roteamento) | Orquestra os 2 workflows implementados (§10) | API + WhatsApp (via IWA) | Interlocutor operacional principal |
| **ICRM** | `ISA` (CÓDIGO, `icrmFoundation.js`) | CRM | IMPLEMENTED (fundação) | E1→E2 | LOW/LOW | Sim | Sim (`icrmIndex.js::registrarClienteDeRede`) | 6 (`consultarLead`, `localizarLead`, `consultarStatusLead`, `consultarEstudoComercial`, `consultarProposta`, `consultarHistoricoComercial`) | Participa de ICRM→ICON | API | Somente leitura |
| **IPAD** | `ISA` (CÓDIGO, `ipadFoundation.js`) | Pacientes | IMPLEMENTED | E2 | LOW/LOW | Sim | Sim (`ipadIndex.js::registrarClienteDeRede`) | 5 (`consultarPaciente`, `localizarPaciente`, `consultarStatusPaciente`, `consultarDadosAutorizados`, `consultarPendencias`) | Participa de IPAD→IESC→IOPS | API | Somente leitura |
| **ICON** | **NENHUM** (GAP — ver §11.1) | Contratos | IMPLEMENTED | E2 | LOW/LOW | Sim | Sim (`iconIndex.js::registrarClienteDeRede`) | 5 (`consultarContrato`, `localizarContratos`, `consultarEstado`, `consultarVigencia`, `consultarPendenciasDocumentais`) | Participa de ICRM→ICON | API | Nunca registra `parent` no código — só arquitetural via `AGENT-HIERARCHY.md` |
| **IDOC** | `ISA` (documento apenas — SEM CÓDIGO) | Documentos | SPECIFICATION ONLY | E1 | — (nasceria LOW; HIGH exige aprovação) | Não | Não | — | — | — | Nenhum código; especificação completa em `AGENT-REGISTRY.md` |
| **IESC** | **NENHUM** (GAP — ver §11.1) | Escalas | IMPLEMENTED (shadow) | E3 | LOW/LOW | Sim | Sim (`iescIndex.js::registrarClienteDeRede`) | 1 (`identificarLacunasEscala`, via `patientFlowTools.js`) + tools internas do núcleo (`precisaCobertura`/`buscarDisponiveis`/`calcularRanking`/`explicar`) | Participa de IPAD→IESC→IOPS | Interno (gatilho/fila) | Nunca decide cobertura real; só recomenda |
| **IOPS** | **NENHUM** (GAP — ver §11.1) | Operação/Cobertura | IMPLEMENTED (shadow) | E3 | LOW/LOW | Sim | Sim (registrado em `index.js`, não em `iopsIndex.js` próprio) | 1 (`analisarCoberturaAtendimento`, via `patientFlowTools.js`) + tools internas do núcleo (`buscarDisponiveis`/`calcularRanking`/`explicar`/`precisaCobertura`) | Participa de IPAD→IESC→IOPS | Interno (gatilho/fila) | Nunca aloca cobertura real; só recomenda |
| **IFIN** | `ISA` (documento apenas — SEM CÓDIGO) | Financeiro | SPECIFICATION ONLY | E1 | — | Não | Não | — | — | — | **Irmão de IOPS**, nunca subordinado |
| **IWA** | `ISA` (CÓDIGO, `iwaFoundation.js`) | Canal WhatsApp (sem domínio próprio) | IMPLEMENTED | E2 | LOW/LOW | Sim | Não (não acessa dado de domínio — só entrega intenção à ISA) | 0 (não registra tool própria) | — (não orquestra workflow) | WhatsApp | Fundação Missão 013/014; não integrado a produção real |
| IEN, IOP, IQA, IMG, IRH, IJUR, IDAT, ISEC, IADM | `IRMA` (documento apenas) | Corporativo (não é DOMAIN de negócio operacional) | DESIGN | E0/E1 | N/A | Não | Não | — | — | — | `tipo` ≠ AGENT — nunca modelar como agente |

Confirmação explícita do enunciado ("AGENTES JÁ IMPLEMENTADOS"): **ISA, IWA, ICON, IPAD, ICRM,
IESC, IOPS** — todos confirmados IMPLEMENTED por leitura direta de código nesta missão. **Maturidade
não é uniforme**: ICRM/IPAD/ICON estão em E1→E2/E2 (fundação testada, ainda não em processo real);
IESC/IOPS estão em E3 (shadow validado pontualmente com dado real, desde Missões 006-008); ISA está
em E1→E2; IWA está em E2 (fundação Missão 013, identidade/autorização Missão 014).

---

## 6. AGENT OS — inventário de componentes

| Componente | Status | Módulo(s) real(is) |
|---|---|---|
| Agent Registry | **IMPLEMENTADO** | `agent-os-core/src/agentRegistry.js` |
| Agent Identity | **IMPLEMENTADO** | `agentFoundationFactory.js`, `agentCredentialsCatalog.js` |
| Network Identity | **IMPLEMENTADO (parcial)** — ICRM/IPAD/ICON/IESC/IOPS registram cliente de rede próprio; ISA e IWA não (não acessam dado de domínio diretamente) | `networkIdentityClient.js`, `networkIdentityRegistry.js` |
| Policy Layer | **IMPLEMENTADO** | `agent-os-core/src/policyLayer.js` |
| Permission Model | **IMPLEMENTADO** | `agent-os-core/src/permissionModel.js` + `{agente}Scope.js` por domínio |
| Tool Registry | **IMPLEMENTADO** | `agent-os-core/src/toolRegistry.js` (nome exato a confirmar em missão de código; função usada: `registrarTool`/`listarToolsDoAgente`) |
| Workflow Engine | **IMPLEMENTADO** | `isa/isaWorkflowEngine.js` |
| Workflow Decision Engine | **IMPLEMENTADO** | `isa/isaDecisionEngine.js`, `isa/isaDecisionModel.js`, `isa/isaWorkflowSelection.js`, `isa/isaWorkflowCapability.js` (Missão 022) |
| NLU | **IMPLEMENTADO** | `isa/isaNluAdapter.js`, `isaNluProviderAnthropic.js`, `isaNluProviderRegistry.js`, `isaNluValidator.js`, `isaNluRateLimiter.js`, `isaNluBootstrap.js`, `isaNluPromptBoundary.js` (Missões 023-025) |
| Session | **IMPLEMENTADO** | `isa/isaSession.js`, `isa/channel/channelSession.js`, `isa/channel/whatsapp/iwaSession.js` |
| Context Foundation | **IMPLEMENTADO (parcial)** — 4 níveis reais (GLOBAL→SALUTIS→DOMAINS→AGENTS); nível MISSION/WORKFLOW **não existe em código** — ver §9 | `isa/isaContext.js` |
| Audit | **IMPLEMENTADO** | `isa/isaAudit.js`, `isa/isaWorkflowAudit.js`, `isa/channel/channelAudit.js` |
| Human-in-the-loop | **IMPLEMENTADO (fundação)** — nenhuma ação HIGH/CRITICAL habilitada ainda em nenhum agente real | `agent-os-core/src/approvalLayer.js` |
| Kill Switch | **IMPLEMENTADO** | `agent-os-core/src/agentRegistry.js::definirAtivo()` |
| Observability | **IMPLEMENTADO (parcial)** — `listarAuditorias()`/`obterAuditoria()` por agente, métricas de runtime (`metrics.js`), campos de NLU (`nluProvider`/`nluModelo`/`nluLatenciaMs`, Missão 024) e de business outcome (Missão 026) na auditoria; **sem dashboard/observabilidade agregada externa** (DOCUMENTAL/PENDENTE) | `metrics.js`, `isaAudit.js` |

**Nenhum WorkflowEngine paralelo, nenhum Agent OS paralelo foi criado ou proposto** — todos os
componentes acima já existiam antes desta missão; esta missão apenas os inventaria.

---

## 7. OMNICHANNEL

### 7.1 Pipeline oficial (congelado nesta missão)

```
INGRESS → IDENTITY → INTENT → ENTITY → OPERATION → CONTEXT → ROUTING → DECISION →
TOOL/WORKFLOW → AGENT → POLICY → PERMISSION → EXECUTION → BUSINESS OUTCOME → RESPONSE → AUDIT
```

Este é o pipeline de 16 etapas confirmado nesta missão como o estado real e mais completo do
sistema (evolução do pipeline de 9 etapas congelado em `OMNICHANNEL-ARCHITECTURE.md` na Missão
009/012 — `INGRESS → IDENTITY → INTENT → CONTEXT → ROUTING → ISA/IRMA → AGENT → WORKFLOW/EVENT/TOOL
→ [componentes internos]`). O pipeline de 9 etapas não estava errado — estava incompleto, pois foi
escrito antes de ENTITY/OPERATION (Missão 020), DECISION (Missão 022), POLICY/PERMISSION/EXECUTION
formalizados como etapas distintas, e BUSINESS OUTCOME (Missão 026) existirem em código.
`OMNICHANNEL-ARCHITECTURE.md` foi atualizado nesta missão para apontar para este pipeline como
canônico.

Mapa etapa → módulo real (confirmado por leitura de código):

| Etapa | Módulo |
|---|---|
| INGRESS | `isa/isaIngress.js` |
| IDENTITY | `isa/isaIdentity.js` |
| INTENT | `isa/isaIntent.js` |
| ENTITY | `isa/isaEntity.js` |
| OPERATION | `isa/isaOperation.js` |
| CONTEXT | `isa/isaContext.js` |
| ROUTING | `isa/isaRouting.js` |
| DECISION | `isa/isaDecisionEngine.js` / `isaDecisionModel.js` |
| TOOL/WORKFLOW | `isa/isaToolSelection.js` / `isaWorkflowEngine.js` / `isaWorkflowSelection.js` |
| AGENT | `isa/isaOrchestration.js` |
| POLICY | `agent-os-core/policyLayer.js` |
| PERMISSION | `agent-os-core/permissionModel.js` |
| EXECUTION | `agent-os-core/agentExecutionContext.js` / `approvalLayer.js` |
| BUSINESS OUTCOME | `isa/isaResultModel.js` (Missão 026) |
| RESPONSE | `isa/isaResponse.js` |
| AUDIT | `isa/isaAudit.js` / `isaWorkflowAudit.js` |

**Gap registrado (não é erro, é fato honesto):** POLICY/PERMISSION/EXECUTION não têm um módulo
dedicado `isaX.js` — vivem só em `agent-os-core`. Isso é consistente com a separação de
responsabilidade (Agent OS é infraestrutura compartilhada, não específica da ISA) e não precisa de
correção.

**Canal nunca define domínio** — reafirmado sem alteração (`OMNICHANNEL-ARCHITECTURE.md` §1, válido
desde a Missão 009).

### 7.2 Matriz de canais

| Canal | Status real | Evidência |
|---|---|---|
| API | **IMPLEMENTADO** (Missão 012) | `isa/channel/apiChannelAdapter.js` |
| WhatsApp | **IMPLEMENTADO (fundação)** (Missões 013/014) — **não em produção real** | `isa/channel/whatsapp/` (8 módulos: adapter, provider, identity, authorization, handoff, session, foundation) |
| Telegram | DESIGN — nenhum código | — |
| E-mail | DESIGN — nenhum código | — |
| SMS | DESIGN — nenhum código | — |
| Formulário | DESIGN — nenhum código | — |
| Portal | DESIGN — nenhum código | — |
| Webhook (genérico, não-WhatsApp) | DESIGN — nenhum código | — |

**Correção de staleness (ver §11.2):** `OMNICHANNEL-ARCHITECTURE.md` afirmava até esta missão que
WhatsApp era "DESIGN, especificado" — isso estava correto na Missão 009/012 (quando o documento foi
escrito), mas ficou desatualizado depois que WhatsApp foi implementado na Missão 013. Corrigido
nesta missão (ver seção de atualização daquele arquivo).

---

## 8. LLM / NLU

Provider atual da ISA: **Anthropic Claude Haiku 4.5** (`MODELO_PADRAO =
'claude-haiku-4-5-20251001'`, `isa/isaNluProviderAnthropic.js`) — **CÓDIGO** confirmado.

**Provider inicial ≠ dependência arquitetural permanente.** A abstração multi-provider é real em
código, não apenas prometida em documento: `isa/isaNluProviderRegistry.js` expõe
`registrarProvider()`, `definirProviderAtivo()` e `listarProviders()` — um registry genérico de
providers, do qual o Anthropic é hoje o único registrado em produção, mas a troca de provider não
exige reescrever `isaNluAdapter.js`/`isaNluValidator.js`/`isaNluRateLimiter.js`/`isaNluBootstrap.js`
(todos independentes do provider concreto).

---

## 9. CONTEXTO — Context Foundation

Nível real em código (`isa/isaContext.js`, Missão 011): **GLOBAL → SALUTIS → DOMAINS → AGENTS**
(4 níveis, ponteiro/referência — nunca carrega conteúdo diretamente).

**GAP honesto (não fabricado):** o enunciado desta missão pede confirmação de um 5º nível,
**MISSION/WORKFLOW**, entre AGENT e a execução concreta. Esse nível **não existe em código** hoje —
nem em `isaContext.js`, nem em `isaConversationContext.js` (Missão 025, contexto de sessão
conversacional — mecanismo diferente, sem terminologia de "camada"), nem em `isaSession.js`. É uma
lacuna arquitetural real, registrada aqui como **PENDÊNCIA para missão futura**, não como fato já
implementado.

Separadamente, `CONTEXT-ARCHITECTURE.md` documenta uma coisa diferente: uma cadeia de **herança
documental** (IRMA → ISA → domínio → especialista) para humanos lendo `docs/ai/context/` — não é o
mesmo conceito que a camada de contexto em tempo de execução de `isaContext.js`. Os dois são
válidos, mas não devem ser confundidos; `CONTEXT-ARCHITECTURE.md` foi atualizado nesta missão para
deixar essa distinção explícita.

**Sem duplicação confirmada**: não existem dois módulos concorrentes fazendo a mesma resolução de
contexto em tempo de execução.

---

## 10. WORKFLOWS

Inventário real (confirmado por leitura de `isa/isaWorkflowExamples.js` — único ponto do sistema
que registra workflows fora de testes):

| Workflow | missionId | Status (`STATUS_WORKFLOW`) | Agentes envolvidos |
|---|---|---|---|
| ICRM → ICON | `ICRM_CONTRATO_VIA_PROPOSTA` | **IMPLEMENTED** | ICRM (`consultarProposta`) → ICON (`consultarContrato`) |
| IPAD → IESC → IOPS | `PATIENT_SCALE_COVERAGE_CHAIN` | **IMPLEMENTED** | IPAD → IESC (`identificarLacunasEscala`) → IOPS (`analisarCoberturaAtendimento`) |

**Confirmado: não existe nenhum outro workflow registrado em produção além destes dois** — a única
função que chama `registrarWorkflow()` fora de arquivos de teste é `registrarWorkflowsExemplo()` em
`isaWorkflowExamples.js`, e ela registra exatamente estes dois. Ambos têm `status:
STATUS_WORKFLOW.IMPLEMENTED` (não `EXAMPLE_ONLY` nem `SPECIFICATION`) — apesar do nome do arquivo
("Examples"), o próprio comentário do módulo explica que "exemplo" se refere à origem pedagógica
(Missão 021, validação da fundação), não ao status funcional: são workflows reais, 100%
LOW/read-only, com tools já auditadas desde Missões anteriores.

Nenhum workflow novo foi criado por esta missão (regra: "não iniciar novos fluxos operacionais").

---

## 11. GOVERNANÇA

Tiers de autonomia (`agent-os-core/agentRegistry.js::NIVEIS_AUTONOMIA`, `ORDEM_AUTONOMIA`):
**LOW → MEDIUM → HIGH → CRITICAL**. Todos os 7 agentes implementados (ISA, ICRM, IPAD, ICON, IESC,
IOPS, IWA) estão hoje em **LOW/LOW** (autonomia atual = autonomia máxima). Nenhum foi elevado por
esta ou por qualquer missão anterior.

**Reafirmado explicitamente (redação pedida pelo enunciado, agora também presente em
`AUTONOMY-MATRIX.md` e `AGENT-GOVERNANCE.md`, não só em `AGENT-REGISTRY.md`):**

> **Nenhum agente eleva a própria autonomia.** Toda mudança de `autonomiaAtual` é uma decisão
> registrada em `DECISIONS.md`, nunca um efeito colateral de execução de agente. Policy Layer e
> Permission Model continuam sendo os únicos pontos que determinam se uma execução é permitida —
> nenhum agente contorna essas duas camadas para se auto-autorizar.

### 11.1 GAP real confirmado: campo `parent` ausente em ICON/IESC/IOPS

Fato de código (não presente em nenhum documento antes desta missão): ICRM, IPAD e IWA registram
`parent: 'ISA'` explicitamente no Agent Registry (`icrmFoundation.js`, `ipadFoundation.js`,
`iwaFoundation.js`). **ICON, IESC e IOPS usam a fábrica compartilhada
`agent-os-core/agentFoundationFactory.js::criarFundacaoAgente` e nunca passam `parent`** — o próprio
comentário do código diz: *"IOPS/IESC/ICON nunca passam `parent`"*. Isso significa que, embora a
intenção arquitetural (e a topologia deste documento) coloque os três como filhos de ISA, **o
Agent Registry em tempo de execução não registra esse parentesco para eles** — só para
ICRM/IPAD/IWA.

Isso é registrado aqui como **GAP CONHECIDO**, não como bug a corrigir nesta missão (regra: "não
alterar código funcional"). Correção sugerida para missão futura, sujeita a aprovação: adicionar
`parent: 'ISA'` explícito nas três chamadas de `criarFundacaoAgente` — mudança puramente aditiva
(campo hoje ausente, nunca lido por nenhum teste existente), risco de regressão avaliado como
baixo, mas fora do escopo autorizado desta missão.

### 11.2 Correções de staleness aplicadas nesta missão (documentação apenas)

1. `ISA-SPECIFICATION-V2.md` §20 afirmava "ICRM/IPAD/ICON/IDOC/IFIN continuam SPECIFICATION ONLY"
 — desatualizado desde as Missões 015/018/019 (ICRM/IPAD/ICON foram implementados). Corrigido.
2. `AGENT-TAXONOMY.md` §2.2/§7 listavam ICON como "Exemplos DESIGN" — desatualizado desde a Missão
 015. Corrigido.
3. `OMNICHANNEL-ARCHITECTURE.md` afirmava WhatsApp como "DESIGN, especificado" — desatualizado
 desde a Missão 013 (IWA implementado). Corrigido.
4. `AGENT-LIFECYCLE.md` §4 estava congelada na Missão 010, mostrando ICRM/IPAD/ICON ainda em E1 —
 corrigido para refletir E1→E2/E2 real.
5. `AGENT-TOPOLOGY.md` §4 e `AGENT-HIERARCHY.md` §1 mostravam duas árvores visualmente diferentes
 (uma omitindo as 9 frentes corporativas) — ambas agora apontam para o diagrama único do §3 deste
 documento.

Nenhuma dessas correções alterou comportamento de sistema — são exclusivamente textuais.

---

## 12. NOMENCLATURA — auditoria de colisões

Auditado nesta missão, sem nenhuma renomeação automática (regra explícita do enunciado: "registrar
conflitos potenciais e recomendar correções somente quando realmente necessárias").

| Par | Risco | Motivo | Recomendação |
|---|---|---|---|
| **IOP × IOPS** | **ALTO** | Co-ocorrem nas mesmas listas/frases em `GOVERNANCE-FREEZE.md`, `AGENT-REGISTRY.md`, `AGENT-TAXONOMY.md`, `AGENT-TOPOLOGY.md`, `IRMA-SPECIFICATION.md`, `DECISIONS.md`, `MAPA.md` — diferem por uma letra, e IOP (frente corporativa "Operação & Suporte", DESIGN) e IOPS (agente de domínio "Operação/Cobertura", IMPLEMENTADO) descrevem coisas conceitualmente próximas ("operação"), o que aumenta o risco real de confusão humana | Recomendado (não aplicado): sempre que citar os dois na mesma frase/tabela, usar a forma expandida completa ("IOP — Operação & Suporte" / "IOPS — Operação/Cobertura de plantão") em vez das siglas isoladas. Renomear qualquer um dos dois exigiria aprovação explícita e não é recomendado nesta missão — o custo de renomear um identificador já usado em `agent-os-core/agentRegistry.js` e dezenas de docs supera o ganho |
| **ICON × ICRM** | **MODERADO** | Compartilham o prefixo "IC", ambos IMPLEMENTADOS, co-listados em `agentCredentialsCatalog.js` | Recomendado: manter nome expandido ("ICON — Contratos" / "ICRM — CRM") em qualquer tabela que liste os dois lado a lado; sem necessidade de renomear |
| **IRMA × IRH** | **BAIXO** | Co-listados apenas nas listas gerais das 9+1 unidades de topo; domínios semânticos (Master vs. Recursos Humanos) são suficientemente distintos | Nenhuma ação necessária |
| **IWA × ICRM/ICOB** | **BAIXO/NENHUM** | Nenhuma colisão real encontrada — risco hipotético do enunciado não se confirmou na auditoria (IWA nunca aparece em contexto ambíguo com ICRM em nenhum documento) | Nenhuma ação necessária |

**"Salutis Core"**: usado em 20 arquivos (29 ocorrências, incluindo código:
`icrmFoundation.js`, `channelSession.js`, `iwaSession.js`, `salutisAgentAdapter.js`) como nome de um
**componente interno de backend** (PocketBase + Engines + Services + Collections), nunca como
produto ou camada independente. Um único ponto foi corrigido nesta missão por violar a letra da
regra: o diagrama de pipeline em `OMNICHANNEL-ARCHITECTURE.md` §2 terminava a cadeia com
"→ SALUTIS CORE" como se fosse uma etapa/camada arquitetural — corrigido para "→ componentes
internos do SALUTIS CARE OS". Nenhuma outra ocorrência precisa de correção — o uso já era, na
prática, consistente com a regra ("Salutis Core" como apelido informal de infraestrutura interna,
nunca anunciado como produto). Nome oficial do produto, usado exclusivamente a partir de agora:
**SALUTIS CARE OS**.

---

## 13. RISCOS

1. **GAP de `parent` em ICON/IESC/IOPS** (§11.1) — risco de auditoria/observabilidade (uma consulta
 automatizada ao Registry não reconstrói a árvore completa só com dados de `parent`), não risco
 de segurança ou de negócio.
2. **Documentação estava fragmentando a mesma verdade em múltiplos arquivos com graus de
 atualização diferentes** (§11.2) — risco de decisão baseada em doc desatualizado; mitigado por
 este baseline único.
3. **Camada MISSION/WORKFLOW do Context Foundation é uma lacuna real** (§9) — risco arquitetural
 de médio prazo se workflows cross-domínio crescerem em número sem um nível de contexto próprio
 para isolar estado de execução entre eles; não é urgente hoje (só 2 workflows implementados).
4. **Nenhum canal além de API/WhatsApp tem qualquer código** — risco de escopo se uma futura missão
 assumir que "omnichannel" já cobre os 8 canais do enunciado original; mitigado por esta auditoria
 deixando isso explícito.

---

## 14. PENDÊNCIAS

| # | Pendência | Origem | Ação recomendada (futura, não desta missão) |
|---|---|---|---|
| P-027-1 | `parent: 'ISA'` ausente em ICON/IESC/IOPS no Agent Registry | §11.1 | Missão futura, aditiva, com aprovação explícita |
| P-027-2 | Camada MISSION/WORKFLOW do Context Foundation não existe em código | §9 | Missão futura de design + implementação |
| P-027-3 | IDOC e IFIN permanecem 100% SPECIFICATION ONLY | §2.3/§5 | Sem ação — aguardando priorização de negócio |
| P-027-4 | Observabilidade agregada (dashboard) ainda não existe, só auditoria por-agente | §6 | Missão futura |
| PD-51 a PD-55, PD-58 | Herdadas de missões anteriores, sem alteração nesta missão | `DECISIONS.md` §69-74 | Sem mudança de status |

---

## 15. DECISÕES desta missão

Ver `DECISIONS.md` §75 (D-166 a D-172) para o registro formal. Resumo:
- D-166: este documento (`ARCHITECTURE-BASELINE-V1.md`) é a fonte de verdade para topologia,
 taxonomia e status de agente a partir de agora; documentos anteriores permanecem como histórico,
 nunca reescritos por cima, apenas complementados com uma seção "Atualização Missão 027".
- D-167: IFIN é formalmente irmão de IOPS; nenhum documento deve colocar um abaixo do outro.
- D-168: IWA é formalmente classificado como canal (SUB-AGENT filho de ISA), nunca subordinado a
 ICRM.
- D-169: o GAP de `parent` ausente em ICON/IESC/IOPS é registrado como pendência (P-027-1), não
 corrigido nesta missão.
- D-170: a ausência da camada MISSION/WORKFLOW no Context Foundation é registrada honestamente como
 gap arquitetural (P-027-2), não fabricada como já existente.
- D-171: pipeline omnichannel oficial passa a ser o de 16 etapas (§7.1), substituindo o de 9 etapas
 como referência primária (o de 9 etapas permanece documentado em `OMNICHANNEL-ARCHITECTURE.md`
 como histórico da Missão 009/012).
- D-172: nomenclatura IOP × IOPS registrada como risco ALTO, sem renomeação — recomendação de usar
 sempre a forma expandida quando os dois aparecem juntos.

---

## 16. PRÓXIMA MISSÃO (sugestão, não obrigatória)

Candidatas, em ordem de menor para maior risco, para uma Missão 028 (sujeitas à decisão do
responsável do projeto, não decididas aqui):
1. Corrigir P-027-1 (adicionar `parent: 'ISA'` em ICON/IESC/IOPS) — puramente aditiva, baixo risco.
2. Especificar formalmente a camada MISSION/WORKFLOW do Context Foundation (design apenas, sem
 implementar).
3. Avaliar priorização de negócio para IDOC e/ou IFIN saírem de SPECIFICATION ONLY.
4. Avaliar critérios objetivos de avanço de IESC/IOPS de E3 para E4 (validação estatística) antes
 de qualquer elevação de autonomia (que continuaria exigindo aprovação humana explícita em
 qualquer cenário).

---

**Referências cruzadas atualizadas nesta missão:** `AGENT-REGISTRY.md`, `AGENT-TOPOLOGY.md`,
`IRMA-SPECIFICATION.md`, `ISA-SPECIFICATION-V2.md`, `AGENT-HIERARCHY.md`, `AGENT-TAXONOMY.md`,
`AGENT-LIFECYCLE.md`, `OMNICHANNEL-ARCHITECTURE.md`, `CONTEXT-ARCHITECTURE.md`,
`AGENT-GOVERNANCE.md`, `AUTONOMY-MATRIX.md`, `DECISIONS.md`, `MAPA.md`.

---

## Apontamento — Missão 028A (Architectural Review / Red Team)

**Este baseline não foi reescrito por esta missão.** A Missão 028A realizou uma revisão arquitetural
crítica e independente ("red team") sobre o estado descrito aqui, sem alterar código, schema,
taxonomia ou topologia. Achados, riscos classificados (CRÍTICO/ALTO/MÉDIO/BAIXO/INFORMATIVO) e
recomendações estão em `ARCHITECTURAL-REVIEW-V1.md` (síntese executiva + scorecard consultivo),
`ARCHITECTURAL-RISKS.md` (registro completo de riscos), `SECURITY-ARCHITECTURAL-REVIEW.md`,
`SCALABILITY-REVIEW.md` e `AGENT-TOPOLOGY-REVIEW.md`. Nenhum achado exigiu mudança de topologia,
taxonomia ou hierarquia — a árvore consolidada em §3 deste documento permanece válida sem alteração.

## Apontamento — Missão 029 (Red Team P0 Hardening)

**Este baseline não foi reescrito por esta missão** — mesma disciplina já aplicada ao apontamento da
Missão 028A acima. A Missão 029 corrigiu/resolveu, dentro de escopo estritamente limitado, os 4
achados P0 herdados da Missão 028A:

- **P-027-1** (§14 acima) — **CORRIGIDO**. ICON/IESC/IOPS agora gravam `parent: 'ISA'` no Agent
 Registry, de forma aditiva e sem efeito colateral (confirmado por regressão). Detalhe em
 `AGENT-REGISTRY.md` "Atualização Missão 029" e `P0-HARDENING.md` §4.
- **RT-002** — **CORRIGIDO**. Handoff humano ganhou um mecanismo real e mínimo de alerta (webhook
 HTTP genérico), sem se tornar aprovação automática e sem exigir nenhuma integração de WhatsApp em
 produção. Detalhe em `HUMAN-HANDOFF-OPERATIONS.md`.
- **RT-017** — **RESOLVIDO como especificação formal**. ICONT (Intelligence Contábil, Tributária &
 Fiscal, filha de IRMA, DESIGN/SPECIFICATION ONLY) está documentado em `ICONT-SPECIFICATION.md` —
 nenhum código funcional criado.
- **RT-021** — **CORRIGIDO**. Suíte adversarial de NLU (37 testes) prova empiricamente que o NLU não
 altera as regras de execução da ISA, fechando a lacuna de confiança não-verificada identificada na
 Missão 028A. Detalhe em `NLU-ADVERSARIAL-TESTING.md`.

Nenhuma mudança de topologia, taxonomia ou hierarquia além da posição documental de ICONT (§ acima,
`AGENT-TOPOLOGY.md` "Atualização Missão 029") foi necessária — a árvore consolidada em §3 deste
documento permanece válida, com ICONT como um 10º nó filho de IRMA ao lado das 9 frentes
corporativas já existentes. Ver `P0-HARDENING.md` para o relatório consolidado completo
(Diagnóstico/Arquivos alterados/Alterações realizadas/Validação por item) e `DECISIONS.md` §79 para
o registro formal de decisões.

## Apontamento — Missão 030 (Operational State Foundation)

**Este baseline não foi reescrito por esta missão** — mesma disciplina de apontamento das Missões
028A/029 acima. A Missão 030 resolveu RT-001 (estado operacional 100% em memória, identificado pela
Red Team na Missão 028A) construindo uma fundação de persistência opt-in para 6 categorias de
estado (audit, idempotência, workflow lifecycle/steps, rate limit, handoff, approval), sem alterar
nenhum agente, nenhuma topologia, nenhuma taxonomia e sem aumentar autonomia.

- **RT-001** — **RESOLVIDO**. Ver `OPERATIONAL-STATE-ARCHITECTURE.md` para a arquitetura completa e
 `DECISIONS.md` §81 (D-187 a D-198) para o registro formal de decisões.
- Nenhuma mudança de topologia, taxonomia ou hierarquia — a árvore consolidada em §3 deste documento
 permanece válida sem nenhuma alteração. Todos os 7 agentes de domínio permanecem `autonomiaAtual =
 autonomiaMaxima = LOW`.
- 7 novas collections PocketBase (`agent_audit`, `workflow_execution`, `workflow_steps`,
 `idempotency_keys`, `rate_limit_state`, `handoff`, `approval`) — todas least-privilege, todas
 reusando a conta técnica `agente:isa` já existente (migrations 231/232), nenhuma nova conta
 técnica criada.

Ver `MAPA.md` "Como ler a Missão 030" para o mapeamento completo arquivo-a-arquivo.

## Apontamento — Missão 031 (Observability + Distributed Trace Foundation)

**Este baseline não foi reescrito por esta missão** — mesma disciplina de apontamento das Missões
028A/029/030 acima. A Missão 031 resolveu RT-003 (observabilidade fragmentada, sem API de consulta
agregada) construindo `traceQuery.js`, uma API 100% leitura que reconstrói a jornada completa de uma
requisição (request → NLU → decisão → workflow → steps → resposta) a partir das três coleções já
existentes desde a Missão 030 — sem criar coleção nova, sem alterar nenhum agente, nenhuma topologia,
nenhuma taxonomia e sem aumentar autonomia (todos os 7 agentes de domínio permanecem `autonomiaAtual
= autonomiaMaxima = LOW`).

- **RT-003** — **RESOLVIDO**. Ver `OBSERVABILITY-ARCHITECTURE.md` para a arquitetura completa e
 `DECISIONS.md` §83 (D-199 em diante) para o registro formal de decisões.
- Um bug real de propagação de `correlationId` (ISA descartava silenciosamente o `correlationId` do
 canal) foi encontrado e corrigido nesta missão — ver `TRACE-PROPAGATION.md`. Correção aditiva e
 retrocompatível em `policyLayer.js`/`isaFoundation.js`/`isaCore.js`; nenhuma mudança de
 comportamento para nenhum chamador que não passe o novo parâmetro opcional.
- Nenhuma mudança de topologia, taxonomia ou hierarquia — a árvore consolidada em §3 deste documento
 permanece válida sem nenhuma alteração.

Ver `MAPA.md` entrada 236 para o mapeamento completo arquivo-a-arquivo da Missão 031.

## Atualização — Missão 032A (OpenClaw Runtime Decision)

Avaliação formal (DISCOVER→COMPARE→THREAT MODEL→ARCHITECTURE REVIEW→DECIDE→DOCUMENT) sobre usar o
OpenClaw (harness/runtime de agente de terceiros, ver `OPENCLAW-ARCHITECTURE-REVIEW.md`) como
runtime/harness da ISA. **Decisão recomendada: D — não usar** (`OPENCLAW-DECISION.md` §22). Nenhuma
mudança de topologia, hierarquia ou componente desta baseline — a árvore consolidada em §3 permanece
válida sem alteração; nenhum agente novo, nenhum runtime novo adotado. Ver os 9 documentos
`OPENCLAW-*.md` para o estudo completo e `DECISIONS.md` (nova seção) para o registro formal da
decisão.

## Atualização — Missão 033 (ISA Real Pilot / API Bootstrap)

`isaRealApiBootstrap.mjs` (novo, `apps/agent-runtime/`) é o primeiro composition root que expõe
`POST /api/isa/message` contra o PocketBase REAL (não descartável) do responsável do projeto —
reutiliza 100% dos componentes já mapeados nesta baseline (ISA/ICRM/ICON/IPAD/IESC/IOPS Foundations,
Tool Registry, Workflow Engine, Audit/Trace), nenhum componente novo, nenhuma alteração de topologia.
Achado corrigido: o servidor HTTP da API conversacional escutava em todas as interfaces por padrão
do Node — corrigido de forma aditiva (`host` default `127.0.0.1`). Execução real do bootstrap NÃO
verificada nesta sessão (limitação de rede do ambiente remoto) — ver `ISA-PILOT-RESULTS.md`.
Veredito: PILOT NO-GO (operacional, não arquitetural).

## Atualização — Missão 034 (Entity Resolution Foundation + Pilot Environment Correction)

Um arquivo novo (`apps/agent-runtime/src/isa/isaEntityResolution.js`) — nenhum componente
novo na topologia de agentes/domínios desta baseline, nenhuma tool nova (reusa
`localizarLead`/`localizarContratos`, já existentes desde as Missões 015/019). Uma nova
etapa lógica no pipeline `isaCore.js` (ENTITY RESOLUTION, entre ROUTING e AGENT
INVOCATION) — árvore de componentes de §3 permanece válida, apenas com uma nova aresta
opcional isaCore.js -> isaEntityResolution.js -> isaOrchestration.js (mesmo módulo já
usado por isaCore.js para invocação normal, sem um segundo caminho de execução). Também
corrigida uma mensagem de startup enganosa em `isaRealPilotCli.mjs` (nunca afetou
comportamento, só a comunicação ao operador — `PILOT-ENVIRONMENT.md`).

## Atualização — Missão 035 (Workflow Preconditions + Business Absence Semantics)

Nova camada `isaWorkflowPreconditions.js`, ETAPA 5.8 em `isaCore.js`, entre DECISION
(Missão 022) e a execução do Workflow Engine (Missão 021) — nunca substitui nenhum dos
dois, só decide se `executarWorkflow` deve ou não ser chamado para o `missionId` já
selecionado. Duas fases (estática, sem invocação; e de leitura real, só quando plausível
e necessária) — mesma disciplina arquitetural já aplicada à Entity Resolution (Missão
034): nenhuma leitura de domínio antes de o caminho de execução já estar decidido. Nova
tool read-only `ICRM.localizarPropostasPorLead` (7ª tool do ICRM), usando um Service e um
escopo já existentes desde a Missão 019 — zero elevação de autonomia, zero mudança de
topologia de agentes. Ver `WORKFLOW-PRECONDITIONS.md`, `WORKFLOW-ELIGIBILITY.md`,
`WORKFLOW-INPUT-CAPABILITY.md` e `BUSINESS-ABSENCE-SEMANTICS.md`.

## Atualização — Missão 036 (Response Delivery Integrity)

Nenhum componente novo na topologia de agentes/domínios, nenhuma tool nova, nenhuma
mudança em Decision Engine/Workflow Engine/Entity Resolution/Preconditions/NLU/Policy
Layer/Permission Model/Network Identity/Session/Operational State/Agent Registry — escopo
estritamente confinado à camada de transporte/apresentação já existente desde a Missão 012
(Omnichannel Foundation): `channelResponse.js` (contrato de saída do canal),
`isaConversationalApi.js` (corpo HTTP do canal conversacional real, Missão 025) e
`isaRealPilotCli.mjs` (CLI piloto real, Missão 033). Todas as três mudanças são aditivas
(campos/baldes novos preservando 100% do contrato pré-existente) — árvore de componentes
de §3 permanece válida sem nenhuma aresta nova. Ver `CHANNEL-RESPONSE-INTEGRITY.md` seção 6.

## Atualização — Missão 037C (ISA Enterprise Capability Architecture)

Missão de arquitetura e especificação — **nenhuma alteração de código nesta missão** (documentação
apenas, decisão explícita registrada em `DECISIONS.md` §94). Nenhum componente novo na topologia de
agentes/domínios, nenhum agente novo criado, nenhuma tool nova, nenhuma mudança em Decision
Engine/Workflow Engine/Entity Resolution/Preconditions/NLU/Policy Layer/Permission Model/Network
Identity/Session/Operational State/Agent Registry. Esta missão consolida, sem duplicar, o modelo de
CAPABILITY já existente em duas formas reais (Tool Capability Model + Workflow Capability,
`isaWorkflowCapability.js`) num esquema conceitual único (`ISA-ENTERPRISE-CAPABILITY-MODEL.md`),
confirma que a "Capability Fabric" pedida pelo enunciado já existe distribuída em módulos reais
(`ISA-CAPABILITY-FABRIC.md`, nenhuma fabric nova criada), e preenche a única lacuna documental real
identificada: arquitetura de Second Brain (`SECOND-BRAIN-ARCHITECTURE.md`, nenhum banco
vetorial/grafo escolhido, nenhuma infraestrutura criada — puramente conceitual). Árvore de
componentes de §3 permanece válida sem nenhuma aresta nova.

## Atualização — Missão 038 (ISA Enterprise Operating System Expansion)

Única alteração de código real desta missão: `apps/agent-runtime/src/isa/isaCapabilityCatalog.js`
(novo), um agregador read-only sobre os registros de agente/tool/workflow já existentes — nenhuma
aresta nova na árvore de componentes de §3 (é uma camada de leitura sobre nós já existentes, não um
nó novo de decisão). Zero mudança em Decision Engine/Workflow Engine/Entity Resolution/
Preconditions/NLU/Policy Layer/Permission Model/Network Identity/Session/Operational State/Agent
Registry além dessa introspecção. Esta missão expande a cobertura documental (Approval Model,
Patient Entity Resolution definitiva, Second Brain Knowledge/Ingestion, Agent Factory, Enterprise
Agent Roadmap, Response Intelligence, Test Strategy, Cost Model — ver `DECISIONS.md` §95) sem
introduzir nenhum agente novo, nenhuma autonomia elevada, nenhuma collection de negócio nova.
Regressão: `agent-os-core` 120/120 (inalterado), `agent-runtime` 112 arquivos / 1208 passed + 1
skip (de 111/1197+1 — as +11 são exclusivamente o novo módulo de catálogo).
