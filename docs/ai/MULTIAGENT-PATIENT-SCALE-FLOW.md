# Multiagent Patient-Scale Flow

> Fluxo **read-only**: consultar a situação de um paciente e verificar a
> escala/cobertura relacionada. É a cadeia em que a ISA orquestra agentes
> onde o resultado de um é insumo do próximo — não uma invocação
> paralela/independente (ver `ISA-IPAD-INTEGRATION.md` §3 para por que
> isso exige um arquivo próprio, não uma extensão de `isaOrchestration.js`).

## 1. Arquitetura

```
ISA -> IPAD (identifica paciente/contexto — tool consultarPaciente)
 -> IESC (identifica lacunas de escala do paciente/data — tool
 identificarLacunasEscala)
 -> IOPS (para cada lacuna, analisa cobertura via coverageEngine —
 tool analisarCoberturaAtendimento)
 -> resultado consolidado -> ISA -> resposta
```

Implementado em `apps/agent-runtime/src/isa/isaPatientScaleFlow.js`,
função `consultarSituacaoPacienteEEscala({ identidade, pacienteId,
dataStr }, opts)`. Cada etapa usa EXCLUSIVAMENTE
`agent-os-core::executarAcaoDeAgente` — a MESMA primitiva que a ISA usa
para qualquer agente de domínio — zero bypass.

## 2. Por que 2 tools próprias, e não reuso de `analisarPacienteData`

`iescAgent.js::analisarPacienteData` compõe, internamente, uma simulação
do núcleo do IOPS via reuso de função **em processo** — sem um Policy
Layer/Tool Registry/Audit trail SEPARADO para o IOPS (o resultado é
rotulado `recomendacaoSimulada`, nunca uma execução real e distinta do
IOPS — ver `IESC-IOPS-INTEGRATION.md` §1/§6). Isso é insuficiente para o
requisito do fluxo: a ISA precisa distinguir resultado IPAD, resultado
IESC e resultado IOPS, cada um com seu próprio `correlationId`/auditoria.

Por isso o fluxo usa 2 funções próprias e aditivas:

- `iescAgent.js::identificarLacunasEscala({ pb, precisaCobertura, pacienteId, dataStr })`
 — reaproveita `carregarContextoPaciente`/`classificarTurno`, mas NUNCA
 inclui `recomendacaoSimulada` — essa é a diferença deliberada em
 relação a `analisarPacienteData`.
- `iopsAgent.js::analisarCoberturaAtendimento({ pb, ce, atendimentoId, turno })`
 — reaproveita `carregarContexto`/`avaliarTurno`, sem nenhuma regra nova.

Ambas registradas como tools SEPARADAS (`patientFlowTools.js`) — cada uma
invocada por sua PRÓPRIA chamada a `executarAcaoDeAgente`, com seu
próprio `correlationId`, dentro do próprio `executarComoAgente` do
respectivo agente (IESC ou IOPS) — nunca dentro do contexto de execução
do IPAD ou um do outro.

## 3. Correlation & Audit

`consultarSituacaoPacienteEEscala` gera um `missionCorrelationId`
(`missao:<uuid>`) único para toda a execução do fluxo, e um `timeline`
ordenado com uma entrada por chamada real a `executarAcaoDeAgente`:

```js
{ ordem, agentId, tool, ok, correlationId,...contexto }
```

Cada `correlationId` de linha é o "child execution id" gerado pelo Policy Layer PARA AQUELA chamada específica (`corr:<AGENT>:<uuid>`) — nunca reaproveitado entre agentes nem entre chamadas (mesmo o IOPS, chamado N vezes para N lacunas, recebe um `correlationId` distinto por chamada).

## 4. Failure handling — a ISA nunca mascara falhas

| Cenário | Estado retornado | Comportamento |
|---|---|---|
| `pacienteId`/`dataStr` ausentes | `CRITERIO_AUSENTE` | nenhum agente é chamado, `timeline` vazia |
| IPAD falha por transporte (kill switch, agente não registrado, `PolicyDenyError`) | `FALHA_IPAD` | IESC/IOPS nunca são chamados; erro real preservado em `porAgente.IPAD` |
| IPAD nega no nível de DOMÍNIO (`ACESSO_NEGADO`/`NAO_ENCONTRADO`, sem lançar) | `FALHA_IPAD` | mesmo resultado do caso anterior — ver §5 (correção aplicada); IESC/IOPS nunca são chamados |
| Timeout na chamada ao IPAD | `FALHA_IPAD` | `opts.timeoutMs` repassado a cada `executarAcaoDeAgente`; erro `TimeoutError` preservado |
| IESC falha (lança) | `FALHA_IESC` | IOPS nunca é chamado; resultado do IPAD (etapa anterior, já bem-sucedida) permanece preservado no envelope |
| Zero lacunas identificadas pelo IESC | `OK` | IOPS nunca é chamado; `analisesCobertura: []` |
| IOPS falha para 1 de N lacunas | `PARCIAL` | as demais lacunas continuam sendo analisadas; nenhuma é omitida do resultado — cada uma com seu próprio `ok`/`erro` |
| Todas as etapas OK | `OK` | resultado consolidado completo |

Nenhum estado de falha é uma exceção não tratada — `consultarSituacaoPacienteEEscala`
NUNCA lança (mesma filosofia de toda a fundação ISA: não-execução é um
ESTADO, nunca uma exceção).

## 5. `ok` de transporte ≠ `ok` de domínio

Ver `IPAD-IMPLEMENTATION.md` §4. Resumo: checar apenas `resultadoIpad.ok`
(nível de transporte de `executarAcaoDeAgente`) deixaria a cadeia
continuar para IESC/IOPS mesmo quando o IPAD negou o acesso no nível de
DOMÍNIO (`ipadAgent.js` nunca lança por regra de negócio). Por isso o
fluxo checa os dois níveis antes de avançar.

## 6. Zero side effects

O fluxo nunca altera escala, nunca aloca cuidadora, nunca substitui
plantão, nunca envia comunicação e nunca altera financeiro. As 3 tools
envolvidas (`consultarPaciente`, `identificarLacunasEscala`,
`analisarCoberturaAtendimento`) são, cada uma, somente-leitura — nenhuma
chama `create`/`update`/`delete` em nenhuma collection.

## 7. Limites do fluxo

O fluxo não aumenta a autonomia de nenhum agente (IPAD, IESC e IOPS
operam em LOW), não executa nenhuma alteração operacional real, não
modifica `coverageEngine`/`escalaEngine`, não altera BPS-005, e não
duplica nenhuma regra de negócio — as 2 funções próprias reaproveitam
funções puras já existentes (ver §2).
