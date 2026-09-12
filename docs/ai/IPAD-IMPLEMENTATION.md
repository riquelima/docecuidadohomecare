# Implementação do IPAD

## 1. Módulos (`apps/agent-runtime/src/`)

| Arquivo | Responsabilidade |
|---|---|
| `ipadScope.js` | Escopo de permissão (Client Guard) — `pacientes`/`documento_vinculos`, ambas `read` |
| `ipadAuthorization.js` | Autorização de ENTIDADE (identidade × paciente) — distinta do Policy Layer |
| `ipadAgent.js` | Núcleo puro — as 5 tools, testável sem PocketBase (DI de `servicos`); `resumirPaciente()` faz a minimização de campos (LGPD) |
| `ipadFoundation.js` | Registro no Agent Registry via `criarFundacaoAgente` (fábrica compartilhada — nenhuma fundação própria) |
| `ipadTools.js` | Wiring das 5 tools no Tool Registry (agent-os-core), todas `recebeIdentidade: true` |
| `ipadIndex.js` | Bootstrap real (conta técnica própria + Services reais via alias) |

Módulos que sustentam o fluxo multiagente (ver `MULTIAGENT-PATIENT-SCALE-FLOW.md` para o racional
completo):

| Arquivo | Responsabilidade |
|---|---|
| `iescAgent.js` | função exportada `identificarLacunasEscala` — compõe funções puras já existentes (`carregarContextoPaciente`, `classificarTurno`), sem reimplementar regra |
| `iopsAgent.js` | função exportada `analisarCoberturaAtendimento` — compõe funções puras já existentes (`carregarContexto`, `avaliarTurno`) |
| `patientFlowTools.js` | registra as duas funções acima como tools reais (`identificarLacunasEscala` no IESC, `analisarCoberturaAtendimento` no IOPS) — cada uma com seu próprio registro no Tool Registry |
| `isa/isaPatientScaleFlow.js` | orquestração da cadeia DEPENDENTE ISA→IPAD→IESC→IOPS — deliberadamente separado de `isaOrchestration.js` (ver `ISA-IPAD-INTEGRATION.md` §3) |

O IPAD é estritamente aditivo sobre a fundação ISA: não remove nem altera comportamento existente
em `iescAgent.js`, `iopsAgent.js`, `index.js` ou `iescIndex.js`, e `agentCredentialsCatalog.js`
apenas ganha a entrada do IPAD, na mesma forma das demais.

## 2. As 5 tools do IPAD (todas `modo: 'read'`, `recebeIdentidade: true`)

| # | Tool | Entrada | Serviço real reutilizado |
|---|---|---|---|
| 1 | `consultarPaciente` | `{ identidade, pacienteId }` | `pacientesService.buscarPorId` |
| 2 | `localizarPaciente` | `{ identidade, criterio: { pacienteId } }` | `pacientesService.buscarPorId` (restrito a id já resolvido) |
| 3 | `consultarStatusPaciente` | `{ identidade, pacienteId }` | idem (campo `status`) |
| 4 | `consultarDadosAutorizados` | `{ identidade, pacienteId }` | idem (subconjunto não-sensível ampliado) |
| 5 | `consultarPendencias` | `{ identidade, pacienteId }` | `documentoVinculosService.listarPorEntidade('pacientes', id)` |

`consultarPaciente` é registrada PRIMEIRO deliberadamente — mesma
convenção do ICON (`iconTools.js`), é a tool que
`isaOrchestration.js::escolherToolDeConsulta` invoca por padrão.

## 3. O fluxo multiagente

Ver `MULTIAGENT-PATIENT-SCALE-FLOW.md` para a arquitetura completa. A decisão de implementação: em
vez de reutilizar `iescAgent.js::analisarPacienteData` (que internamente compõe uma simulação do
núcleo do IOPS via reuso de função em processo — sem um Policy/Tool/Audit trail SEPARADO para o
IOPS, ver `IESC-IOPS-INTEGRATION.md` §1), existem 2 funções dedicadas
(`identificarLacunasEscala` em `iescAgent.js`, `analisarCoberturaAtendimento` em `iopsAgent.js`)
que reaproveitam as MESMAS funções puras internas (`carregarContextoPaciente`, `classificarTurno`,
`carregarContexto`, `avaliarTurno` — zero regra nova, zero duplicação), mas são registradas como
tools SEPARADAS no Tool Registry — cada uma invocada por sua própria chamada a
`executarAcaoDeAgente`, com seu próprio `correlationId`/`actorId`/trilha de auditoria. É isso que
permite à ISA distinguir o resultado de IPAD, IESC e IOPS sem nenhum bypass.

## 4. `ok` de transporte ≠ `ok` de domínio

`executarAcaoDeAgente` retorna `{ ok: true, dados,... }` sempre que a tool executa SEM LANÇAR — mas `ipadAgent.js` (mesma filosofia de toda a fundação ISA) nunca lança por regra de negócio: uma negação de autorização (`ACESSO_NEGADO`) ou um paciente inexistente (`NAO_ENCONTRADO`) são retornados como `{ ok: false, estado,... }` estruturado, não uma exceção. Checar somente `resultadoIpad.ok` (nível de transporte) deixaria a cadeia continuar para IESC/IOPS mesmo quando o IPAD negou o acesso — e a regra é a oposta: se o IPAD não puder executar por falta de dados ou de autorização, a cadeia retorna estado explícito e não inventa resultado. A mesma distinção NÃO se aplica a `identificarLacunasEscala`/`analisarCoberturaAtendimento`: nenhuma das duas embrulha o próprio resultado em `{ ok }` — ou retornam dado diretamente ou lançam (capturado por `executarAcaoDeAgente`), então checar `resultado.ok` (transporte) é suficiente e correto para essas duas etapas.
