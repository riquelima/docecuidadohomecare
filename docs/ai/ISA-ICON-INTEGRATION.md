# ISA-ICON-INTEGRATION.md — Integração ISA ↔ ICON (Missão 015)

> Mesmo racional de `ISA-CHANNEL-INTEGRATION.md` (Missão 012): mapa exato
> de como a ISA alcança um agente de domínio SEM alterar nenhum módulo da
> fundação (Missão 011). Aqui, pela primeira vez, o agente do outro lado
> é real — não um mock de teste.

## 1. Zero mudança na fundação ISA — evidência

| Módulo | Precisou mudar? | Por quê |
|---|---|---|
| `isaRouting.js` | **NÃO** | `MAPA_DOMINIO_AGENTE.CONTRACTS = 'ICON'` já existia desde a Missão 011; `registrado` é calculado dinamicamente via `obterAgente('ICON')` a cada chamada |
| `isaOrchestration.js` | **NÃO** | `invocarAgentes`/`escolherToolDeConsulta`/`executarAcaoDeAgente` já eram genéricos o suficiente para qualquer agente com tool `modo:'read'` registrada |
| `isaCore.js` | **NÃO** | Pipeline INGRESS→...→AUDIT já orquestrava tudo; nenhuma etapa precisou saber que ICON existe |
| `isaResponse.js` | **NÃO** | Consolidação `confirmados`/`erros`/`pendencias` já era agnóstica de domínio |
| `isaAudit.js` | **NÃO** | Auditoria de nível ISA já registrava `agentsEnvolvidos`/`toolsUsadas` genericamente |

Isto confirma, com um caso real (não sintético), que a fundação da Missão
011 foi desenhada corretamente para receber agentes de domínio — o
"contrato" entre ISA e um agente de domínio sempre foi: **registre-se no
Agent Registry + registre pelo menos uma tool `modo:'read'` no Tool
Registry** — nada mais.

## 2. Sequência real (API → ISA → ICON → Service/Tool → resultado → ISA → resposta)

```
1. Chamador (ex.: um futuro adaptador API) monta o envelope de ingress
 { channel:'api', message:'...', identity:{tipo,id} }
 + argsPorAgente: { ICON: [{ identidade, contratoId }] }
 (ver §3 — por que a identidade precisa ser repassada explicitamente)

2. isaCore.processarSolicitacao(payload, { argsPorAgente })
 ETAPA 0: autorizarExecucaoIsa() [zero bypass da propria ISA]
 ETAPA 1: normalizarIngress [ingress]
 ETAPA 2: resolverIdentidade [identity CONFIRMADO/PENDENTE]
 ETAPA 3: classificarIntencao
 ETAPA 4: resolverContextoBase
 ETAPA 5: rotear -> destino { dominio:'CONTRACTS', agentId:'ICON', registrado:true }
 ETAPA 6/7: invocarAgentes([destino], { argsPorAgente })
 -> executarAcaoDeAgente({ agentId:'ICON', tool:'consultarContrato',... })
 -> autorizarExecucaoAutomatica [Policy Layer, LOW]
 -> chamarTool('ICON','consultarContrato', args)
 -> iconAgent.consultarContrato(args, { servicos })
 -> iconAuthorization.autorizarAcessoContrato
 -> contratosService.contratos.buscarPorId (SERVICE real)
 <- { ok, estado, contrato }
 <- { status:'OK', dados:{ ok, estado, contrato }, correlationId, actorId }
 ETAPA 8: consolidarResposta + registrarAuditoria

3. Retorno: { estado:'PROCESSADO', resposta:{ tipo:'CONFIRMADO', confirmados:[...] },... }
```

## 3. Achado — identidade não é propagada automaticamente (pré-existente, não corrigido nesta missão)

`isaCore.js` resolve `identidade` na ETAPA 2 mas não a injeta em
`argsPorAgente` na ETAPA 6/7 — confirmado por leitura direta, e por todos
os testes pré-existentes (Missões 011-014) sempre invocarem tools de
domínio sem argumentos reais. ICON é o primeiro agente cuja lógica de
negócio genuinamente PRECISA da identidade resolvida pela ISA — por isso
este achado se torna visível e relevante agora. Esta missão **não alterou
`isaCore.js`/`isaOrchestration.js`** (ambos congelados desde a Missão 011,
372→371 arquivos de teste pré-existentes todos verdes sem tocar neles) —
em vez disso, documenta o padrão de uso real: quem chama
`processarSolicitacao` deve montar `argsPorAgente.ICON` já incluindo a
identidade resolvida. Uma missão futura pode avaliar propagar
`identidade` automaticamente para todo agente invocado (mudança pequena,
mas que precisa ser avaliada contra o formato de `args` que IOPS/IESC já
esperam — risco de regressão, fora do escopo autorizado desta missão). Ver
`DECISIONS.md` (pendência nova).

## 4. Multi-domínio

Uma mensagem que menciona `contrato` E `fatura` roteia para
`CONTRACTS`+`FINANCE` simultaneamente (`ESTADOS_ROTEAMENTO.MULTI_DOMAIN`,
Missão 011, inalterado) — ICON resolve independentemente de IFIN (ainda
`SPECIFICATION ONLY`, `AGENTE_NAO_IMPLEMENTADO`); a falha/pendência de um
nunca bloqueia o outro. Testado em `iconIsa.e2e.test.js`.

## 5. Estado de implementação

Integração completa e testada — 7 testes E2E (`iconIsa.e2e.test.js`) + 6
testes de integração direta com `isaOrchestration.js`
(`iconIsaIntegration.test.js`).
