# AGENT-OS-ARCHITECTURE.md — Arquitetura Técnica do Agent OS

> Missão 003. Detalha os componentes técnicos do runtime decidido em `RUNTIME-DECISION.md` (Opção C —
> Híbrido). Cada componente é mapeado contra o que já existe no Salutis (reuso) versus o que precisa
> ser criado (novo). DESIGN — nenhum código implementado.

## Visão Geral dos Componentes

```
 ┌─────────────────────────────┐
 │ Agent Runtime (NOVO) │
 │ processo Node dedicado │
 │ │
 │ ┌────────────────────────┐ │
 │ │ Agent Registry │ │
 │ │ Tool Registry │ │
 │ │ Policy/Permission Layer │ │
 │ │ Workflow Orchestrator │──┼──► workflowEngine (EXISTENTE, 22 wf)
 │ │ (IRMA/ISA/domínio) │ │
 │ └────────────────────────┘ │
 └───────────┬──────────────────┘
 │ assina via Realtime (mesmo mecanismo do frontend)
 ┌───────────▼──────────────────┐
 │ Event Integration │
 │ pb_hook (NOVO, leve) + │
 │ Realtime Foundation (EXISTENTE)│
 └───────────┬──────────────────┘
 │
 ┌───────────▼──────────────────┐
 │ Salutis Core │
 │ Services (EXISTENTE) → Engines│
 │ (EXISTENTE) → PocketBase │
 └────────────────────────────────┘

 State Persistence: collections novas (agent_fila_analise, agent_decisoes_*) + timeline_events (EXISTENTE)
 Audit: timeline_events (EXISTENTE, append-only) + collections de decisão estruturada (NOVO)
 Human Approval: extensão de tela já existente (CoberturaView.jsx) — NOVO componente, EXISTENTE tela
 Observability: consultas diretas às collections novas (NOVO, MVP) — sem APM dedicado nesta fase
 Memory/Context: N/A para IOPS (decisão stateless) — relevante só para ISA (conversa multi-turno), LATER
```

## Componente a Componente

### 1. Agent Runtime
**NOVO.** Processo Node único inicialmente (pode ser sharded por domínio no futuro). Hospeda todos os
demais componentes de software (Registry, Policy, Orchestrator). É onde IRMA, ISA e os agentes de
domínio "vivem" logicamente — não são processos separados, são módulos dentro deste runtime que se
comunicam por chamada direta de função (não por rede), mantendo a hierarquia de responsabilidade
(`AGENT-TOPOLOGY.md`) como uma estrutura de código, não de infraestrutura distribuída (menor
complexidade operacional para o estágio atual do projeto).

### 2. Agent Registry
**NOVO**, modelado no padrão já real do `workflowRegistry.js` (registro em código, não em banco,
`DISCOVERY-SALUTIS.md` §7). Cada agente é uma entrada com: `id`, `dominio`, `agenteResponsavel`
(IRMA/ISA/domínio/especialista), `nivelAutonomiaAtual`, `toolsPermitidas` (aponta para o Tool
Registry), `ativo`. Recomenda-se começar como registro em código (simples, versionado com o próprio
runtime) e só promover para uma collection do PocketBase quando a Agent Factory (IRMA) precisar
registrar/pausar agentes em tempo real sem deploy — não necessário para o piloto IOPS.

### 3. Tool Registry
**NOVO** o código do gateway; **EXISTENTE** o conteúdo (cada "tool" é uma função de Service já
real). Implementa a tabela de allowlist já desenhada em `AGENT-TOPOLOGY.md` §6 — por agente, quais
funções de Service podem ser chamadas, e em qual modo (leitura/escrita). Para IOPS shadow, a allowlist
inicial é **estritamente leitura**: `coverageService.buscarCobertura`, `coverageService.explicar` (ou
equivalentes expostos), leitura de `pacientesService`/`financeiroAdapter` para os dados que o ranking
já consome hoje no fluxo humano. **Nenhuma função de escrita é registrada para IOPS nesta fase.**

### 4. Workflow Orchestrator
**EXISTENTE** (`workflowEngine`, 22 workflows) — **não tocado nesta fase**. Shadow não dispara nenhum
workflow. Relevante apenas a partir da Fase 2 (execução real), quando `SOLICITACAO_COBERTURA`
precisará de um adaptador (NOVO, pequeno) para aceitar "candidato pré-selecionado por agente" como
entrada — sem alterar o motor em si.

### 5. Event Integration
**NOVO** o hook específico; **EXISTENTE** o mecanismo. Um `pb_hook` leve (mesmo padrão dos 18 já
reais, particularmente os 6 `alerta-*`) observa mutações relevantes em `atendimentos` e grava uma
linha na nova collection `agent_fila_analise`. O Agent Runtime assina essa collection via
`pb.collection('agent_fila_analise').subscribe('*',...)` — o mesmo SDK e o mesmo padrão que
`CoberturaView.jsx` já usa hoje para `atendimentos`/`pacientes`, apenas com um consumidor Node em vez
de um componente React.

### 6. State Persistence
**NOVO** (2 collections): `agent_fila_analise` (fila efêmera de trabalho — pode ser limpa
periodicamente) e `agent_decisoes_cobertura` (registro permanente das sugestões geradas, ver
`IOPS-SHADOW-DESIGN.md`). Ambas seguem o mesmo padrão de migration versionada já usado pelas 291
migrations existentes — nenhuma tecnologia nova, apenas novas collections dentro do PocketBase já em
produção.

### 7. Policy/Permission Layer
**NOVO.** Módulo dentro do Agent Runtime que aplica, antes de qualquer chamada de tool: (a) a
allowlist do Tool Registry, (b) o nível de autonomia atual do agente (`AUTONOMY-MATRIX.md`) — para
IOPS shadow, todas as chamadas são obrigatoriamente classificadas LOW/leitura, nunca escrita — e (c)
gera o `correlationId`/`actorId` do envelope de auditoria mesmo antes de o resto do sistema propagar
isso ponta a ponta (mitigação local ao gap G-07). Esta camada é o ponto único onde uma tentativa de
chamada fora do escopo permitido é recusada e registrada — nunca falha silenciosamente.

### 8. Human Approval
**NOVO** (só relevante a partir da Fase 2 — shadow não pede aprovação, apenas loga). Desenho mínimo:
reaproveitar a tela já existente `CoberturaView.jsx` com uma seção adicional "Sugestões do Agente"
alimentada pela collection `agent_decisoes_cobertura` — não uma tela nova do zero.

### 9. Audit
**EXISTENTE + NOVO.** `timeline_events` (append-only desde a migration 176, `DECISIONS.md` Missão
002) recebe uma entrada resumida por decisão do agente. A collection nova `agent_decisoes_cobertura`
guarda o payload completo e estruturado (ranking, explicação, score) para análise posterior — mais
rica que o formato genérico de `timeline_events`, sem substituí-lo.

### 10. Observability
**NOVO, mínimo para o piloto.** Nenhuma stack de métricas dedicada nesta fase — as perguntas de
sucesso do piloto (`IOPS-SHADOW-DESIGN.md` §6) são respondidas por consulta direta às collections
novas. Uma extensão futura poderia alimentar o `dashboardEngine` já existente com um painel de
"Agentes" — fora do escopo desta missão.

### 11. Memory/Context
**N/A para IOPS.** Cada avaliação de cobertura é independente (sem necessidade de lembrar decisões
anteriores para decidir a atual — o ranking já é recalculado do zero a cada chamada, por desenho do
próprio `coverageEngine`). Memória/contexto multi-turno só se torna relevante para **ISA**, que
precisará manter o fio de uma conversa (ex.: negociação de cobertura via WhatsApp) — análogo ao
`workflowContext.js` já existente para workflows humanos (`ARCHITECTURE-IRMA-ISA.md` §3). Marcado
como **LATER**, fora do escopo do piloto IOPS.

## Tabela-Resumo: Existe / Precisa Ser Criado

| Componente | Existe hoje | Precisa ser criado |
|---|---|---|
| Agent Runtime | Não | Sim — processo Node novo |
| Agent Registry | Padrão análogo (`workflowRegistry.js`) | Sim — registro específico de agentes, em código |
| Tool Registry | Conteúdo (Services) sim; gateway não | Sim — código do gateway/allowlist |
| Workflow Orchestrator | Sim (`workflowEngine`, 22 workflows) | Adaptador pequeno, só a partir da Fase 2 |
| Event Integration | Mecanismo sim (Realtime Foundation, `pb_hooks`) | Sim — 1 hook novo + 1 assinatura Node nova |
| State Persistence | Padrão sim (migrations) | Sim — 2 collections novas |
| Policy/Permission Layer | Não | Sim |
| Human Approval | Tela base sim (`CoberturaView.jsx`) | Sim — seção nova, só Fase 2 |
| Audit | Sim (`timeline_events`) | Complementar — 1 collection estruturada nova |
| Observability | Não dedicado | Sim, mínimo (consultas diretas), Fase 1 |
| Memory/Context | N/A para este piloto | LATER, fora de escopo |

## Missão 004 — Estado Real Após Implementação

| Componente | Estado real |
|---|---|
| Agent Runtime | **Implementado** — `apps/agent-runtime`, processo Node único, workspace npm novo |
| Agent Registry | **Não construído** — 1 agente referenciado diretamente em `index.js`, sem registro genérico. Gap G-11. |
| Tool Registry | **Não construído como módulo/gateway** — escopo imposto pelas API Rules do banco + estrutura do código-fonte (nunca importa nada além de `escalaEngine`/`coverageEngine`), verificado por teste (GATE 4). Gap G-11. |
| Workflow Orchestrator | Inalterado — shadow não dispara workflow, como previsto |
| Event Integration | **Implementado com desvio**: hook novo confirmado; consumo por **polling**, não Realtime (`IOPS-SHADOW-DESIGN.md` §9) |
| State Persistence | **Implementado** — as 2 collections novas, exatamente como desenhado (+ conta técnica, `agentes_tecnicos`) |
| Policy/Permission Layer | **Não construído como componente separado** — `correlationId` gerado inline no bootstrap; nenhuma barreira de runtime que "recusa e registra" uma chamada fora de escopo (a defesa real está nas API Rules + testes). Gap G-11. |
| Human Approval | Inalterado — não relevante à Fase 1 |
| Audit | **Implementado** — `timeline_events` (schema real confirmado) + `agent_decisoes_cobertura` |
| Observability | **Implementado** — contadores em memória + endpoint HTTP `GET /metrics`, mais concreto que "consulta direta" mas mesma filosofia MVP |
| Memory/Context | Inalterado — N/A |

**G-11 (novo, `GAPS-DEPENDENCIES-RISKS.md` §6)**: Agent Registry, Tool Registry (gateway) e Policy
Layer permanecem implícitos no código-fonte de um único agente. Aceitável para 1 agente; deveria
deixar de ser implícito antes de um 2º agente de domínio nascer, para não repetir por cópia-e-cola o
mesmo padrão de segurança embutido em cada novo pacote de agente.
