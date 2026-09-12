# Kill Switch Genérico

> O kill switch de agente é genérico por construção: o mesmo mecanismo serve qualquer agente
> registrado, sem lógica específica por agente.

## 1. Dois níveis, independentes por desenho

- **Nível banco (fonte de verdade real)** — `agentes_tecnicos.ativo` (PocketBase). Superuser-only
 (`listRule`/`updateRule` etc. todos `null`). Desativar este campo impede novo LOGIN da conta
 técnica (`authRule: "ativo = true"`) — efeito estrutural, não dependente de nenhum código de
 aplicação continuar rodando corretamente.
- **Nível memória de processo (espelho local)** — `agentRegistry.js::definirAtivo(id, ativo)`.
 Sincronizado a cada ciclo pelo próprio agente (`isAtivo()` de cada bootstrap, que lê
 `agentes_tecnicos.ativo` do próprio registro autenticado e chama `sincronizarAtivo`). Perdido em
 um restart do processo — nunca a única fonte de verdade.

## 2. Wiring único — `criarFundacaoAgente::sincronizarAtivo`

`iopsFoundation.js`/`iescFoundation.js`/`iconFoundation.js` teriam, cada um, a mesma função
`sincronizarAtivo(ativoNoBanco) { return definirAtivo(AGENT_ID, ativoNoBanco !== false); }` — três
cópias idênticas, cada uma fechada sobre a constante `AGENT_ID` do seu próprio arquivo. Em vez
disso, `criarFundacaoAgente(config).sincronizarAtivo` é uma implementação única, fechada sobre
`config.agentId` — cada `{agent}Foundation.js` exporta `sincronizarAtivo` com o mesmo
nome e a mesma assinatura, apenas delegando.

## 3. Propriedades garantidas (auditáveis, nunca corrompe estado)

- Desativar um agente NUNCA apaga nem corrompe seu registro no Agent Registry — `definirAtivo`
 produz um novo registro congelado com `{...agente, ativo: false}`, preservando todos os demais
 campos (`registradoEm`, `escopo`, `actorId`, etc.).
- Desativar um agente impede IMEDIATAMENTE qualquer nova autorização via Policy Layer (`autorizarExecucaoAutomatica` lança `PolicyDenyError` fail-closed) — nunca "sucesso parcial".
- Reativar (`ativo: true`) restaura autorização imediatamente, sem necessidade de re-registro.
- Toda decisão de autorização (negada ou concedida) é auditável via `correlationId`/`actorId`
 gerados pelo Policy Layer.

## 4. Por que nenhum mecanismo dedicado por agente é necessário

O mecanismo É genérico: `definirAtivo(id, ativo)` funciona para qualquer `id`
registrado, sem nenhuma lógica específica de agente. O que `criarFundacaoAgente` generaliza é o
WIRING, não o mecanismo em si — coerente com `AGENT-IDENTITY-FOUNDATION.md`
§1: a duplicação está no wiring, não na fundação.
