# Second Brain — Knowledge Model (Missão 038)

> Formaliza a camada KNOWLEDGE do Second Brain (`SECOND-BRAIN-ARCHITECTURE.md`, Missão 037C) contra
> a separação em 6 memórias exigida pela Missão 038 (seção 12): BUSINESS DATA / OPERATIONAL STATE /
> SESSION MEMORY / KNOWLEDGE / ORGANIZATIONAL MEMORY / ENGINEERING MEMORY. Documento apenas — nenhum
> banco vetorial/grafo é escolhido ou instalado (proibido pelo enunciado, "O QUE NÃO FAZER").

## 1. As 6 memórias mapeadas para artefatos reais

| Memória (enunciado) | O que é | Artefato real hoje |
|---|---|---|
| **BUSINESS DATA** | Dados operacionais do negócio (pacientes, contratos, escalas, financeiro) | Collections do PocketBase (`pacientes`, `contratos`, `escalas`, etc.) — fonte de verdade única, nunca duplicada pela ISA |
| **OPERATIONAL STATE** | Estado de execução em andamento (workflow em progresso, sessão de canal, idempotência) | `isaWorkflowEngine.js`, `channelSession.js`, `idempotencyStore.js` (Missão 030) — hoje majoritariamente em memória (`ARCHITECTURAL-RISKS.md` RT-001) |
| **SESSION MEMORY** | Contexto de uma conversa em andamento | `channelSession.js` + `isaConversationContext.js` |
| **KNOWLEDGE** | Conhecimento que não é dado transacional nem estado de execução — regras de negócio, definições, como o sistema funciona | **Objeto deste documento** — hoje é `docs/ai/*.md` (190+ arquivos), sem indexação/busca semântica |
| **ORGANIZATIONAL MEMORY** | Decisões, histórico, contexto de "por que" | `DECISIONS.md`, `MAPA.md`, `context/HISTORY/` |
| **ENGINEERING MEMORY** | Histórico de código, commits, PRs, evolução técnica | Git (parcialmente — `apps/agent-runtime`/`apps/agent-os-core`/`docs/ai` não estão versionados hoje, achado já registrado na Missão 037C) |

## 2. Escopo deste documento: a camada KNOWLEDGE

A camada KNOWLEDGE hoje é **texto Markdown navegado por um humano ou pela própria Claude via
leitura de arquivo** — não há indexação, embeddings, ou busca semântica. Isso é suficiente para o
volume atual (190+ documentos, uma pessoa/IA por vez), mas não escala indefinidamente.

### 2.1 Estrutura proposta (schema, não implementação)

Cada unidade de conhecimento (hoje, um arquivo `.md`) deveria carregar metadados mínimos para
permitir indexação futura sem reescrever o conteúdo:

- `id` (nome do arquivo, já é estável e único),
- `domínio` (Capability/Autonomy/Entity/Second Brain/Integration/Agents/Operation — já implícito
 no agrupamento de `MAPA.md`),
- `status` (CONGELADO/EM EVOLUÇÃO/RASCUNHO — parcialmente já usado, ex. `GOVERNANCE-FREEZE.md`),
- `superseded_by` / `supersedes` (para versionamento aditivo, já seguido informalmente via seções
 "Atualização — Missão NNN"),
- `última_verificação` (data da última confirmação factual, relevante para docs com dados que
 mudam, ex. `ISA-COST-MODEL.md`).

### 2.2 Por que nenhuma tecnologia de busca é escolhida agora

O enunciado da Missão 037C e 038 são explícitos: nenhuma decisão de banco vetorial/grafo, nenhuma
infraestrutura nova instalada. Com ~190 documentos e um único agente de IA como consumidor
primário (não um usuário final fazendo busca livre), o custo de adicionar uma camada de busca
semântica hoje excede o benefício — grep/leitura direta de arquivo (o padrão já usado em toda esta
engenharia) continua suficiente. O gatilho objetivo para reavaliar: o catálogo de documentos
ultrapassar uma ordem de grandeza (~1000+ arquivos) ou usuários humanos (não a ISA) precisarem de
busca em linguagem natural sobre o conhecimento organizacional.

## 3. Rastreabilidade

- Base: `SECOND-BRAIN-ARCHITECTURE.md` (Missão 037C).
- Autorização: Missão 038 seção 12 (separação em 6 memórias) e "O QUE NÃO FAZER" (sem infra nova).
- Decisão: `DECISIONS.md` §95 (D-281).
