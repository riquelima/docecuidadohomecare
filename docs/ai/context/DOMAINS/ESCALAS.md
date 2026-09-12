# Domínio: Escalas (planejamento/grade)

> Herda de [`DOMAINS`](README.md). Agente responsável: [IESC](../AGENTS/IESC.md).
> **Não confundir com Cobertura** (domínio irmão, ver [`COBERTURA.md`](COBERTURA.md)) — são dois
> motores puros e testados separadamente no código real (`escalaEngine` vs. `coverageEngine`).

## Escopo real (CONFIRMADO — `DISCOVERY-SALUTIS.md` §3-4)

Escalas — geração e catálogo de grade (parte "planejamento", proativa, menor risco do domínio
operacional).

Service principal: `escalaEngineService`.

## Por que é um agente separado de Cobertura

`AGENT-TOPOLOGY.md` §2 (nota de desenho): separar planejamento (IESC) de exceção/cobertura em tempo
real (IOPS) evita que um único agente acumule risco de naturezas diferentes — a mesma lógica de
separação de risco que `AUTONOMY-GOVERNANCE.md` formaliza por ação. É recomendação desta missão, não
imposição.

## Fronteiras

- Simulação de grade (`ce.simularCobertura`/`escalaEngine/simulator.js`) já é "sem gravar no banco"
 por desenho do próprio Engine — ação LOW por natureza.
- Lê Plano Assistencial (IPAD) e Contratos (ICON) para respeitar vigência.

## Estado de automação

**IMPLEMENTADO (shadow/read-only) — Missão 006, com gatilho automático desde a Missão 007.** IESC
(`../AGENTS/IESC.md`) roda em modo shadow: lê a grade real
(`escalaEngine.generator.precisaCobertura`, agora via Tool Registry — `docs/ai/TOOL-GOVERNANCE.md`),
cruza contra `atendimentos`, classifica cada (paciente, data, turno) e registra o achado em
`agent_analises_escala` — nunca escreve em nenhuma collection operacional deste domínio. Desde a
Missão 007, um `pb_hook` (`cronAdd`, diário) enfileira automaticamente pacientes ativos para análise
do dia seguinte (`agent_gatilho_iesc`), sem que isso altere a natureza puramente analítica do agente
— nenhuma automação de escrita real (criação/ajuste de grade) foi implementada.
