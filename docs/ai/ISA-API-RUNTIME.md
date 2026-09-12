# ISA-API-RUNTIME.md — Missão 033 (ISA Real Pilot / API Bootstrap)

## Composição (seção 4 do enunciado)

`apps/agent-runtime/isaRealApiBootstrap.mjs` (novo) é o composition root que expõe
`POST /api/isa/message` contra o PocketBase REAL. Reutiliza, sem duplicar, exatamente as mesmas
peças já em produção: `isaSessionBootstrap.js`, `isaFoundation.js`, `isaNluBootstrap.js`,
`isaConversationalApi.js`, `isaWorkflowExamples.js`, `{agent}Foundation.js`/`{agent}Tools.js` de
ICRM/ICON/IPAD/IESC/IOPS, `networkIdentityRegistry.js`, `agentAuditStore.js`/
`workflowAuditPersistenceSink.js`/`workflowExecutionStore.js`. Adaptado diretamente de
`pilotBootstrap.mjs` (Missão 032) — mesma estrutura, guarda de segurança diferente (ver §Segurança).

Nenhuma segunda ISA, nenhum segundo Decision Engine, Tool Registry, Workflow Engine ou Policy —
confirmado por construção (o arquivo só importa e chama, nunca reimplementa).

## Processo (seção 5)

- **Comando oficial**: `npm run start:real-api` (a partir de `apps/agent-runtime/`) — equivalente a
 `node --env-file-if-exists=.env --import./src/registerLoader.mjs isaRealApiBootstrap.mjs`. A flag
 `--env-file-if-exists=.env` foi adicionada nesta correção (achado: nem `registerLoader.mjs` nem
 `env.js` jamais carregaram `.env` — ver §Environment) — mesmo mecanismo nativo do Node já usado por
 `apps/pocketbase` (`apps/pocketbase/scripts/start-with-env.mjs`) e pelo `test:e2e` da raiz.
- **Porta**: 8095 por padrão (`apiPort`), configurável via parâmetro.
- **Host**: `127.0.0.1` fixo por padrão (nunca `0.0.0.0`) — ver §Segurança.
- **Shutdown**: `Ctrl+C` (SIGINT) encerra o processo Node; o servidor HTTP não implementa handler de
 graceful shutdown próprio nesta missão (mesma limitação de `pilotBootstrap.mjs`) — registrado como
 pendência menor, não bloqueante para um piloto de uso manual/pontual.
- **Restart**: manual (rodar o comando novamente). Reautentica as 6 contas técnicas e resincroniza o
 kill switch de cada uma a cada início — mudanças em `agentes_tecnicos.ativo` exigem um restart para
 ter efeito (mesmo comportamento documentado em `PILOT-OPERATIONS.md`, Missão 032).
- **Logs**: `console.log`/`console.error` para stdout/stderr do processo — um `[isa-real-pilot]` por
 etapa do bootstrap (ISA registrada, sessão autenticada, NLU, auditoria, cada agente OK/FALHA,
 workflows, servidor no ar). Nenhum valor de variável de ambiente é impresso em nenhum log.
- **Environment**: lido de `apps/agent-runtime/.env` pela flag nativa do Node
 `--env-file-if-exists=.env` (Missão técnica de correção do env loading, pós-033) — carregado direto
 para `process.env` do processo Node, antes de qualquer import, incluindo o de `--import
./src/registerLoader.mjs`. CORREÇÃO DE REGISTRO: a versão anterior deste documento afirmava que
 `env.js`/`registerLoader.mjs` já faziam esse carregamento — **isso nunca foi verdade**: `env.js`
 sempre foi só um validador de `process.env` já populado (nunca lê `.env`), e `registerLoader.mjs`
 só registra o `aliasLoader.mjs` (resolução de `@/`), sem nenhum papel em variáveis de ambiente. A
 falha real só apareceu ao rodar no Windows nativo (Node 24) fora de `npm start`/`npm run
 start:real-api` sem exportar as variáveis manualmente. 14 variáveis, todas já confirmadas presentes
 nesta missão (ver `ISA-PILOT-RESULTS.md` §PRE-FLIGHT).

## Health Check (seção 6)

Alteração aditiva e retrocompatível em `isaConversationalApi.js::iniciarServidorApiConversacional`:
novo parâmetro opcional `healthCheck` (função) e novo parâmetro opcional `host` (default
`'127.0.0.1'`, ver §Segurança). Sem `healthCheck`, `GET /health` responde `{status:'ok'}` fixo. O
bootstrap real injeta um `healthCheck` que informa, 100% leitura, nunca secret/dado de negócio:

```json
{
 "status": "ok | degradado",
 "isa": "ativo | inativo | nao_registrado",
 "agentes": { "ISA": "...", "ICRM": "...", "ICON": "...", "IPAD": "...", "IESC": "...", "IOPS": "..." },
 "pocketbase": "autenticado | indisponivel",
 "nluProvider": "<id do provider ativo> | fallback_deterministico",
 "operationalState": { "agentesOk": [...], "agentesFalha": [...] }
}
```

Coberto por 6 testes novos em `test/isaConversationalApiServer.test.js` (host default, `/health` com
e sem `healthCheck`, `healthCheck` que lança, ausência de secret no corpo, rota POST preservada) —
todos passando; suíte pré-existente do arquivo (`isaConversationalApi.e2e.test.js`,
`isaConversationalApiSecurity.test.js`, `isaConversationalApiObservability.test.js`, 22 testes) sem
regressão.

## Segurança de rede (achado desta missão)

`server.listen(port, callback)` sem `host` explícito escuta, por padrão do Node, em **todas as
interfaces** (0.0.0.0) — incompatível com "não abrir acesso público". Corrigido: `host` agora tem
default `'127.0.0.1'`, e nenhum chamador pré-existente passava esse parâmetro (grep confirmado antes
da alteração) — a mudança só pode RESTRINGIR exposição em relação ao comportamento anterior, nunca
abrir mais. `isaRealApiBootstrap.mjs` usa esse default sem sobrescrevê-lo.

## CLI de interação manual

`apps/agent-runtime/isaRealPilotCli.mjs` (novo, adaptado de `pilotCli.mjs`/Missão 032) — sobe o
`bootstrapRealApi()` e envia cada mensagem digitada como POST real a `/api/isa/message`. Porta
configurável via `PILOT_CLI_API_PORT` (default 8094). Mesma disciplina de segurança do CLI original:
nunca expõe token/credenciais na tela além do token de sessão gerado nesta execução (nunca
persistido, nunca uma credencial armazenada); identidade do usuário sempre explícita;
`sessionId` de continuidade nunca digitado à mão.
