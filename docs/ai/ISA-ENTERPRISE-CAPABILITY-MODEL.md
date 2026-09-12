# ISA-ENTERPRISE-CAPABILITY-MODEL.md — Missão 037C (ISA Enterprise Capability Architecture)

> **DESIGN + CONSOLIDAÇÃO.** Este documento formaliza CAPABILITY como a unidade central de
> planejamento da ISA (enunciado da missão, seção 3: "a unidade principal de planejamento deve ser
> CAPABILITY, não AGENT"). Não cria nenhum mecanismo de runtime novo — o achado central desta missão
> (ANALYZE) é que **um modelo de capability já existe em produção, em duas formas reais**, e este
> documento consolida essas duas formas num esquema conceitual único, aponta o que falta formalizar,
> e produz o inventário corporativo inicial pedido pelo enunciado (seção 4).

## 1. Princípio: CAPABILITY → AGENT → TOOL/WORKFLOW

```
CAPABILITY
 ↓
AGENT
 ↓
TOOL / WORKFLOW
```

Nunca o inverso ("o agente existe → a capacidade existe"). Este princípio já é seguido na prática
pelo código real desde a Missão 020 (Tool Capability Model) e a Missão 022 (Workflow Capability) —
o que faltava era nomeá-lo explicitamente como um modelo único e dar-lhe um inventário corporativo.

## 2. O que já representa CAPABILITY hoje (ANALYZE — confirmado por leitura de código)

Duas implementações reais, cada uma cobrindo metade do universo de ação da ISA:

| Forma | Cobre | Código | Campos reais |
|---|---|---|---|
| **Tool Capability Model** | Ações de UM único agente/domínio (`DIRECT_TOOL`) | `apps/agent-os-core/src/toolRegistry.js` + `apps/agent-runtime/src/isa/isaEntity.js`/`isaOperation.js` | `intent`, `entity`, `operation`, `modo` (`read`/`write`), `recebeIdentidade`, `toolId` |
| **Workflow Capability** | Ações multi-agente (`WORKFLOW`) | `apps/agent-runtime/src/isa/isaWorkflowCapability.js` | `domain`, `intents`, `entities`, `operations`, `capabilities`, `requiredAgents`, `risk`, `autonomy`, `status` (`IMPLEMENTED`/`SPECIFICATION`/`EXAMPLE_ONLY`), `specificity`, `requiredInputs` |

Ambas seguem a mesma filosofia de design (`TOOL-CAPABILITY-MODEL.md` §3): **são dado, não lógica** —
nenhuma delas contém regra de autorização; ambas são catálogo consumido por outra camada
(`isaToolSelection.js` e `isaWorkflowSelection.js`, respectivamente). Nenhuma das duas é substituída
por este documento — ele é o esquema conceitual que as unifica para fins de planejamento e
governança corporativa, sem exigir que o código das duas convirja para um único módulo agora
("não decidir por simetria" — princípio já usado na Missão 037B, reaplicado aqui).

## 3. Esquema conceitual unificado de CAPABILITY (enunciado seção 5)

Mapeamento de cada campo pedido pelo enunciado contra o que já existe, o que é derivável, e o que é
genuinamente novo (nenhum campo abaixo exige mudança de código para EXISTIR conceitualmente — a
tabela é a "camada de leitura" sobre os dois catálogos reais):

| Campo do enunciado | Fonte real hoje | Estado |
|---|---|---|
| `id` | `missionId` (workflow) / `toolId` (`agentId::nome`, tool) | JÁ EXISTE |
| `nome` | Descrição textual em `docs/ai/*-SPECIFICATION.md` por agente | JÁ EXISTE (documental) |
| `categoria` | `domain` (workflow) / agente dono (tool) | JÁ EXISTE |
| `objetivo` | Comentário de cabeçalho do módulo que registra a tool/workflow | JÁ EXISTE (documental) |
| `agente_responsavel` | `requiredAgents[0]` (workflow) / `agentId` (tool) | JÁ EXISTE |
| `agents_secundarios` | `requiredAgents[1..]` (workflow) / N/A (tool, por definição single-agent) | JÁ EXISTE (workflow) |
| `operacoes` | `operations`/`operation` | JÁ EXISTE |
| `entidades` | `entities`/`entity` | JÁ EXISTE |
| `inputs` | `requiredInputs` (workflow) / argumentos da função da tool (tool, não catalogado formalmente) | PARCIAL |
| `outputs` | Não catalogado formalmente — inferível do `campoResultado` de cada tool | PENDENTE (baixo risco, sem decisão de produto — candidato P1) |
| `tools` | `listarToolsDoAgente(agentId)` (Tool Registry) | JÁ EXISTE |
| `workflows` | `isaWorkflowRegistry.js` (registro de definições) | JÁ EXISTE |
| `preconditions` | `requiredInputs` + `isaWorkflowPreconditions.js::ESTRATEGIAS_DERIVACAO` | JÁ EXISTE |
| `policies` | `policyLayer.js` (avalia `nivelAcao` vs `autonomiaAtual` do Agent Registry) | JÁ EXISTE |
| `permissions` | `permissionModel.js`/`{agent}Scope.js` | JÁ EXISTE |
| `riskLevel` | `capability.risk` (workflow) — **sem equivalente formal para tools** | PARCIAL — ver `ISA-RISK-MODEL.md` |
| `autonomyLevel` | `capability.autonomy` (workflow) + `autonomiaAtual` do Agent Registry (teto por agente) | JÁ EXISTE — ver `ISA-AUTONOMY-MODEL.md` |
| `approvalRequired` | Derivável de `riskLevel` ∈ {HIGH, CRITICAL} via `approvalLayer.js` (`GOVERNANCE-FREEZE.md` §8) | JÁ EXISTE (regra), não declarado por capability individualmente |
| `approvalPolicy` | `approvalLayer.js` (rejeição formalizada; concessão ainda em design, `GOVERNANCE-FREEZE.md` §8) | PARCIAL |
| `integrations` | N/A hoje (nenhuma capability real usa integração externa) | PENDENTE — ver `ISA-INTEGRATION-ARCHITECTURE.md` |
| `knowledgeRequired` | N/A hoje (Second Brain não implementado) | PENDENTE — ver `SECOND-BRAIN-ARCHITECTURE.md` |
| `auditRequired` | Sempre `true` na prática (toda invocação passa por `isaAudit.js`/`agent_audit`) — não declarado por capability | JÁ EXISTE (implícito, universal) |
| `traceRequired` | Idem — `correlationId`/`auditId` sempre presentes | JÁ EXISTE (implícito, universal) |
| `userFacing` | Derivável de `status === IMPLEMENTED` e de a capability ser alcançável por mensagem real (ver `WORKFLOW-ELIGIBILITY.md`) | DERIVÁVEL, não declarado |
| `status` | `STATUS_WORKFLOW` (workflow: `IMPLEMENTED`/`SPECIFICATION`/`EXAMPLE_ONLY`) — **sem equivalente formal para tools** (implícito: registrada = implementada) | JÁ EXISTE (workflow), IMPLÍCITO (tool) |

**Conclusão do ANALYZE**: nenhum campo pedido pelo enunciado exige um novo objeto de runtime — todos
são deriváveis dos dois catálogos reais mais a governança já congelada (`GOVERNANCE-FREEZE.md`). Os
únicos genuinamente ausentes (`outputs`, `integrations`, `knowledgeRequired`) apontam para trabalho
futuro específico (catalogar outputs de tool; Integration Architecture; Second Brain), nunca para uma
reformulação do modelo de capability em si.

## 4. Inventário corporativo inicial de capabilities (enunciado seção 4)

Convenção de status: **IMPLEMENTED** (código real, testado, invocável hoje) · **SPECIFICATION**
(documentado, sem código de agente) · **NOT_SCOPED** (nem sequer especificado formalmente).
Inferências são marcadas explicitamente — nunca apresentadas como fato confirmado.

| Domínio | Agente | Capabilities reais hoje | Status |
|---|---|---|---|
| CRM/Comercial | ICRM | consultar lead, localizar lead, consultar status lead, consultar estudo comercial, consultar proposta, localizar proposta por lead, consultar histórico comercial | **IMPLEMENTED** (7 tools reais, `ICRM-TOOLS.md`) |
| CRM/Comercial | ICRM | criar/alterar lead, qualificar lead, follow-up, criar/alterar/cancelar proposta, pipeline, conversão, comunicação comercial | NOT_SCOPED (nenhuma tool de escrita registrada) |
| Pacientes/Assistencial | IPAD | consultar paciente, localizar paciente (por ID, nunca por nome/CPF/telefone), status, dados autorizados, pendências | **IMPLEMENTED** (5 tools reais, `IPAD-TOOLS.md`); resolução de paciente a partir de linguagem natural = SPECIFICATION (`PATIENT ENTITY RESOLUTION DESIGN`, Missão 037B) |
| Pacientes/Assistencial | IPAD | cadastrar/atualizar paciente, documentos | NOT_SCOPED |
| Escalas | IESC | identificar lacunas de escala (leitura), classificar turno, analisar paciente | **IMPLEMENTED (shadow)** — autonomia LOW, sem escrita de negócio direta pela ISA |
| Escalas | IESC | montar/alterar escala, substituir cuidador, detectar conflitos, reorganizar cobertura | NOT_SCOPED (existe em `apps/web` fora da ISA; não exposto como tool ISA) |
| Operação | IOPS | analisar cobertura de atendimento, ranking de candidatos, explicação | **IMPLEMENTED (shadow)** — autonomia LOW |
| Operação | IOPS | acompanhar plantões, ocorrências, alertas, coordenação de tarefas | NOT_SCOPED |
| Contratos | ICON | consultar contrato, localizar contratos (por número/pacienteId), estado, vigência, pendências documentais | **IMPLEMENTED** (5 tools reais, `ICON-TOOLS.md`) |
| Contratos | ICON | gerar contrato, alterar, aditivo, reajuste, assinatura, comparar versões | NOT_SCOPED |
| Multiagente | ICRM+ICON | `ICRM_CONTRATO_VIA_PROPOSTA` (mostrar proposta + contrato correspondente) | **IMPLEMENTED**, comprovado em execução real (Missão "VERIFICAÇÃO") |
| Multiagente | IPAD+IESC+IOPS | `PATIENT_SCALE_COVERAGE_CHAIN` (verificar cobertura de escala do paciente) | SPECIFICATION — definido em `isaWorkflowExamples.js`, não alcançável por mensagem espontânea até a Missão 037B ser implementada |
| Financeiro | IFIN | (todas) | NOT_SCOPED — nenhum código de agente; `AUTONOMY-GOVERNANCE.md` já antecipa exemplos ilustrativos de risco/autonomia, mas nenhum é real hoje |
| Documentos | IDOC | (todas) | NOT_SCOPED |
| RH/Pessoas | IRH | (todas) | NOT_SCOPED |
| Jurídico/Compliance | IJUR | (todas) | NOT_SCOPED |
| Contábil/Fiscal | ICONT | (todas) | SPECIFICATION ONLY (`ICONT-SPECIFICATION.md`, ver `ARCHITECTURAL-RISKS.md` RT-017 — nome já esclarecido e formalizado após aquele achado) |
| Marketing/Growth | IMG | (todas) | NOT_SCOPED |
| Dados/BI | IDAT | (todas) | NOT_SCOPED — coberto hoje apenas indiretamente pelas Collections/Services reais de `apps/web`, nunca por um agente |
| Segurança/Governança | ISEC | monitoramento, auditoria, controles | **IMPLEMENTED, distribuído** — não como módulo único `ISEC`, mas como a soma de Policy Layer + Permission Model + Client Guard (`GOVERNANCE-FREEZE.md` §14, decisão preservada, não revisitada aqui) |
| Administrativo | IADM | (todas) | NOT_SCOPED |

**Nenhum agente novo foi criado ou proposto nesta missão** (restrição explícita do enunciado, seção
23) — a tabela acima é inventário de capacidades, não uma lista de trabalho de implementação.

## 5. Ciclo de vida de uma CAPABILITY (proposto, reaproveitando o já existente)

Reaproveita integralmente o ciclo `STATUS_WORKFLOW` já implementado (`isaWorkflowCapability.js`),
generalizado conceitualmente para qualquer capability (tool ou workflow):

```
NOT_SCOPED → SPECIFICATION → IMPLEMENTED (LOW) → [avaliação de risco/autonomia] → IMPLEMENTED (MEDIUM+)
```

A transição para `IMPLEMENTED` já é gate real em código (`validarCapability`, workflow) — não uma
convenção documental apenas. A transição de autonomia acima de LOW permanece bloqueada
estruturalmente (`GOVERNANCE-FREEZE.md` §3-4) até os pré-requisitos de infraestrutura serem
resolvidos, independentemente de quantas capabilities estejam catalogadas.

## 6. READ + WRITE sem teto artificial (enunciado seção 0, critério de conclusão 13)

Confirmado por leitura de código: **nada na arquitetura atual proíbe estruturalmente uma tool de
escrita** — `toolRegistry.js::registrarTool` já aceita `modo: 'write'` desde sua criação (Missão
007), e a cadeia Policy→Permission→Tool→Service→Audit trata leitura e escrita de forma simétrica em
termos de mecanismo (a diferença de risco vem do `nivelAcao`/`autonomy` declarado, não de uma
bifurcação de código read-only vs. write). O que hoje é 100% leitura é uma **escolha operacional
deliberada** de todas as missões até aqui (nenhuma tool de escrita foi registrada para ICRM/ICON/
IPAD — `AGENT-ACCESS PREFLIGHT`, Missão 033, G-12), não uma limitação arquitetural. Este documento
não libera nenhuma escrita nova — apenas confirma, com evidência de código, que a arquitetura já
comporta WRITE quando o produto decidir, sem exigir uma reforma estrutural.

## Ver também

`TOOL-CAPABILITY-MODEL.md`, `TOOL-REGISTRY.md`, `WORKFLOW-MODEL.md`, `TOOL-VS-WORKFLOW.md`,
`ISA-CAPABILITY-FABRIC.md` (avaliação de uma camada de fabric formal), `ISA-AUTONOMY-MODEL.md`,
`ISA-RISK-MODEL.md`, `AGENT-CATALOG.md`, `GOVERNANCE-FREEZE.md`.
