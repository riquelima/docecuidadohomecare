# IESC — Intelligence Escalas

> **Herda de**: [ISA](ISA.md) (que herda de [IRMA](IRMA.md)). Domínio:
> [`DOMAINS/ESCALAS.md`](../DOMAINS/ESCALAS.md). Ver domínio irmão [IOPS](IOPS.md). Detalhe técnico
> completo: [`IESC-SPECIFICATION.md`](../../IESC-SPECIFICATION.md) e
> [`IESC-IOPS-INTEGRATION.md`](../../IESC-IOPS-INTEGRATION.md).

## Domínio

Escalas — geração/catálogo de grade (planejamento, proativo, menor risco) cruzado contra os
`atendimentos` reais, para detectar necessidade não coberta.

## Tools (Services)

Leitura: `escalaEngine.generator.precisaCobertura` (a mesma função usada pelo
IOPS), mais as 8 collections de `iescScope.js` (idênticas às do IOPS, porque IESC invoca diretamente
o núcleo de decisão do IOPS para simular uma recomendação). Escrita: `agent_analises_escala` (própria,
write-once), `timeline_events`. **Nunca** `agent_fila_analise`/`agent_decisoes_cobertura` (exclusivas
do IOPS).

## Fronteiras específicas

Simulação de recomendação (`recomendacaoSimulada`) nunca é gravada como decisão real do IOPS nem
aciona sua autorização — é sempre um artefato rotulado como simulado, dentro da própria auditoria do
IESC. Achado `ausencia_atendimento` é exclusivo do IESC (planejamento) — fora do alcance do IOPS
(que só opera sobre atendimentos já existentes).

## Tool Registry e gatilho automático

Como no IOPS, `precisaCobertura`/`buscarDisponiveis`/`calcularRanking`/`explicar` são tools
registradas (`IESC::<nome>`) chamadas via `chamarTool()`, sem que `iescAgent.js` participe dessa
indireção. O gatilho automático é um `cronAdd` nativo do PocketBase
(`pb_hooks/agent-trigger-iesc.pb.js`, diário às 03h, configurável): ele enfileira `(paciente_id,
data_alvo=amanhã)` para todo paciente `status="ativo"` em `agent_gatilho_iesc` (migration 227).
`iescIndex.js` oferece um **modo FILA** contínuo (`iniciarLoop`, `queue.js` generalizado) além do
modo manual em lote. Ver `docs/ai/MULTIAGENT-WORKFLOW.md`.

## RBAC formal

A conta técnica do IESC carrega `papel_rbac="agente_sistema"` e `agent_id="IESC"`
(`agentes_tecnicos`, migration 226), espelhando o `papelRbac` do Agent Registry
(`iescFoundation.js::registrarIESC()`). Ver `docs/ai/AGENT-RBAC.md`.

## Autonomia atual

**LOW** (`autonomiaAtual = autonomiaMaxima = LOW`, `iescFoundation.js::registrarIESC()`) — o nível
mapeado em `AUTONOMY-GOVERNANCE.md` §3 é o que o código aplica. Ver `AUTONOMY-MATRIX.md` §6/§7 para
o estado de shadow do IESC e os limiares numéricos (ainda não avaliados) de
`docs/ai/SHADOW-EXIT-CRITERIA.md`.

## Estado de implementação

**IMPLEMENTADO (shadow/read-only), com gatilho automático.** Há execução contínua/agendada (modo
FILA, `iescIndex.js`) além do modo manual em lote — a verificação end-to-end contra um PocketBase
real permanece pendente (PD-21).
