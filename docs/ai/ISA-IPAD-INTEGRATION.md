# ISA-IPAD-INTEGRATION.md — Integração ISA ↔ IPAD (Missão 018)

> Mesmo racional de `ISA-ICON-INTEGRATION.md` (Missão 015): mapa exato de
> como a ISA alcança o IPAD SEM alterar nenhum módulo da fundação (Missão
> 011), mais uma seção nova — como a ISA orquestra uma CADEIA dependente
> de agentes (IPAD→IESC→IOPS), o que nenhuma missão anterior precisou
> fazer.

## 1. Zero mudança na fundação ISA para invocação simples — evidência

| Módulo | Precisou mudar? | Por quê |
|---|---|---|
| `isaRouting.js` | **NÃO** | `MAPA_DOMINIO_AGENTE.PATIENTS = 'IPAD'` já existia desde a Missão 011; `registrado` é calculado dinamicamente via `obterAgente('IPAD')` a cada chamada — provado por `isaRoutingPatients.test.js` (antes/depois do registro) |
| `isaOrchestration.js` | **NÃO** | `invocarAgentes`/`escolherToolDeConsulta`/`executarAcaoDeAgente` já eram genéricos o suficiente para qualquer agente com tool `modo:'read'` registrada e `recebeIdentidade` declarado |
| `isaCore.js` | **NÃO** | Pipeline INGRESS→...→AUDIT já orquestrava tudo; nenhuma etapa precisou saber que IPAD existe |
| `isaResponse.js` | **NÃO** | Consolidação já era agnóstica de domínio |
| `isaAudit.js` | **NÃO** | Auditoria de nível ISA já registrava `agentsEnvolvidos`/`toolsUsadas` genericamente |

Confirma, pela segunda vez (depois do ICON, Missão 015), que o "contrato"
entre ISA e um agente de domínio para invocação SIMPLES (uma tool, um
agente) sempre foi: registre-se no Agent Registry + registre pelo menos
uma tool `modo:'read'` — nada mais.

## 2. Sequência real — invocação simples (ISA → IPAD → Service → resultado → ISA)

```
1. Chamador monta argsPorAgente: { IPAD: [{ identidade, pacienteId }] }
 (mesmo achado já documentado para o ICON, `ISA-ICON-INTEGRATION.md`
 §3 — isaCore.js resolve a identidade mas não a repassa
 automaticamente; pendência pré-existente, não corrigida por esta
 missão nem pela Missão 015)

2. isaCore.processarSolicitacao(payload, { argsPorAgente })
 ETAPA 5: rotear -> destino { dominio:'PATIENTS', agentId:'IPAD', registrado:true }
 ETAPA 6/7: invocarAgentes([destino], { argsPorAgente })
 -> executarAcaoDeAgente({ agentId:'IPAD', tool:'consultarPaciente',... })
 -> autorizarExecucaoAutomatica [Policy Layer, LOW]
 -> chamarTool('IPAD','consultarPaciente', args)
 -> ipadAgent.consultarPaciente(args, { servicos })
 -> ipadAuthorization.autorizarAcessoPaciente
 -> pacientesService.buscarPorId (SERVICE real)
 <- { ok, estado, paciente }
 <- envelope { ok, dados, correlationId, actorId }
 ETAPA 8: consolidarResposta + registrarAuditoria
```

## 3. Por que o primeiro fluxo multiagente (seção 9 do enunciado) NÃO usa `isaOrchestration.js::invocarAgentes`

`invocarAgentes` resolve destinos **INDEPENDENTES** de um roteamento
multi-domínio — uma mensagem, N domínios não relacionados, cada um
invocado sem depender do resultado dos demais (mesmo padrão usado, por
exemplo, quando uma mensagem menciona `contrato` E `fatura`
simultaneamente). O fluxo pedido pela Missão 018 é estruturalmente
diferente: uma cadeia **DEPENDENTE**, onde o resultado do IPAD é insumo
do IESC, e o resultado do IESC é insumo do IOPS. Forçar `invocarAgentes`
a suportar essa dependência mudaria seu contrato para TODO chamador
existente (ICON, IOPS, IESC — Missões 006/011/015) — um risco e um
escopo maiores do que o necessário, e uma alteração da arquitetura
congelada da ISA (enunciado: "não alterar a arquitetura congelada").

Por isso foi criado um arquivo NOVO e SEPARADO,
`apps/agent-runtime/src/isa/isaPatientScaleFlow.js`
(`consultarSituacaoPacienteEEscala`), que resolve especificamente essa
cadeia dependente — usando, para CADA etapa, a MESMA primitiva de
produção que `invocarAgentes` já usa
(`agent-os-core::executarAcaoDeAgente`), portanto exercitando a pilha
completa de governança (Policy + Tool Registry + Network Identity) em
cada agente da cadeia, sem nenhum bypass. Ver
`MULTIAGENT-PATIENT-SCALE-FLOW.md` para a arquitetura completa.

## 4. Achado herdado (não corrigido nesta missão, mesma decisão do ICON)

`isaCore.js` resolve `identidade` na ETAPA 2 mas não a injeta
automaticamente em `argsPorAgente` — achado já registrado em
`ISA-ICON-INTEGRATION.md` §3 (Missão 015), reafirmado aqui sem alteração
de `isaCore.js`/`isaOrchestration.js` (ambos permanecem congelados). Uma
eventual propagação automática continua sendo uma decisão de arquitetura
para missão futura (`DECISIONS.md`), fora do escopo autorizado desta
missão.

## 5. Multi-domínio

Uma mensagem que menciona `paciente` E `contrato` roteia para
`PATIENTS`+`CONTRACTS` simultaneamente (`ESTADOS_ROTEAMENTO.MULTI_DOMAIN`,
Missão 011, inalterado) — IPAD resolve independentemente de ICON; a
falha/pendência de um nunca bloqueia o outro. Nenhum teste novo desta
missão exercitou esse caminho especificamente (já coberto estruturalmente
por `isaOrchestration.test.js`/`iconIsa.e2e.test.js`, reconfirmados sem
regressão).

## 6. Estado de implementação

Integração simples (ISA→IPAD) e integração de cadeia dependente
(ISA→IPAD→IESC→IOPS) ambas completas e testadas — 4 testes de roteamento
(`isaRoutingPatients.test.js`) + 11 testes E2E da cadeia
(`isaPatientScaleFlow.test.js`).
