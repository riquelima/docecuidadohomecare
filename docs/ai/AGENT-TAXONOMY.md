# AGENT-TAXONOMY.md — Taxonomia Formal do Salutis Agent OS (Missão 009, CONGELADA na Missão 010)

> **CONGELADA — NOMENCLATURA OFICIAL (`GOVERNANCE-FREEZE.md` §16).** Este documento não inventa
> categorias novas — formaliza, num único lugar, uma distinção que já existia espalhada
> (`AGENT-TOPOLOGY.md` §7, `AGENT-OS-ARCHITECTURE.md`, `ARCHITECTURE-IRMA-ISA.md`) e que o enunciado
> da Missão 009 pediu explicitamente: "diferenciar rigorosamente UNIDADE DE INTELIGÊNCIA, AGENT,
> SUB-AGENT, SERVICE, SKILL, TOOL, WORKFLOW, EVENT, DOMAIN. Não transformar toda função em agente."
> **Revisão Missão 010**: §7 (novo) classifica exaustivamente cada elemento real da arquitetura atual
> numa única categoria, conforme exigido pelo enunciado desta missão. Nenhuma reclassificação aqui
> altera código ou autonomia — é disciplina de nomenclatura, agora oficial e estável (renomear
> qualquer categoria ou sigla exige decisão explícita de IRMA em `DECISIONS.md`).

## 1. Por que isso importa

Um projeto que nomeia tudo como "agente" perde a única vantagem real de ter um Agent Registry: saber,
olhando a lista, o que de fato toma decisão autônoma e precisa de todo o aparato de governança
(autonomia, Policy Layer, auditoria, RBAC próprio) — versus o que é só uma função, um processo ou uma
convenção de trabalho. `AGENT-TOPOLOGY.md` §7 já aplicou esse cuidado às frentes corporativas de IRMA
na Missão 005; este documento generaliza o critério para qualquer conceito futuro.

## 2. As 9 categorias

### 2.1 UNIDADE DE INTELIGÊNCIA

Termo guarda-chuva desta arquitetura: qualquer nó da árvore IRMA→ISA→domínio→especialista que
**decide, roteia ou recomenda com base em contexto próprio**. Inclui IRMA, ISA, todo AGENT e todo
SUB-AGENT (categorias 2.2/2.3). Não é uma camada de implementação própria — é a categoria conceitual
que justifica a existência da árvore de herança em `context/AGENTS/`.

### 2.2 AGENT (agente de domínio ou mãe operacional)

**Critério operacional, não retórico**: só é AGENT se puder ser (ou já é) registrado via
`agentRegistry.js::registrarAgente({id, nome, camada, dominio, autonomiaAtual, autonomiaMaxima,
ativo})` — ou seja, tem domínio próprio, nível de autonomia declarado e verificável pelo Policy
Layer, fronteiras explícitas, e gera auditoria própria em `timeline_events`. Exemplos reais:
**IOPS** e **IESC** (`camada: DOMINIO`, implementados). Exemplos DESIGN: ICRM, IPAD, ICON, IDOC,
IFIN, e as camadas **IRMA** (`camada: MASTER`) e **ISA** (`camada: MAE_OPERACIONAL`).
**O que não é AGENT**: qualquer frente corporativa que não tem estado de decisão sobre um caso
concreto (ver §4) — ter um nome de 4 letras disponível não é critério de nascimento.

### 2.3 SUB-AGENT (Especialista)

Subordinado a ISA ou a um AGENT de domínio, nasce **apenas** quando há necessidade real de canal,
contexto ou ferramentas próprias que o agente pai não cobre — nunca antes do Service/feature de
negócio subjacente existir em código real (regra de nascimento herdada de `ARCHITECTURE-IRMA-ISA.md`
§2, Agent Factory). Exemplo real classificado: **IWA** (Intelligence WhatsApp Agent) — reporta a ISA,
não a um domínio único, porque o canal não determina o domínio (`OMNICHANNEL-ARCHITECTURE.md` §1).
Exemplos futuros não obrigatórios: ICOB (subordinado a IOPS), ICOBRA (subordinado a IFIN) —
`AGENT-TOPOLOGY.md` §3.

### 2.4 SERVICE

Camada de I/O real do Salutis Core (`services/*.js`) que já existe independentemente de qualquer
agente — é o que um agente **chama**, nunca o que um agente **é**. Um agente nunca reimplementa um
Service; ele decide quando chamá-lo e o que fazer com o resultado (`ARCHITECTURE-IRMA-ISA.md` §4).
Exemplos: `coverageService`, `escalaEngineService`, `pricingService`, `financeiroService`.

### 2.5 SKILL

Capacidade ou processo transversal, repetível, sem estado de decisão próprio e sem autonomia
registrada — algo que um agente ou um humano **aplica**, não uma entidade que **age por conta
própria**. Exemplo já classificado: **IQA** (Qualidade) não é um agente — é o processo/requisito de
"todo agente novo roda em shadow com métricas de precisão antes de autonomia real", aplicado pela
Agent Factory a cada agente novo (`AGENT-TOPOLOGY.md` §7). Uma SKILL pode virar candidata a AGENT
apenas se, no futuro, precisar decidir algo por conta própria com estado e autonomia rastreável — o
que não é o caso de IQA hoje.

### 2.6 TOOL

Referência direta e registrada (Tool Registry, `toolRegistry.js::registrarTool(agentId, nome,
executar, {modo, descricao})`) a uma função já existente — nunca uma nova implementação. Sempre
escopada a um `agentId` específico (`${agentId}::${nome}`), nunca global. Exemplos reais:
`IOPS::buscarDisponiveis`, `IOPS::calcularRanking`, `IESC::precisaCobertura`
(`apps/agent-runtime/src/engineTools.js`, Missão 007).

### 2.7 WORKFLOW

Sequência orquestrada de passos que atravessa dois ou mais domínios — sempre modelada e disparada
por ISA (nunca um agente de domínio chamando outro agente de domínio diretamente,
`AGENT-TOPOLOGY.md` §5). Hoje existem 22 workflows humanos reais catalogados
(`EVENT-AND-WORKFLOW-MAP.md` §2); nenhum workflow de agente-para-agente está implementado — a
integração real mais próxima disso (IESC reutilizando o núcleo puro de decisão do IOPS) é
deliberadamente **não** um workflow multiagente em runtime — é reuso de função pura em processo
(`IESC-IOPS-INTEGRATION.md`), justamente para não precisar da governança adicional que um workflow
real entre dois agentes exigiria.

### 2.8 EVENT

Fato imutável já ocorrido, registrado em `timeline_events`/`domainEvents` ou capturado por um
`pb_hooks` — nunca um ator, nunca decide nada por si. Dispara agentes e workflows (gatilho), mas o
registro do evento em si não tem autonomia nem escopo de permissão próprio. Exemplos reais:
`agente_iops_decisao_shadow`, o gatilho horário `cronAdd` que popula `agent_gatilho_iesc`
(migration 227).

### 2.9 DOMAIN

Área de negócio real (Escalas, Cobertura, CRM, Contratos, Documentos, Pacientes/Assistencial,
Financeiro) que existe **independente** de ter ou não um agente maduro operando sobre ela — ver
`context/DOMAINS/`. Um domínio pode existir por anos sem nenhum AGENT dedicado (ex.: Financeiro
existia antes de IFIN ser sequer uma ideia).

## 3. Perguntas de decisão rápida (para não inventar agente por engano)

Antes de propor algo novo como AGENT ou SUB-AGENT, responder em ordem:

1. **Existe estado de decisão sobre um caso concreto, com autonomia registrável (LOW/MEDIUM/HIGH/
 CRITICAL)?** Não → não é AGENT nem SUB-AGENT; é SKILL, WORKFLOW, TOOL, SERVICE ou DOMÍNIO LÓGICO
 conforme o caso.
2. **O Service/feature de negócio subjacente já existe em código real?** Não → não nasce nada ainda
 (regra de nascimento da Agent Factory), independente da resposta à pergunta 1.
3. **A necessidade é de canal/contexto/tools próprios que o agente pai já não cobre?** Sim → candidato
 a SUB-AGENT do agente/domínio correto. Não → a necessidade provavelmente já é coberta por uma TOOL
 nova no agente existente, não por um agente novo.
4. **É uma referência direta a uma função já existente, sem lógica de decisão própria?** Sim → é TOOL,
 nunca AGENT.
5. **Atravessa mais de um domínio em sequência?** Sim → é WORKFLOW orquestrado por ISA, nunca uma
 chamada direta agente-a-agente.

## 4. Reclassificação formal das frentes corporativas de IRMA (Missão 009)

A Missão 005 já classificou tecnicamente estas frentes em `AGENT-TOPOLOGY.md` §7 usando nomes por
extenso. O enunciado desta missão nomeia as mesmas frentes com códigos formais de 4 letras
(consistentes com a convenção de nomenclatura de agentes, `AGENT-TOPOLOGY.md` §1), diretamente
subordinadas a **IRMA** (nunca a ISA — são meta-nível, não operação de domínio). Esta tabela apenas
mapeia o código formal à classificação técnica já existente — **nenhuma reclassificação de
substância**, e **nenhuma dessas 9 frentes é um AGENT** por esta taxonomia (não têm estado de decisão
autônomo sobre um caso concreto de negócio):

| Código | Nome expandido | Equivalente Missão 005 (`AGENT-TOPOLOGY.md` §7) | Classificação técnica |
|---|---|---|---|
| **IEN** | Engenharia & Desenvolvimento | Engenharia & Desenvolvimento | DOMÍNIO LÓGICO de responsabilidade de IRMA |
| **IOP** | Operação & Suporte | Operação & Suporte | DOMÍNIO LÓGICO, com potencial de SUB-AGENTE futuro (triagem de chamado) — não proposto |
| **IQA** | Qualidade | Qualidade | WORKFLOW/SKILL (requisito de shadow mode + métricas, aplicado pela Agent Factory) |
| **IMG** | Marketing & Growth | Marketing | DOMÍNIO LÓGICO, fora do escopo de implementação |
| **IRH** | Recursos Humanos | RH | DOMÍNIO LÓGICO, fora do escopo |
| **IJUR** | Jurídico/Compliance | Jurídico/Compliance | DOMÍNIO LÓGICO, fora do escopo — bloqueador de funcionalidade (LGPD), não agente |
| **IDAT** | Dados & Inteligência | Dados | DOMÍNIO LÓGICO — representado pelas Collections/Services reais, sem camada de agente adicional |
| **ISEC** | Segurança | Segurança | SERVIÇO (Permission Model + Policy Layer + Client Guard, já implementados) |
| **IADM** | Administrativo | Administrativo | DOMÍNIO LÓGICO, fora do escopo |

**Nota de nomenclatura (decisão desta missão, ver `DECISIONS.md`)**: os códigos de 4 letras acima são
adotados como identificador formal de referência para uso em documentação e no Agent Registry V1
(`AGENT-REGISTRY.md`), **sem que isso implique `registrarAgente()` real para nenhum deles** — eles
entram no Registry V1 com `tipo` igual à sua classificação técnica (DOMÍNIO LÓGICO / SERVIÇO /
WORKFLOW-SKILL), nunca `tipo: AGENT`.

## 5. Erros comuns a evitar (exemplos negativos explícitos)

- Chamar "IQA" de agente porque tem um código de 4 letras — é um processo, não uma entidade com
 estado.
- Propor um "ISEC" com autonomia própria — segurança é enforcement estrutural em código
 (Permission Model/Policy Layer/Client Guard), não uma entidade que decide caso a caso.
- Tratar uma TOOL nova (ex.: uma função de leitura adicional) como justificativa para um SUB-AGENT
 novo — se a necessidade se resolve registrando uma tool a mais no agente já existente, não nasce
 agente novo.
- Modelar uma ação cross-domínio como chamada direta de um AGENT a outro — sempre WORKFLOW orquestrado
 por ISA (`AGENT-TOPOLOGY.md` §5).

## 6. Aplicação ao Agent Registry V1

O `AGENT-REGISTRY.md` (V1, Missão 009) registra entradas para os 9 AGENT/SUB-AGENT reais e
especificados (IRMA, ISA, ICRM, IPAD, ICON, IDOC, IESC, IOPS, IFIN, IWA) com `tipo: AGENT` ou
`tipo: SUB-AGENT`, e, apenas para navegação e rastreabilidade de escopo, uma entrada por frente
corporativa (§4 acima) com `tipo` igual à sua classificação técnica — nunca `tipo: AGENT`. Isso evita
que uma leitura futura do Registry conclua erroneamente que existem 19 agentes quando, por esta
taxonomia, existem no máximo 10 candidatos a UNIDADE DE INTELIGÊNCIA (AGENT/SUB-AGENT) e 9 frentes
que são DOMÍNIO LÓGICO/SERVIÇO/WORKFLOW-SKILL.

## 7. Classificação exaustiva de todo elemento real (Missão 010)

Exigido pelo enunciado desta missão: "para cada elemento da arquitetura atual, classificar
exatamente uma categoria." Tabela abaixo cobre agentes, frentes, componentes de código, engines,
services e mecanismos reais já mencionados em `docs/ai/` — nenhum elemento aparece em mais de uma
categoria.

| Elemento | Categoria | Nota |
|---|---|---|
| IRMA | AGENT (camada MASTER) | Meta-nível, DESIGN |
| ISA | AGENT (camada MAE_OPERACIONAL) | DESIGN |
| ICRM, IPAD, ICON, IDOC, IFIN | AGENT (camada DOMINIO) | DESIGN/SPECIFICATION ONLY |
| IESC, IOPS | AGENT (camada DOMINIO) | IMPLEMENTADO, shadow, E3 |
| IWA | SUB-AGENT | Reporta a ISA, DESIGN |
| ICOB, ICOBRA | SUB-AGENT (não nascido) | E0 — sem Service subjacente |
| IEN, IOP, IMG, IRH, IJUR, IDAT, IADM | DOMÍNIO LÓGICO | Sem massa de decisão automatizável |
| IQA | WORKFLOW/SKILL | Processo aplicado pela Agent Factory a cada agente novo |
| ISEC | SERVIÇO | Soma de Permission Model + Policy Layer + Client Guard (código real) |
| `agentRegistry.js` | TOOL de infraestrutura (componente de código do próprio Agent OS) | Não é um AGENT — é o mecanismo que registra agentes |
| `toolRegistry.js` | TOOL de infraestrutura | Mecanismo de allowlist, não um AGENT |
| `policyLayer.js` | SERVICE (enforcement estrutural) | Parte de ISEC (linha acima) |
| `permissionModel.js` / `clientGuard.js` | SERVICE (enforcement estrutural) | Parte de ISEC |
| `approvalLayer.js` | SERVICE (fundação de HITL) | Não decide nada — só registra solicitação/decisão |
| `coverageEngine` | SERVICE (Engine puro, real, pré-existente ao Agent OS) | Chamado via TOOL (`IOPS::*`/`IESC::*`) |
| `escalaEngine` | SERVICE (Engine puro, real, pré-existente) | Chamado via TOOL (`IESC::precisaCobertura`) |
| `IOPS::buscarDisponiveis`/`calcularRanking`/`explicar` | TOOL | Registrada no Tool Registry, `agentId=IOPS` |
| `IESC::precisaCobertura`/`buscarDisponiveis`/`calcularRanking`/`explicar` | TOOL | Registrada no Tool Registry, `agentId=IESC` |
| `agent_fila_analise`, `agent_gatilho_iesc`, `agent_decisoes_cobertura`, `agent_analises_escala` | DOMAIN (dado — collections reais) | Nunca um AGENT; são onde um AGENT lê/escreve |
| `timeline_events` | EVENT (registro real de auditoria) | Nunca um ator — só o fato registrado |
| `agente_iops_decisao_shadow`, `agente_iesc_analise_shadow` | EVENT | Tipos de evento reais em `timeline_events` |
| `agent-trigger-iesc.pb.js` (`cronAdd`) | EVENT (gatilho) | Produz evento/item de fila, não decide nada |
| `agent-watcher-cobertura.pb.js` | EVENT (gatilho) | Idem |
| Fluxo IESC↔IOPS (`MULTIAGENT-WORKFLOW.md`) | WORKFLOW | Único fluxo entre agentes de domínio hoje |
| Os 22 workflows humanos catalogados | WORKFLOW | `EVENT-AND-WORKFLOW-MAP.md` §2 — nenhum de agente ainda |
| Escalas, Cobertura, CRM, Contratos, Documentos, Pacientes/Assistencial, Financeiro | DOMAIN | `context/DOMAINS/*.md` |
| Agent Factory (processo) | SKILL/WORKFLOW aplicado por IRMA | Não é uma entidade própria |
| Shadow mode + critérios de `SHADOW-EXIT-CRITERIA.md` | SKILL (mesma natureza de IQA) | Processo, não agente |

Nenhum elemento desta tabela pertence a mais de uma categoria simultaneamente — onde um nome (ex.:
ISEC) representa uma soma de componentes de código, a categoria reflete a natureza agregada
(SERVIÇO), nunca é promovida a AGENT só por ter um código de 4 letras associado.

## Atualização Missão 027 (Architecture Baseline V1 — correção de staleness)

**Correção**: a linha 36 ("Exemplos DESIGN: ICRM, IPAD, ICON, IDOC,...") e a linha 180 ("| ICRM,
IPAD, ICON, IDOC, IFIN | AGENT (camada DOMINIO) | DESIGN/SPECIFICATION ONLY |") acima estavam
corretas quando escritas, mas ficaram desatualizadas depois que ICON foi implementado na Missão
015. **Estado real confirmado nesta missão**: ICRM, IPAD e ICON são **IMPLEMENTED**; apenas IDOC e
IFIN permanecem DESIGN/SPECIFICATION ONLY. Ver quadro completo e atualizado em
`ARCHITECTURE-BASELINE-V1.md` §5.

Reafirmado sem alteração: os 9 termos da taxonomia (UNIDADE DE INTELIGÊNCIA, AGENT, SUB-AGENT,
SERVICE, SKILL, TOOL, WORKFLOW, EVENT, DOMAIN) permanecem congelados. Confirmado por auditoria de
código nesta missão: nenhuma das 9 frentes corporativas de IRMA (IEN, IOP, IQA, IMG, IRH, IJUR,
IDAT, ISEC, IADM) foi convertida em `tipo: AGENT` em nenhum lugar — o erro comum descrito nos §5/§7
acima não ocorreu.
