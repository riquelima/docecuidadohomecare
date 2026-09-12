# AGENT-IDENTITY-FOUNDATION.md — Fundação Genérica de Identidade de Agente (Missão 016)

> Missão 016 — GENERALIZAÇÃO DE AGENT IDENTITY + EXECUTION. Este documento descreve o resultado do
> DISCOVERY (auditoria de IOPS/IESC/ICON) e a fundação genérica extraída — `agent-os-core::
> criarFundacaoAgente` (`apps/agent-os-core/src/agentFoundationFactory.js`). Ver também
> `AGENT-EXECUTION-MODEL.md` (pipeline de invocação), `AGENT-SCOPES.md` (separação de conceitos),
> `AGENT-ID-PROPAGATION.md` (propagação ISA→agente), `AGENT-CREDENTIALS.md` (contas técnicas),
> `AGENT-KILL-SWITCH.md` (kill switch consolidado).

## 1. DISCOVERY — duplicação real encontrada

Leitura direta de `iopsFoundation.js` (Missão 005), `iescFoundation.js` (Missão 006) e
`iconFoundation.js` (Missão 015) confirmou que os três arquivos eram **estruturalmente idênticos**:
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

**Achado sobre o Agent Registry (enunciado, seção 7)**: `agentRegistry.js` (Missão 005) já é
completamente genérico — `registrarAgente(descriptor)` aceita qualquer descriptor válido, sem
nenhum `if (id === 'IOPS')` ou equivalente. **A duplicação não estava no Registry em si**, e sim no
WIRING repetido em cada `{agent}Foundation.js`. Nenhuma mudança foi necessária em
`agentRegistry.js` — ele já satisfazia o requisito "registrar um agente novo não deve exigir lógica
específica de agente".

**Achado sobre um quarto agente não mencionado no enunciado**: `iwaFoundation.js` (IWA, Missão 013)
segue o MESMO padrão duplicado — mas o enunciado da Missão 016 lista explicitamente apenas
IOPS/IESC/ICON como escopo de compatibilidade. IWA foi **deliberadamente NÃO tocado** nesta missão
(nenhuma linha de `iwaFoundation.js` mudou) — permanece candidato natural de uma migração futura
para a mesma fábrica, registrado como observação, não como pendência bloqueante (ver §5).

## 2. A fábrica — `criarFundacaoAgente`

`apps/agent-os-core/src/agentFoundationFactory.js::criarFundacaoAgente(config)` recebe os campos
que hoje variam entre agentes (`agentId, nome, dominio, actorId, escopo, versao, acaoPadrao`, e
opcionalmente `camada, autonomiaAtual, autonomiaMaxima, papelRbac, onNegado`) e devolve um objeto
congelado com 4 funções: `registrar()`, `sincronizarAtivo(ativoNoBanco)`,
`protegerCliente(pbBase)`, `autorizarExecucao(acao = acaoPadrao)`. `autorizarExecucao` sempre aceita
um parâmetro opcional — isso reproduz o comportamento de IOPS/IESC (chamador nunca passa nada, usa
o `acaoPadrao`) E de ICON (chamador pode passar uma ação diferente) com a MESMA implementação,
porque "aceitar e ignorar um parâmetro" e "aceitar e usar um parâmetro" são o mesmo contrato de
função em JavaScript — a fábrica não precisou de dois modos distintos.

## 3. Refatoração dos três `{agent}Foundation.js` — zero mudança de comportamento

`iopsFoundation.js`, `iescFoundation.js`, `iconFoundation.js` foram reescritos para delegar
internamente à fábrica, mas **cada um continua exportando exatamente os mesmos 4 nomes de função,
com exatamente as mesmas assinaturas, e cada `registrar{X}()` continua produzindo um `descriptor`
com os mesmos valores de `nome`/`dominio`/`versao`/`papelRbac`/`autonomiaAtual`/`autonomiaMaxima`
byte-a-byte idênticos aos anteriores a esta missão** (comparação campo a campo feita durante a
implementação, não apenas assumida). Prova objetiva: os três arquivos de teste pré-existentes
(`iopsFoundation.test.js`, `iescFoundation.test.js`, `iconFoundation.test.js`, 26 testes ao todo)
**não foram alterados em nenhuma linha** e passam 100% contra a nova implementação — ver
`docs/governanca/DECISIONS.md` §45 para o registro da decisão e a evidência de execução.

## 4. O que esta missão NÃO fez

Não criou nenhum agente novo (ICRM/IPAD/IFIN); não alterou `agentRegistry.js` (já genérico); não
tocou `iwaFoundation.js`; não alterou nenhuma API Rule do PocketBase; não alterou nenhum Engine; não
aumentou autonomia de nenhum agente (todos permanecem exatamente na mesma `autonomiaAtual`/
`autonomiaMaxima` de antes). A fábrica é estritamente uma extração de wiring repetido — nenhuma
capacidade nova de autonomia foi introduzida por ela.

## 5. Pendência registrada

**PD-43 (nova)** — migrar `iwaFoundation.js` para `criarFundacaoAgente` em uma missão futura, pela
mesma razão que motivou esta missão para IOPS/IESC/ICON (eliminar duplicação estrutural idêntica).
Não é bloqueante — `iwaFoundation.js` continua funcionando exatamente como antes, sem nenhum efeito
colateral desta missão.
