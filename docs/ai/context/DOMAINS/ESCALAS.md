# Domínio: Escalas (planejamento/grade)

> Herda de [`DOMAINS`](README.md). Agente responsável: [IESC](../AGENTS/IESC.md).
> **Não confundir com Cobertura** (domínio irmão, ver [`COBERTURA.md`](COBERTURA.md)) — são dois
> motores puros e separados no código real (`escalaEngine` vs. `coverageEngine`).

## Escopo real (CONFIRMADO)

Escalas — geração e catálogo de grade (parte "planejamento", proativa, menor risco do domínio
operacional).

Service principal: `escalaEngineService`.

## Por que é um agente separado de Cobertura

`AGENT-TOPOLOGY.md` §2 (nota de desenho): separar planejamento (IESC) de exceção/cobertura em tempo
real (IOPS) evita que um único agente acumule risco de naturezas diferentes — a mesma lógica de
separação de risco que `AUTONOMY-GOVERNANCE.md` formaliza por ação. É uma recomendação de desenho,
não uma imposição.

## Fronteiras

- Simulação de grade (`ce.simularCobertura`/`escalaEngine/simulator.js`) já é "sem gravar no banco"
 por desenho do próprio Engine — ação LOW por natureza.
- Lê Plano Assistencial (IPAD) e Contratos (ICON) para respeitar vigência.

## Estado de automação

**IMPLEMENTADO (shadow/read-only), com gatilho automático.** [IESC](../AGENTS/IESC.md) roda em modo
shadow: lê a grade real (`escalaEngine.generator.precisaCobertura`, via Tool Registry —
`docs/ai/TOOL-GOVERNANCE.md`), cruza contra `atendimentos`, classifica cada (paciente, data, turno)
e registra o achado em `agent_analises_escala` — nunca escreve em nenhuma collection operacional
deste domínio. Um `pb_hook` (`cronAdd`, diário) enfileira automaticamente pacientes ativos para
análise do dia seguinte (`agent_gatilho_iesc`), sem que isso altere a natureza puramente analítica
do agente — não há automação de escrita real (criação/ajuste de grade) neste domínio.
