# ISA-CAPABILITY-FABRIC.md — Missão 037C: a Fabric já existe, distribuída

> Resposta direta à pergunta do enunciado (seção 18): **"avaliar explicitamente se precisamos
> formalizar uma camada/fabric de capabilities entre ISA e agents/tools."** Conclusão, com evidência
> de código: **não.** A fabric conceitual pedida já existe hoje, distribuída em módulos reais e
> testados — criar um módulo único `capabilityFabric.js` seria exatamente o tipo de "capability
> fabric paralelo" que o enunciado (seção 28) proíbe explicitamente quando o existente pode evoluir.

## 1. O modelo conceitual pedido

```
ISA
 ↓
CAPABILITY FABRIC
 ├── capability catalog
 ├── capability eligibility
 ├── required inputs
 ├── preconditions
 ├── risk
 ├── autonomy
 ├── permission
 ├── approval
 └── routing
 ↓
AGENT
 ↓
TOOL / WORKFLOW
```

## 2. Mapeamento 1:1 contra código real (DISCOVERY, confirmado por leitura)

| Sub-camada conceitual | Módulo real | Status |
|---|---|---|
| routing | `apps/agent-runtime/src/isa/isaRouting.js` | IMPLEMENTED |
| capability catalog (tool) | `apps/agent-os-core/src/toolRegistry.js` + `isaEntity.js`/`isaOperation.js` | IMPLEMENTED |
| capability catalog (workflow) | `apps/agent-runtime/src/isa/isaWorkflowCapability.js` + `isaWorkflowRegistry.js` | IMPLEMENTED |
| capability eligibility (tool vs. workflow) | `apps/agent-runtime/src/isa/isaDecisionEngine.js` (`TOOL-VS-WORKFLOW.md`) | IMPLEMENTED |
| capability eligibility (qual tool dentro do agente) | `apps/agent-runtime/src/isa/isaToolSelection.js` | IMPLEMENTED |
| capability eligibility (qual workflow entre candidatos) | `apps/agent-runtime/src/isa/isaWorkflowSelection.js` | IMPLEMENTED |
| required inputs / preconditions | `apps/agent-runtime/src/isa/isaWorkflowPreconditions.js` (`ESTRATEGIAS_DERIVACAO`) | IMPLEMENTED |
| risk / autonomy | `capability.risk`/`capability.autonomy` (workflow) + `agentRegistry.js::autonomiaAtual` (teto por agente) | IMPLEMENTED (ver `ISA-AUTONOMY-MODEL.md`/`ISA-RISK-MODEL.md`) |
| permission | `apps/agent-os-core/src/permissionModel.js` + `{agent}Scope.js` | IMPLEMENTED |
| approval | `apps/agent-os-core/src/approvalLayer.js` (rejeição formalizada; concessão em design) | PARCIAL |

Nenhuma célula da tabela está vazia por ausência de mecanismo — todas têm um módulo real
correspondente. O que falta não é a fabric em si, é **um catálogo de leitura agregado** que some
essas peças para fins de relatório/governança (ver §3) — nunca uma nova camada de decisão em
runtime.

## 3. O que genuinamente falta: um CATÁLOGO DE LEITURA, não uma fabric nova

A única lacuna real identificada (`ARCHITECTURAL-RISKS.md` RT-003, "observabilidade fragmentada"):
não existe hoje uma função única que, dado um `capabilityId`, some as 9 sub-camadas acima num único
objeto de resposta para fins de auditoria/relatório/governança (as respostas do enunciado seção 19 —
"quem pode solicitar, quem pode executar, qual risco..." — exigiriam hoje ler 5-6 arquivos
diferentes). Isso é um **relatório derivado, somente leitura**, não uma camada de decisão:
implementável como um script/função de introspecção que itera `listarToolsDoAgente` +
`isaWorkflowRegistry` + `agentRegistry.js` e produz a tabela do enunciado seção 19/31 — candidato de
baixo risco para a próxima missão (ver backlog, seção "NEXT MISSIONS" do relatório executivo). Não
implementado nesta missão porque não é estruturalmente necessário para nenhuma decisão de negócio
pendente — puramente aditivo, sem decisão de produto associada, mas fora do escopo mínimo desta
missão de arquitetura.

## 4. Por que NÃO criar um módulo `capabilityFabric.js` agora

1. **Duplicaria governança já congelada** (`GOVERNANCE-FREEZE.md` — proibido pelo enunciado, seção
 28: "duplicar governança").
2. **Introduziria um segundo caminho de decisão** paralelo a `isaDecisionEngine.js`/
 `isaWorkflowSelection.js`/`isaToolSelection.js` — risco de divergência entre os dois caminhos,
 exatamente a classe de erro que `TOOL-VS-WORKFLOW.md` foi escrito para evitar.
3. **Nenhuma lacuna funcional o justifica** — todas as 9 sub-camadas do modelo conceitual já têm
 implementação real, testada, em produção-piloto.

## 5. Quando reavaliar esta decisão

Se o número de agentes ultrapassar a faixa de ~15-20 (`ARCHITECTURAL-RISKS.md` RT-009, RT-015) e a
varredura linear de `listarToolsDoAgente`/Workflow Registry deixar de ser desprezível em custo, ou
se o catálogo de leitura do §3 evoluir organicamente para precisar de estado próprio (cache,
índice) — nesse ponto, e só nesse ponto, uma fabric real (com estado, não só leitura) se justifica
por evidência de escala, nunca por antecipação.

## Ver também

`ISA-ENTERPRISE-CAPABILITY-MODEL.md`, `TOOL-VS-WORKFLOW.md`, `WORKFLOW-SELECTION.md`,
`ISA-TOOL-SELECTION.md`, `ARCHITECTURAL-RISKS.md` (RT-003, RT-009, RT-015).
