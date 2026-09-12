# TOOL-REGISTRY.md — Referência do Tool Registry (`agent-os-core`)

> **IMPLEMENTADO.** Código: `apps/agent-os-core/src/toolRegistry.js`. Testes:
> (14 testes).

## Princípio central

Uma **tool é sempre uma referência a uma função já existente** (Service/Engine real via Service) —
nunca uma reimplementação. Mesma regra já registrada em `ARCHITECTURE-IRMA-ISA.md` §4 ("um tool de
agente é, na prática, uma função de Service já existente exposta através de um gateway") e
`AGENT-TOPOLOGY.md` §6 (tabela de tools por agente). Este registro formaliza apenas a **allowlist**
(quem pode chamar o quê) — não decide autonomia (isso é o Policy Layer, ver
[`AGENT-GOVERNANCE.md`](AGENT-GOVERNANCE.md)) e não guarda estado de negócio.

## API

- **`registrarTool(agentId, nome, executar, { modo = 'read', descricao = '', recebeIdentidade =
 false, intent = null, entity = null, operation = null })`** — `executar` deve ser uma função (a
 função de Service real). Lança se `executar` não for função, ou se `agentId::nome` já estiver
 registrado. `modo` é metadado descritivo (`'read'|'write'`) para observabilidade — a checagem de
 permissão real acontece em `clientGuard.js`/`permissionModel.js` quando a tool acessa dado via
 PocketBase. `recebeIdentidade` (Missão 016) e `intent`/`entity`/`operation` (Missão 020, ver
 abaixo) são metadados descritivos adicionais, todos opcionais.
- **`chamarTool(agentId, nome,...args)`** — `async`. Fail-closed: lança
 `"tool '<nome>' não registrada para o agente '<agentId>'"` se a chave exata não existir — nunca há
 fallback implícito para uma função "parecida" ou global.
- **`listarToolsDoAgente(agentId)`** — array das tools registradas para aquele agente.
- **`obterTool(agentId, nome)`** — o registro completo de UMA tool (com todos os metadados,
 incluindo `toolId`), ou `null` se não registrada.
- **`_resetParaTeste`** — limpa o registro. Uso exclusivo de teste.

## Chave de registro

`${agentId}::${nome}` — a mesma tool (mesmo nome) pode existir para agentes diferentes apontando
para funções diferentes (ex.: cada agente de domínio só registra as tools do seu próprio Service,
conforme a tabela de `AGENT-TOPOLOGY.md` §6). Desde a Missão 020, esta mesma chave é exposta como
`toolId` no objeto retornado por `obterTool`/`listarToolsDoAgente` — não é um campo novo armazenado,
é a mesma string, só disponibilizada como leitura para quem precisa de um identificador estável
(ex.: auditoria de candidatas ambíguas, `isaAudit.js::candidatasAmbiguas`).

## Estado de uso na Missão 005

Registrado apenas como componente de fundação — **nenhuma tool foi efetivamente registrada** (IOPS
continua chamando `coverageEngine` via Service diretamente dentro de `iopsAgent.js`, não através do
Tool Registry, para preservar o núcleo já testado sem alteração — ver
[`AGENTS/IOPS.md`](context/AGENTS/IOPS.md)). Migrar a chamada real do IOPS para passar pelo Tool
Registry continuou candidato de próxima missão até a Missão 006.

## Estado de uso na Missão 006

O **Salutis Agent Adapter** (`salutisAgentAdapter.js`, `AGENT-OS-FOUNDATION.md` §2) é o **primeiro
código a efetivamente chamar `chamarTool(agentId, tool,...args)`** em um caminho governado completo
(Policy Layer → Tool Registry → timeout/retry/idempotência) — comprovado pelos 10 testes de
`salutisAgentAdapter.test.js`, que registram tools de teste via `registrarTool` e verificam o
fail-closed de tool não registrada. Isto é **apenas o mecanismo do adapter** sendo exercitado — IOPS
e IESC continuam, na Missão 006, chamando `coverageEngine`/`escalaEngine` diretamente por `import`,
sem passar por nenhuma tool registrada para o seu próprio `agentId` (nenhuma tool `IOPS::*` ou
`IESC::*` real foi registrada nesta missão). Migrar essa chamada real para o Tool Registry — o que
tornaria IOPS/IESC também invocáveis via `executarAcaoDeAgente`, e portanto via um futuro shim
OpenClaw — permanece candidato explícito de próxima missão (ver relatório final, seção PRÓXIMA
MISSÃO).

## Estado de uso na Missão 007

**Migração concluída.** IOPS e IESC agora registram suas próprias 4 tools reais
(`buscarDisponiveis`, `calcularRanking`, `explicar`, `precisaCobertura`) via
`registrarToolsEngine(agentId, {ce, precisaCobertura})` (`apps/agent-runtime/src/engineTools.js`),
uma cópia isolada por `agentId` (`IOPS::*` e `IESC::*`), e chamam essas funções exclusivamente através
de `chamarTool` a partir do bootstrap (`index.js`/`iescIndex.js`) — nenhuma linha de
`iopsAgent.js`/`iescAgent.js` foi alterada para isso (a injeção de dependência já existente desde a
Missão 004 tornou a mudança inteiramente de bootstrap). Isto satisfaz o item pendente registrado em
"Estado de uso na Missão 006" acima, e destrava — como consequência direta, não como objetivo desta
missão — a possibilidade de IOPS/IESC serem futuramente invocados via `executarAcaoDeAgente`
(Salutis Agent Adapter), sem que isso tenha sido implementado ou testado nesta missão. Ver
`TOOL-GOVERNANCE.md` para o detalhe completo da migração, incluindo o achado D-028 (mismatch
síncrono/assíncrono, capturado por teste antes de qualquer execução real).

## Estado de uso na Missão 020 (Tool Capability Model)

`registrarTool(agentId, nome, executar, opts)` ganha três novos campos OPCIONAIS em `opts`, todos
com default `null`: **`intent`** (um valor de `isaIntent.js::INTENCOES`), **`entity`** (um código de
entidade de negócio, definido pelo próprio agente de domínio — o Tool Registry não valida nem
conhece a lista possível de valores) e **`operation`** (refina `entity` quando mais de uma tool do
mesmo agente compartilha a mesma entidade). Cada tool também passa a expor **`toolId`**
(somente-leitura, sempre `${agentId}::${nome}` — a mesma chave interna do Map, nunca um campo
armazenado à parte).

**Puramente aditivo** — mesma garantia já dada para `recebeIdentidade` na Missão 016: nenhuma
chamada existente de `registrarTool` (IOPS/IESC via `engineTools.js`) declara os três novos campos,
então para elas continuam `null`, exatamente como antes desta missão. O Tool Registry continua sem
saber NADA sobre como esses metadados são usados — quem os consome é `isaToolSelection.js`
(`ISA-TOOL-SELECTION.md`), um módulo novo do `agent-runtime`, nunca este pacote genérico. Ver
`TOOL-CAPABILITY-MODEL.md` para o detalhe completo do modelo e o racional de cada campo.

Resolve PD-49 (Missão 019: "a seleção de tool do roteamento genérico da ISA nunca de fato seleciona
por conteúdo da mensagem") em conjunto com `isaEntity.js`/`isaOperation.js`/`isaToolSelection.js`.
