# TOOL-VS-WORKFLOW.md — Missão 022 (Workflow Decision Engine, PD-50)

> Enunciado secão 5: "definir uma regra objetiva... não criar heurísticas
> arbitrárias, registrar a regra." Este documento É o registro dessa
> regra — `isaDecisionEngine.js` só implementa o que está escrito aqui.

## A regra (única, objetiva, baseada em dado já existente)

A ISA **nunca** decide TOOL vs WORKFLOW a partir do texto da mensagem em
si — ela reusa um sinal que já existe e já é confiável desde a Missão
011/020: **o estado de roteamento de domínio** (`isaRouting.js::rotear`).

| `decisaoRoteamento.estado` | Significado (já existente) | Decisão desta missão |
|---|---|---|
| `ROUTED` | Exatamente 1 domínio/agente reconhecido na mensagem | **DIRECT_TOOL** (com uma checagem grosseira de `TOOL_NOT_IMPLEMENTED`, ver abaixo) |
| `MULTI_DOMAIN` | 2+ domínios/agentes reconhecidos | Tenta selecionar um **WORKFLOW** IMPLEMENTED que cubra integralmente os agentes roteados (ver `WORKFLOW-SELECTION.md`) |
| `NEEDS_CLARIFICATION` | O próprio roteamento já não confiou (nenhuma palavra-chave de domínio) | **NEEDS_CLARIFICATION** (passthrough — nada novo a decidir) |
| `UNSUPPORTED` | Domínio reconhecido mas é frente corporativa de IRMA, não agente ISA | **UNSUPPORTED** (passthrough) |

Por que isso é objetivo e não uma heurística nova: `isaRouting.js` já
determinava "quantos domínios essa mensagem toca" desde antes desta
missão (Missão 011, generalizado na Missão 020 para `MULTI_DOMAIN`); esta
missão apenas dá um NOME (`DIRECT_TOOL`/`WORKFLOW`) a uma distinção que já
existia em produção, em vez de inventar uma nova forma de contar domínios.

## Os três exemplos do enunciado (secão 5), verificados contra o código real

| Mensagem | Entidades detectadas | Domínios roteados | Decisão |
|---|---|---|---|
| "Mostre o status do lead." | `LEAD` | `CRM` (1 domínio) → `ROUTED` | **DIRECT_TOOL** |
| "Mostre a proposta e o contrato correspondente." | `PROPOSTA`, `CONTRATO` | `CRM`+`CONTRACTS` (2 domínios, keywords `proposta`/`contrato` já existentes em `isaRouting.js`) → `MULTI_DOMAIN` | **WORKFLOW** (`ICRM_CONTRATO_VIA_PROPOSTA`) |
| "Verifique o paciente e a cobertura da escala." | `PACIENTE`, `ESCALA`, `COBERTURA` | `PATIENTS`+`SCALE`+`OPERATIONS` (3 domínios, keywords `paciente`/`escala`/`cobertura` já existentes) → `MULTI_DOMAIN` | **WORKFLOW** (`PATIENT_SCALE_COVERAGE_CHAIN`) |

Confirmado por execução real (não suposição): `node -e` contra
`isaRouting.js::rotear` e `isaEntity.js::classificarEntidades` durante o
discovery desta missão reproduziu exatamente esta tabela antes de
qualquer teste ser escrito.

## TOOL_NOT_IMPLEMENTED (dentro do caminho DIRECT_TOOL)

Uma checagem GROSSEIRA, deliberadamente mais simples que
`isaToolSelection.js` (que resolve QUAL tool dentro de um agente
multi-tool — responsabilidade que permanece 100% dela, nunca duplicada
aqui):

```
agente = obterAgente(destino.agentId)
se agente não existe → TOOL_NOT_IMPLEMENTED
se agente existe mas listarToolsDoAgente(agentId) está vazio → TOOL_NOT_IMPLEMENTED
caso contrário → DIRECT_TOOL (isaToolSelection.js decide qual tool)
```

## WORKFLOW_NOT_IMPLEMENTED (dentro do caminho MULTI_DOMAIN)

Ver `WORKFLOW-SELECTION.md` para a regra completa de elegibilidade —
resumo: se nenhum workflow com `capability.status === 'IMPLEMENTED'` tem
todos os seus `requiredAgents` presentes nos destinos já roteados,
a decisão é `WORKFLOW_NOT_IMPLEMENTED`. **Nunca** há fallback silencioso
para tool parcial (enunciado secão 7) — a ISA declara explicitamente que
não tem capacidade, em vez de responder com metade da informação como se
fosse a resposta completa.

## O que esta regra deliberadamente NÃO faz

- Não analisa o verbo/intent para decidir TOOL vs WORKFLOW — `intent` só
 entra depois, como sinal de RANKING entre workflows candidatos (quando
 já se sabe que é MULTI_DOMAIN), nunca para decidir SE é workflow.
- Não conta "quantas entidades" a mensagem menciona para decidir — duas
 entidades do MESMO domínio (ex.: "proposta" e "lead", ambas CRM) geram
 `ROUTED` (1 domínio), não `MULTI_DOMAIN`, e portanto continuam
 DIRECT_TOOL. A contagem que importa é de DOMÍNIOS roteados, não de
 entidades.
- Não inventa um workflow para uma combinação de domínios sem um
 candidato `IMPLEMENTED` registrado — vira `WORKFLOW_NOT_IMPLEMENTED`,
 nunca uma tentativa de "adivinhar" um workflow parecido.
