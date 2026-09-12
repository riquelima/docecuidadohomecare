# AGENT-TOPOLOGY.md — Topologia Detalhada de Agentes

> DESIGN (não implementado, exceto IOPS e, desde a Missão 006, IESC — ver §2 e
> `context/AGENTS/IOPS.md`/`context/AGENTS/IESC.md`). Cada agente é mapeado a um módulo real descrito
> em `DISCOVERY-SALUTIS.md` §10, com Services/Engines que ele deve chamar (nunca Engines diretamente
> — ver `ARCHITECTURE-IRMA-ISA.md` §4) e fronteiras explícitas com os agentes vizinhos.
>
> **Revisão Missão 005**: §3 corrigido (IWA deixa de ser subordinado a ICRM — passa a ser agente de
> entrada omnichannel, ver `OMNICHANNEL-ARCHITECTURE.md`); §7 adicionado (classificação das frentes
> corporativas de IRMA).
>
> **Revisão Missão 006**: §2 — linha do IESC marcada **IMPLEMENTADO (shadow/read-only)**, ver
> `IESC-SPECIFICATION.md`. Decisão de runtime: o runtime-base dos agentes passa a ser o **OpenClaw**
> (harness/gateway externo — `OPENCLAW-ARCHITECTURE.md`), mas **esta topologia lógica (IRMA→ISA→
> domínio→especialista) não muda em nada** — o OpenClaw é camada de execução/canal, nunca modela
> domínio de negócio (ver `OPENCLAW-ARCHITECTURE.md` §4, distinção "agente OpenClaw" vs. "agente
> Salutis"). Regra explícita desta missão: **não criar IWA ainda, não implementar WhatsApp ainda** —
> a linha do IWA em §3 permanece DESIGN, inalterada.
>
> **Revisão Missão 011**: ISA (topo da árvore em §4) ganhou fundação real em código
> (`ISA-IMPLEMENTATION.md`) — a topologia lógica desta página não muda em nada (nenhum agente de
> domínio novo, nenhuma linha da tabela §2 alterada além da nota abaixo). IWA (§3) permanece DESIGN,
> inalterado — nenhum canal real integrado.
>
> **Revisão Missão 013**: IWA (§3) sai de DESIGN para **IMPLEMENTADO** — fundação real de webhook
> WhatsApp inbound/outbound sobre o Channel Adapter da Missão 012, reportando a ISA exatamente como
> corrigido na Missão 005 (nenhuma mudança de subordinação, apenas de estado de implementação). Ver
> `WHATSAPP-ARCHITECTURE.md`, `IWA-SPECIFICATION.md`. A topologia lógica (IRMA→ISA→domínio/canal)
> continua inalterada — nenhum agente de domínio novo, nenhum ICRM criado.
>
> **Revisão Missão 017**: Network Identity (a terceira noção de identidade, nomeada em
> `AGENT-SCOPES.md`, Missão 016) formalizada e conectada — IOPS/IESC/ICON passam a executar com
> identidade de rede PRÓPRIA (`NETWORK-IDENTITY.md`), fechando PD-39. IWA migrado para
> `criarFundacaoAgente` (`IWA-FOUNDATION-MIGRATION.md`), fechando PD-43 — **nenhuma linha da
> topologia lógica desta página muda**: nenhum agente de domínio novo, nenhuma subordinação
> alterada, nenhum aumento de autonomia. Identidade de rede é uma preocupação de infraestrutura
> (qual cliente PocketBase autenticado um Service usa), ortogonal à topologia lógica descrita
> abaixo.
>
> **Revisão Missão 018**: IPAD (§2/§6) sai de DESIGN para **IMPLEMENTADO (LOW, read-only)** —
> segundo agente de domínio real, primeira cadeia dependente entre agentes
> (`MULTIAGENT-PATIENT-SCALE-FLOW.md`). Ver §8.
>
> **Revisão Missão 019**: ICRM (§2/§6) sai de `SPECIFICATION ONLY` para **IMPLEMENTADO (LOW,
> read-only)** — terceiro agente de domínio real, primeiro com autorização de 3 tipos de entidade
> distintos (`ICRM-AUTHORIZATION.md`). Ver §9.

## 1. Convenção de nomeação

Nomes de 4 letras iniciados por "I" (Intelligence), seguindo o padrão já sugerido pelo enunciado da
missão (ICRM, IPAD, ICON, IDOC, IESC, IOPS, IFIN). Onde o domínio real descoberto não bate 1:1 com o
nome proposto pela missão, isso é registrado explicitamente abaixo (não forçado a caber).

## 2. Mapa Domínio Real → Agente

| Agente | Nome completo (proposto) | Domínio real (`DISCOVERY-SALUTIS.md`) | Services/Engines principais |
|---|---|---|---|
| **ICRM** | Intelligence CRM | CRM: Leads, Estudo Comercial, Propostas, Follow-up (confirmado, `CRM-DOMAIN-MAP.md`) | `leadService.js`, `estudoComercialService.js`, `proposalsService.js`, `timelineService.js` — **IMPLEMENTADO (LOW, read-only) na Missão 019, ver `ICRM-SPECIFICATION.md`** |
| **IPAD** | Intelligence Paciente/Assistencial e Documentação | Pacientes, Plano Assistencial, Eventos Assistenciais | `pacientesService`, `eventosAssistenciaisService` — via `planos_assistenciais`/`plano_itens` |
| **ICON** | Intelligence Contratual | Contratos, Aditivos, Reajustes | `contratosService.js` (real, CONFIRMADO — exporta `contratos`/`planos`/`planoItens`/`reajustes`/`aditivos`), `contratoDocumentoService.js` (SDP real, "documento vivo") — **IMPLEMENTADO (LOW, read-only) na Missão 015, ver `ICON-SPECIFICATION.md`** |
| **IDOC** | Intelligence Documental | Document Platform (SDP + legado), geração/gestão documental | `documentEngineService`, serviços do `document-center`/`document-studio` |
| **IESC** | Intelligence Escalas | Escalas (grade/catálogos) — parte "planejamento" do domínio operacional | `escalaEngineService` — **IMPLEMENTADO (shadow/read-only) na Missão 006, ver `IESC-SPECIFICATION.md`** |
| **IOPS** | Intelligence Operações/Cobertura | Cobertura de plantão, substituição — parte "execução/exceção" do domínio operacional | `coverageService` — **piloto desde a Missão 004, ver `PILOT-ESCALAS.md`** |
| **IFIN** | Intelligence Financeiro | Competências, Faturamento, Pagamento, Fluxo de Caixa | `financeiroService`, família de Services de Competência, `financialService` |

**Nota de desenho — por que Escalas virou dois agentes (IESC/IOPS) em vez de um**: o domínio real já
se divide em dois motores puros e testados separadamente (`escalaEngine` = geração/catálogo,
`coverageEngine` = cobertura/substituição — `DISCOVERY-SALUTIS.md` §3-4). Manter essa mesma divisão
no nível de agente evita que um único agente acumule responsabilidade de planejamento (proativo, de
menor risco) e de exceção/cobertura em tempo real (reativo, de risco mais alto e mais sensível a
erro) — a mesma separação de risco que `AUTONOMY-GOVERNANCE.md` formaliza por ação. Isto é uma
recomendação desta missão, não uma imposição — o PO pode decidir fundir os dois sob um único "IESC"
se preferir menor complexidade organizacional em troca de fronteira de risco menos nítida.

**Atualização Missão 006**: a divisão deixou de ser apenas recomendação de design — está
implementada e testada (`IESC-IOPS-INTEGRATION.md`). IESC (planejamento) e IOPS (execução/exceção)
rodam como processos independentes, com auditoria própria cada um, e o único acoplamento entre eles é
IESC **reutilizar** (nunca duplicar) o núcleo puro de decisão do IOPS para simular uma recomendação —
nunca uma chamada de agente para agente em tempo de execução real, nunca uma fila compartilhada.

**Módulos sem agente de domínio dedicado nesta topologia inicial** (DESIGN — podem ganhar agente
próprio em uma "Missão 003" futura, mas não são propostos agora por não terem massa de decisão
automatizável comparável às áreas acima, conforme `DISCOVERY-SALUTIS.md` §10): Dashboard (é
consumidor de dados de todos os agentes, nunca fonte — mantém-se como está, camada de leitura pura),
Configurações (motor administrativo, não um domínio de decisão operacional), Segurança/RBAC
(responsabilidade de IRMA diretamente, não de um agente de domínio operacional), Autenticação.

## 3. Agentes Especialistas (subordinados) — **revisado na Missão 005**

**DESIGN.** O enunciado da Missão 002/003 sugeriu "agentes especializados subordinados quando
necessário — ex.: IWA para atendimento de leads via WhatsApp", e a versão original desta tabela
colocava IWA como subordinado a ICRM. **A Missão 005 corrige esse ponto explicitamente**: um agente
de canal (IWA) não deve ser subordinado a um único domínio, porque o canal não determina o domínio
— uma mensagem de WhatsApp pode ser sobre Cobertura, Financeiro ou Documentos tanto quanto sobre
CRM (ver `OMNICHANNEL-ARCHITECTURE.md` §1). Tratar IWA como propriedade do CRM misturaria camada de
canal com camada de roteamento (responsabilidade de ISA) e quebraria na primeira mensagem que não
fosse sobre lead.

| Especialista | Subordinado a | Motivo (contexto/canal/tools próprios) |
|---|---|---|
| **IWA** (Intelligence WhatsApp Agent) | **Nenhum domínio — reporta a ISA** (agente de entrada omnichannel, não subordinado a ICRM) | **IMPLEMENTADO (Missão 013)**. Canal WhatsApp já é decisão de produto registrada (`ROADMAP_OFICIAL.md` v1.6.0/v2.0.0). Executa INGRESS/IDENTITY/INTENT (`OMNICHANNEL-ARCHITECTURE.md` §2) e entrega a intenção já triada para ISA rotear ao domínio correto — CRM, Cobertura, Financeiro ou Documentos, conforme o conteúdo real da mensagem, nunca fixo em um único domínio. Ver [`context/AGENTS/IWA.md`](context/AGENTS/IWA.md), `WHATSAPP-ARCHITECTURE.md` |
| **ICOB** (Intelligence Cobertura via canal) — especialista futuro, não obrigatório nesta fase | IOPS | Quando o canal de convite/confirmação de cobertura for automatizado (hoje é 100% manual/telefone, conforme `docs/escalas/REGRAS_NEGOCIO_ESCALAS.md` "Critérios Futuros — ISA") |
| **ICOBRA** (Intelligence Cobrança) — especialista futuro, não obrigatório nesta fase | IFIN | Cobrança ativa/inadimplência é roadmap v1.4.0, hoje `AUSENTE` (`DISCOVERY-SALUTIS.md` §10) — nasceria como especialista de IFIN quando essa funcionalidade existir |

Regra de nascimento de especialista (herdada de `ARCHITECTURE-IRMA-ISA.md` §2 — Agent Factory):
nenhum especialista nasce antes de o Service/feature de negócio subjacente existir em código real —
não é papel de um agente ser a *primeira* implementação de uma funcionalidade de negócio ausente.
Esta regra não muda para IWA — a correção acima é só de **subordinação**, não de pré-requisito de
nascimento.

## 4. Diagrama de Composição — **atualizado na Missão 005**

```
 IRMA
 │
 ISA ────────────── IWA (entrada omnichannel,
 ┌──────┬──────┬───────┼───────┬──────┬──────┐ reporta a ISA, roteia
 ICRM IPAD ICON IDOC IESC IOPS IFIN para qualquer domínio)
 │
 (ICOB, futuro)
```

## 5. Fronteiras entre Agentes de Domínio (arbitragem)

Mesmo princípio de "dependências proibidas" já formalizado para Engines (`ENGINE_BOUNDARIES.md`,
`MASTER_ARCHITECTURE.md` §4) se aplica a agentes:

- **IOPS nunca decide valor financeiro** — pode consultar `financeiroAdapter`/`financialEngine` (via
 Service) para resolver custo de um candidato a cobertura, exatamente como o `coverageEngine`
 humano já faz hoje (`ranking.js`, dimensão "Custo", 10% do score) — mas nunca cria/altera um
 Pagamento. Isso é IFIN.
- **ICRM nunca decide escala/cobertura.** Fronteira já existe no código real (`MASTER_ARCHITECTURE.md`
 §4.1: "Comercial nunca deve calcular Financeiro nem regra de Escala").
- **IFIN nunca recalcula preço comercial** — mesma regra já em vigor (`pricingEngine` é a única fonte
 de precificação).
- **Ação que atravessa dois domínios** (ex.: uma substituição de cobertura com impacto de custo
 visível ao cliente) deve ser modelada como um **Workflow** orquestrado pela ISA chamando IOPS e
 IFIN em sequência — nunca um agente de domínio chamando outro agente de domínio diretamente. Isso
 espelha a regra real já em vigor para o `workflowEngine` humano (`MASTER_ARCHITECTURE.md` §4.8) e
 evita que a malha de agentes vire uma teia de dependências não rastreável.
- **Conflito de fronteira não previsto aqui**: escalado para IRMA (governança), nunca resolvido
 silenciosamente por dois agentes "negociando" entre si sem trilha de decisão.

## 6. Tools Disponíveis por Agente (primeira geração — DESIGN)

Cada agente recebe acesso apenas às tools (Services) do seu próprio domínio + leitura (nunca
escrita) de dados de domínios adjacentes estritamente necessários para a decisão, replicando a
"Matriz de Dependências" real (`DEPENDENCY_MATRIX.md`):

| Agente | Tools de escrita (Service, domínio próprio) | Tools de leitura cross-domínio permitidas |
|---|---|---|
| IOPS | `coverageService`, `escalaEngineService` | leitura de `pacientesService` (estado do paciente), leitura de `financeiroAdapter` (custo) |
| IFIN | `financeiroService`, família `competenciaService` | leitura de `contratosService` (config de faturamento) |
| ICRM | **nenhuma** — Missão 019 implementou ICRM como agente **read-only** (`leadService`/`estudoComercialService`/`proposalsService`/`timelineService`, 6 tools, todas `modo:'read'`); coluna original desta tabela (v0, Missão 005) previa escrita futura, ainda não autorizada | leitura do próprio domínio comercial apenas — nenhuma leitura cross-domínio de `pacientesService` (ver `ICRM-TOOLS.md`) |
| IPAD | **nenhuma** — Missão 018 implementou IPAD como agente **read-only** (`pacientesService`/`documentoVinculosService`, 5 tools, todas `modo:'read'`); coluna original desta tabela (v0, Missão 005) previa escrita futura, ainda não autorizada | leitura de `pacientesService`/`documentoVinculosService` (próprio domínio — ver `IPAD-TOOLS.md`) |
| ICON | **nenhuma** — Missão 015 implementou ICON como agente **read-only** (`contratosService`/`contratoDocumentoService`, 5 tools, todas `modo:'read'`); coluna original desta tabela (v0, Missão 005) previa escrita futura, ainda não autorizada | leitura de `contratosService`/`contratoDocumentoService` (próprio domínio — ver `ICON-TOOLS.md`) |
| IDOC | `documentEngineService` | leitura de qualquer domínio que gere documento (Contratos, Pacientes, Financeiro — mesmo padrão hoje real, `MASTER_ARCHITECTURE.md` §4.7) |
| IESC | `escalaEngineService` | leitura de `pacientesService`/`contratosService` (Plano Assistencial) |

Esta tabela é o ponto de partida para a implementação do **gateway de tools** mencionado em
`ARCHITECTURE-IRMA-ISA.md` §4 — cada linha vira, na prática, uma allowlist explícita de função
exposta ao agente correspondente.

## 7. Frentes Corporativas de IRMA (novo na Missão 005)

**DESIGN.** Além de ISA e da árvore de agentes de domínio/especialista, o enunciado da Missão 005
pede a formalização das frentes corporativas paralelas de IRMA (engenharia, operação, qualidade,
segurança, dados, automação, marketing, RH, jurídico/compliance, administrativo). Cada uma é
classificada tecnicamente abaixo — **nenhuma implementada nesta missão**; a tabela existe para que
uma futura missão não proponha reinventar como "agente" algo que já é melhor servido por uma
categoria mais simples (mesmo cuidado de "não transformar toda função em agente" pedido pelo
enunciado).

| Frente | Classificação técnica | Justificativa |
|---|---|---|
| **IEN** (Engenharia & Desenvolvimento) | **DOMÍNIO LÓGICO** de responsabilidade de IRMA, não um agente autônomo | É o próprio trabalho de arquitetura/código do Agent OS (esta missão é um exemplo de "trabalho de IEN") — tem executor humano (o time técnico) hoje, não decisão automatizável |
| **IOP** (Operação & Suporte) | **DOMÍNIO LÓGICO**, com potencial de **SUB-AGENTE** futuro para triagem de chamado (ex.: classificar severidade de um chamado de suporte) — não proposto nesta missão | Suporte técnico interno, hoje sem massa de decisão automatizável mapeada |
| **IQA** (Qualidade) | **WORKFLOW/SKILL** (o requisito de shadow mode + métricas de precisão antes de autonomia real, já formalizado em `ARCHITECTURE-IRMA-ISA.md` §2, É a "função IQA" em ação) — não um agente separado | QA de agente é um *processo* que IRMA aplica a cada Agent Factory, não uma entidade que decide algo por conta própria |
| **Segurança** | **SERVIÇO** (Permission Model + Policy Layer + Client Guard, já implementados nesta missão, SÃO a função de Segurança em código) | Segurança de agente é enforcement estrutural, não uma entidade que "decide" caso a caso |
| **Dados** | **DOMÍNIO LÓGICO** — hoje representado pelas Collections/Services reais do Salutis Core, não uma camada de agente adicional | Não há decisão de "governança de dados" separada da governança de RBAC/LGPD já coberta em `AGENT-GOVERNANCE.md` |
| **Automação** | **WORKFLOW/TOOL** — é a capacidade (workflowEngine + Tool Registry), não um agente | "Automação" é o meio, não um ator com objetivo próprio |
| **Marketing** | **DOMÍNIO LÓGICO, fora do escopo de implementação desta e da próxima missão imediata** | Explicitamente listado como não-implementável nesta missão pelo enunciado; sem discovery de Services/Engines de Marketing feito ainda (`DISCOVERY-SALUTIS.md` não cobre este módulo) |
| **RH** | **DOMÍNIO LÓGICO, fora do escopo** | Mesma razão — sem discovery técnico feito, explicitamente fora do escopo do enunciado |
| **Jurídico/Compliance** | **DOMÍNIO LÓGICO, fora do escopo de implementação — mas com responsabilidade PENDENTE já registrada** (LGPD, `AGENT-GOVERNANCE.md` §7) | É referenciado como bloqueador de funcionalidade (ex.: IWA expor dado de paciente), mas não é modelado como agente — é aprovação humana externa ao Agent OS |
| **Administrativo** | **DOMÍNIO LÓGICO, fora do escopo** | Sem discovery técnico, sem mapeamento de Service/Engine |

**Princípio aplicado**: nenhuma frente vira agente só porque tem um nome de 4 letras disponível
(`IEN`, `IOP`, `IQA` são nomes de referência, não implica que devam nascer como `registrarAgente()`
no Agent Registry). Uma frente só se torna candidata a AGENTE/SUB-AGENTE real quando houver massa de
decisão automatizável comparável à que já existe para os domínios operacionais (mesmo critério já
aplicado em §2 para os módulos sem agente dedicado).

## 8. Atualização Missão 018 — IPAD implementado + primeira cadeia dependente de agentes

IPAD passa de `SPECIFICATION ONLY` (§6, linha original) para **IMPLEMENTADO, read-only** — mesma
disciplina do ICON (Missão 015): nenhuma tool de escrita, nenhuma elevação de autonomia. A topologia
lógica ISA→IPAD (parent/domínio) não mudou; o que é novo é a PRIMEIRA cadeia de invocação
DEPENDENTE entre agentes de domínio (IPAD→IESC→IOPS, `isa/isaPatientScaleFlow.js`) — distinta de
qualquer roteamento multi-domínio já existente (`isaOrchestration.js::invocarAgentes`, sempre
INDEPENDENTE). Ver `ISA-IPAD-INTEGRATION.md` §3 para o racional completo de por que isso exigiu um
arquivo novo em vez de estender a arquitetura congelada da ISA, e `MULTIAGENT-PATIENT-SCALE-FLOW.md`
para a arquitetura da cadeia. Nenhum "agente chamando agente diretamente" foi introduzido — a regra
do §5 acima (`ação que atravessa dois domínios deve ser modelada como Workflow orquestrado pela
ISA`) continua válida: é a ISA (via `isa/isaPatientScaleFlow.js`) que invoca cada agente, nunca um
agente invocando outro diretamente.

## 9. Atualização Missão 019 — ICRM implementado + domínio comercial

ICRM passa de `SPECIFICATION ONLY` (§2/§6, linhas originais) para **IMPLEMENTADO, read-only** —
terceiro agente de domínio real sob a ISA, mesma disciplina de ICON (Missão 015)/IPAD (Missão 018):
nenhuma tool de escrita, nenhuma elevação de autonomia. A topologia lógica ISA→ICRM (parent/
domínio) não muda — o que é novo é o primeiro agente cuja autorização de entidade (`ICRM-
AUTHORIZATION.md`) cobre 3 tipos de entidade distintos (`lead`/`estudo_comercial`/`proposta`) com
regras diferentes entre si, em vez de 1 tipo (ICON: `contrato`; IPAD: `paciente`). Nenhuma cadeia
multi-domínio real foi construída (o mecanismo de encadeamento futuro ICRM→ICON, via
`propostas.contrato_id`, está implementado — a cadeia em si não). Divergência entre a ficha antiga
(v0, Missão 005 — fluxo `Lead→Cliente→Estudo Comercial→Simulação→Proposta`) e o domínio real
confirmado (`CRM-DOMAIN-MAP.md`) corrigida nas tabelas §2/§6 acima e em `AGENT-REGISTRY.md`.

## 10. Atualização Missão 021 — Fundação de Workflow Multi-Agente (dependências genéricas)

Até esta missão, a topologia de invocação da ISA tinha exatamente dois padrões possíveis: destinos
INDEPENDENTES via roteamento genérico (`isaOrchestration.js::invocarAgentes`, Missão 016/020), ou
uma cadeia DEPENDENTE hardcoded para um único caso (`isaPatientScaleFlow.js`, IPAD→IESC→IOPS,
Missão 018). Esta missão adiciona um TERCEIRO padrão, genérico: uma DEFINIÇÃO DE WORKFLOW
(`isaWorkflowRegistry.js`) descreve um grafo de steps com dependências arbitrárias entre QUAISQUER
agentes já registrados, executado por `isaWorkflowEngine.js` sem nenhum conhecimento de qual
combinação de agentes está sendo executada.

A topologia lógica ISA→agente (parent/domínio, §1) não muda — cada step de um workflow continua
sendo a ISA invocando UM agente de cada vez, nunca um agente invocando outro diretamente (mesma
regra já reafirmada em §8 para o caso do IPAD/IESC/IOPS). O que é novo é que a SEQUÊNCIA e as
DEPENDÊNCIAS entre essas invocações agora podem ser declaradas como dado (um grafo), em vez de
exigir uma função dedicada por combinação — `isaPatientScaleFlow.js` continua existindo,
inalterado, como o precedente histórico que motivou esta generalização (ver
`WORKFLOW-ENGINEERING.md` §1-2 para o discovery completo).

Dois workflows de validação foram registrados como prova da fundação (`isaWorkflowExamples.js`):
ICRM→ICON (sequência simples, propagação de `contratoId`) e IPAD→IESC→IOPS (cadeia com fan-out
dinâmico, fidelidade ao fluxo já existente). Nenhum agente novo, nenhuma mudança de nível de
autonomia, nenhuma nova collection de escrita — ver `AGENT-REGISTRY.md` §Atualização Missão 021.

## Atualização Missão 027 (Architecture Baseline V1 — diagrama único)

O diagrama do §4 acima (Missão 005) e o diagrama do §1 de `AGENT-HIERARCHY.md` mostravam a mesma
topologia de duas formas visualmente diferentes — o deste arquivo omitia as 9 frentes corporativas
de IRMA (que estavam corretas no §7 deste mesmo arquivo, só ausentes do diagrama de composição).
**A partir desta missão, o diagrama canônico único é o do §3 de `ARCHITECTURE-BASELINE-V1.md`**, que
inclui IRMA, ISA e os 7 domínios (ICRM/IPAD/ICON/IDOC/IESC/IOPS/IFIN), IWA como canal filho de ISA,
e as 9 frentes corporativas filhas diretas de IRMA — reconciliando este arquivo com
`AGENT-HIERARCHY.md`. O diagrama do §4 acima permanece como registro histórico da Missão 005
(estava correto para o escopo que descrevia — árvore de agentes, não de frentes corporativas) e não
foi apagado.

Confirmado nesta missão: IFIN é irmão de IOPS (nunca subordinado); IWA reporta a ISA, nunca a ICRM.

## Atualização Missão 029 (Red Team P0 Hardening — ICONT formalizado)

Fecha RT-017 (`ARCHITECTURAL-RISKS.md`) — o termo "ICONT", citado sem definição na Missão 028A e
reconhecido como pendência de esclarecimento no `AGENT-TOPOLOGY-REVIEW.md` daquela missão, agora tem
posição formal na árvore: **`IRMA └── ICONT`** (Intelligence Contábil, Tributária & Fiscal), filha
direta de IRMA — nunca de ISA, ao contrário de IFIN. Classificada (INFERIDO, ver
`ICONT-SPECIFICATION.md` §0/§1, pendente de confirmação do responsável do projeto) como frente
corporativa/meta-nível análoga a IJUR (compliance), não como agente de domínio operacional.
**Status: DESIGN/SPECIFICATION ONLY — nenhum código criado, nenhum registro em `agent-os-core`.**

O diagrama canônico (`ARCHITECTURE-BASELINE-V1.md` §3, referenciado por este arquivo desde a
Missão 027) deve ser lido com ICONT como um 10º nó filho de IRMA, ao lado das 9 frentes corporativas
já existentes (IEN/IOP/IQA/IMG/IRH/IJUR/IDAT/ISEC/IADM) — nenhuma dessas 9 mudou de posição ou
comportamento nesta missão. Ver `ICONT-SPECIFICATION.md` para a especificação completa (missão,
escopo, limites, relação explícita com IFIN, governança, lifecycle futuro).

Também confirmado e corrigido nesta missão (P-027-1, gap já registrado em `AGENT-REGISTRY.md`
"Atualização Missão 027"): ICON, IESC e IOPS agora gravam `parent: 'ISA'` de fato no Agent
Registry, em código — a topologia lógica ISA→ICON/IESC/IOPS descrita neste arquivo desde sempre
passa a ter paridade exata com o dado gravado em tempo de execução, o que antes só era verdade para
ICRM/IPAD/IWA. Nenhuma mudança de topologia em si — apenas o dado do Registry passou a refletir a
árvore que este documento já descrevia. Ver `AGENT-REGISTRY.md` "Atualização Missão 029" e
`P0-HARDENING.md` §4.
