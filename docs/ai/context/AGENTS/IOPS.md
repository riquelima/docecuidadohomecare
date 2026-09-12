# IOPS — Intelligence Operações/Cobertura

> **Herda de**: [ISA](ISA.md) (que herda de [IRMA](IRMA.md)). Domínio:
> [`DOMAINS/COBERTURA.md`](../DOMAINS/COBERTURA.md). Ver o domínio irmão [IESC](IESC.md), que invoca
> diretamente o núcleo puro do IOPS para simular recomendações
> (`docs/ai/IESC-IOPS-INTEGRATION.md`), sem que isso altere nem aumente a autonomia do IOPS.

## Domínio

Cobertura de plantão / substituição (exceção, reativo, maior risco do domínio operacional). Ver
domínio irmão [IESC](IESC.md) (planejamento).

## Tools (Services)

Decisão: `coverageService` (via `coverageEngine`/`ranking.js`) — a chamada produz a recomendação,
nunca a grava numa collection operacional. A escrita autorizada em `iopsScope.js` é apenas
`agent_fila_analise` (read/update), `agent_decisoes_cobertura` (read/create) e `timeline_events`
(create). Leitura cross-domínio permitida: `pacientesService` (estado do paciente),
`financeiroAdapter` (custo, nunca decisão de valor).

## Fronteiras específicas

Nunca decide valor financeiro (isso é [IFIN](IFIN.md)). Nunca cancela/encerra atendimento sozinho
(ação HIGH, fora do escopo atual). Identificação de plantão sempre `Cuidadora + Data + Turno`
— nunca conta registro de paciente como plantão (regra de negócio herdada das instruções gerais do
projeto).

## Implementação real (`docs/ai/IOPS-IMPLEMENTATION.md`)

Fluxo: `pb_hooks` (gatilho de evento) → fila (`agent_fila_analise`) → Agent Runtime
(`apps/agent-runtime`) → `coverageEngine` real via Service → decisão registrada em
`agent_decisoes_cobertura` (nunca em `atendimentos`) → auditoria em `timeline_events`. Modo
**SHADOW**: zero side effect, zero LLM, idempotente, com retry e 4 GATES obrigatórios (Fila, Conta
Técnica, Isolamento Shadow, Zero Side Effect).

## Adaptação à fundação multiagente

`iopsAgent.js` (núcleo GATE-4) não participa dessa adaptação: ela vive inteiramente nas bordas, em
`apps/agent-runtime/src/iopsFoundation.js`:

- Registra IOPS no `agent-os-core` (`agentRegistry`) com `camada: DOMINIO`,
 `autonomiaAtual = autonomiaMaxima = LOW`.
- Define o escopo real de permissão (`iopsScope.js`) espelhando as migrations 219-221: leitura nas
 8 collections de domínio (`atendimentos`, `pacientes`, `cuidadoras`, `profissional_clientes`,
 `turnos`, `tipos_atendimento`, `tipos_escala`, `regras_escala`) e acesso apenas a
 `agent_fila_analise` (read/update), `agent_decisoes_cobertura` (read/create) e `timeline_events`
 (create).
- Envolve o cliente PocketBase (`protegerClienteIops`) num proxy fail-closed do Permission Model
 antes de ele ser passado ao código já existente.
- Exige `autorizarExecucaoIops()` (Policy Layer) como primeiro passo de toda execução, antes de
 qualquer I/O — gera `correlationId`/`actorId` e recusa execução se o agente estiver inativo ou a
 ação exceder o nível de autonomia registrado.

## Escopo de leitura em `agent_decisoes_cobertura` (D-023)

A checagem de idempotência (D-011) dentro de `processarItemFila` faz uma **leitura**
(`.getFirstListItem`) em `agent_decisoes_cobertura`, além da escrita. Por isso `iopsScope.js` concede
`['read', 'create']` nessa collection, e não apenas `create` — conceder só `create` faz o Client
Guard recusar a própria checagem de idempotência do agente. Ver `docs/ai/AGENT-GOVERNANCE.md` §10
(achado D-023) e o registro correspondente em `docs/ai/AGENT-REGISTRY.md`.

## Tool Registry

`buscarDisponiveis`/`calcularRanking`/`explicar`/`precisaCobertura` não são chamadas por `import`
direto do bootstrap para o Engine real: são tools registradas (`IOPS::<nome>`,
`apps/agent-runtime/src/engineTools.js`) invocadas via `chamarTool()`. O Tool Registry é sempre
`async` (D-028) — toda chamada a uma tool a partir de `avaliarTurno()` precisa de `await`. Ver
`docs/ai/TOOL-GOVERNANCE.md`.

## RBAC formal

A conta técnica do IOPS carrega `papel_rbac="agente_sistema"` e `agent_id="IOPS"`
(`agentes_tecnicos`, migration 226) — metadado explícito que espelha o `papelRbac` do registro no
Agent Registry (`iopsFoundation.js::registrarIOPS()`). O mecanismo de enforcement é
`is_agente_iops`. Ver `docs/ai/AGENT-RBAC.md`.

## Autonomia atual

**LOW (shadow)**. `docs/ai/SHADOW-EXIT-CRITERIA.md` define os limiares numéricos de saída do
Shadow — ainda não avaliados com dado real.

## Estado de implementação

**IMPLEMENTADO** (shadow). Ver `docs/ai/IOPS-IMPLEMENTATION.md` para detalhe completo.
