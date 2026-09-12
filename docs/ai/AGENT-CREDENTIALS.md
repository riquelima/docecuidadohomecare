# AGENT-CREDENTIALS.md — Contas Técnicas e Segredos (Missão 016)

> Enunciado, seção 4 (TECHNICAL ACCOUNTS) e seção 10 (SEGREDOS). Este documento separa
> explicitamente FATO (o que foi verificado) de RECOMENDAÇÃO (o que se sugere fazer a respeito) —
> exigência explícita do enunciado ("não assumir que um secret está comprometido sem evidência;
> separar fato de recomendação").

## 1. Modelo atual de contas técnicas — DISCOVERY

Dois padrões distintos coexistem hoje:

- **Padrão legado (IOPS, Missão 004)** — `pocketbaseClientOverride.js` (seção de topo) expõe um
 singleton `pb`/`ensureAuthenticated()`, autenticado via `env.js::loadEnv()`, que exige
 EXATAMENTE `POCKETBASE_URL`, `AGENT_IOPS_TECH_EMAIL`, `AGENT_IOPS_TECH_PASSWORD` — nomes de
 variável hardcoded, não parametrizados. `index.js` (bootstrap do IOPS) importa este singleton
 diretamente.
- **Padrão generalizado (IESC Missão 006, ICON Missão 015)** —
 `pocketbaseClientOverride.js::criarClienteAgente({techEmailVar, techPasswordVar})` cria uma
 instância independente de `PocketBase` por chamada, usando `env.js::loadEnvPara({techEmailVar,
 techPasswordVar})` (nomes de variável parametrizados). `iescIndex.js`/`iconIndex.js` usam este
 padrão.

**Decisão desta missão**: NÃO migrar o IOPS do padrão legado para o generalizado. Migrar exigiria
alterar `index.js`, o bootstrap já em uso pelo piloto real de IOPS Shadow — violaria a garantia
explícita "não modificar comportamento funcional de IOPS Shadow". Registrado como observação, não
como ação pendente urgente: os dois padrões coexistindo não representa um risco de segurança (ambos
falham fechado se a variável real estiver ausente), apenas uma inconsistência estética que uma
missão futura, dedicada e com plano de regressão para IOPS, pode resolver.

## 2. Catálogo genérico criado nesta missão — `agentCredentials.js`

`apps/agent-os-core/src/agentCredentials.js` — um índice DECLARATIVO que guarda somente o NOME das
variáveis de ambiente esperadas por agente (`techEmailVar`/`techPasswordVar`), NUNCA o valor. Não é
um cofre de segredos, não substitui `agentes_tecnicos` (PocketBase, fonte de verdade real) nem o
carregamento real de ambiente — serve exclusivamente para AUDITAR cobertura ("este agente tem uma
conta tecnica catalogada? as variáveis correspondentes estão configuradas no ambiente atual, sim ou
não?") sem nunca ler ou expor o valor.

`apps/agent-runtime/src/agentCredentialsCatalog.js::registrarContasTecnicasConhecidas()` popula o
catálogo para IOPS/IESC/ICON. Este arquivo é **novo e independente** — não importa nem altera
nenhum bootstrap (`index.js`/`iescIndex.js`/`iconIndex.js`), preservando "zero mudança funcional"
nos três processos reais.

## 3. Por que não mais que isso — decisão explícita de escopo

O enunciado pede um "mecanismo genérico de provisionamento/rotação/revogação", mas também pede
explicitamente para não proliferar infraestrutura paralela e não alterar comportamento funcional de
IOPS/IESC/ICON. Um cofre de segredos real (Vault/AWS Secrets Manager/equivalente) é uma decisão de
arquitetura maior — **RECOMENDAÇÃO, não implementada nesta missão**, registrada como PD-44.
Rotação/revogação de uma conta técnica já é possível hoje via `agentes_tecnicos.ativo`
(desativar o registro impede novo login — mesmo mecanismo do kill switch, ver
`AGENT-KILL-SWITCH.md`) — nenhum mecanismo novo era necessário para revogação.

## 4. Verificação de exposição de segredos (enunciado, seção 10) — FATOS verificados nesta missão

Todas as verificações abaixo foram feitas SEM nunca imprimir, logar ou registrar o valor de nenhuma
credencial real — apenas presença de nome de variável, ou busca por padrão de atribuição literal.

**FATO 1** — Os únicos arquivos reais (`.env`, não `.example`) que contêm valores de
`AGENT_*_TECH_PASSWORD` são `apps/pocketbase/.env` (valores para `AGENT_IOPS_TECH_PASSWORD` e
`AGENT_IESC_TECH_PASSWORD`). Confirmado via `git check-ignore -v`: este arquivo está listado no
`.gitignore` (linha 76, `.env`) e `git status --porcelain --ignored` confirma que ele nunca foi
adicionado ao índice do git (`!!`, ignorado). Nenhum `AGENT_*_TECH_EMAIL` foi encontrado em nenhum
`.env` real varrido, e nenhuma variável `AGENT_ICON_TECH_*` (nem email, nem senha) existe em
nenhum `.env` real — consistente com PD-39 (Missão 015): a conta técnica do ICON nunca foi
provisionada.

**FATO 2** — Busca por `AGENT_[A-Z]+_TECH_(EMAIL|PASSWORD)` em `docs/ai/*.md` e
`apps/agent-runtime/src/*.js`/`apps/pocketbase/pb_migrations/*.js` encontrou SOMENTE referências ao
NOME da variável (`process.env.AGENT_IOPS_TECH_EMAIL`, `$os.getenv('AGENT_IOPS_TECH_PASSWORD')`,
texto de documentação citando o nome da variável) — nenhuma ocorrência de um valor literal atribuído
a essas chaves em nenhum arquivo versionado.

**FATO 3 (achado de uma missão anterior, não desta)** — Um incidente de credencial DIFERENTE (a
senha administrativa do PocketBase, `S-001`, não relacionada às contas técnicas de agente
AGENT_*_TECH_*) foi identificado e parcialmente remediado em duas rodadas anteriores a esta missão
(`RELATORIO_FINAL_S-001-ROTATION-001_2026-08-09.md`, `RELATORIO_FINAL_S-001-FINAL-001_2026-08-09.md`,
ambos no diretório raiz do repositório). Resumo do estado deixado por essas rodadas: causa raiz no
código corrigida (a migration que criava o admin de desenvolvimento parou de hardcodar um valor);
exposição residual em `.claude/settings.local.json` corrigida (linha removida). Verificado NESTA
missão: `.claude/settings.local.json` (estado atual, 60 regras de permissão, JSON válido) não
contém nenhuma ocorrência das palavras `password`/`senha`/`secret`/`PB_ADMIN`/
`ConvertTo-SecureString`/`admin@docecuidado` — consistente com a remediação relatada. Item em
aberto (do relatório original, não desta missão): rotação da senha na instância PocketBase real que
o usuário já executa localmente — ação exclusivamente manual, fora do alcance de qualquer sandbox.

**FATO 4** — Esta sessão (Missão 016, DISCOVERY) nunca imprimiu, em nenhum momento, o conteúdo
completo de um arquivo `.env` real — todas as verificações usaram `grep -oE '^[A-Za-z_]*='` (nomes
de chave apenas) ou verificação de presença (booleano).

## 5. RECOMENDAÇÕES (explicitamente separadas dos fatos acima — não implementadas nesta missão)

- Provisionar a conta técnica do ICON (`AGENT_ICON_TECH_EMAIL`/`AGENT_ICON_TECH_PASSWORD`) quando o
 PO decidir habilitar ICON além do ambiente de teste (PD-39, Missão 015, ainda pendente).
- Avaliar, em missão futura dedicada, um cofre de segredos real (Vault/Secrets Manager) para
 substituir variáveis de ambiente por agente — não urgente; nenhum secret duplicado ou hardcoded
 foi encontrado no código atual (FATO 1/2 acima).
- Confirmar com o usuário, fora deste ambiente, se a rotação manual da senha administrativa do
 PocketBase real (item aberto de `S-001-FINAL-001`) já foi executada — este ambiente não tem rota
 de rede até a instância real do usuário para verificar isso diretamente.

## 6. Procedimento de rotação (documentado, enunciado seção 10)

Para uma conta técnica de agente (`AGENT_*_TECH_PASSWORD`): (1) gerar uma nova senha forte fora
deste ambiente; (2) atualizar o registro correspondente em `agentes_tecnicos` (PocketBase Admin UI,
nunca via código); (3) atualizar a variável de ambiente real (`.env` local, nunca versionado) com o
novo valor; (4) reiniciar o processo do agente (`index.js`/`iescIndex.js`/`iconIndex.js`) para que
`ensureAuthenticated()` autentique com a nova senha; (5) confirmar login com a senha antiga falha
(`400`) antes de considerar a rotação concluída. Nenhum passo desta lista foi executado nesta
missão — é o procedimento documentado, não uma ação realizada.

## 7. Atualização Missão 017 — Network Identity (dispatch, não credencial nova)

Esta missão **não muda nada do modelo de credencial em si** (§1-6 acima permanecem exatos: `.env`
por agente, `env.js::loadEnvPara`, nunca um valor literal versionado). O que mudou foi QUAL cliente
já autenticado é usado por código que não recebe o cliente por parâmetro — ver `NETWORK-IDENTITY.md`
para a arquitetura completa.

**Avaliação explícita pedida pelo enunciado da Missão 017 (seção 3)**: "avaliar se o mecanismo atual
de `.env` é suficiente para esta fase" — **CONFIRMADO suficiente**. Nenhum cofre de segredos externo
foi introduzido (PD-44, Missão 016, permanece como avaliação futura não urgente) — não havia
benefício comprovado nem necessidade real: o problema resolvido nesta missão nunca foi "como a
credencial é armazenada", e sim "qual cliente já autenticado o código de rede usa".

**Novo componente, puramente de despacho (não de credencial)**:
`apps/agent-runtime/src/networkIdentityRegistry.js` guarda uma REFERÊNCIA a um cliente já
autenticado (`{pb, ensureAuthenticated}`) por `agentId` — nunca um nome de variável, nunca um valor.
`agentId` ≠ credential reference ≠ credential value continua exatamente como antes: a variável de
ambiente (`AGENT_ICON_TECH_EMAIL`, etc.) só é lida por `env.js`/`criarClienteAgente`, nunca por
`networkIdentityRegistry.js` ou `networkIdentityClient.js`.

**Fato reconfirmado nesta missão (mesmo método da Missão 016 — nomes de variável apenas, nunca
valor)**: a conta técnica do ICON continua não provisionada em nenhum `.env` real varrido —
`AGENT_ICON_TECH_EMAIL`/`AGENT_ICON_TECH_PASSWORD` ausentes. O mecanismo de identidade de rede
própria do ICON está pronto e testado (`networkIdentityRegistry.js`/`networkIdentityClient.js`), mas
o bootstrap real (`iconIndex.js`) continua nunca exercitado contra um PocketBase real.
