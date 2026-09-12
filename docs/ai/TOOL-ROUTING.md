# TOOL-ROUTING.md — Pipeline Completo de Roteamento (Missão 020)

> **NOVO.** Visão de conjunto da cadeia completa exigida pelo enunciado da Missão 020:
> `INTENT + ENTITY + CONTEXT → DOMAIN → AGENT → TOOL/CAPABILITY → POLICY → PERMISSION → EXECUTION →
> RESULT → AUDIT`. Cada elo já tinha seu próprio documento — este arquivo é o mapa entre eles, sem
> duplicar conteúdo. Resolve PD-49 (Missão 019).

## 1. A cadeia, elo a elo

| Elo | Onde | Documento | Mudou nesta missão? |
|---|---|---|---|
| INGRESS | `isaIngress.js` | `ISA-FOUNDATION.md` | Não |
| IDENTITY | `isaIdentity.js` | `NETWORK-IDENTITY.md`, `ICRM-IDENTITY.md`, etc. | Não |
| **INTENT** | `isaIntent.js` | — | Não (classificador pré-existente, Missão 011) |
| **ENTITY** (novo eixo) | `isaEntity.js` | `TOOL-CAPABILITY-MODEL.md` §4 | **Sim — novo módulo** |
| **CONTEXT** | `isaContext.js` | `CONTEXT-FOUNDATION.md` | Não |
| **DOMAIN** | `isaRouting.js` | `ISA-ROUTING.md` | Não (zero linha alterada) |
| **AGENT** | `agentRegistry.js` + `isaRouting.js::destinos` | `AGENT-REGISTRY.md` | Não |
| **TOOL/CAPABILITY** (novo eixo) | `isaToolSelection.js` + `toolRegistry.js` (metadado) | `ISA-TOOL-SELECTION.md`, `TOOL-CAPABILITY-MODEL.md` | **Sim — novo mecanismo, PD-49 resolvido** |
| **POLICY** | `policyLayer.js::autorizarExecucaoAutomatica` | `AGENT-GOVERNANCE.md` | Não |
| **PERMISSION** | `clientGuard.js`/`permissionModel.js` | `TOOL-GOVERNANCE.md` | Não |
| **EXECUTION** | `salutisAgentAdapter.js::executarAcaoDeAgente` | `AGENT-OS-FOUNDATION.md` | Não |
| **RESULT** | `isaResponse.js` | Este arquivo §3, `ISA-ORCHESTRATION.md` | Aditivo (2 novos status/categoria) |
| **AUDIT** | `isaAudit.js` | Este arquivo §4 | Aditivo (1 novo campo) |

**Somente dois elos ganharam código novo nesta missão: ENTITY e TOOL/CAPABILITY.** Todo o resto da
cadeia — INGRESS, IDENTITY, INTENT (o classificador em si), CONTEXT, DOMAIN, AGENT, POLICY,
PERMISSION, EXECUTION — é reuso total, zero linha alterada na sua lógica interna (`isaRouting.js` e
`policyLayer.js`/`permissionModel.js` continuam byte-a-byte como estavam). RESULT e AUDIT ganharam
apenas campos/estados aditivos para expressar os dois novos desfechos possíveis
(`TOOL_NAO_IMPLEMENTADO`, `NEEDS_CLARIFICATION`) — nenhuma categoria pré-existente mudou de
significado.

## 2. Por que a cadeia inteira nunca é reimplementada em um lugar só

Cada elo continua sendo dono da sua própria responsabilidade única — nenhum módulo desta missão
"sabe" o que outro faz:

- `isaEntity.js`/`isaOperation.js` não sabem o que é um agente, nem o que é autorização — só
 reconhecem palavras (mesmo desenho de `isaIntent.js`).
- `isaToolSelection.js` não sabe o que é Policy Layer — recebe `agentId` + a classificação e
 devolve um NOME de tool ou um estado explícito de impossibilidade; nunca chama
 `executarAcaoDeAgente` ele mesmo.
- `isaOrchestration.js` é o ÚNICO ponto que conhece AMBOS os lados (a seleção de tool E a execução
 governada) — e mesmo ele delega cada um a um módulo diferente (`isaToolSelection.js` para
 selecionar, `agent-os-core::executarAcaoDeAgente` para executar). Ver `ISA-ORCHESTRATION.md` §2
 para a garantia arquitetural de que a seleção nunca pode contornar a Policy Layer.

## 3. RESULT — os dois novos desfechos, sem alterar os cinco existentes

`isaResponse.js::TIPOS_RESPOSTA` ganha `AMBIGUIDADE` (quando TODOS os destinos ficaram
`NEEDS_CLARIFICATION`); `TOOL_NAO_IMPLEMENTADO` recebe o MESMO tratamento que
`AGENTE_NAO_IMPLEMENTADO`/`SEM_TOOL_DISPONIVEL` já recebiam — todos os três são, do ponto de vista
do usuário da ISA, "a solicitação é legítima mas não há, hoje, capacidade real para atendê-la"
(`pendencias`). `CONFIRMADO`/`PARCIAL`/`ERRO`/`PENDENCIA`/`APROVACAO_NECESSARIA`/
`INFORMACAO_FALTANTE` continuam com exatamente o mesmo significado de antes desta missão.

## 4. AUDIT — candidatas ambíguas, sempre presente (mesmo vazio)

`isaAudit.js::registrarAuditoria` ganha o campo `candidatasAmbiguas` (array de
`{ agentId, dominio, candidatas }`, um item por destino que ficou `NEEDS_CLARIFICATION` naquela
solicitação) — enunciado seção 4: "registrar as candidatas na auditoria". Campo aditivo, `[]` para
toda solicitação sem ambiguidade (ou seja, para toda solicitação processada antes desta missão, se
a auditoria fosse reexecutada hoje).

## 5. Critério de conclusão da missão — rastreamento

Ver `DECISIONS.md` §57-59 para o discovery/decisões/pendências completos e o relatório final da
missão (entregue na conversa) para a checklist ponto a ponto dos 15 itens do enunciado.
