# IESC — Intelligence Escalas

> **Herda de**: [ISA](ISA.md) (que herda de [IRMA](IRMA.md)). Domínio:
> [`DOMAINS/ESCALAS.md`](../DOMAINS/ESCALAS.md). Ver domínio irmão [IOPS](IOPS.md). Detalhe técnico
> completo: [`IESC-SPECIFICATION.md`](../../IESC-SPECIFICATION.md) e
> [`IESC-IOPS-INTEGRATION.md`](../../IESC-IOPS-INTEGRATION.md) (Missão 006).

## Domínio

Escalas — geração/catálogo de grade (planejamento, proativo, menor risco) cruzado contra os
`atendimentos` reais, para detectar necessidade não coberta.

## Tools (Services)

Leitura real (Missão 006): `escalaEngine.generator.precisaCobertura` (a mesma função usada pelo
IOPS), mais as 8 collections de `iescScope.js` (idênticas às do IOPS, porque IESC invoca diretamente
o núcleo de decisão do IOPS para simular uma recomendação). Escrita: `agent_analises_escala` (própria,
write-once), `timeline_events`. **Nunca** `agent_fila_analise`/`agent_decisoes_cobertura` (exclusivas
do IOPS). Nenhuma tool registrada no Tool Registry ainda (mesma decisão já tomada para o IOPS).

## Fronteiras específicas

Simulação de recomendação (`recomendacaoSimulada`) nunca é gravada como decisão real do IOPS nem
aciona sua autorização — é sempre um artefato rotulado como simulado, dentro da própria auditoria do
IESC. Achado `ausencia_atendimento` é exclusivo do IESC (planejamento) — fora do alcance do IOPS
(que só opera sobre atendimentos já existentes).

## Tool Registry e trigger automático (Missão 007)

Mesma migração do IOPS: `precisaCobertura`/`buscarDisponiveis`/`calcularRanking`/`explicar` agora são
tools registradas (`IESC::<nome>`) chamadas via `chamarTool()` — `iescAgent.js` não foi alterado.
IESC também ganhou um gatilho automático real: `cronAdd` nativo do PocketBase
(`pb_hooks/agent-trigger-iesc.pb.js`, diário às 03h, configurável) enfileira `(paciente_id,
data_alvo=amanhã)` para todo paciente `status="ativo"` em `agent_gatilho_iesc` (migration 227);
`iescIndex.js` ganhou um **modo FILA** contínuo (`iniciarLoop`, `queue.js` generalizado) além do modo
manual original — resolve PD-18 (Missão 006). Ver `docs/ai/MULTIAGENT-WORKFLOW.md`.

## RBAC formal (Missão 007)

A conta técnica do IESC agora carrega `papel_rbac="agente_sistema"` e `agent_id="IESC"`
(`agentes_tecnicos`, migration 226), espelhando o `papelRbac` do Agent Registry
(`iescFoundation.js::registrarIESC()`). Ver `docs/ai/AGENT-RBAC.md`.

## Autonomia atual

**LOW** (`autonomiaAtual = autonomiaMaxima = LOW`, `iescFoundation.js::registrarIESC()`). Mapeado
originalmente em `AUTONOMY-GOVERNANCE.md` §3, agora aplicado em código real. Ver
`AUTONOMY-MATRIX.md` §6/§7 para o estado de shadow do IESC e os limiares numéricos (ainda não
avaliados) de `docs/ai/SHADOW-EXIT-CRITERIA.md` (Missão 007).

## Estado de implementação

**IMPLEMENTADO (shadow/read-only) — Missão 006, gatilho automático desde a Missão 007.** Segundo
agente de domínio a existir em código, e o primeiro a nascer já usando `agent-os-core` desde o
primeiro commit. 34 testes próprios (Missão 006) + 3 testes de integração com o IOPS + 8 testes de
Tool Registry (`engineTools.test.js`, Missão 007). Execução contínua/agendada agora existe (modo
FILA, `iescIndex.js`) além do modo manual em lote original — verificação end-to-end contra um
PocketBase real ainda pendente (PD-21, sem instância disponível nesta sessão).
