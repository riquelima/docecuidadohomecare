# Topologia Detalhada de Agentes

> Cada agente é mapeado ao domínio real do Salutis e aos Services/Engines que ele pode chamar
> (nunca Engines diretamente — ver `ARCHITECTURE-IRMA-ISA.md` §4), com fronteiras explícitas com os
> agentes vizinhos. A árvore canônica única (IRMA, ISA, os 7 domínios, IWA como canal e as frentes
> corporativas) está em `ARCHITECTURE-BASELINE-V1.md` §3; este documento detalha o conteúdo de cada
> nó dela.

## 1. Convenção de nomeação

Nomes de 4 letras iniciados por "I" (Intelligence): ICRM, IPAD, ICON, IDOC, IESC, IOPS, IFIN. Onde
o domínio real não bate 1:1 com o nome, isso é registrado explicitamente abaixo (não forçado a
caber).

## 2. Mapa Domínio Real → Agente

| Agente | Nome completo | Domínio real | Services/Engines principais |
|---|---|---|---|
| **ICRM** | Intelligence CRM | CRM: Leads, Estudo Comercial, Propostas, Follow-up (confirmado, `CRM-DOMAIN-MAP.md`) | `leadService.js`, `estudoComercialService.js`, `proposalsService.js`, `timelineService.js` — **IMPLEMENTADO (LOW, read-only), ver `ICRM-SPECIFICATION.md`** |
| **IPAD** | Intelligence Paciente/Assistencial e Documentação | Pacientes, Plano Assistencial, Eventos Assistenciais | `pacientesService`, `eventosAssistenciaisService` — via `planos_assistenciais`/`plano_itens`; **IMPLEMENTADO (LOW, read-only), ver `IPAD-SPECIFICATION.md`** |
| **ICON** | Intelligence Contratual | Contratos, Aditivos, Reajustes | `contratosService.js` (real, CONFIRMADO — exporta `contratos`/`planos`/`planoItens`/`reajustes`/`aditivos`), `contratoDocumentoService.js` (SDP real, "documento vivo") — **IMPLEMENTADO (LOW, read-only), ver `ICON-SPECIFICATION.md`** |
| **IDOC** | Intelligence Documental | Document Platform (SDP + legado), geração/gestão documental | `documentEngineService`, serviços do `document-center`/`document-studio` — DESIGN |
| **IESC** | Intelligence Escalas | Escalas (grade/catálogos) — parte "planejamento" do domínio operacional | `escalaEngineService` — **IMPLEMENTADO (shadow/read-only), ver `IESC-SPECIFICATION.md`** |
| **IOPS** | Intelligence Operações/Cobertura | Cobertura de plantão, substituição — parte "execução/exceção" do domínio operacional | `coverageService` — **IMPLEMENTADO (shadow/read-only), ver `IOPS-IMPLEMENTATION.md`** |
| **IFIN** | Intelligence Financeiro | Competências, Faturamento, Pagamento, Fluxo de Caixa | `financeiroService`, família de Services de Competência, `financialService` — DESIGN |

**Nota de desenho — por que Escalas é dois agentes (IESC/IOPS) em vez de um**: o domínio real já
se divide em dois motores puros e independentes (`escalaEngine` = geração/catálogo,
`coverageEngine` = cobertura/substituição). Manter essa mesma divisão
no nível de agente evita que um único agente acumule responsabilidade de planejamento (proativo, de
menor risco) e de exceção/cobertura em tempo real (reativo, de risco mais alto e mais sensível a
erro) — a mesma separação de risco que `AUTONOMY-GOVERNANCE.md` formaliza por ação. É uma
recomendação, não uma imposição: o PO pode decidir fundir os dois sob um único "IESC"
se preferir menor complexidade organizacional em troca de fronteira de risco menos nítida.

A divisão está implementada: IESC (planejamento) e IOPS (execução/exceção)
rodam como processos independentes, com auditoria própria cada um, e o único acoplamento entre eles é
IESC **reutilizar** (nunca duplicar) o núcleo puro de decisão do IOPS para simular uma recomendação —
nunca uma chamada de agente para agente em tempo de execução real, nunca uma fila compartilhada. Ver
`IESC-IOPS-INTEGRATION.md`.

**Módulos sem agente de domínio dedicado nesta topologia**: Dashboard (é
consumidor de dados de todos os agentes, nunca fonte — camada de leitura pura),
Configurações (motor administrativo, não um domínio de decisão operacional), Segurança/RBAC
(responsabilidade de IRMA diretamente, não de um agente de domínio operacional) e Autenticação.
Nenhum deles tem massa de decisão automatizável comparável às áreas acima.

## 3. Agentes Especialistas (subordinados)

Um agente de canal (IWA) **não** é subordinado a um único domínio, porque o canal não determina o
domínio — uma mensagem de WhatsApp pode ser sobre Cobertura, Financeiro ou Documentos tanto quanto
sobre CRM (ver `OMNICHANNEL-ARCHITECTURE.md` §1). Tratar IWA como propriedade do CRM misturaria
camada de canal com camada de roteamento (responsabilidade de ISA) e quebraria na primeira mensagem
que não fosse sobre lead.

| Especialista | Subordinado a | Motivo (contexto/canal/tools próprios) |
|---|---|---|
| **IWA** (Intelligence WhatsApp Agent) | **Nenhum domínio — reporta a ISA** (agente de entrada omnichannel, não subordinado a ICRM) | **IMPLEMENTADO**. Executa INGRESS/IDENTITY/INTENT (`OMNICHANNEL-ARCHITECTURE.md` §2) e entrega a intenção já triada para ISA rotear ao domínio correto — CRM, Cobertura, Financeiro ou Documentos, conforme o conteúdo real da mensagem, nunca fixo em um único domínio. Ver [`context/AGENTS/IWA.md`](context/AGENTS/IWA.md), `WHATSAPP-ARCHITECTURE.md`, `IWA-SPECIFICATION.md` |
| **ICOB** (Intelligence Cobertura via canal) — especialista futuro, não obrigatório | IOPS | Quando o canal de convite/confirmação de cobertura for automatizado (hoje é 100% manual/telefone, conforme `docs/escalas/REGRAS_NEGOCIO_ESCALAS.md` "Critérios Futuros — ISA") |
| **ICOBRA** (Intelligence Cobrança) — especialista futuro, não obrigatório | IFIN | Cobrança ativa/inadimplência é roadmap de produto, hoje `AUSENTE` no código — nasceria como especialista de IFIN quando essa funcionalidade existir |

Regra de nascimento de especialista (herdada de `ARCHITECTURE-IRMA-ISA.md` §2 — Agent Factory):
nenhum especialista nasce antes de o Service/feature de negócio subjacente existir em código real —
não é papel de um agente ser a *primeira* implementação de uma funcionalidade de negócio ausente.
Isso vale também para IWA: o que muda para ele é a **subordinação**, nunca o pré-requisito de
nascimento.

## 4. Diagrama de Composição

```
 IRMA
 │
 ISA ────────────── IWA (entrada omnichannel,
 ┌──────┬──────┬───────┼───────┬──────┬──────┐ reporta a ISA, roteia
 ICRM IPAD ICON IDOC IESC IOPS IFIN para qualquer domínio)
 │
 (ICOB, futuro)
```

Este diagrama mostra a árvore de agentes. A árvore completa, incluindo as frentes corporativas
filhas diretas de IRMA, é a de `ARCHITECTURE-BASELINE-V1.md` §3 — leia-a como a versão canônica.
IFIN é irmão de IOPS (nunca subordinado); IWA reporta a ISA, nunca a ICRM.

## 5. Fronteiras entre Agentes de Domínio (arbitragem)

Mesmo princípio de "dependências proibidas" já formalizado para Engines
(`docs/governanca/ENGINE_BOUNDARIES.md`) se aplica a agentes:

- **IOPS nunca decide valor financeiro** — pode consultar `financeiroAdapter`/`financialEngine` (via
 Service) para resolver custo de um candidato a cobertura, exatamente como o `coverageEngine`
 já faz hoje (`ranking.js`, dimensão "Custo", 10% do score) — mas nunca cria/altera um
 Pagamento. Isso é IFIN.
- **ICRM nunca decide escala/cobertura.** A fronteira já existe no código real: o domínio Comercial
 nunca calcula Financeiro nem regra de Escala.
- **IFIN nunca recalcula preço comercial** — mesma regra já em vigor (`pricingEngine` é a única fonte
 de precificação).
- **Ação que atravessa dois domínios** (ex.: uma substituição de cobertura com impacto de custo
 visível ao cliente) deve ser modelada como um **Workflow** orquestrado pela ISA chamando IOPS e
 IFIN em sequência — nunca um agente de domínio chamando outro agente de domínio diretamente. Isso
 espelha a regra real já em vigor para o `workflowEngine` e
 evita que a malha de agentes vire uma teia de dependências não rastreável.
- **Conflito de fronteira não previsto aqui**: escalado para IRMA (governança), nunca resolvido
 silenciosamente por dois agentes "negociando" entre si sem trilha de decisão.

## 6. Tools Disponíveis por Agente

Cada agente recebe acesso apenas às tools (Services) do seu próprio domínio + leitura (nunca
escrita) de dados de domínios adjacentes estritamente necessários para a decisão, replicando a
matriz de dependências real (`docs/governanca/DEPENDENCY_MATRIX.md`):

| Agente | Tools de escrita (Service, domínio próprio) | Tools de leitura cross-domínio permitidas |
|---|---|---|
| IOPS | `coverageService`, `escalaEngineService` | leitura de `pacientesService` (estado do paciente), leitura de `financeiroAdapter` (custo) |
| IFIN | `financeiroService`, família `competenciaService` | leitura de `contratosService` (config de faturamento) |
| ICRM | **nenhuma** — ICRM é agente **read-only** (`leadService`/`estudoComercialService`/`proposalsService`/`timelineService`, 6 tools, todas `modo:'read'`); escrita é possibilidade futura, não autorizada | leitura do próprio domínio comercial apenas — nenhuma leitura cross-domínio de `pacientesService` (ver `ICRM-TOOLS.md`) |
| IPAD | **nenhuma** — IPAD é agente **read-only** (`pacientesService`/`documentoVinculosService`, 5 tools, todas `modo:'read'`); escrita é possibilidade futura, não autorizada | leitura de `pacientesService`/`documentoVinculosService` (próprio domínio — ver `IPAD-TOOLS.md`) |
| ICON | **nenhuma** — ICON é agente **read-only** (`contratosService`/`contratoDocumentoService`, 5 tools, todas `modo:'read'`); escrita é possibilidade futura, não autorizada | leitura de `contratosService`/`contratoDocumentoService` (próprio domínio — ver `ICON-TOOLS.md`) |
| IDOC | `documentEngineService` | leitura de qualquer domínio que gere documento (Contratos, Pacientes, Financeiro) |
| IESC | `escalaEngineService` | leitura de `pacientesService`/`contratosService` (Plano Assistencial) |

Cada linha desta tabela é, na prática, a allowlist explícita de função exposta ao agente
correspondente pelo gateway de tools (`ARCHITECTURE-IRMA-ISA.md` §4).

## 7. Frentes Corporativas de IRMA

Além de ISA e da árvore de agentes de domínio/especialista, IRMA tem frentes corporativas paralelas
(engenharia, operação, qualidade, segurança, dados, automação, marketing, RH, jurídico/compliance,
administrativo). Cada uma é classificada tecnicamente abaixo — **nenhuma é um agente**; a tabela
existe para que ninguém proponha reinventar como "agente" algo que já é melhor servido por uma
categoria mais simples.

| Frente | Classificação técnica | Justificativa |
|---|---|---|
| **IEN** (Engenharia & Desenvolvimento) | **DOMÍNIO LÓGICO** de responsabilidade de IRMA, não um agente autônomo | É o próprio trabalho de arquitetura/código do Agent OS — tem executor humano (o time técnico), não decisão automatizável |
| **IOP** (Operação & Suporte) | **DOMÍNIO LÓGICO**, com potencial de **SUB-AGENTE** futuro para triagem de chamado (ex.: classificar severidade de um chamado de suporte) | Suporte técnico interno, hoje sem massa de decisão automatizável mapeada |
| **IQA** (Qualidade) | **WORKFLOW/SKILL** (o requisito de shadow mode + métricas de precisão antes de autonomia real, já formalizado em `ARCHITECTURE-IRMA-ISA.md` §2, é a "função IQA" em ação) — não um agente separado | QA de agente é um *processo* que IRMA aplica a cada Agent Factory, não uma entidade que decide algo por conta própria |
| **ISEC** (Segurança) | **SERVIÇO** (Permission Model + Policy Layer + Client Guard SÃO a função de Segurança em código) | Segurança de agente é enforcement estrutural, não uma entidade que "decide" caso a caso |
| **IDAT** (Dados & Inteligência) | **DOMÍNIO LÓGICO** — hoje representado pelas Collections/Services reais do Salutis Core, não uma camada de agente adicional | Não há decisão de "governança de dados" separada da governança de RBAC/LGPD já coberta em `AGENT-GOVERNANCE.md` |
| **Automação** | **WORKFLOW/TOOL** — é a capacidade (workflowEngine + Tool Registry), não um agente | "Automação" é o meio, não um ator com objetivo próprio |
| **IMG** (Marketing & Growth) | **DOMÍNIO LÓGICO, fora do escopo de implementação** | Sem levantamento de Services/Engines de Marketing |
| **IRH** (Recursos Humanos) | **DOMÍNIO LÓGICO, fora do escopo** | Sem levantamento técnico |
| **IJUR** (Jurídico/Compliance) | **DOMÍNIO LÓGICO, fora do escopo de implementação — com responsabilidade PENDENTE já registrada** (LGPD, `AGENT-GOVERNANCE.md` §7) | É bloqueador de funcionalidade (ex.: IWA expor dado de paciente), mas não é modelado como agente — é aprovação humana externa ao Agent OS |
| **IADM** (Administrativo) | **DOMÍNIO LÓGICO, fora do escopo** | Sem levantamento técnico, sem mapeamento de Service/Engine |

**Princípio aplicado**: nenhuma frente vira agente só porque tem um nome de 4 letras disponível
(`IEN`, `IOP`, `IQA` são nomes de referência, não implicam que devam nascer como `registrarAgente()`
no Agent Registry). Uma frente só se torna candidata a AGENTE/SUB-AGENTE real quando houver massa de
decisão automatizável comparável à que já existe para os domínios operacionais (mesmo critério
aplicado em §2 para os módulos sem agente dedicado).

## 8. ICONT — Intelligence Contábil, Tributária & Fiscal

**`IRMA └── ICONT`** — filha direta de IRMA, nunca de ISA, ao contrário de IFIN. Classificada
(INFERIDO, ver `ICONT-SPECIFICATION.md` §0/§1, pendente de confirmação do responsável do projeto)
como frente corporativa/meta-nível análoga a IJUR (compliance), não como agente de domínio
operacional. **Status: DESIGN/SPECIFICATION ONLY — nenhum código, nenhum registro em
`agent-os-core`.** Ver `ICONT-SPECIFICATION.md` para missão, escopo, limites, relação explícita com
IFIN, governança e lifecycle futuro.

No diagrama canônico (`ARCHITECTURE-BASELINE-V1.md` §3), ICONT é um 10º nó filho de IRMA, ao lado
das 9 frentes corporativas (IEN/IOP/IQA/IMG/IRH/IJUR/IDAT/ISEC/IADM). Isso fecha RT-017.

## 9. Cadeias dependentes entre agentes

Além do roteamento INDEPENDENTE (`isaOrchestration.js::invocarAgentes`), existe a cadeia DEPENDENTE
IPAD→IESC→IOPS (`isa/isaPatientScaleFlow.js`) — ver `ISA-IPAD-INTEGRATION.md` §3 para o racional de
por que isso exigiu um arquivo próprio em vez de estender a arquitetura congelada da ISA, e
`MULTIAGENT-PATIENT-SCALE-FLOW.md` para a arquitetura da cadeia. Não há "agente chamando agente
diretamente": é a ISA que invoca cada agente, nunca um agente invocando outro.

## 10. Workflow multiagente genérico

A topologia de invocação da ISA tem três padrões:

1. destinos INDEPENDENTES via roteamento genérico (`isaOrchestration.js::invocarAgentes`);
2. uma cadeia DEPENDENTE dedicada para um caso específico (`isaPatientScaleFlow.js`, IPAD→IESC→IOPS);
3. uma DEFINIÇÃO DE WORKFLOW (`isaWorkflowRegistry.js`) que descreve um grafo de steps com
 dependências arbitrárias entre QUAISQUER agentes já registrados, executado por
 `isaWorkflowEngine.js` sem nenhum conhecimento de qual combinação de agentes está sendo executada.

A topologia lógica ISA→agente (§1) é a mesma nos três: cada step de um workflow continua
sendo a ISA invocando UM agente de cada vez, nunca um agente invocando outro diretamente. O que o
terceiro padrão acrescenta é a SEQUÊNCIA e as DEPENDÊNCIAS declaradas como dado (um grafo), em vez
de exigir uma função dedicada por combinação — `isaPatientScaleFlow.js` continua existindo como o
precedente que motivou a generalização (ver `WORKFLOW-ENGINEERING.md` §1-2).

Dois workflows de validação estão registrados como prova da fundação (`isaWorkflowExamples.js`):
ICRM→ICON (sequência simples, propagação de `contratoId`) e IPAD→IESC→IOPS (cadeia com fan-out
dinâmico, fiel ao fluxo já existente).

## 11. Autorização de entidade por agente

ICRM é o primeiro agente cuja autorização de entidade (`ICRM-AUTHORIZATION.md`) cobre 3 tipos de
entidade distintos (`lead`/`estudo_comercial`/`proposta`) com regras diferentes entre si, em vez de
1 tipo (ICON: `contrato`; IPAD: `paciente`). O mecanismo de encadeamento ICRM→ICON, via
`propostas.contrato_id`, está implementado; a cadeia de negócio em si, não.

ICON, IESC e IOPS gravam `parent: 'ISA'` no Agent Registry, em código — a topologia lógica
ISA→ICON/IESC/IOPS descrita neste arquivo tem paridade exata com o dado gravado em tempo de
execução, a mesma que ICRM/IPAD/IWA. Ver `AGENT-REGISTRY.md`.
