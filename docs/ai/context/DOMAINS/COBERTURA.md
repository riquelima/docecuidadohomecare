# Domínio: Cobertura (substituição/exceção)

> Herda de [`DOMAINS`](README.md). Agente responsável: [IOPS](../AGENTS/IOPS.md) — **único domínio
> com implementação real de agente até esta missão** (Missão 004, preservada sem aumento de
> autonomia na Missão 005).

## Escopo real (CONFIRMADO — `DISCOVERY-SALUTIS.md` §3-4)

Cobertura de plantão / substituição — parte "execução/exceção" (reativa, maior risco) do domínio
operacional. Um **plantão** = `Cuidadora + Data + Turno` (regra de negócio herdada das instruções
gerais do projeto — nunca contar registros de paciente como plantão).

Service principal: `coverageService` (motor puro `coverageEngine`, `ranking.js`).

## Estado de implementação (único caso real neste momento)

- **Piloto SHADOW real e testado**:, `docs/ai/IOPS-SHADOW-DESIGN.md`,
 `docs/ai/IOPS-IMPLEMENTATION.md` (Missão 004) — fila → Agent Runtime → `coverageEngine` real via
 Service → decisão registrada em `agent_decisoes_cobertura` → auditoria em `timeline_events`. Zero
 side effect (nunca escreve em `atendimentos`), zero LLM, autonomia LOW.
- **Adaptado à fundação multiagente na Missão 005** sem alterar `iopsAgent.js` (o núcleo já
 testado/GATE-4) — via `apps/agent-runtime/src/iopsFoundation.js`, que registra o agente no
 `agent-os-core` e aplica Permission Model + Policy Layer nas bordas (`index.js`). Ver
 [`IOPS.md`](../AGENTS/IOPS.md) §"Adaptação à fundação".

## Fronteiras

- IOPS nunca decide valor financeiro — só consulta custo via leitura (IFIN decide/escreve).
- IOPS nunca cancela/encerra atendimento sozinho — ação classificada **HIGH**
 (`AUTONOMY-GOVERNANCE.md` §3), fora do escopo do piloto SHADOW.
