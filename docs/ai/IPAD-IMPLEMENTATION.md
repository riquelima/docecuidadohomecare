# IPAD-IMPLEMENTATION.md — Implementação Real do IPAD (Missão 018)

## 1. Módulos (todos novos, `apps/agent-runtime/src/`)

| Arquivo | Responsabilidade |
|---|---|
| `ipadScope.js` | Escopo de permissão (Client Guard) — `pacientes`/`documento_vinculos`, ambas `read` |
| `ipadAuthorization.js` | Autorização de ENTIDADE (identidade × paciente) — distinta do Policy Layer |
| `ipadAgent.js` | Núcleo puro — as 5 tools, testável sem PocketBase (DI de `servicos`); `resumirPaciente()` faz a minimização de campos (LGPD) |
| `ipadFoundation.js` | Registro no Agent Registry via `criarFundacaoAgente` (fábrica compartilhada, Missão 016/017 — nenhuma fundação própria) |
| `ipadTools.js` | Wiring das 5 tools no Tool Registry (agent-os-core), todas `recebeIdentidade: true` |
| `ipadIndex.js` | Bootstrap real (conta técnica própria + Services reais via alias) |

Módulos adicionais, para o primeiro fluxo multiagente (enunciado, seção 9 —
ver `MULTIAGENT-PATIENT-SCALE-FLOW.md` para o racional completo):

| Arquivo | Responsabilidade |
|---|---|
| `iescAgent.js` (aditivo) | nova função exportada `identificarLacunasEscala` — compõe funções puras já existentes (`carregarContextoPaciente`, `classificarTurno`), sem reimplementar regra |
| `iopsAgent.js` (aditivo) | nova função exportada `analisarCoberturaAtendimento` — compõe funções puras já existentes (`carregarContexto`, `avaliarTurno`) |
| `patientFlowTools.js` (novo) | registra as duas funções acima como tools reais (`identificarLacunasEscala` no IESC, `analisarCoberturaAtendimento` no IOPS) — cada uma com seu próprio registro no Tool Registry |
| `isa/isaPatientScaleFlow.js` (novo) | orquestração da cadeia DEPENDENTE ISA→IPAD→IESC→IOPS — deliberadamente separado de `isaOrchestration.js` (ver `ISA-IPAD-INTEGRATION.md` §3) |

Nenhum módulo das Missões 011-017 foi alterado, com 4 exceções
estritamente aditivas (nenhuma linha existente removida ou modificada):
`iescAgent.js`, `iopsAgent.js` (nova função cada), `index.js` (bootstrap
IOPS — 2 linhas: import + 1 chamada de registro de tool),
`iescIndex.js` (idem). `agentCredentialsCatalog.js` ganhou 1 entrada nova
(IPAD), mesma forma das 3 já existentes. Em particular,
`isaRouting.js::MAPA_DOMINIO_AGENTE.PATIENTS = 'IPAD'` **já existia desde
a Missão 011** — o roteamento de PATIENTS para IPAD não precisou de
NENHUMA linha nova (ver `isaRoutingPatients.test.js`, prova direta).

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

## 3. Segunda parte da implementação — o primeiro fluxo multiagente (seção 9 do enunciado)

Ver `MULTIAGENT-PATIENT-SCALE-FLOW.md` para a arquitetura completa. Resumo
da decisão de implementação: em vez de reutilizar
`iescAgent.js::analisarPacienteData` (que internamente já compõe uma
simulação do núcleo do IOPS via reuso de função em processo — sem um
Policy/Tool/Audit trail SEPARADO para o IOPS, ver `IESC-IOPS-INTEGRATION.md`
§1), foram criadas 2 funções NOVAS e ADITIVAS
(`identificarLacunasEscala` em `iescAgent.js`, `analisarCoberturaAtendimento`
em `iopsAgent.js`) que reaproveitam as MESMAS funções puras internas
(`carregarContextoPaciente`, `classificarTurno`, `carregarContexto`,
`avaliarTurno` — zero regra nova, zero duplicação), mas são registradas
como tools SEPARADAS no Tool Registry — cada uma invocada por sua própria
chamada a `executarAcaoDeAgente`, com seu próprio `correlationId`/
`actorId`/trilha de auditoria. Isso é o que permite à ISA distinguir o
resultado de IPAD/IESC/IOPS (enunciado, seção 10) sem nenhum bypass
(enunciado, seção 6).

## 4. Achado de correção — `ok` de transporte ≠ `ok` de domínio

Durante a implementação de `isaPatientScaleFlow.js`, foi identificado que
`executarAcaoDeAgente` retorna `{ ok: true, dados,... }` sempre que a
tool executa SEM LANÇAR — mas `ipadAgent.js` (mesma filosofia de toda a
fundação ISA) nunca lança por regra de negócio: uma negação de
autorização (`ACESSO_NEGADO`) ou um paciente inexistente
(`NAO_ENCONTRADO`) são retornados como `{ ok: false, estado,... }`
estruturado, não uma exceção. Checar somente `resultadoIpad.ok` (nível de
transporte) deixaria a cadeia continuar para IESC/IOPS mesmo quando o
IPAD negou o acesso — exatamente o que a seção 7 do enunciado proíbe
("se IPAD não puder executar por falta de dados/autorização: retornar
estado explícito. Não inventar resultado."). Corrigido verificando
`resultadoIpad.ok && resultadoIpad.dados && resultadoIpad.dados.ok === true`
antes de prosseguir — comportamento provado explicitamente pelo teste
"IPAD nega no nível de DOMÍNIO... prova da correção aplicada"
(`isaPatientScaleFlow.test.js`). A mesma distinção NÃO se aplica a
`identificarLacunasEscala`/`analisarCoberturaAtendimento`: nenhuma das
duas embrulha o próprio resultado em `{ ok }` — ou retornam dado
diretamente ou lançam (capturado por `executarAcaoDeAgente`), então
checar `resultado.ok` (transporte) já é suficiente e correto para essas
duas etapas.

## 5. Testes — evidência de execução real

62 testes novos, 7 suítes:

| Suíte | Testes | Cobre |
|---|---|---|
| `ipadFoundation.test.js` | 10 | Registro via fábrica compartilhada, kill switch, Policy Layer, Client Guard |
| `ipadAuthorization.test.js` | 11 | Matriz de acesso por tipo de identidade (interno/próprio/cruzado/não reconhecido) |
| `ipadAgent.test.js` | 15 | As 5 tools com Services FAKE — inclui asserções LGPD explícitas (diagnóstico/CPF nunca aparecem em `JSON.stringify` de nenhuma saída) |
| `ipadTools.test.js` | 3 | Tool Registry — registro, `recebeIdentidade`, idempotência |
| `isaRoutingPatients.test.js` | 4 | Prova de que `isaRouting.js` não precisou de NENHUMA linha nova |
| `patientScaleFlowAgents.test.js` | 8 | As 2 novas funções puras (IESC/IOPS) + registro das 2 novas tools |
| `isaPatientScaleFlow.test.js` | 11 | E2E completo da cadeia dependente — caminho feliz, zero lacunas, falha de transporte (kill switch), falha de domínio (prova da correção §4), falha do IESC, falha parcial do IOPS, critério ausente, timeout, agente indisponível, zero side effects com código real |

Suíte pré-existente (51 arquivos de `agent-runtime` + 10 de
`agent-os-core`, Missões 002-017) reconfirmada sem regressão, executada em
lotes (limite de tempo do shell do dispositivo): 122+110+99+142 = 473
testes em `agent-runtime`, 105 em `agent-os-core`. **Total: 578 testes
passando no monorepo** (516 pré-existentes + 62 novos desta missão), zero
falhas.
