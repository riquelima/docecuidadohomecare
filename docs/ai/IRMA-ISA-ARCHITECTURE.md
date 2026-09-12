# Arquitetura IRMA ↔ ISA — Topologia Consolidada

> **DOCUMENTO AUTORITATIVO PARA TOPOLOGIA/INTEGRAÇÃO.** Consolida, sem duplicar,
> `ARCHITECTURE-IRMA-ISA.md` (proposta original) e `ISA-SPECIFICATION.md` (especificação técnica da
> ISA v1). Os dois documentos originais são mantidos no repositório por valor histórico (cada um
> leva, no topo, um ponteiro para este arquivo). O detalhe específico de IRMA está em
> [`IRMA-SPECIFICATION.md`](IRMA-SPECIFICATION.md) e o de ISA em
> [`ISA-SPECIFICATION-V2.md`](ISA-SPECIFICATION-V2.md) — este documento é a referência de
> **topologia e integração com o Salutis Core** (§1-8 abaixo); para
> propósito/responsabilidades/limites/contexto/memória/tools detalhados de cada camada, ver aqueles
> dois. Convenção CONFIRMADO/INFERIDO/PENDENTE usada em todo o documento.

## 1. Princípio central

**Reaproveitar a visão já registrada no roadmap do produto, formalizar a hierarquia que faltava.**
O nome e significado de **ISA** (já em v2.0.0) não mudam — o que se formaliza é a camada acima
dela, **IRMA**, responsável por engenharia, governança, arquitetura, segurança, QA, automação e
evolução do próprio Agent OS, nunca pela operação do negócio em si.

```
IRMA (Intelligence Resource Master)
 │ estratégia · engenharia · arquitetura · governança · segurança · QA · automação · Agent Factory
 │ NÃO executa operação do negócio — é meta-nível
 │
 ├── Frentes corporativas diretas (ver AGENT-TAXONOMY.md §4):
 │ IEN · IOP · IQA · IMG · IRH · IJUR · IDAT · ISEC · IADM — nenhuma é AGENT
 ▼
ISA (Intelligence Service Assistencial)
 │ gestora operacional única — orquestra os agentes de domínio, único ponto de entrada
 │ operacional (canal principal hoje: WhatsApp, decisão já registrada no roadmap)
 ▼
Agentes de Domínio (ICRM · IPAD · ICON · IDOC · IESC · IOPS · IFIN)
 │ um por domínio de negócio do Salutis
 ▼
Agentes Especialistas (SUB-AGENT) — nascem quando um domínio/ISA precisa de canal/contexto/tools
 │ próprios, nunca antes do Service subjacente existir em código real
 │ ex.: IWA — agente de entrada omnichannel, reporta a ISA (não a ICRM)
 ▼
Workflows / Eventos / Tools
 │ workflowEngine (22 workflows humanos reais), domainEvents + Realtime Foundation, Tool Registry
 │ (agent-os-core, tools sempre referência a Service já existente, nunca reimplementação)
 ▼
Salutis Core
 (PocketBase + Engines + Services + Collections)
```

## 2. IRMA — Responsabilidades e Fronteiras

> Ver [`IRMA-SPECIFICATION.md`](IRMA-SPECIFICATION.md) para o detalhe completo de
> propósito/competências/limites/Agent Factory/governança/priorização/escalada/auditoria — esta
> seção é o resumo de topologia.

**DESIGN — IRMA não tem código próprio.** IRMA também não tem estado operacional de negócio: sua
unidade de trabalho é o **sistema de agentes em si**:

- **Estratégia/Arquitetura**: mantém a topologia de agentes (`AGENT-TOPOLOGY.md`) atualizada; única
 autoridade que aprova a criação de um novo agente de domínio ou especialista.
- **Agent Factory**: processo formal e repetível para nascer um novo agente — template de
 responsabilidade, fronteiras, tools permitidas, autonomia inicial sempre **LOW**, verificação
 antes de produção. Ver `AGENT-LIFECYCLE.md` para a formalização completa dos estágios.
- **Segurança**: dona da política de quais Services cada agente pode chamar e dos limites de RBAC que
 um agente herda (nunca mais privilégio que o papel humano equivalente) — **implementada em código**
 via Permission Model + Policy Layer + Client Guard (`apps/agent-os-core`), com o papel formal
 `agente_sistema` (`AGENT-RBAC.md`).
- **QA**: dona do requisito de shadow mode obrigatório com métricas de precisão antes de qualquer
 autonomia real — critérios numéricos definidos em `SHADOW-EXIT-CRITERIA.md`, ainda **não
 avaliados** com volume estatístico real.
- **Governança**: mantém vivo o registro de oportunidades, gaps e riscos de agentes, e arbitra
 conflitos de fronteira entre agentes de domínio (`AGENT-TOPOLOGY.md` §5).
- **Automação/Evolução do Agent OS**: dona do backlog técnico de infraestrutura de agentes (TD-001/
 TD-002 como pré-requisito de autonomia acima de LOW).
- **Frentes corporativas diretas**: IEN, IOP, IQA, IMG, IRH, IJUR, IDAT, ISEC, IADM — nenhuma é um
 AGENT (ver `AGENT-TAXONOMY.md` §4).

**O que IRMA nunca faz**: não chama Services de negócio diretamente; não toma decisão operacional
sobre um caso concreto (isso é ISA/agentes de domínio); não é um segundo canal de atendimento;
não se auto-modifica sem passar pela própria disciplina de governança que impõe aos outros agentes.

## 3. ISA — Responsabilidades e Fronteiras

> **Documento autoritativo de ISA**: [`ISA-SPECIFICATION-V2.md`](ISA-SPECIFICATION-V2.md)
> (identidade/domínio/contexto/memória/tools/events/workflows/permissões/autonomia/HITL/auditoria/
> observabilidade/canais). Esta seção é o resumo de topologia/integração.

**IMPLEMENTADA** — a fundação da ISA existe em código (`apps/agent-runtime/src/isa/`, ver
`ISA-IMPLEMENTATION.md`). ISA é a agente-mãe operacional: único ponto de coordenação dos agentes de
domínio, único canal externo (hoje: WhatsApp; e-mail/SMS/outros como secundários, ver
`OMNICHANNEL-ARCHITECTURE.md`).

### 3.1 Propósito

Todo evento/intenção operacional do Salutis passa por ISA antes de chegar a um agente de domínio,
exceto onde um Workflow humano já resolve o caso sem necessidade de agente (a maioria dos casos hoje).

### 3.2 Responsabilidades

- Roteamento de intenção (etapa ROUTING de `OMNICHANNEL-ARCHITECTURE.md` §2) para o agente de domínio
 correto, com base no **conteúdo** da intenção — nunca no canal de origem.
- Orquestração de ação que atravessa dois ou mais domínios, sempre modelada como **Workflow**
 (`AGENT-TOPOLOGY.md` §5) — ISA nunca deixa dois agentes de domínio se chamarem diretamente.
- Dona da conversa/contexto multi-turno (ex.: negociação de cobertura por WhatsApp em várias
 mensagens) — análogo ao `workflowContext.js` já existente para workflows humanos.
- Comunicação proativa (alertas de furo de escala, pagamento pendente, documento vencido) —
 **condicionada a TD-002 (histórico persistido) estar resolvido**; sem isso, uma notificação
 proativa de um processo que reinicia pode duplicar ou se perder silenciosamente.

### 3.3 Fronteiras

- Nunca implementa regra de negócio própria — delega sempre a um agente de domínio (mesmo princípio
 já em vigor no `workflowEngine` humano).
- Nunca chama Engine diretamente — via Service, como qualquer outro agente.
- Nunca decide o nível de autonomia de uma ação — isso é declarado no Agent Registry de cada agente
 de domínio e verificado pelo Policy Layer, não decidido por ISA em tempo de execução.
- Nunca decide sozinha uma ação que atravessa dois domínios de agente — Workflow orquestrado,
 chamando agentes de domínio em sequência.

### 3.4 Contexto e memória

Análogo ao `workflowContext.js` já existente para workflows humanos — contexto de conversa vivo
durante a interação, com a mesma dependência de TD-002 para confiabilidade após restart.

### 3.5 Tools

ISA em si não tem tools de domínio — sua única "tool" é o roteamento (chamar o agente de domínio
correto) e, quando aplicável, disparar um Workflow existente. Nenhuma tool de Service é registrada
diretamente para ISA no Tool Registry.

### 3.6 Eventos e Workflows

Consome o mesmo catálogo de eventos/workflows já real (`EVENT-AND-WORKFLOW-MAP.md`) — não cria
eventos ou workflows novos por si.

### 3.7 Permissões e autonomia

Quando implementada, registra-se no Agent Registry com `camada: MAE_OPERACIONAL`. Autonomia da ação
de **rotear** em si é **LOW** (reversível, não escreve dado de negócio) — a autonomia que importa é a
do agente de domínio que efetivamente executa a ação.

### 3.8 Escalação

Conflito de fronteira entre agentes de domínio é escalado para IRMA (governança) — nunca resolvido
silenciosamente por dois agentes "negociando" entre si.

### 3.9 Auditoria e observabilidade

Toda decisão de roteamento gera registro em `timeline_events` com `correlationId`, gerado pelo
Policy Layer centralizado — mesmo padrão usado por IOPS/IESC.

## 4. Integração com a Camada Real (Salutis Core)

**Regra de integração, aplicada em código**: agentes conversam com o Salutis Core
**exclusivamente via Services**, nunca via Engine diretamente. Um "tool" de agente é uma função de
Service já existente exposta através do Tool Registry (`agent-os-core/src/toolRegistry.js`) — o
agente não reimplementa nada, apenas decide **quando** chamar e **o que fazer** com o resultado.

```
Agente de Domínio
 │ (via Tool Registry — chamarTool(agentId, nome,...args))
 ▼
Service (mesma camada que Hooks/Pages humanos já usam — services/*.js)
 │
 ▼
Engine (puro) ──► PocketBase
```

### 4.1 Onde os agentes executam

Executar agentes fora do navegador exige um processo backend próprio. Das três opções avaliadas
(A: serviço backend dedicado; B: `pb_hooks`/JSVM; C: híbrido), a decisão registrada em
`RUNTIME-DECISION.md` é a **Opção C, Híbrido** — `pb_hooks` para gatilhos/triagem de baixo risco
(LOW) e um processo Node dedicado (`apps/agent-runtime`) para a orquestração real. O processo Node
inicializa, autentica, consome a fila real (`agent_fila_analise`/`agent_gatilho_iesc`), processa via
`coverageEngine`/`escalaEngine` reais e encerra graciosamente.

### 4.2 Runtime-base externo — não substitui esta topologia

Se um harness/gateway externo de runtime for adotado para os agentes, vale a distinção central:
"agente do harness" (persona conversacional, workspace de arquivos próprio) e "agente Salutis"
(unidade de domínio, registrada no Agent Registry) são conceitos estruturalmente diferentes e
**nunca devem ser fundidos**. A topologia lógica IRMA→ISA→domínio→especialista descrita neste
documento não muda por causa dele — é camada de execução/canal, nunca modela domínio de negócio. O
shim de tradução permanece **PENDENTE**.

## 5. Segurança e RBAC para Agentes

**IMPLEMENTADO.** Nenhum agente tem papel mais privilegiado que `admin` implícito. Papel funcional
dedicado **`agente_sistema`** (campo literal em `agentes_tecnicos`, migration 226 —
`AGENT-IDENTITY.md`/`AGENT-RBAC.md`) — nunca reutiliza conta/senha de usuário humano nem o
superusuário do PocketBase. Cada agente de domínio herda um subconjunto desse papel via
`<agente>Scope.js`, nunca o superconjunto (ex.: IFIN nunca teria permissão de escrita em
`pacientes`), verificado em código pelo Permission Model (`permissionModel.js`) e pelo Client Guard
(`clientGuard.js`, proxy fail-closed sobre o cliente PocketBase real). O kill switch
(`agentes_tecnicos.ativo=false`) age numa camada ainda mais forte: o próprio PocketBase recusa a
autenticação do agente, não apenas o processamento aplicativo.

## 6. Observabilidade e Auditoria

Toda ação de agente (sugestão, decisão, escrita) gera registro em `timeline_events`
(append-only/imutável desde a migration 176) com `actorId` identificando o agente (nunca a string
genérica `'Sistema'`): `correlation_id` gerado pelo Policy Layer, `decisao_id`/`analise_id`
referenciando os registros de `agent_decisoes_cobertura`/`agent_analises_escala`. Depende de
TD-002 (histórico do WorkflowEngine persistido) ser resolvido antes de qualquer agente ganhar
autonomia MEDIUM/HIGH.

## 7. Estado de implementação por camada

| Camada | Estado | Onde ver |
|---|---|---|
| IRMA | **DESIGN** — nenhum código próprio | `context/AGENTS/IRMA.md` |
| ISA | **IMPLEMENTADA** — fundação em `apps/agent-runtime/src/isa/` | `ISA-IMPLEMENTATION.md`, §3 acima |
| `agent-os-core` (Registry/Permission/Tool/Policy/Client Guard/Approval) | **IMPLEMENTADO** | `apps/agent-os-core` |
| IOPS | **IMPLEMENTADO, SHADOW** | `IOPS-IMPLEMENTATION.md` |
| IESC | **IMPLEMENTADO, SHADOW** | `IESC-SPECIFICATION.md` |
| ICRM, IPAD, ICON | **IMPLEMENTADOS, LOW** | `ICRM-*`, `IPAD-*`, `ICON-*` |
| IDOC, IFIN | **DESIGN/ESPECIFICAÇÃO** | `DOMAIN-AGENTS-SPECIFICATION.md` |
| IWA | **IMPLEMENTADO** — canal WhatsApp | `IWA-SPECIFICATION.md` |

**Nota crítica**: nenhum critério numérico de `SHADOW-EXIT-CRITERIA.md` pode ser considerado
avaliado ou aprovado para IOPS/IESC — falta volume estatístico real de operação em shadow. Até lá,
a autonomia dos dois permanece onde está.

## 8. Por que não propor uma quinta camada nem renomear nada existente

Avaliado e descartado explicitamente:

- **Renomear ISA** para bater com uma expansão de sigla diferente da já registrada no roadmap do
 produto. Decisão: manter o nome e significado já em produção documental — trocar geraria uma
 segunda fonte de verdade divergente, exatamente o padrão de erro que o projeto combate.
- **Pular a camada ISA e ligar IRMA direto nos agentes de domínio.** Rejeitado: misturaria
 responsabilidade de meta-nível (IRMA) com orquestração operacional (ISA), quebrando a separação de
 responsabilidade que este projeto já demonstra valorizar em toda a arquitetura Engine/Service.

## 9. Documentos relacionados (não duplicados aqui)

`ARCHITECTURE-IRMA-ISA.md` (histórico), `ISA-SPECIFICATION.md` (histórico),
`AGENT-TOPOLOGY.md`, `DOMAIN-AGENTS-SPECIFICATION.md`, `AGENT-TAXONOMY.md`, `AGENT-REGISTRY.md`,
`AGENT-LIFECYCLE.md`, `OMNICHANNEL-ARCHITECTURE.md`, `RUNTIME-DECISION.md`.
