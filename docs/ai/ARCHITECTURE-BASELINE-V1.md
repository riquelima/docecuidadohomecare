# Baseline Arquitetural da Empresa Agêntica

> **Documento oficial único e consolidado.** Este arquivo é a referência-mestra da arquitetura da
> Empresa Agêntica do **SALUTIS CARE OS**. Onde este documento e qualquer
> outro arquivo em `docs/ai/` divergirem em topologia, nomenclatura, status de agente ou pipeline
> omnichannel, **este documento prevalece**.
>
> Fonte: o estado real do repositório, consolidando `AGENT-REGISTRY.md`, `AGENT-TOPOLOGY.md`,
> `AGENT-HIERARCHY.md`, `AGENT-TAXONOMY.md`, `AGENT-LIFECYCLE.md`, `AGENT-GOVERNANCE.md`,
> `AUTONOMY-MATRIX.md`, `OMNICHANNEL-ARCHITECTURE.md`, `CONTEXT-ARCHITECTURE.md`,
> `IRMA-SPECIFICATION.md`, `ISA-SPECIFICATION-V2.md`, `RESPONSE-SEMANTICS.md` e
> `BUSINESS-OUTCOME-MODEL.md`.

---

## 0. Como ler este documento

Cada seção declara, para cada afirmação, se ela é: **CÓDIGO** (confirmado por leitura direta de
`apps/agent-runtime/src` ou `apps/agent-os-core/src`), **DOCUMENTO** (afirmação já
registrada em `docs/ai/` e aqui apenas consolidada) ou **DESIGN/GAP** (intenção arquitetural ainda
sem código — registrada honestamente como pendência, nunca apresentada como fato implementado).

---

## 1. ESTADO GERAL — Produção distinguida de Foundation

Regra fixa: **não se declara "sistema em produção" apenas porque componentes
existem.** Status registrado separadamente por dimensão:

| Dimensão | Status | Evidência |
|---|---|---|
| Infraestrutura técnica (Agent OS core: Registry/Policy/Permission/Tool Registry/Audit) | **IMPLEMENTADA** | `apps/agent-os-core/src` |
| Agentes (ISA, ICRM, IPAD, ICON, IESC, IOPS, IWA) | **IMPLEMENTADOS (fundação, autonomia LOW)** | Ver §5 |
| Omnichannel | **PARCIAL** — só API e WhatsApp têm adaptador real; os outros 6 canais previstos são DESIGN | Ver §7 |
| WhatsApp | **IMPLEMENTADO EM FUNDAÇÃO** — **não está em operação real com usuários finais**; nenhuma integração de produção foi iniciada | `isa/channel/whatsapp/` |
| LLM/NLU | **IMPLEMENTADO** — provider Anthropic Claude Haiku 4.5 ativo, abstração multi-provider real em código | Ver §8 |
| Sessões | **IMPLEMENTADO** (`isaSession.js`, `channelSession.js`) | — |
| Operação real (uso por pacientes/cuidadoras/coordenadoras de fato) | **NÃO INICIADA** | Nenhuma evidência de tráfego de produção |

Conclusão desta seção: a Empresa Agêntica tem uma **fundação de engenharia real** (7 agentes com
código de produção), mas está **em modo shadow/fundação em toda a linha** — nenhum agente decide
autonomamente uma ação de negócio sem ser LOW/somente-leitura, e nenhum canal opera com usuário
final real.

---

## 2. ARQUITETURA OFICIAL VALIDADA

### 2.1 IRMA — Intelligence Resource Master

Master/pai de todos. **DESIGN — nenhum código de IRMA implementado** (confirmado por grep
exaustivo: nenhum `IRMA_AGENT_ID`, nenhuma `registrarIRMA()`, em nenhum lugar de
`apps/agent-runtime/src` ou `apps/agent-os-core/src`). IRMA existe apenas como:
- string literal `parent: 'IRMA'` no registro real da ISA (`isaFoundation.js`) — **CÓDIGO**;
- especificação completa em `IRMA-SPECIFICATION.md` — **DOCUMENTO**.

Escopo de IRMA (reafirmado, sem mudança de substância): estratégia; governança; arquitetura;
engenharia; segurança; qualidade; Agent Factory; evolução da Empresa Agêntica. **IRMA nunca opera
negócio diretamente.**

### 2.2 ISA — Intelligence Service Assistencial

**IMPLEMENTADA (fundação)** — **CÓDIGO** confirmado: `isaFoundation.js::registrarISA()`,
`autonomiaAtual`/`autonomiaMaxima`: LOW/LOW, `parent: 'IRMA'`.

Formalização IRMA × ISA:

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

Convenção de status usada (`AGENT-LIFECYCLE.md` E0-E8, resumida em 4 categorias):
**IMPLEMENTED** (código real, registrado no Agent Registry, com tools),
**SPECIFICATION ONLY** (documento completo, zero código), **DESIGN** (ideia arquitetural, sem
especificação formal fechada), **SHADOW** (implementado, mas só observa/recomenda — nunca decide
ação real de negócio sozinho).

| Agent | Parent (código real) | Domain | Status | Lifecycle | Autonomy | Implemented? | Network Identity? | Tools (nº real) | Workflows | Channel | Observações |
|---|---|---|---|---|---|---|---|---|---|---|---|
| **IRMA** | — (topo) | Governança/estratégia | SPECIFICATION ONLY | E1 | — | Não | Não | — | — | — | Nenhum código; existe só como `parent:'IRMA'` na ISA e em docs |
| **ISA** | `IRMA` (CÓDIGO, `isaFoundation.js`) | Orquestração cross-domínio | IMPLEMENTED (fundação) | E2 | LOW/LOW | Sim | Não (orquestra, não acessa dado de domínio diretamente) | 0 (não registra tool própria — sua função é o roteamento) | Orquestra os 2 workflows implementados (§10) | API + WhatsApp (via IWA) | Interlocutor operacional principal |
| **ICRM** | `ISA` (CÓDIGO, `icrmFoundation.js`) | CRM | IMPLEMENTED (fundação) | E2 | LOW/LOW | Sim | Sim (`icrmIndex.js::registrarClienteDeRede`) | 6 (`consultarLead`, `localizarLead`, `consultarStatusLead`, `consultarEstudoComercial`, `consultarProposta`, `consultarHistoricoComercial`) | Participa de ICRM→ICON | API | Somente leitura |
| **IPAD** | `ISA` (CÓDIGO, `ipadFoundation.js`) | Pacientes | IMPLEMENTED | E2 | LOW/LOW | Sim | Sim (`ipadIndex.js::registrarClienteDeRede`) | 5 (`consultarPaciente`, `localizarPaciente`, `consultarStatusPaciente`, `consultarDadosAutorizados`, `consultarPendencias`) | Participa de IPAD→IESC→IOPS | API | Somente leitura |
| **ICON** | `ISA` (CÓDIGO, `iconFoundation.js`) | Contratos | IMPLEMENTED | E2 | LOW/LOW | Sim | Sim (`iconIndex.js::registrarClienteDeRede`) | 5 (`consultarContrato`, `localizarContratos`, `consultarEstado`, `consultarVigencia`, `consultarPendenciasDocumentais`) | Participa de ICRM→ICON | API | Somente leitura |
| **IDOC** | `ISA` (documento apenas — SEM CÓDIGO) | Documentos | SPECIFICATION ONLY | E1 | — (nasceria LOW; HIGH exige aprovação) | Não | Não | — | — | — | Nenhum código; especificação completa em `AGENT-REGISTRY.md` |
| **IESC** | `ISA` (CÓDIGO, `iescFoundation.js`) | Escalas | IMPLEMENTED (shadow) | E3 | LOW/LOW | Sim | Sim (`iescIndex.js::registrarClienteDeRede`) | 1 (`identificarLacunasEscala`, via `patientFlowTools.js`) + tools internas do núcleo (`precisaCobertura`/`buscarDisponiveis`/`calcularRanking`/`explicar`) | Participa de IPAD→IESC→IOPS | Interno (gatilho/fila) | Nunca decide cobertura real; só recomenda |
| **IOPS** | `ISA` (CÓDIGO, `iopsFoundation.js`) | Operação/Cobertura | IMPLEMENTED (shadow) | E3 | LOW/LOW | Sim | Sim (registrado em `index.js`, não em `iopsIndex.js` próprio) | 1 (`analisarCoberturaAtendimento`, via `patientFlowTools.js`) + tools internas do núcleo (`buscarDisponiveis`/`calcularRanking`/`explicar`/`precisaCobertura`) | Participa de IPAD→IESC→IOPS | Interno (gatilho/fila) | Nunca aloca cobertura real; só recomenda |
| **IFIN** | `ISA` (documento apenas — SEM CÓDIGO) | Financeiro | SPECIFICATION ONLY | E1 | — | Não | Não | — | — | — | **Irmão de IOPS**, nunca subordinado |
| **IWA** | `ISA` (CÓDIGO, `iwaFoundation.js`) | Canal WhatsApp (sem domínio próprio) | IMPLEMENTED | E2 | LOW/LOW | Sim | Não (não acessa dado de domínio — só entrega intenção à ISA) | 0 (não registra tool própria) | — (não orquestra workflow) | WhatsApp | Fundação implementada; não integrado a produção real |
| IEN, IOP, IQA, IMG, IRH, IJUR, IDAT, ISEC, IADM | `IRMA` (documento apenas) | Corporativo (não é DOMAIN de negócio operacional) | DESIGN | E0/E1 | N/A | Não | Não | — | — | — | `tipo` ≠ AGENT — nunca modelar como agente |

Agentes implementados: **ISA, IWA, ICON, IPAD, ICRM, IESC, IOPS** — todos IMPLEMENTED por leitura
direta de código. **Maturidade não é uniforme**: ICRM/IPAD/ICON estão em E2 (fundação implementada,
ainda não em processo real); IESC/IOPS estão em E3 (shadow validado pontualmente com dado real);
ISA e IWA estão em E2.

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
| Workflow Decision Engine | **IMPLEMENTADO** | `isa/isaDecisionEngine.js`, `isa/isaDecisionModel.js`, `isa/isaWorkflowSelection.js`, `isa/isaWorkflowCapability.js` |
| NLU | **IMPLEMENTADO** | `isa/isaNluAdapter.js`, `isaNluProviderAnthropic.js`, `isaNluProviderRegistry.js`, `isaNluValidator.js`, `isaNluRateLimiter.js`, `isaNluBootstrap.js`, `isaNluPromptBoundary.js` |
| Session | **IMPLEMENTADO** | `isa/isaSession.js`, `isa/channel/channelSession.js`, `isa/channel/whatsapp/iwaSession.js` |
| Context Foundation | **IMPLEMENTADO (parcial)** — 4 níveis reais (GLOBAL→SALUTIS→DOMAINS→AGENTS); nível MISSION/WORKFLOW **não existe em código** — ver §9 | `isa/isaContext.js` |
| Audit | **IMPLEMENTADO** | `isa/isaAudit.js`, `isa/isaWorkflowAudit.js`, `isa/channel/channelAudit.js` |
| Human-in-the-loop | **IMPLEMENTADO (fundação)** — nenhuma ação HIGH/CRITICAL habilitada ainda em nenhum agente real | `agent-os-core/src/approvalLayer.js` |
| Kill Switch | **IMPLEMENTADO** | `agent-os-core/src/agentRegistry.js::definirAtivo()` |
| Observability | **IMPLEMENTADO (parcial)** — `listarAuditorias()`/`obterAuditoria()` por agente, métricas de runtime (`metrics.js`), campos de NLU (`nluProvider`/`nluModelo`/`nluLatenciaMs`) e de business outcome na auditoria; **sem dashboard/observabilidade agregada externa** (DOCUMENTAL/PENDENTE) | `metrics.js`, `isaAudit.js` |

**Não existe WorkflowEngine paralelo nem Agent OS paralelo** — a tabela acima é o inventário
completo.

---

## 7. OMNICHANNEL

### 7.1 Pipeline oficial (congelado nesta missão)

```
INGRESS → IDENTITY → INTENT → ENTITY → OPERATION → CONTEXT → ROUTING → DECISION →
TOOL/WORKFLOW → AGENT → POLICY → PERMISSION → EXECUTION → BUSINESS OUTCOME → RESPONSE → AUDIT
```

Este pipeline de 16 etapas é o estado real e mais completo do sistema. Ele estende o pipeline de
9 etapas documentado em `OMNICHANNEL-ARCHITECTURE.md` (`INGRESS → IDENTITY → INTENT → CONTEXT →
ROUTING → ISA/IRMA → AGENT → WORKFLOW/EVENT/TOOL → [componentes internos]`), que não está errado —
está incompleto, por anteceder ENTITY/OPERATION, DECISION, POLICY/PERMISSION/EXECUTION como etapas
distintas, e BUSINESS OUTCOME. `OMNICHANNEL-ARCHITECTURE.md` aponta para este pipeline como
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
| BUSINESS OUTCOME | `isa/isaResultModel.js` |
| RESPONSE | `isa/isaResponse.js` |
| AUDIT | `isa/isaAudit.js` / `isaWorkflowAudit.js` |

**Gap registrado (não é erro, é fato honesto):** POLICY/PERMISSION/EXECUTION não têm um módulo
dedicado `isaX.js` — vivem só em `agent-os-core`. Isso é consistente com a separação de
responsabilidade (Agent OS é infraestrutura compartilhada, não específica da ISA) e não precisa de
correção.

**Canal nunca define domínio** (`OMNICHANNEL-ARCHITECTURE.md` §1).

### 7.2 Matriz de canais

| Canal | Status real | Evidência |
|---|---|---|
| API | **IMPLEMENTADO** | `isa/channel/apiChannelAdapter.js` |
| WhatsApp | **IMPLEMENTADO (fundação)** — **não em produção real** | `isa/channel/whatsapp/` (8 módulos: adapter, provider, identity, authorization, handoff, session, foundation) |
| Telegram | DESIGN — nenhum código | — |
| E-mail | DESIGN — nenhum código | — |
| SMS | DESIGN — nenhum código | — |
| Formulário | DESIGN — nenhum código | — |
| Portal | DESIGN — nenhum código | — |
| Webhook (genérico, não-WhatsApp) | DESIGN — nenhum código | — |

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

Nível real em código (`isa/isaContext.js`): **GLOBAL → SALUTIS → DOMAINS → AGENTS**
(4 níveis, ponteiro/referência — nunca carrega conteúdo diretamente).

**GAP honesto (não fabricado):** um 5º nível, **MISSION/WORKFLOW**, entre AGENT e a execução
concreta, **não existe em código** — nem em `isaContext.js`, nem em `isaConversationContext.js`
(contexto de sessão conversacional — mecanismo diferente, sem terminologia de "camada"), nem em
`isaSession.js`. É uma lacuna arquitetural real, registrada como **PENDÊNCIA**, não como fato já
implementado.

Separadamente, `CONTEXT-ARCHITECTURE.md` documenta uma coisa diferente: uma cadeia de **herança
documental** (IRMA → ISA → domínio → especialista) para humanos lendo `docs/ai/context/` — não é o
mesmo conceito que a camada de contexto em tempo de execução de `isaContext.js`. Os dois são
válidos, mas não devem ser confundidos; `CONTEXT-ARCHITECTURE.md` explicita essa distinção.

**Sem duplicação confirmada**: não existem dois módulos concorrentes fazendo a mesma resolução de
contexto em tempo de execução.

---

## 10. WORKFLOWS

Inventário real (`isa/isaWorkflowExamples.js` é o único ponto do sistema que registra workflows):

| Workflow | missionId | Status (`STATUS_WORKFLOW`) | Agentes envolvidos |
|---|---|---|---|
| ICRM → ICON | `ICRM_CONTRATO_VIA_PROPOSTA` | **IMPLEMENTED** | ICRM (`consultarProposta`) → ICON (`consultarContrato`) |
| IPAD → IESC → IOPS | `PATIENT_SCALE_COVERAGE_CHAIN` | **IMPLEMENTED** | IPAD → IESC (`identificarLacunasEscala`) → IOPS (`analisarCoberturaAtendimento`) |

**Não existe nenhum outro workflow registrado além destes dois** — a única
função que chama `registrarWorkflow()` é `registrarWorkflowsExemplo()` em
`isaWorkflowExamples.js`, e ela registra exatamente estes dois. Ambos têm `status:
STATUS_WORKFLOW.IMPLEMENTED` (não `EXAMPLE_ONLY` nem `SPECIFICATION`) — apesar do nome do arquivo
("Examples"), o próprio comentário do módulo explica que "exemplo" se refere à origem pedagógica
(validação da fundação de workflows), não ao status funcional: são workflows reais, 100%
LOW/read-only, com tools já auditadas.

---

## 11. GOVERNANÇA

Tiers de autonomia (`agent-os-core/agentRegistry.js::NIVEIS_AUTONOMIA`, `ORDEM_AUTONOMIA`):
**LOW → MEDIUM → HIGH → CRITICAL**. Todos os 7 agentes implementados (ISA, ICRM, IPAD, ICON, IESC,
IOPS, IWA) estão hoje em **LOW/LOW** (autonomia atual = autonomia máxima). Nenhum foi elevado.

**Regra permanente (também presente em `AUTONOMY-MATRIX.md`, `AGENT-GOVERNANCE.md` e
`AGENT-REGISTRY.md`):**

> **Nenhum agente eleva a própria autonomia.** Toda mudança de `autonomiaAtual` é uma decisão
> registrada em `DECISIONS.md`, nunca um efeito colateral de execução de agente. Policy Layer e
> Permission Model continuam sendo os únicos pontos que determinam se uma execução é permitida —
> nenhum agente contorna essas duas camadas para se auto-autorizar.

### 11.1 Campo `parent` no Agent Registry

Todos os 7 agentes implementados registram `parent` explicitamente no Agent Registry:
`icrmFoundation.js`, `ipadFoundation.js` e `iwaFoundation.js` sempre o fizeram;
`iconFoundation.js`, `iescFoundation.js` e `iopsFoundation.js` passam `parent: 'ISA'` para
`criarFundacaoAgente`. A árvore reconstruída a partir do Registry em tempo de execução é, portanto,
idêntica à topologia deste documento. Isso fecha a pendência P-027-1.

---

## 12. NOMENCLATURA — auditoria de colisões

Conflitos potenciais registrados; renomeações só quando realmente necessárias.

| Par | Risco | Motivo | Recomendação |
|---|---|---|---|
| **IOP × IOPS** | **ALTO** | Co-ocorrem nas mesmas listas/frases em `GOVERNANCE-FREEZE.md`, `AGENT-REGISTRY.md`, `AGENT-TAXONOMY.md`, `AGENT-TOPOLOGY.md`, `IRMA-SPECIFICATION.md` e `DECISIONS.md` — diferem por uma letra, e IOP (frente corporativa "Operação & Suporte", DESIGN) e IOPS (agente de domínio "Operação/Cobertura", IMPLEMENTADO) descrevem coisas conceitualmente próximas ("operação"), o que aumenta o risco real de confusão humana | Recomendado (não aplicado): sempre que citar os dois na mesma frase/tabela, usar a forma expandida completa ("IOP — Operação & Suporte" / "IOPS — Operação/Cobertura de plantão") em vez das siglas isoladas. Renomear qualquer um dos dois exigiria aprovação explícita e não é recomendado nesta missão — o custo de renomear um identificador já usado em `agent-os-core/agentRegistry.js` e dezenas de docs supera o ganho |
| **ICON × ICRM** | **MODERADO** | Compartilham o prefixo "IC", ambos IMPLEMENTADOS, co-listados em `agentCredentialsCatalog.js` | Recomendado: manter nome expandido ("ICON — Contratos" / "ICRM — CRM") em qualquer tabela que liste os dois lado a lado; sem necessidade de renomear |
| **IRMA × IRH** | **BAIXO** | Co-listados apenas nas listas gerais das 9+1 unidades de topo; domínios semânticos (Master vs. Recursos Humanos) são suficientemente distintos | Nenhuma ação necessária |
| **IWA × ICRM/ICOB** | **BAIXO/NENHUM** | Nenhuma colisão real — IWA nunca aparece em contexto ambíguo com ICRM em nenhum documento | Nenhuma ação necessária |

**"Salutis Core"**: usado em 20 arquivos (29 ocorrências, incluindo código:
`icrmFoundation.js`, `channelSession.js`, `iwaSession.js`, `salutisAgentAdapter.js`) como nome de um
**componente interno de backend** (PocketBase + Engines + Services + Collections), nunca como
produto ou camada independente. O diagrama de pipeline em `OMNICHANNEL-ARCHITECTURE.md` §2 termina
a cadeia em "→ componentes internos do SALUTIS CARE OS", nunca em "→ SALUTIS CORE" como se fosse
uma etapa/camada arquitetural. "Salutis Core" é apelido informal de infraestrutura interna, nunca
anunciado como produto. Nome oficial do produto: **SALUTIS CARE OS**.

---

## 13. RISCOS

1. **Documentação fragmentando a mesma verdade em múltiplos arquivos com graus de atualização
 diferentes** — risco de decisão baseada em doc desatualizado; mitigado por este baseline único,
 que prevalece em caso de divergência.
2. **Camada MISSION/WORKFLOW do Context Foundation é uma lacuna real** (§9) — risco arquitetural
 de médio prazo se workflows cross-domínio crescerem em número sem um nível de contexto próprio
 para isolar estado de execução entre eles; não é urgente hoje (só 2 workflows implementados).
3. **Nenhum canal além de API/WhatsApp tem qualquer código** — risco de escopo se alguém assumir
 que "omnichannel" já cobre os 8 canais previstos; a matriz do §7.2 deixa isso explícito.

---

## 14. PENDÊNCIAS

| # | Pendência | Origem | Ação recomendada |
|---|---|---|---|
| P-027-2 | Camada MISSION/WORKFLOW do Context Foundation não existe em código | §9 | Design + implementação dedicados |
| P-027-3 | IDOC e IFIN permanecem 100% SPECIFICATION ONLY | §2.3/§5 | Sem ação — aguardando priorização de negócio |
| P-027-4 | Observabilidade agregada (dashboard) ainda não existe, só auditoria por-agente e a API de trace (§16) | §6 | Trabalho futuro |
| PD-51 a PD-55, PD-58 | Herdadas, sem mudança de status | `DECISIONS.md` §69-74 | Sem mudança de status |

---

## 15. DECISÕES ESTRUTURAIS

Registro formal em `DECISIONS.md` §75 (D-166 a D-172). Resumo:
- D-166: este documento é a fonte de verdade para topologia, taxonomia e status de agente; em caso
 de divergência com qualquer outro arquivo de `docs/ai/`, este prevalece.
- D-167: IFIN é formalmente irmão de IOPS; nenhum documento deve colocar um abaixo do outro.
- D-168: IWA é formalmente classificado como canal (SUB-AGENT filho de ISA), nunca subordinado a
 ICRM.
- D-170: a ausência da camada MISSION/WORKFLOW no Context Foundation é registrada honestamente como
 gap arquitetural (P-027-2), nunca fabricada como já existente.
- D-171: o pipeline omnichannel oficial é o de 16 etapas (§7.1); o de 9 etapas permanece
 documentado em `OMNICHANNEL-ARCHITECTURE.md` como a versão anterior.
- D-172: nomenclatura IOP × IOPS registrada como risco ALTO, sem renomeação — usar sempre a forma
 expandida quando os dois aparecem juntos.

---

## 16. CAMADAS CONSTRUÍDAS SOBRE ESTA BASELINE

As seções abaixo descrevem componentes que estendem a arquitetura acima sem alterar a árvore de
agentes do §3 — ela permanece válida, sem nenhuma aresta nova de decisão, em todos os casos.

### 16.1 Revisão arquitetural independente e riscos P0

Uma revisão arquitetural crítica e independente ("red team") sobre o estado descrito aqui produziu
um registro de riscos classificados (CRÍTICO/ALTO/MÉDIO/BAIXO/INFORMATIVO), nas frentes de
segurança, escalabilidade e topologia. Nenhum achado exigiu mudança de topologia, taxonomia ou
hierarquia. Estado dos achados P0:

- **P-027-1** — **CORRIGIDO**. ICON/IESC/IOPS gravam `parent: 'ISA'` no Agent
 Registry, de forma aditiva e sem efeito colateral (§11.1). Detalhe em `AGENT-REGISTRY.md`.
- **RT-001** (estado operacional 100% em memória) — **RESOLVIDO** (§16.2).
- **RT-002** — **CORRIGIDO**. O handoff humano tem um mecanismo real e mínimo de alerta (webhook
 HTTP genérico), sem se tornar aprovação automática e sem exigir nenhuma integração de WhatsApp em
 produção. Detalhe em `HUMAN-HANDOFF-OPERATIONS.md`.
- **RT-003** (observabilidade fragmentada) — **RESOLVIDO** (§16.3).
- **RT-017** — **RESOLVIDO como especificação formal**. ICONT (Intelligence Contábil, Tributária &
 Fiscal, filha de IRMA, DESIGN/SPECIFICATION ONLY) está documentado em `ICONT-SPECIFICATION.md` —
 nenhum código funcional. A árvore do §3 ganha ICONT como um 10º nó filho de IRMA, ao lado das 9
 frentes corporativas.
- **RT-021** — **CORRIGIDO**. O NLU não altera as regras de execução da ISA; as propriedades
 adversariais estão documentadas em `NLU-SECURITY.md`.

### 16.2 Operational State Foundation (RT-001)

Fundação de persistência opt-in para 6 categorias de estado (audit, idempotência, workflow
lifecycle/steps, rate limit, handoff, approval), sem alterar nenhum agente, nenhuma topologia,
nenhuma taxonomia e sem aumentar autonomia. Ver `OPERATIONAL-STATE-ARCHITECTURE.md` para a
arquitetura completa e `DECISIONS.md` §81 (D-187 a D-198) para o registro formal.

7 collections PocketBase (`agent_audit`, `workflow_execution`, `workflow_steps`,
`idempotency_keys`, `rate_limit_state`, `handoff`, `approval`) — todas least-privilege, todas
reusando a conta técnica `agente:isa` já existente (migrations 231/232), nenhuma conta técnica nova.

### 16.3 Observability + Distributed Trace (RT-003)

`traceQuery.js` é uma API 100% leitura que reconstrói a jornada completa de uma requisição
(request → NLU → decisão → workflow → steps → resposta) a partir das três coleções de §16.2 — sem
coleção nova, sem alterar nenhum agente, nenhuma topologia, nenhuma taxonomia e sem aumentar
autonomia. Ver `OBSERVABILITY-ARCHITECTURE.md` e `DECISIONS.md` §83 (D-199 em diante).

Um bug real de propagação de `correlationId` (a ISA descartava silenciosamente o `correlationId` do
canal) foi corrigido de forma aditiva e retrocompatível em
`policyLayer.js`/`isaFoundation.js`/`isaCore.js` — ver `TRACE-PROPAGATION.md`. Nenhuma mudança de
comportamento para um chamador que não passe o parâmetro opcional.

### 16.4 Runtime externo: avaliado e rejeitado

O uso de um harness/runtime de agente de terceiros como runtime da ISA foi avaliado formalmente
(DISCOVER→COMPARE→THREAT MODEL→ARCHITECTURE REVIEW→DECIDE→DOCUMENT). **Decisão: não usar** — o
modelo de confiança desse harness ("plugins remain trusted code, not sandboxed") é incompatível com
o Policy Layer/Permission Model/Client Guard. Nenhuma mudança de topologia, hierarquia ou componente
desta baseline; runtime oficial continua sendo `apps/agent-runtime`. Registro formal em
`DECISIONS.md`.

### 16.5 Piloto real da ISA

`isaRealApiBootstrap.mjs` (`apps/agent-runtime/`) é o primeiro composition root que expõe
`POST /api/isa/message` contra o PocketBase REAL (não descartável) do responsável do projeto —
reutiliza 100% dos componentes já mapeados nesta baseline (ISA/ICRM/ICON/IPAD/IESC/IOPS Foundations,
Tool Registry, Workflow Engine, Audit/Trace), nenhum componente novo, nenhuma alteração de topologia.
O servidor HTTP da API conversacional escuta por padrão em `127.0.0.1` (`host` default), nunca em
todas as interfaces. A execução real do bootstrap contra o ambiente do responsável do projeto
continua pendente. Ver `ISA-REAL-PILOT.md`.

### 16.6 Entity Resolution

`apps/agent-runtime/src/isa/isaEntityResolution.js` acrescenta uma etapa lógica ao pipeline
`isaCore.js` (ENTITY RESOLUTION, entre ROUTING e AGENT INVOCATION) — nenhum componente novo na
topologia de agentes/domínios, nenhuma tool nova (reusa `localizarLead`/`localizarContratos`). A
árvore do §3 ganha apenas uma aresta opcional `isaCore.js → isaEntityResolution.js →
isaOrchestration.js` (o mesmo módulo que `isaCore.js` já usa para invocação normal, sem um segundo
caminho de execução).

### 16.7 Workflow Preconditions

`isaWorkflowPreconditions.js` é a ETAPA 5.8 em `isaCore.js`, entre DECISION e a execução do Workflow
Engine — nunca substitui nenhum dos dois, só decide se `executarWorkflow` deve ou não ser chamado
para o `missionId` já selecionado. Duas fases (estática, sem invocação; e de leitura real, só quando
plausível e necessária) — mesma disciplina da Entity Resolution: nenhuma leitura de domínio antes de
o caminho de execução já estar decidido. Acrescenta a tool read-only
`ICRM.localizarPropostasPorLead` (7ª tool do ICRM), usando Service e escopo já existentes — zero
elevação de autonomia, zero mudança de topologia. Ver `WORKFLOW-PRECONDITIONS.md`,
`WORKFLOW-ELIGIBILITY.md`, `WORKFLOW-INPUT-CAPABILITY.md` e `BUSINESS-ABSENCE-SEMANTICS.md`.

### 16.8 Integridade de entrega da resposta

Escopo estritamente confinado à camada de transporte/apresentação: `channelResponse.js` (contrato de
saída do canal), `isaConversationalApi.js` (corpo HTTP do canal conversacional real) e
`isaRealPilotCli.mjs` (CLI do piloto real). Nenhum componente novo, nenhuma tool nova, nenhuma
mudança em Decision Engine/Workflow Engine/Entity Resolution/Preconditions/NLU/Policy Layer/
Permission Model/Network Identity/Session/Operational State/Agent Registry. Ver
`CHANNEL-RESPONSE-INTEGRITY.md` seção 6.

### 16.9 Capability, fabric e catálogo

O modelo de CAPABILITY existe em duas formas reais (Tool Capability Model + Workflow Capability,
`isaWorkflowCapability.js`), consolidadas num esquema conceitual único
(`ISA-ENTERPRISE-CAPABILITY-MODEL.md`). A "Capability Fabric" existe distribuída em módulos reais
(`ISA-CAPABILITY-FABRIC.md`) — nenhuma fabric separada foi criada. A arquitetura de Second Brain
(`SECOND-BRAIN-ARCHITECTURE.md`) é puramente conceitual: nenhum banco vetorial ou de grafo escolhido,
nenhuma infraestrutura criada.

`apps/agent-runtime/src/isa/isaCapabilityCatalog.js` é um agregador read-only sobre os registros de
agente/tool/workflow já existentes — uma camada de leitura sobre nós já existentes, não um nó novo
de decisão. Zero mudança em Decision Engine/Workflow Engine/Entity Resolution/Preconditions/NLU/
Policy Layer/Permission Model/Network Identity/Session/Operational State/Agent Registry além dessa
introspecção.
