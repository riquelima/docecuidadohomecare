# IRMA-ISA-ARCHITECTURE.md — Arquitetura Oficial Consolidada (Missão 009, atualizada na Missão 010)

> **DOCUMENTO AUTORITATIVO PARA TOPOLOGIA/INTEGRAÇÃO.** Consolida, sem duplicar,
> `ARCHITECTURE-IRMA-ISA.md` (Missão 002 — proposta original) e `ISA-SPECIFICATION.md` (Missão 005 —
> especificação técnica da ISA v1), somando o estado real de implementação confirmado pelas Missões
> 006-008. Os dois documentos originais são mantidos no repositório por valor histórico (cada um leva,
> no topo, um ponteiro para este arquivo). **Revisão Missão 010**: o detalhe específico de IRMA foi
> aprofundado em [`IRMA-SPECIFICATION.md`](IRMA-SPECIFICATION.md) e o de ISA em
> [`ISA-SPECIFICATION-V2.md`](ISA-SPECIFICATION-V2.md) — este documento continua sendo a referência de
> **topologia e integração com o Salutis Core** (§1-8 abaixo), mas para missão/responsabilidades/
> limites/contexto/memória/tools detalhados de cada camada, ver os dois documentos de Missão 010.
> Nenhuma linha de código foi alterada para produzir esta consolidação; convenção
> CONFIRMADO/INFERIDO/PENDENTE idêntica a `MAPA.md` desde a Missão 002.

## 1. Princípio central

**Reaproveitar a visão já registrada no roadmap do produto, formalizar a hierarquia que faltava.**
O nome e significado de **ISA** (já em v2.0.0) não mudam — o que
a Missão 002 formalizou foi a camada acima dela, **IRMA**, responsável por engenharia, governança,
arquitetura, segurança, QA, automação e evolução do próprio Agent OS, nunca pela operação do negócio
em si.

```
IRMA (Intelligence Resource Master)
 │ estratégia · engenharia · arquitetura · governança · segurança · QA · automação · Agent Factory
 │ NÃO executa operação do negócio — é meta-nível
 │
 ├── Frentes corporativas diretas (Missão 005/009, ver AGENT-TAXONOMY.md §4):
 │ IEN · IOP · IQA · IMG · IRH · IJUR · IDAT · ISEC · IADM — nenhuma é AGENT
 ▼
ISA (Intelligence Service Assistencial)
 │ gestora operacional única — orquestra os agentes de domínio, único ponto de entrada
 │ operacional (canal principal hoje: WhatsApp, decisão já registrada no roadmap)
 ▼
Agentes de Domínio (ICRM · IPAD · ICON · IDOC · IESC · IOPS · IFIN)
 │ um por domínio de negócio mapeado em DISCOVERY-SALUTIS.md §10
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
 (PocketBase + Engines + Services + Collections — sistema real descrito em DISCOVERY-SALUTIS.md)
```

## 2. IRMA — Responsabilidades e Fronteiras

> Ver [`IRMA-SPECIFICATION.md`](IRMA-SPECIFICATION.md) (Missão 010) para o detalhe completo de
> missão/competências/limites/Agent Factory/governança/priorização/escalada/auditoria — esta seção
> permanece como resumo de topologia.

**DESIGN — nenhum código de IRMA implementado até a Missão 008.** IRMA não tem estado operacional de
negócio — sua unidade de trabalho é o **sistema de agentes em si**:

- **Estratégia/Arquitetura**: mantém a topologia de agentes (`AGENT-TOPOLOGY.md`) atualizada; única
 autoridade que aprova a criação de um novo agente de domínio ou especialista.
- **Agent Factory**: processo formal e repetível para nascer um novo agente — template de
 responsabilidade, fronteiras, tools permitidas, autonomia inicial sempre **LOW**, plano de teste
 antes de produção. Ver `AGENT-LIFECYCLE.md` (Missão 009) para a formalização completa dos estágios.
- **Segurança**: dona da política de quais Services cada agente pode chamar e dos limites de RBAC que
 um agente herda (nunca mais privilégio que o papel humano equivalente) — **implementada em código**
 desde a Missão 005 via Permission Model + Policy Layer + Client Guard (`apps/agent-os-core`), e
 reforçada na Missão 007 com o papel formal `agente_sistema` (`AGENT-RBAC.md`).
- **QA**: dona do requisito de shadow mode obrigatório com métricas de precisão antes de qualquer
 autonomia real — critérios numéricos definidos em `SHADOW-EXIT-CRITERIA.md` (Missão 007), ainda
 **não avaliados** com volume estatístico real (Missão 008 produziu apenas uma execução pontual —
 ver `SHADOW-METRICS.md`).
- **Governança**: mantém `AGENT-OPPORTUNITIES.md`/`GAPS-DEPENDENCIES-RISKS.md` vivos, arbitra
 conflitos de fronteira entre agentes de domínio (`AGENT-TOPOLOGY.md` §5).
- **Automação/Evolução do Agent OS**: dona do backlog técnico de infraestrutura de agentes (TD-001/
 TD-002 como pré-requisito de autonomia acima de LOW).
- **Frentes corporativas diretas** (Missão 005, formalizadas com código de 4 letras na Missão 009):
 IEN, IOP, IQA, IMG, IRH, IJUR, IDAT, ISEC, IADM — nenhuma é um AGENT (ver `AGENT-TAXONOMY.md` §4).

**O que IRMA nunca faz**: não chama Services de negócio diretamente; não toma decisão operacional
sobre um caso concreto (isso é ISA/agentes de domínio); não é um segundo canal de atendimento;
não se auto-modifica sem passar pela própria disciplina de governança que impõe aos outros agentes.

## 3. ISA — Responsabilidades e Fronteiras

> **Supersedido pela especificação técnica formal**: [`ISA-SPECIFICATION-V2.md`](ISA-SPECIFICATION-V2.md)
> (Missão 010) é agora o documento autoritativo de ISA (identidade/domínio/contexto/memória/tools/
> events/workflows/permissões/autonomia/HITL/auditoria/observabilidade/canais). Esta seção permanece
> como resumo de topologia/integração.

**DESIGN + especificação técnica completa — não implementada em código até a Missão 008.** ISA é a
agente-mãe operacional: único ponto de coordenação dos agentes de domínio, único canal externo
(hoje: WhatsApp; e-mail/SMS/outros como secundários, ver `OMNICHANNEL-ARCHITECTURE.md`).

### 3.1 Missão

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

Toda decisão de roteamento gera registro em `timeline_events` com `correlationId` — mesmo padrão já
usado por IOPS/IESC desde as Missões 004/006, agora **comprovado contra dado real** na Missão 008
(`REAL-RUNTIME-VALIDATION.md` §10), gerado pelo Policy Layer centralizado.

## 4. Integração com a Camada Real (Salutis Core)

**Regra de integração, aplicada em código desde a Missão 005**: agentes conversam com o Salutis Core
**exclusivamente via Services**, nunca via Engine diretamente. Um "tool" de agente é uma função de
Service já existente exposta através do Tool Registry (`agent-os-core/src/toolRegistry.js`) — o
agente não reimplementa nada, apenas decide **quando** chamar e **o que fazer** com o resultado.

```
Agente de Domínio
 │ (via Tool Registry — chamarTool(agentId, nome,...args), Missão 007)
 ▼
Service (mesma camada que Hooks/Pages humanos já usam — services/*.js)
 │
 ▼
Engine (puro) ──► PocketBase
```

### 4.1 Lacuna de infraestrutura — resolvida (histórico da decisão)

A Missão 002 registrou a ausência de um processo backend capaz de executar agentes fora do navegador
e propôs 3 opções (A: serviço backend dedicado; B: `pb_hooks`/JSVM; C: híbrido). **Decisão tomada na
Missão 003** (`RUNTIME-DECISION.md`, `DECISIONS.md`): **Opção C Híbrido** — `pb_hooks` para
gatilhos/triagem de baixo risco (LOW), processo Node dedicado (`apps/agent-runtime`) para a
orquestração real. **Confirmado em produção-piloto real pela Missão 008**: o processo Node real
inicializa, autentica, consome fila real (`agent_fila_analise`/`agent_gatilho_iesc`), processa via
`coverageEngine`/`escalaEngine` reais, e encerra graciosamente — ver `REAL-RUNTIME-VALIDATION.md`.

### 4.2 Runtime-base (OpenClaw) — não substitui esta topologia

A Missão 006 adotou **OpenClaw** como harness/gateway externo de runtime dos agentes
(`OPENCLAW-ARCHITECTURE.md`). Achado central preservado: "agente OpenClaw" (persona conversacional,
workspace de arquivos próprio) e "agente Salutis" (unidade de domínio, registrada no Agent Registry)
são conceitos estruturalmente diferentes e **nunca devem ser fundidos**. A topologia lógica
IRMA→ISA→domínio→especialista descrita neste documento não muda em nada por causa do OpenClaw — ele é
camada de execução/canal, nunca modela domínio de negócio. Shim de tradução real permanece
**PENDENTE** (`OPENCLAW-INTEGRATION.md`).

## 5. Segurança e RBAC para Agentes

**Implementado desde a Missão 005, reforçado na Missão 007.** Nenhum agente tem papel mais
privilegiado que `admin` implícito. Papel funcional dedicado **`agente_sistema`** (formalizado como
campo literal em `agentes_tecnicos`, migration 226, Missão 007 — `AGENT-IDENTITY.md`/`AGENT-RBAC.md`)
— nunca reutiliza conta/senha de usuário humano nem o superusuário do PocketBase. Cada agente de
domínio herda um subconjunto desse papel via `<agente>Scope.js`, nunca o superconjunto (ex.: IFIN
nunca teria permissão de escrita em `pacientes`), verificado em código pelo Permission Model
(`permissionModel.js`) e pelo Client Guard (`clientGuard.js`, proxy fail-closed sobre o cliente
PocketBase real). **Confirmado empiricamente pela Missão 008** que o kill switch
(`agentes_tecnicos.ativo=false`) é aplicado numa camada ainda mais forte que a esperada: o próprio
PocketBase recusa a autenticação do agente, não apenas o processamento aplicativo
(`ENVIRONMENT-VALIDATION.md` §9).

## 6. Observabilidade e Auditoria

Toda ação de agente (sugestão, decisão, escrita) gera registro em `timeline_events`
(append-only/imutável desde a migration 176) com `actorId` identificando o agente (nunca a string
genérica `'Sistema'`). **Confirmado com dado real (Missão 008)**: `correlation_id` gerado pelo Policy
Layer real, `decisao_id`/`analise_id` referenciando os registros reais de
`agent_decisoes_cobertura`/`agent_analises_escala` — ver `REAL-RUNTIME-VALIDATION.md` §10. Depende de
TD-002 (histórico do WorkflowEngine persistido) ser resolvido antes de qualquer agente ganhar
autonomia MEDIUM/HIGH.

## 7. Estado real de implementação por camada (Missão 009 — CONFIRMADO)

| Camada | Estado | Evidência |
|---|---|---|
| IRMA | **DESIGN** — nenhum código próprio | `context/AGENTS/IRMA.md` |
| ISA | **DESIGN** — nenhum código próprio | `context/AGENTS/ISA.md`, §3 acima |
| `agent-os-core` (Registry/Permission/Tool/Policy/Client Guard/Approval) | **IMPLEMENTADO** | Missões 005-007, 62/62 testes |
| IOPS | **IMPLEMENTADO, SHADOW, validado pontualmente contra ambiente real** | `IOPS-IMPLEMENTATION.md`, `IOPS-SHADOW-E2E.md` (Missão 008) |
| IESC | **IMPLEMENTADO, SHADOW, validado pontualmente contra ambiente real** | `IESC-SPECIFICATION.md`, `IOPS-SHADOW-E2E.md` (Missão 008) |
| ICRM, IPAD, ICON, IDOC, IFIN | **DESIGN/ESPECIFICAÇÃO** | `DOMAIN-AGENTS-SPECIFICATION.md` |
| IWA | **DESIGN** (correção de topologia aplicada, não implementado) | `context/AGENTS/IWA.md` |

**Nota crítica preservada da Missão 008**: a validação real de IOPS/IESC é uma **execução pontual e
controlada**, não uma amostra estatística — nenhum critério numérico de `SHADOW-EXIT-CRITERIA.md`
pode ser considerado avaliado/aprovado a partir dela (ver `SHADOW-METRICS.md` §"Nota sobre
representatividade"). Esta missão não altera esse estado nem aumenta autonomia de nenhum dos dois.

## 8. Por que não propor uma quinta camada nem renomear nada existente

Avaliado e descartado explicitamente desde a Missão 002, reafirmado nesta consolidação:

- **Renomear ISA** para bater com uma expansão de sigla diferente da já registrada no roadmap
 (`ROADMAP_OFICIAL.md`). Decisão: manter o nome e significado já em produção documental — trocar
 geraria uma segunda fonte de verdade divergente (o mesmo padrão de erro que `FONTE_DA_VERDADE.md`
 já identifica e corrige ativamente em outros pontos do projeto).
- **Pular a camada ISA e ligar IRMA direto nos agentes de domínio.** Rejeitado: misturaria
 responsabilidade de meta-nível (IRMA) com orquestração operacional (ISA), quebrando a separação de
 responsabilidade que este projeto já demonstra valorizar em toda a arquitetura Engine/Service.

## 9. Documentos relacionados (não duplicados aqui)

`ARCHITECTURE-IRMA-ISA.md` (histórico, Missão 002), `ISA-SPECIFICATION.md` (histórico, Missão 005),
`AGENT-TOPOLOGY.md`, `DOMAIN-AGENTS-SPECIFICATION.md`, `AGENT-TAXONOMY.md`, `AGENT-REGISTRY.md`,
`AGENT-LIFECYCLE.md`, `OMNICHANNEL-ARCHITECTURE.md`, `RUNTIME-DECISION.md`, `OPENCLAW-ARCHITECTURE.md`.
