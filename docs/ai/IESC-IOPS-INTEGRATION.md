# Fluxo Escala → IESC → Necessidade → IOPS

> **IMPLEMENTADO.** Documenta a única integração direta entre dois agentes de domínio —
> deliberadamente mínima: o suficiente para o fluxo funcionar, sem que nenhum agente altere a
> operação real. Ver `MULTIAGENT-WORKFLOW.md` para a rastreabilidade formal, o registro no Tool
> Registry e o gatilho automático do IESC.

## 1. O fluxo

```
grade configurada (escalaEngine)
 │
 ▼
IESC: precisaCobertura(paciente, data) ← funcao REAL, mesma do IOPS
 │
 ▼
IESC: cruza contra atendimentos reais → classifica turno
 │
 ├─ alinhado / sem_necessidade / ausencia_atendimento → registra e para
 │
 └─ lacuna_parcial → necessidade real detectada
 │
 ▼
 IESC chama DIRETAMENTE carregarContexto()/avaliarTurno() de iopsAgent.js
 (mesmo nucleo, GATE 4 da Missao 004, nao duplicado nem modificado)
 │
 ▼
 coverageEngine (ce.buscarDisponiveis/calcularRanking/explicar) — REAL
 │
 ▼
 recomendacaoSimulada { melhorCandidatoId, score, nivel, ranking, explicacao }
 │
 ▼
 IESC grava UM registro em `agent_analises_escala` (achado + recomendacaoSimulada)
 + UM evento em `timeline_events` (actor: agente:iesc)
```

**Em nenhum ponto deste fluxo**: IESC cria um item em `agent_fila_analise` (a fila real do IOPS);
IESC grava em `agent_decisoes_cobertura` (auditoria exclusiva do IOPS); IESC ou IOPS escrevem em
`atendimentos`/`pacientes`/`cuidadoras`. A "recomendação" é sempre rotulada como **simulada** —
nunca se torna uma decisão real do IOPS, mesmo sendo calculada pelo mesmo código.

## 2. Por que reusar `avaliarTurno`/`carregarContexto` em vez de duplicar a lógica

`avaliarTurno` (em `iopsAgent.js`) é uma função **pura** — recebe
`{ce, ctx, turno}` e retorna um payload de decisão, sem escrever nada. A escrita acontece só em
`processarItemFila`, uma camada acima. Isso significa que IESC pode chamar exatamente a mesma função
que o IOPS chama, obtendo o **mesmo resultado que o IOPS produziria de verdade** para aquele
atendimento/turno, sem nenhuma duplicação de lógica de ranking/disponibilidade e sem risco de as duas
implementações divergirem ao longo do tempo (um bug corrigido em `avaliarTurno` corrige
automaticamente a simulação do IESC também).

## 3. Fidelidade da simulação

Por consumir a mesma função pura, a simulação do IESC não é uma aproximação — é o resultado que o
IOPS produziria se estivesse processando aquele mesmo atendimento pela fila.

## 4. Isolamento entre os dois agentes

Com os dois agentes operando sobre o mesmo atendimento:

- Cada um escreve **somente** na sua própria collection de auditoria (`agent_analises_escala` para
 IESC, `agent_decisoes_cobertura` para IOPS).
- Cada evento em `timeline_events` carrega o `actor` correto (`agente:iesc` ou `agente:iops`) — nunca
 um assume a identidade do outro.
- O IESC nunca toca a fila real (`agent_fila_analise`); só o fluxo de produção do IOPS (via
 `pb_hook`) a alimenta.

## 5. O que este fluxo explicitamente NÃO faz (limitação deliberada)

- **Não faz IESC enfileirar automaticamente uma `lacuna_parcial` para o IOPS processar de verdade.**
 Isso seria um aumento de acoplamento operacional entre os dois agentes (IESC decidindo o que o IOPS
 deve processar) — uma decisão de arquitetura que exige avaliação explícita de risco, não uma
 implementação incidental.
- **Não resolve `ausencia_atendimento`** de forma alguma — é um achado apenas para revisão humana.

## 6. Riscos considerados e descartados

- **Risco de o handoff aumentar autonomia do IOPS "pela porta dos fundos"**: descartado — a
 simulação nunca grava em `agent_decisoes_cobertura` nem aciona `autorizarExecucaoIops()`; o IOPS
 autoriza e grava sua própria decisão real de forma completamente independente, no seu próprio
 fluxo de fila.
- **Risco de acoplamento estrutural indevido (IESC importa arquivo interno do IOPS)**: avaliado e
 aceito conscientemente — `carregarContexto`/`avaliarTurno` são exports públicos e estáveis de
 `iopsAgent.js`, não detalhes de implementação privados. Se este acoplamento crescer (um 3º agente
 precisando do mesmo núcleo), é o sinal para extrair um pacote compartilhado — não antecipado agora
 (regra de três).

## 7. Rastreabilidade e gatilho automático

- **`analise_id`/`decisao_id`** fazem parte dos payloads de `timeline_events.create()` de IESC e
 IOPS respectivamente — cada evento de auditoria referencia explicitamente o registro que o
 originou (`MULTIAGENT-WORKFLOW.md` §2).
- **O IESC tem um gatilho automático real** (`agent-trigger-iesc.pb.js` + `agent_gatilho_iesc`,
 migration 227), em modo shadow, sem nenhuma alteração ao fluxo de decisão em si. Ver
 `MULTIAGENT-WORKFLOW.md` §4 para o mecanismo completo.
- Mesmo com o gatilho, o IESC nunca enfileira uma `lacuna_parcial` para o IOPS processar de verdade:
 o handoff automático permanece fora de escopo, e a fila do IOPS (`agent_fila_analise`) permanece
 intocada pelo IESC em todos os cenários, inclusive no modo FILA.
