# Second Brain Architecture

> DESIGN CONCEITUAL. Nenhum banco vetorial/grafo é escolhido e nenhuma infraestrutura existe: este
> documento define o que a camada de conhecimento organizacional seria e que fronteiras ela
> respeitaria.

## 1. Posicionamento — o Segundo Cérebro NÃO é um agente

É uma camada de conhecimento organizacional, consultada por agentes, nunca um agente ela mesma:

```
SECOND BRAIN
│
├── conhecimento documental
├── políticas
├── procedimentos
├── regras
├── decisões
├── histórico organizacional
├── incidentes
├── lições aprendidas
├── conhecimento por domínio
└── relações semânticas
```

## 2. As 7 memórias — separação formal, aplicada ao sistema real

| Camada conceitual | O que é | Onde vive HOJE (evidência real) |
|---|---|---|
| **SESSION MEMORY** | A conversa atual | `isaSession.js`/`isaSessionStore.js` (memória de processo — ver `SESSION-MODEL.md`) |
| **CONTEXT** | Referências necessárias à tarefa (ex.: `{tipo, id, agentId, turno}` de uma entidade já resolvida) | `isaConversationContext.js` (multi-turno, `CONTEXT-FOUNDATION.md`) |
| **OPERATIONAL STATE** | Estado técnico de agentes/workflows em execução | `agentRegistry.js`, `workflowExecutionStore.js`, `workflowStepsStore.js` |
| **BUSINESS DATA** | Verdade transacional do Salutis Care | PocketBase real (`pacientes`, `contratos`, `propostas`, `leads`, `atendimentos`, etc.) |
| **KNOWLEDGE** | Conhecimento empresarial (políticas, procedimentos, regras de negócio) | Hoje: **só documental** (`docs/ai/*.md`, instruções gerais do projeto) — nenhuma forma consultável por agente em runtime |
| **ORGANIZATIONAL MEMORY** | Decisões, aprendizados, histórico | Hoje: **só documental** (`DECISIONS.md` e os documentos de domínio em `docs/`) — nenhuma forma consultável por agente em runtime |
| **SECOND BRAIN** | A camada que ORGANIZA/RELACIONA as duas anteriores (KNOWLEDGE + ORGANIZATIONAL MEMORY) para consulta por agente | **NÃO EXISTE hoje** — é exatamente o gap que este documento especifica |

**Ponto central**: 5 das 7 camadas já existem e estão corretamente separadas em código real. As
duas que faltam (KNOWLEDGE/ORGANIZATIONAL MEMORY consultáveis por agente) hoje só existem como
Markdown lido por um responsável técnico humano — nunca por um agente em runtime. O Second Brain é
a camada que fecharia esse gap, não uma camada adicional às 7.

## 3. Fronteiras

```
SALUTIS CARE = fatos, estado e operação da empresa (PocketBase real)
SECOND BRAIN = conhecimento e memória organizacional (a construir)
ISA = inteligência, raciocínio e orquestração (apps/agent-runtime/src/isa/*)
AGENTES = especialização por domínio (ICRM/IPAD/ICON/IESC/IOPS/...)
TOOLS = mecanismos concretos de execução (toolRegistry.js)
WORKFLOWS = processos compostos (isaWorkflowEngine.js)
AGENT OS = identidade, policy, permission, segurança, governança (apps/agent-os-core)
CLAUDE / LLM = capacidade de linguagem/raciocínio, NUNCA fonte de verdade (isaNluAdapter.js)
```

Confirmado por código: a ISA já não trata o LLM como fonte de verdade — `isaNluValidator.js` aplica
um allowlist fechado sobre qualquer saída do LLM, e nenhum ID é aceito vindo da NLU
(`ENTITY-RESOLUTION-ARCHITECTURE.md` §4). O Second Brain, quando existir, deve seguir a MESMA
disciplina: o LLM pode CONSULTAR o Second Brain e RACIOCINAR sobre o que encontra, mas o Second
Brain nunca deve ser escrito diretamente pelo LLM sem validação — mesma garantia de "NLU nunca
fabrica ID", generalizada para "LLM nunca fabrica conhecimento persistido".

## 4. Lifecycle do conhecimento — design, não implementação

```
FONTE (docs/ai/*.md, decisões, incidentes, procedimentos, políticas)
 ↓ INGESTÃO (curada — nunca automática/irrestrita; ver §5)
VALIDAÇÃO (revisão humana ou de um responsável designado antes de entrar no Second Brain)
 ↓
VERSIONAMENTO (toda entrada de conhecimento tem uma versão — nunca sobrescrita silenciosa)
 ↓
PROVENANCE (de onde veio: qual documento ou decisão originou este fato)
 ↓
RETRIEVAL (consulta por agente, sempre com PROVENANCE anexado à resposta)
 ↓
AUTORIZAÇÃO (nem todo conhecimento é acessível a todo agente — ex.: um procedimento financeiro
 sensível não deveria ser recuperável por um agente sem escopo financeiro)
 ↓
RETENÇÃO (política de quanto tempo/quais versões manter — a definir por produto)
```

## 5. Fontes previstas

- Documentação de engenharia (`docs/ai/*.md`) — via repositório, nunca duplicada no Second Brain em
 forma bruta; o Second Brain armazenaria uma REPRESENTAÇÃO curada/indexada, com PROVENANCE
 apontando de volta ao arquivo/commit original.
- Decisões (`DECISIONS.md`) e o histórico organizacional registrado nos documentos de domínio —
 mesma lógica: representação curada, não cópia.
- Procedimentos/políticas de negócio que hoje só existem como instrução informal do projeto (ex.: a
 regra "Cuidadora + Data + Turno = 1 plantão" já citada nas instruções gerais do projeto, mas sem
 nenhum lugar consultável por um agente em runtime hoje).
- Incidentes e lições aprendidas dos pilotos — hoje documentais apenas.

## 6. Não escolher banco vetorial/grafo agora — critérios objetivos para quando escolher

Escolher infraestrutura definitiva sem discovery seria decidir no vazio. Critérios objetivos que
justificariam a escolha (nenhum satisfeito hoje, porque nada foi ingerido ainda):
volume real de documentos a indexar; necessidade real de busca semântica (vs. busca por
palavra-chave/estrutura, que os `docs/ai/*.md` já suportam via grep/índice); necessidade real de
relação grafo (vs. relação simples já expressa por links Markdown `[[nome]]`-like já usados em
`AGENT-CATALOG.md`); volume de consultas por agente por dia. Nenhum destes tem dado real hoje —
correto não decidir agora.

## 7. Governança

Nenhuma escrita automática no Second Brain a partir de uma conversa isolada (evitaria que uma
alucinação de LLM se tornasse "conhecimento organizacional" permanente) — toda entrada nova exige
curadoria humana (§4, VALIDAÇÃO), mesmo princípio de `GOVERNANCE-FREEZE.md` §3 ("nenhum agente eleva
a própria autonomia") aplicado a conhecimento: nenhum agente eleva o próprio conhecimento sem
curadoria humana.

## Ver também

`ISA-OPERATING-MODEL.md` (fronteiras Salutis Care/Second Brain/GitHub/Agent OS/Claude, aplicadas ao
pipeline real), `GITHUB / ENGINEERING MEMORY` (seção do relatório executivo desta missão).
