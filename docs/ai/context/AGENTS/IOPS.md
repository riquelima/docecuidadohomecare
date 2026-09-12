# IOPS — Intelligence Operações/Cobertura

> **Herda de**: [ISA](ISA.md) (que herda de [IRMA](IRMA.md)). Domínio:
> [`DOMAINS/COBERTURA.md`](../DOMAINS/COBERTURA.md). Implementado na Missão 004, preservado e
> adaptado — não expandido — na Missão 005. **Desde a Missão 006 não é mais o único agente real** —
> ver domínio irmão [IESC](IESC.md), que invoca diretamente o núcleo puro do IOPS para simular
> recomendações (`docs/ai/IESC-IOPS-INTEGRATION.md`), sem que isso altere nem aumente a autonomia do
> IOPS.

## Domínio

Cobertura de plantão / substituição (exceção, reativo, maior risco do domínio operacional). Ver
domínio irmão [IESC](IESC.md) (planejamento).

## Tools (Services)

Escrita: `coverageService` (via `coverageEngine`/`ranking.js`). Leitura cross-domínio permitida:
`pacientesService` (estado do paciente), `financeiroAdapter` (custo, nunca decisão de valor).

## Fronteiras específicas

Nunca decide valor financeiro (isso é [IFIN](IFIN.md)). Nunca cancela/encerra atendimento sozinho
(ação HIGH, fora do escopo do piloto). Identificação de plantão sempre `Cuidadora + Data + Turno`
— nunca conta registro de paciente como plantão (regra de negócio herdada das instruções gerais do
projeto).

## Implementação real (Missão 004 — `docs/ai/IOPS-IMPLEMENTATION.md`)

Fluxo: `pb_hooks` (gatilho de evento) → fila (`agent_fila_analise`) → Agent Runtime
(`apps/agent-runtime`) → `coverageEngine` real via Service → decisão registrada em
`agent_decisoes_cobertura` (nunca em `atendimentos`) → auditoria em `timeline_events`. Modo
**SHADOW**: zero side effect, zero LLM, idempotente, com retry e 4 GATES obrigatórios (Fila, Conta
Técnica, Isolamento Shadow, Zero Side Effect). 20 testes originais (Missão 004), todos preservados
sem alteração nesta missão.

## Adaptação à fundação multiagente (Missão 005)

`iopsAgent.js` (núcleo GATE-4) **não foi alterado**. A adaptação vive inteiramente nas bordas, em
`apps/agent-runtime/src/iopsFoundation.js`:

- Registra IOPS no `agent-os-core` (`agentRegistry`) com `camada: DOMINIO`,
 `autonomiaAtual = autonomiaMaxima = LOW`.
- Define o escopo real de permissão (`iopsScope.js`) espelhando exatamente as migrations 219-221
 (leitura em `atendimentos/pacientes/cuidadoras/...`, escrita apenas em `agent_fila_analise`
 (read/update), `agent_decisoes_cobertura` (create), `timeline_events` (create)).
- Envolve o cliente PocketBase (`protegerClienteIops`) num proxy fail-closed do Permission Model
 antes de ele ser passado ao código já existente.
- Exige `autorizarExecucaoIops()` (Policy Layer) como primeiro passo de toda execução, antes de
 qualquer I/O — gera `correlationId`/`actorId` e recusa execução se o agente estiver inativo ou a
 ação exceder o nível de autonomia registrado.

Resultado: 20 testes originais + 11 novos testes de fundação (`iopsFoundation.test.js`) = 31/31
passando, zero regressão, autonomia continua LOW.

## Correção de escopo (Missão 006 — D-023)

`iopsScope.js` concedia apenas `agent_decisoes_cobertura: ['create']`, mas a checagem de idempotência
real (D-011) dentro de `processarItemFila` também faz uma **leitura** (`.getFirstListItem`) nessa
mesma collection — nunca antes exercitado por um teste de ponta a ponta através do Client Guard real.
Corrigido para `['read', 'create']`, com teste de regressão. Ver `docs/ai/AGENT-GOVERNANCE.md` §10 e
`docs/governanca/DECISIONS.md` D-023 para o relato completo do achado.

## Tool Registry (Missão 007)

`buscarDisponiveis`/`calcularRanking`/`explicar`/`precisaCobertura` deixaram de ser chamadas por
`import` direto do bootstrap para o Engine real — agora são tools registradas
(`IOPS::<nome>`, `apps/agent-runtime/src/engineTools.js`) chamadas via `chamarTool()`.
**`iopsAgent.js` não foi alterado** para esta migração (mesmo padrão de bordas de D-018/Missão 005) —
exceto pela correção pontual do achado D-028 (mismatch síncrono/assíncrono entre o Tool Registry,
sempre `async`, e chamadas sem `await` em `avaliarTurno()`, corrigido com um `await` mínimo). Ver
`docs/ai/TOOL-GOVERNANCE.md`.

## RBAC formal (Missão 007)

A conta técnica do IOPS agora carrega `papel_rbac="agente_sistema"` e `agent_id="IOPS"`
(`agentes_tecnicos`, migration 226) — metadado explícito que espelha o `papelRbac` também presente no
registro do Agent Registry desde esta missão (`iopsFoundation.js::registrarIOPS()`). O mecanismo real
de enforcement (`is_agente_iops`) não mudou. Ver `docs/ai/AGENT-RBAC.md`.

## Autonomia atual

**LOW (shadow)** — inalterada desde a Missão 004. Nenhum aumento de autonomia nesta missão (proibido
explicitamente pelo enunciado). `docs/ai/SHADOW-EXIT-CRITERIA.md` (Missão 007) define os limiares
numéricos de saída do Shadow — ainda não avaliados com dado real.

## Estado de implementação

**IMPLEMENTADO** (único caso real). Ver `docs/ai/IOPS-IMPLEMENTATION.md` para detalhe completo.
