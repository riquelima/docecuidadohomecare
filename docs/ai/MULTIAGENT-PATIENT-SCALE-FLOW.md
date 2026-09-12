# MULTIAGENT-PATIENT-SCALE-FLOW.md — Primeiro Fluxo Multiagente Real (Missão 018)

> Enunciado, seções 9/10/11. Fluxo demonstrativo, **read-only**:
> "Consultar situação de paciente e verificar escala/cobertura
> relacionada." Primeira vez que a ISA orquestra uma cadeia de agentes
> onde o resultado de um é insumo do próximo — não uma invocação
> paralela/independente (ver `ISA-IPAD-INTEGRATION.md` §3 para por que
> isso exigiu um arquivo novo, não uma extensão de `isaOrchestration.js`).

## 1. Arquitetura

```
ISA -> IPAD (identifica paciente/contexto — tool consultarPaciente)
 -> IESC (identifica lacunas de escala do paciente/data — tool
 identificarLacunasEscala, NOVA, Missão 018)
 -> IOPS (para cada lacuna, analisa cobertura via coverageEngine —
 tool analisarCoberturaAtendimento, NOVA, Missão 018)
 -> resultado consolidado -> ISA -> resposta
```

Implementado em `apps/agent-runtime/src/isa/isaPatientScaleFlow.js`,
função `consultarSituacaoPacienteEEscala({ identidade, pacienteId,
dataStr }, opts)`. Cada etapa usa EXCLUSIVAMENTE
`agent-os-core::executarAcaoDeAgente` — a MESMA primitiva que a ISA usa
para qualquer agente de domínio — zero bypass (enunciado, seção 6).

## 2. Por que 2 tools NOVAS, e não reuso de `analisarPacienteData`

`iescAgent.js::analisarPacienteData` (Missão 006) já compõe, internamente,
uma simulação do núcleo do IOPS via reuso de função **em processo** — sem
um Policy Layer/Tool Registry/Audit trail SEPARADO para o IOPS (o
resultado é rotulado `recomendacaoSimulada`, nunca uma execução real e
distinta do IOPS — ver `IESC-IOPS-INTEGRATION.md` §1/§6). Isso é
insuficiente para o requisito da Missão 018 (seção 10: "a ISA deve
conseguir distinguir: resultado IPAD, resultado IESC, resultado IOPS" —
cada um com seu próprio `correlationId`/auditoria).

Por isso foram criadas 2 funções NOVAS e ADITIVAS:

- `iescAgent.js::identificarLacunasEscala({ pb, precisaCobertura, pacienteId, dataStr })`
 — reaproveita `carregarContextoPaciente`/`classificarTurno` (já
 existentes, Missão 006), mas NUNCA inclui `recomendacaoSimulada` — essa
 é a diferença deliberada em relação a `analisarPacienteData`.
- `iopsAgent.js::analisarCoberturaAtendimento({ pb, ce, atendimentoId, turno })`
 — reaproveita `carregarContexto`/`avaliarTurno` (já existentes, Missão
 004), sem nenhuma regra nova.

Ambas registradas como tools SEPARADAS (`patientFlowTools.js`) — cada uma
invocada por sua PRÓPRIA chamada a `executarAcaoDeAgente`, com seu
próprio `correlationId`, dentro do próprio `executarComoAgente` do
respectivo agente (IESC ou IOPS) — nunca dentro do contexto de execução
do IPAD ou um do outro.

## 3. Correlation & Audit (enunciado, seção 10)

`consultarSituacaoPacienteEEscala` gera um `missionCorrelationId`
(`missao:<uuid>`) único para toda a missão, e um `timeline` ordenado com
uma entrada por chamada real a `executarAcaoDeAgente`:

```js
{ ordem, agentId, tool, ok, correlationId,...contexto }
```

Cada `correlationId` de linha é o "child execution id" gerado pelo Policy
Layer PARA AQUELA chamada específica (`corr:<AGENT>:<uuid>`) — nunca
reaproveitado entre agentes nem entre chamadas (mesmo o IOPS, chamado N
vezes para N lacunas, recebe um `correlationId` distinto por chamada).
`porAgente.{IPAD, IESC, IOPS}` guarda o envelope de resultado completo por
agente, permitindo à ISA (ou a um chamador futuro) inspecionar
separadamente o que cada um retornou — provado por teste
(`isaPatientScaleFlow.test.js`, "a ISA deve conseguir distinguir o
resultado de cada agente").

## 4. Failure handling (enunciado, seção 11 — "a ISA não deve mascarar falhas")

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

## 5. Correção aplicada — `ok` de transporte ≠ `ok` de domínio

Ver `IPAD-IMPLEMENTATION.md` §4 para o relato completo. Resumo: checar
apenas `resultadoIpad.ok` (nível de transporte de
`executarAcaoDeAgente`) deixaria a cadeia continuar para IESC/IOPS mesmo
quando o IPAD negou o acesso no nível de DOMÍNIO (`ipadAgent.js` nunca
lança por regra de negócio). Corrigido verificando
`resultadoIpad.ok && resultadoIpad.dados && resultadoIpad.dados.ok === true`
— provado pelo teste "IPAD nega no nível de DOMÍNIO... prova da correção
aplicada" (`isaPatientScaleFlow.test.js`).

## 6. Zero side effects (enunciado, seção 9 — "não alterar escala; não alocar cuidadora; não substituir plantão; não enviar comunicação; não alterar financeiro")

As 3 tools envolvidas (`consultarPaciente`, `identificarLacunasEscala`,
`analisarCoberturaAtendimento`) são, cada uma, comprovadamente
somente-leitura — nenhuma chama `create`/`update`/`delete` em nenhuma
collection. Provado por teste dedicado
(`isaPatientScaleFlow.test.js`, suíte "zero side effects") que executa a
cadeia REAL de código de domínio (não apenas fakes) contra um PocketBase
espião (`makeMockPb(..., { escritaPermitida: [] })`) que lançaria em
QUALQUER escrita, em QUALQUER das 3 etapas — o teste passa sem nenhuma
chamada de escrita registrada.

## 7. Não-alterações confirmadas (enunciado, seção 14 — NÃO FAZER)

Esta missão não criou IFIN, não criou ICRM, não criou um novo IWA, não
implementou WhatsApp, não aumentou autonomia de nenhum agente (IPAD nasce
em LOW, IESC/IOPS permanecem LOW), não executou nenhuma alteração
operacional real, não modificou `coverageEngine`/`escalaEngine`, não
alterou BPS-005, e não duplicou nenhuma regra já existente (as 2 novas
funções reaproveitam funções puras já existentes — ver §2).

## 8. Estado de implementação

Fluxo completo implementado e testado — 11 testes E2E cobrindo o caminho
feliz, zero lacunas, todas as falhas da tabela do §4, timeout, agente
indisponível e zero side effects com código real
(`isaPatientScaleFlow.test.js`), mais 8 testes das 2 novas funções puras
e registro de tools (`patientScaleFlowAgents.test.js`).
