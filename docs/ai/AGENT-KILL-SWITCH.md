# AGENT-KILL-SWITCH.md — Kill Switch Genérico (Missão 016)

> Enunciado, seção 8. Confirma que o kill switch já é genérico desde a Missão 005 — nenhum código
> novo foi necessário; esta missão só formaliza o mecanismo em um documento próprio e confirma, por
> teste, que a generalização de `{agent}Foundation.js` (via `criarFundacaoAgente`) preserva o
> comportamento exatamente.

## 1. Dois níveis, independentes por desenho (inalterado desde a Missão 004/005)

- **Nível banco (fonte de verdade real)** — `agentes_tecnicos.ativo` (PocketBase). Superuser-only
 (`listRule`/`updateRule` etc. todos `null`). Desativar este campo impede novo LOGIN da conta
 técnica (`authRule: "ativo = true"`) — efeito estrutural, não dependente de nenhum código de
 aplicação continuar rodando corretamente.
- **Nível memória de processo (espelho local)** — `agentRegistry.js::definirAtivo(id, ativo)`.
 Sincronizado a cada ciclo pelo próprio agente (`isAtivo()` de cada bootstrap, que lê
 `agentes_tecnicos.ativo` do próprio registro autenticado e chama `sincronizarAtivo`). Perdido em
 um restart do processo — nunca a única fonte de verdade.

## 2. Generalização desta missão — `criarFundacaoAgente::sincronizarAtivo`

Antes: `iopsFoundation.js`/`iescFoundation.js`/`iconFoundation.js` cada um tinha sua própria função
`sincronizarAtivo(ativoNoBanco) { return definirAtivo(AGENT_ID, ativoNoBanco !== false); }` — três
cópias idênticas, cada uma fechada sobre a constante `AGENT_ID` do seu próprio arquivo. Depois:
`criarFundacaoAgente(config).sincronizarAtivo` é a MESMA implementação, fechada sobre
`config.agentId` — cada `{agent}Foundation.js` continua exportando `sincronizarAtivo` com o mesmo
nome e a mesma assinatura, apenas delegando.

**Nenhum comportamento observável mudou.** Prova: `iopsFoundation.test.js`/`iescFoundation.test.js`/
`iconFoundation.test.js` (26 testes, incluindo os cenários explícitos de kill switch —
"[kill switch via Policy Layer] nega quando o agente foi sincronizado como inativo") passam sem
nenhuma alteração de linha contra a nova implementação.

## 3. Propriedades verificadas (auditáveis, nunca corrompe estado)

- Desativar um agente NUNCA apaga nem corrompe seu registro no Agent Registry — `definirAtivo`
 produz um novo registro congelado com `{...agente, ativo: false}`, preservando todos os demais
 campos (`registradoEm`, `escopo`, `actorId`, etc.).
- Desativar um agente impede IMEDIATAMENTE qualquer nova autorização via Policy Layer
 (`autorizarExecucaoAutomatica` lança `PolicyDenyError` fail-closed) — nunca "sucesso parcial".
 Verificado por teste em todos os quatro agentes com código real (IOPS/IESC/ICON via
 `agentFoundationFactory.test.js` + os três arquivos de teste específicos; IWA via
 `iwaFoundation.test.js`, inalterado por esta missão).
- Reativar (`ativo: true`) restaura autorização imediatamente, sem necessidade de re-registro.
- Toda decisão de autorização (negada ou concedida) já é auditável via `correlationId`/`actorId`
 gerados pelo Policy Layer — nenhuma mudança nesta missão.

## 4. Por que nenhum "mecanismo novo" era necessário

O enunciado pede um "mecanismo genérico de kill switch, por agente" — isso já existia
estruturalmente (o mecanismo É genérico: `definirAtivo(id, ativo)` funciona para qualquer `id`
registrado, sem nenhuma lógica específica de agente). O único trabalho real desta seção foi
CONFIRMAR isso por auditoria de código e teste, e generalizar o WIRING (não o mecanismo em si) via
`criarFundacaoAgente` — coerente com o achado central da Missão 016 (`AGENT-IDENTITY-FOUNDATION.md`
§1): a duplicação estava no wiring, não na fundação.
