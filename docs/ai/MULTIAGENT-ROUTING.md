# Multiagent Routing

> Não confundir com `MULTIAGENT-PATIENT-SCALE-FLOW.md` nem `MULTIAGENT-WORKFLOW.md` — ambos descrevem uma **cadeia dependente** específica, onde o resultado de um agente é insumo do próximo. Este documento descreve o mecanismo **genérico e sempre disponível** de `isaRouting.js`/`isaOrchestration.js`: uma ÚNICA mensagem que menciona mais de um domínio é despachada para TODOS os destinos, cada um resolvido de forma **independente** (nunca uma cadeia, nunca paralelismo silencioso escondido). Código: `apps/agent-runtime/src/isa/isaRouting.js` + `apps/agent-runtime/src/isa/isaOrchestration.js`, onde cada destino também resolve sua PRÓPRIA tool.

## 1. O mecanismo

`isaRouting.js::rotear(envelope)` detecta **TODOS** os domínios mencionados na mensagem
(`detectarDominios`, nunca só o primeiro) e retorna um `estado`:

| Estado | Significado |
|---|---|
| `ROUTED` | Exatamente um domínio detectado |
| `MULTI_DOMAIN` | Mais de um domínio detectado — um `destinos[]`, nunca uma escolha arbitrária de um só |
| `NEEDS_CLARIFICATION` | Nenhum domínio reconhecido |
| `UNSUPPORTED` | Domínio reconhecido mas é uma frente corporativa (MARKETING/RH/JURÍDICO/ADMINISTRATIVO) que nunca resolve a um `agentId` real |

`isaOrchestration.js::invocarAgentes` processa `destinos` **em sequência** (nunca paralelismo
silencioso) e cada destino é **independente** — a falha, pendência ou ambiguidade de um NUNCA
interrompe nem afeta o resultado dos demais.

## 2. Cada domínio resolve sua PRÓPRIA tool

A alternativa descartada — e a razão de PD-49 — era `escolherToolDeConsulta` pegar a primeira tool
`read` de CADA agente, ignorando a mensagem. Com essa regra, "Mostre a proposta e o contrato."
rotearia corretamente para `[ICRM, ICON]`, mas o ICRM invocaria sempre `consultarLead` (nunca
`consultarProposta`) e o ICON sempre `consultarContrato` — a tool certa por acaso da ordem de
registro, não por entender a mensagem.

Com `isaToolSelection.js` (`ISA-TOOL-SELECTION.md`), cada destino recebe a MESMA lista de
`entidadesDetectadas`/`operacoesDetectadas` (classificada uma única vez, ao nível da mensagem
inteira, em `isaCore.js`) e filtra por SUAS PRÓPRIAS tools — o ICRM nunca vê as tools do ICON e
vice-versa (`listarToolsDoAgente(agentId)` é escopado por agente). Cada domínio de destino faz sua
própria seleção de tool: a mecânica de roteamento em si (`isaRouting.js`) não muda, só a resolução
de tool DENTRO de cada destino já roteado.

```
"Mostre a proposta e o contrato."
 │
 ▼
isaRouting.rotear() -> MULTI_DOMAIN, destinos=[{CRM,ICRM},{CONTRACTS,ICON}]
 │
 ▼ (mesma classificação de entidade para a mensagem inteira)
entidadesDetectadas = [PROPOSTA, CONTRATO]
 │
 ├─> ICRM: filtra suas tools por entidade ∈ {PROPOSTA,CONTRATO} -> só "consultarProposta" bate -> SELECIONADA
 └─> ICON: filtra suas tools por entidade ∈ {PROPOSTA,CONTRATO} -> só "consultarContrato" bate -> SELECIONADA
 │
 ▼ (cada um executa e resulta INDEPENDENTEMENTE — ver isaOrchestration.js)
resultadosInvocacao = [ICRM: OK/consultarProposta, ICON: OK/consultarContrato]
```

## 3. O que NUNCA muda neste mecanismo

- **Nenhuma cadeia é construída aqui.** Se um domínio futuro precisar do resultado de outro
 (ICRM→ICON→IDOC, mencionado como mecanismo futuro em `ICRM-TOOLS.md`), isso continua sendo um
 fluxo DEDICADO como `isaPatientScaleFlow.js` (`MULTIAGENT-PATIENT-SCALE-FLOW.md`) — nunca uma
 extensão implícita deste roteamento genérico.
- **Ambiguidade em um destino nunca "contamina" outro.** Se a mensagem multi-domínio for ambígua
 para o ICRM mas inequívoca para o ICON, o resultado é parcial: um `NEEDS_CLARIFICATION`, um `OK`
 — nunca os dois tratados como falha geral.
- **Policy/Permission continuam por destino** — a seleção de tool nunca decide autorização
 (`ISA-TOOL-SELECTION.md` §4).
