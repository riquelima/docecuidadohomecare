# Estrutura e Versionamento do Context Foundation

> Complementa, não substitui, [`CONTEXT-FOUNDATION.md`](CONTEXT-FOUNDATION.md), que é a
> especificação do **mecanismo** de herança documental. Este documento é o **inventário** de
> `docs/ai/context/`: o que existe, como é versionado, e por que não há duplicidade nem quebra da
> herança IRMA→ISA→domínio→especialista.

## 1. Escopo

24 arquivos em 6 pastas (`GLOBAL`, `SALUTIS`, `DOMAINS`, `AGENTS`, `GOVERNANCE`, `HISTORY`). A
estrutura de pastas e a convenção "Herda de" são as definidas em `CONTEXT-FOUNDATION.md`.

## 2. Inventário completo

| Pasta | Arquivo | Papel |
|---|---|---|
| — | `context/README.md` | Mapa de navegação (ponteiro) |
| `GLOBAL/` | `README.md` | Consolidação curta (contexto institucional) |
| `SALUTIS/` | `README.md` | Ponteiro para o levantamento do sistema real |
| `DOMAINS/` | `README.md` | Índice de navegação (ponteiro) |
| `DOMAINS/` | `CRM.md` | Consolidação curta |
| `DOMAINS/` | `PACIENTES-ASSISTENCIAL.md` | Consolidação curta |
| `DOMAINS/` | `CONTRATOS.md` | Consolidação curta |
| `DOMAINS/` | `DOCUMENTOS.md` | Consolidação curta |
| `DOMAINS/` | `ESCALAS.md` | Consolidação curta (inclui o estado de automação) |
| `DOMAINS/` | `COBERTURA.md` | Consolidação curta |
| `DOMAINS/` | `FINANCEIRO.md` | Consolidação curta |
| `AGENTS/` | `README.md` | Índice + árvore de herança (ponteiro) |
| `AGENTS/` | `IRMA.md` | Consolidação curta |
| `AGENTS/` | `ISA.md` | Consolidação curta |
| `AGENTS/` | `ICRM.md` | Consolidação curta |
| `AGENTS/` | `IPAD.md` | Consolidação curta |
| `AGENTS/` | `ICON.md` | Consolidação curta |
| `AGENTS/` | `IDOC.md` | Consolidação curta |
| `AGENTS/` | `IFIN.md` | Consolidação curta |
| `AGENTS/` | `IWA.md` | Consolidação curta (topologia: reporta a ISA) |
| `AGENTS/` | `IESC.md` | Consolidação curta (Tool Registry, RBAC) |
| `AGENTS/` | `IOPS.md` | Consolidação curta (Tool Registry, RBAC) |
| `GOVERNANCE/` | `README.md` | Consolidação curta (as 4 regras que todo agente herda) |
| `HISTORY/` | `README.md` | Fonte de verdade primária (única exceção ao princípio de ponteiro) |

Um arquivo de `context/` só precisa de revisão quando o fato que ele resume muda — regra de fonte
única, `CONTEXT-FOUNDATION.md` §4. Um arquivo não revisitado há muito tempo não é, por si, uma
pendência.

## 3. Ausência de duplicidade

Nenhum fato é duplicado entre dois arquivos de `context/`, nem entre `context/` e os
documentos de nível superior de `docs/ai/*.md` — todos os arquivos de `context/` são ponteiros
ou consolidações curtas, nunca cópias integrais, exceto `HISTORY/`, que é a exceção documentada.
A única sobreposição real de conteúdo que já existiu em nível superior — `ARCHITECTURE-IRMA-ISA.md`
e `ISA-SPECIFICATION.md` descrevendo a mesma arquitetura em dois arquivos — foi resolvida
consolidando os dois em `IRMA-ISA-ARCHITECTURE.md`, com ponteiro de "supersedido" no topo de cada
original (ver `DECISIONS.md`).

## 4. Esquema de versionamento

Cada arquivo de `context/` registra, na nota de topo, quando o seu conteúdo foi revisto pela última
vez e por quê. A regra: **quem altera um arquivo de `context/` atualiza essa nota de topo** — nunca
um número de versão semântico solto, para manter uma única linha do tempo legível, a de
`HISTORY/README.md`. Este documento é o ponto único de consulta do inventário agregado, para que
ninguém precise reabrir os 24 arquivos só para saber o que existe.

## 5. Herança

A cadeia `IRMA → ISA → domínio → especialista` é declarada em `context/AGENTS/*.md`:

- **IRMA possui contexto global**: `context/AGENTS/IRMA.md` herda diretamente de
 `context/GLOBAL/README.md` (topo da árvore, sem pai) e aponta para `IRMA-SPECIFICATION.md` e
 `GOVERNANCE-FREEZE.md`.
- **ISA herda contexto relevante**: `context/AGENTS/ISA.md` declara `Herda de: IRMA` e aponta para
 `ISA-SPECIFICATION-V2.md` e `AGENT-HIERARCHY.md`.
- **Domínios herdam contexto apropriado**: `context/DOMAINS/*.md` herdam de
 `context/SALUTIS/README.md`.
- **Especialistas recebem apenas o contexto necessário**: `context/AGENTS/IWA.md` herda apenas de
 ISA (nunca de ICRM) e não recebe contexto de domínio que não precisa.
- **Sem duplicação**: `IRMA-SPECIFICATION.md`, `ISA-SPECIFICATION-V2.md`, `AGENT-HIERARCHY.md` e
 `GOVERNANCE-FREEZE.md` são a fonte de detalhe; `context/AGENTS/IRMA.md` e `ISA.md` são resumos de
 herança que apontam para eles, nunca cópias.
- **Código é a fonte primária do estado atual**: o estado real de cada agente (IOPS/IESC em E3, e
 assim por diante) vem do código, nunca de um arquivo de contexto.

O mecanismo de herança é convenção de leitura para humanos, não resolução automática — limite
documentado em `CONTEXT-FOUNDATION.md` §3.

## 6. Duas coisas diferentes com o mesmo nome

Este documento descreve uma cadeia de **herança documental** (IRMA → ISA → domínio → especialista)
em `docs/ai/context/`, pensada para humanos lendo documentação, não para resolução de contexto em
tempo de execução. Isso é um conceito **diferente** do nível de contexto implementado em código,
`isa/isaContext.js`: **GLOBAL → SALUTIS → DOMAINS → AGENTS**, 4 níveis, resolução por
ponteiro/referência, nunca carregando conteúdo diretamente. Os dois são válidos e coexistem sem
conflito, mas não são o mesmo mecanismo.

**GAP honesto**: um 5º nível, **MISSION/WORKFLOW**, acima de AGENT, **não existe em código** — nem
em `isaContext.js`, nem em `isaConversationContext.js` (contexto de sessão conversacional —
mecanismo diferente, sem terminologia de "camada"), nem em `isaSession.js`. Registrado como
pendência real (P-027-2, `ARCHITECTURE-BASELINE-V1.md` §9/§14), nunca como já implementado.

Não existe duplicação de mecanismo de resolução de contexto em tempo de execução.
