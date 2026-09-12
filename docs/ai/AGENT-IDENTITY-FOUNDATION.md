# Fundação Genérica de Identidade de Agente

> Descreve a duplicação estrutural que existia entre os arquivos de fundação por agente e a fundação
> genérica que a substitui — `agent-os-core::criarFundacaoAgente`
> (`apps/agent-os-core/src/agentFoundationFactory.js`). Ver também
> `AGENT-EXECUTION-MODEL.md` (pipeline de invocação), `AGENT-SCOPES.md` (separação de conceitos),
> `AGENT-ID-PROPAGATION.md` (propagação ISA→agente), `AGENT-CREDENTIALS.md` (contas técnicas),
> `AGENT-KILL-SWITCH.md` (kill switch consolidado).

## 1. A duplicação que a fábrica elimina

`iopsFoundation.js`, `iescFoundation.js` e `iconFoundation.js` eram **estruturalmente idênticos**:
os mesmos 4 imports de `agent-os-core` (`registrarAgente, obterAgente, definirAtivo,
NIVEIS_AUTONOMIA, CAMADAS_AGENTE, protegerCliente, autorizarExecucaoAutomatica`), a mesma forma de
`registrar{X}()` (idempotente via `obterAgente`), a mesma forma de `sincronizarAtivo` (delega a
`definirAtivo`), a mesma forma de `protegerCliente{X}` (delega a `protegerCliente` com um
`onNegado` que só troca o prefixo do log), e a mesma forma de `autorizarExecucao{X}` (delega a
`autorizarExecucaoAutomatica` com `nivelAcao` fixo em LOW). A ÚNICA diferença estrutural real entre
os três (não apenas de valor, mas de **assinatura**) era: `autorizarExecucaoIops()`/
`autorizarExecucaoIesc()` não aceitam nenhum parâmetro (ação sempre hardcoded —
`'avaliar_cobertura_shadow'`/`'analisar_escala_shadow'`), enquanto `autorizarExecucaoIcon(acao =
'consultar_contrato')` aceita um parâmetro opcional.

**Sobre o Agent Registry**: `agentRegistry.js` já é
completamente genérico — `registrarAgente(descriptor)` aceita qualquer descriptor válido, sem
nenhum `if (id === 'IOPS')` ou equivalente. **A duplicação nunca esteve no Registry em si**, e sim no
WIRING repetido em cada `{agent}Foundation.js`. Nenhuma mudança é necessária em
`agentRegistry.js` — ele já satisfaz o requisito "registrar um agente novo não deve exigir lógica
específica de agente".

## 2. A fábrica — `criarFundacaoAgente`

`apps/agent-os-core/src/agentFoundationFactory.js::criarFundacaoAgente(config)` recebe os campos
que variam entre agentes (`agentId, nome, dominio, actorId, escopo, versao, acaoPadrao`, e
opcionalmente `camada, autonomiaAtual, autonomiaMaxima, papelRbac, onNegado`) e devolve um objeto
congelado com 4 funções: `registrar()`, `sincronizarAtivo(ativoNoBanco)`,
`protegerCliente(pbBase)`, `autorizarExecucao(acao = acaoPadrao)`. `autorizarExecucao` sempre aceita
um parâmetro opcional — isso reproduz o comportamento de IOPS/IESC (chamador nunca passa nada, usa
o `acaoPadrao`) E de ICON (chamador pode passar uma ação diferente) com a MESMA implementação,
porque "aceitar e ignorar um parâmetro" e "aceitar e usar um parâmetro" são o mesmo contrato de
função em JavaScript — a fábrica não precisa de dois modos distintos.

## 3. Contrato preservado por agente

`iopsFoundation.js`, `iescFoundation.js` e `iconFoundation.js` delegam internamente à fábrica, mas **cada um continua exportando exatamente os mesmos 4 nomes de função, com exatamente as mesmas assinaturas, e cada `registrar{X}()` produz um `descriptor` com os mesmos valores de `nome`/`dominio`/`versao`/`papelRbac`/`autonomiaAtual`/`autonomiaMaxima`**.

## 4. O que a fábrica NÃO é

Não cria agentes novos; não altera `agentRegistry.js` (já genérico); não altera nenhuma API Rule do
PocketBase; não altera nenhum Engine; não aumenta a autonomia de nenhum agente. A fábrica é
estritamente uma extração de wiring repetido — nenhuma capacidade nova de autonomia é introduzida
por ela.

## 5. IWA

`iwaFoundation.js` seguia o mesmo padrão duplicado e hoje também usa `criarFundacaoAgente` — a
fábrica aceita escopo e `parent` opcionais para acomodar a única diferença estrutural real do IWA
(agente de canal, sem escopo de collection próprio). Isso fecha PD-43. Ver `IWA-SPECIFICATION.md`.
