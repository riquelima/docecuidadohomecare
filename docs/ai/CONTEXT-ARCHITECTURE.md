# CONTEXT-ARCHITECTURE.md — Auditoria e Versionamento do Context Foundation (Missões 009/010)

> **NOVO.** Complementa, não substitui, [`CONTEXT-FOUNDATION.md`](CONTEXT-FOUNDATION.md) (que é a
> especificação do **mecanismo** de herança documental, Missão 005). Este documento é o **resultado
> da auditoria** desta missão sobre `docs/ai/context/` — inventário completo, versionamento formal, e
> confirmação de ausência de duplicidade — exigido pelo enunciado ("auditar todo o contexto existente,
> consolidar uma estrutura versionada evitando duplicidade, preservar a herança IRMA→ISA→domínio→
> especialista").

## 1. Escopo da auditoria

23 arquivos em 6 pastas (`GLOBAL`, `SALUTIS`, `DOMAINS`, `AGENTS`, `GOVERNANCE`, `HISTORY`), lidos
integralmente nesta missão. Nenhuma alteração de mecanismo — a estrutura de pastas e a convenção
"Herda de" definidas em `CONTEXT-FOUNDATION.md` continuam válidas sem mudança.

## 2. Inventário completo (CONFIRMADO por leitura direta nesta missão)

| Pasta | Arquivo | Origem | Última revisão confirmada | Papel |
|---|---|---|---|---|
| — | `context/README.md` | M005 | M005 | Mapa de navegação (ponteiro) |
| `GLOBAL/` | `README.md` | M005 | M005 | Consolidação curta (contexto institucional) |
| `SALUTIS/` | `README.md` | M005 | M005 | Ponteiro para `DISCOVERY-SALUTIS.md` |
| `DOMAINS/` | `README.md` | M005 | M005 | Índice de navegação (ponteiro) |
| `DOMAINS/` | `CRM.md` | M005 | M005 (não revisitado desde então) | Consolidação curta |
| `DOMAINS/` | `PACIENTES-ASSISTENCIAL.md` | M005 | M005 (não revisitado) | Consolidação curta |
| `DOMAINS/` | `CONTRATOS.md` | M005 | M005 (não revisitado) | Consolidação curta |
| `DOMAINS/` | `DOCUMENTOS.md` | M005 | M005 (não revisitado) | Consolidação curta |
| `DOMAINS/` | `ESCALAS.md` | M005 | **M007** (estado de automação atualizado) | Consolidação curta |
| `DOMAINS/` | `COBERTURA.md` | M005 | M005 (não revisitado) | Consolidação curta |
| `DOMAINS/` | `FINANCEIRO.md` | M005 | M005 (não revisitado) | Consolidação curta |
| `AGENTS/` | `README.md` | M005 | M005 | Índice + árvore de herança (ponteiro) |
| `AGENTS/` | `IRMA.md` | M005 | M005 (não revisitado) | Consolidação curta |
| `AGENTS/` | `ISA.md` | M005 | M005 (não revisitado) | Consolidação curta |
| `AGENTS/` | `ICRM.md` | M005 | M005 (não revisitado) | Consolidação curta |
| `AGENTS/` | `IPAD.md` | M005 | M005 (não revisitado) | Consolidação curta |
| `AGENTS/` | `ICON.md` | M005 | M005 (não revisitado) | Consolidação curta |
| `AGENTS/` | `IDOC.md` | M005 | M005 (não revisitado) | Consolidação curta |
| `AGENTS/` | `IFIN.md` | M005 | M005 (não revisitado) | Consolidação curta |
| `AGENTS/` | `IWA.md` | M005 | M005 (não revisitado) | Consolidação curta (correção de topologia) |
| `AGENTS/` | `IESC.md` | M006 | **M007** (Tool Registry, RBAC) | Consolidação curta |
| `AGENTS/` | `IOPS.md` | M004 | **M007** (Tool Registry, RBAC) — validação real M008 registrada em `IRMA-ISA-ARCHITECTURE.md`, não duplicada aqui | Consolidação curta |
| `GOVERNANCE/` | `README.md` | M005 | M005 (não revisitado) | Consolidação curta (as 4 regras que todo agente herda) |
| `HISTORY/` | `README.md` | M002 | **M009** (Missão 008 adicionada nesta missão — gap de auditoria, ver §3) | Fonte de verdade primária (única exceção ao princípio de ponteiro) |

**Nota sobre "não revisitado"**: significa que o conteúdo permanece correto porque nada mudou no
código/especificação subjacente desde a Missão 005 — não é uma pendência. Um arquivo só precisa de
revisão quando o fato que ele resume muda (regra de fonte única, `CONTEXT-FOUNDATION.md` §4).

## 3. Achado de auditoria e correção (Missão 009)

`context/HISTORY/README.md` não tinha entrada para a **Missão 008** — a única pasta de `context/` que
é fonte de verdade primária (não ponteiro) ficou temporariamente incompleta entre o fim da Missão 008
e o início desta. Corrigido nesta missão (ver seção "Missão 008" adicionada ao arquivo) antes de
adicionar a entrada da própria Missão 009 — nenhuma outra lacuna de completude foi encontrada.

## 4. Ausência de duplicidade — confirmado

Nenhum fato foi encontrado duplicado entre dois arquivos de `context/`, nem entre `context/` e os
documentos de nível superior de `docs/ai/*.md` — todos os arquivos de `context/` permanecem ponteiros
ou consolidações curtas, nunca cópias integrais, exceto `HISTORY/` (que é a exceção já documentada
desde a Missão 005). A única sobreposição de conteúdo real encontrada — `ARCHITECTURE-IRMA-ISA.md` e
`ISA-SPECIFICATION.md` descrevendo a mesma arquitetura em dois arquivos de nível superior — foi
resolvida nesta missão consolidando os dois em `IRMA-ISA-ARCHITECTURE.md`, com ponteiro de
"supersedido" adicionado ao topo de cada original (ver `DECISIONS.md`).

## 5. Esquema de versionamento formal adotado (Missão 009, daqui em diante)

Cada arquivo de `context/` já registra a missão de origem no título ou na nota de topo (convenção
informal existente desde a Missão 005). Esta missão formaliza a convenção sem reescrever
retroativamente os 23 arquivos (evitaria exatamente o tipo de "alteração sem necessidade real"
que as instruções gerais do projeto pedem para evitar): a partir de agora, **toda missão futura que
alterar um arquivo de `context/` deve adicionar, na nota de topo já existente, a missão da revisão**
(padrão já seguido por `IESC.md`/`IOPS.md`/`ESCALAS.md` acima) — nunca um número de versão semântico
solto sem contexto de missão, para manter uma única linha do tempo legível (a de `HISTORY/README.md`).
Este próprio documento (`CONTEXT-ARCHITECTURE.md`) é o ponto único de consulta do estado de
revisão agregado — evita que uma futura missão precise reabrir os 23 arquivos para saber o que mudou
e quando.

## 6. Herança preservada — confirmado

A cadeia `IRMA → ISA → domínio → especialista` declarada em `context/AGENTS/*.md` não foi alterada em
nenhum arquivo. `IWA` continua reportando a `ISA` (não a `ICRM`) — nenhuma reversão da correção da
Missão 005. Mecanismo continua sendo convenção de leitura para humanos, não resolução automática
(limite já documentado em `CONTEXT-FOUNDATION.md` §3, inalterado).

## 7. Checklist de auditoria desta missão

- [x] Todos os 23 arquivos de `context/` lidos integralmente.
- [x] Nenhuma duplicidade de fato encontrada (exceto a sobreposição de nível superior já corrigida,
 §4).
- [x] Uma lacuna de completude encontrada e corrigida (`HISTORY/README.md` sem entrada da Missão 008).
- [x] Cadeia de herança IRMA→ISA→domínio→especialista integralmente preservada.
- [x] Nenhum arquivo de `context/` teve seu conteúdo substantivo alterado nesta missão — apenas
 `HISTORY/README.md` ganhou a entrada faltante (correção de lacuna, não reescrita).

## 8. Validação de herança (Missão 010)

Exigido pelo enunciado desta missão — verificado por leitura direta:

- [x] **IRMA possui contexto global**: `context/AGENTS/IRMA.md` herda diretamente de
 `context/GLOBAL/README.md` (topo da árvore, sem pai) — atualizado nesta missão apenas para apontar
 também a `IRMA-SPECIFICATION.md`/`GOVERNANCE-FREEZE.md` (novos nesta missão), sem alterar a cadeia
 de herança em si.
- [x] **ISA herda contexto relevante**: `context/AGENTS/ISA.md` declara `Herda de: IRMA` — atualizado
 para apontar a `ISA-SPECIFICATION-V2.md`/`AGENT-HIERARCHY.md` (novos nesta missão).
- [x] **Domínios herdam contexto apropriado**: `context/DOMAINS/*.md` continuam herdando de
 `context/SALUTIS/README.md`, inalterado.
- [x] **Especialistas recebem apenas contexto necessário**: `context/AGENTS/IWA.md` continua herdando
 apenas de ISA (nunca de ICRM), sem receber contexto de domínio que não precisa — inalterado.
- [x] **Não existe duplicação**: `IRMA-SPECIFICATION.md`/`ISA-SPECIFICATION-V2.md`/
 `AGENT-HIERARCHY.md`/`GOVERNANCE-FREEZE.md` (todos novos nesta missão) são a fonte de detalhe;
 `context/AGENTS/IRMA.md`/`ISA.md` continuam sendo resumos de herança que apontam para eles, nunca
 cópias.
- [x] **Código continua sendo fonte primária do estado atual**: nenhuma afirmação de estado real
 (IOPS/IESC implementados e em E3; demais agentes SPECIFICATION ONLY) foi alterada nesta missão —
 apenas a documentação de arquitetura/governança em torno desse estado real foi consolidada.

Nenhum arquivo de `context/` teve seu mecanismo de herança alterado nesta missão — apenas 2 arquivos
(`IRMA.md`, `ISA.md`) receberam atualização de ponteiro (não de conteúdo de herança) para os novos
documentos de Missão 010.

## 9. Atualização Missão 027 (Architecture Baseline V1 — distinção e gap honesto)

**Distinção esclarecida nesta missão**: este documento audita uma cadeia de **herança documental**
(IRMA → ISA → domínio → especialista) em `docs/ai/context/` — pensada para humanos lendo
documentação, não para resolução de contexto em tempo de execução. Isso é um conceito **diferente**
do nível de contexto implementado em código, `isa/isaContext.js` (Missão 011): **GLOBAL → SALUTIS →
DOMAINS → AGENTS**, 4 níveis, resolução por ponteiro/referência, nunca carregando conteúdo
diretamente. Os dois são válidos e coexistem sem conflito, mas não devem ser tratados como o mesmo
mecanismo.

**GAP honesto confirmado nesta missão**: o enunciado da Missão 027 pede confirmação de um 5º nível,
**MISSION/WORKFLOW**, acima de AGENT. **Esse nível não existe em código** — nem em `isaContext.js`,
nem em `isaConversationContext.js` (Missão 025, contexto de sessão conversacional — mecanismo
diferente, sem terminologia de "camada"), nem em `isaSession.js`. Registrado como pendência real
(P-027-2, `ARCHITECTURE-BASELINE-V1.md` §9/§14) para uma missão futura de design — não fabricado
como já implementado.

Confirmado, sem alteração: nenhuma duplicação de mecanismo de resolução de contexto em tempo de
execução (§4 acima permanece válido).
