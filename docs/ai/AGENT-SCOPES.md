# Três Noções Distintas de Identidade

> AGENT IDENTITY ≠ DOMAIN AUTHORIZATION ≠ NETWORK IDENTITY. Cada uma existe em código, mas em
> lugares diferentes; misturá-las é a origem de confusões recorrentes sobre "quem está executando".
> Este documento formaliza a separação e diz onde cada uma vive.

## 1. AGENT IDENTITY — "quem o agente É"

O registro no Agent Registry (`agentRegistry.js`): `id, nome, camada, dominio, autonomiaAtual,
autonomiaMaxima, ativo, actorId, escopo, papelRbac, versao`. Imutável após `registrarAgente`
(congelado com `Object.freeze`); a única mutação permitida é `ativo` via `definirAtivo` (kill
switch). Um agente nunca escolhe sua própria identidade — ela é declarada pelo bootstrap
(`{agent}Foundation.js`) uma única vez, no código-fonte, nunca em runtime a partir de um parâmetro
de requisição.

O wiring é compartilhado por todos os agentes via `criarFundacaoAgente`
(`AGENT-IDENTITY-FOUNDATION.md`) — mesma garantia estrutural, uma implementação só.

## 2. DOMAIN AUTHORIZATION — "o que uma IDENTIDADE (de usuário/paciente/etc.) pode ver DENTRO do domínio"

Esta é uma pergunta completamente diferente de AGENT IDENTITY: não é "o agente ICON pode executar
a ação `consultar_contrato`" (isso é Policy Layer — nível de AGENTE), é "esta identidade de PACIENTE
específica pode ver ESTE contrato específico" (isso é `iconAuthorization.js::autorizarAcessoContrato`
— nível de REGISTRO). Esta camada é, por desenho, **específica de cada domínio** — a regra "paciente
só vê o próprio contrato via `paciente_id`" não faz sentido nenhum para o domínio de Escalas (IESC)
ou Cobertura (IOPS). **Não existe, e não deveria existir, uma versão genérica desta camada** — cada
futuro agente de domínio (ICRM/IPAD/IFIN) precisará escrever a sua própria, grounded nos seus
próprios FKs/relations reais (mesma disciplina de `iconAuthorization.js`: nunca inferir vínculo por
texto livre).

A propagação automática de `identidade` (`AGENT-ID-PROPAGATION.md`) alimenta esta camada com o
formato que ela já espera — apenas elimina a necessidade de o CHAMADOR da ISA duplicar manualmente
algo que a própria ISA já resolveu.

## 3. NETWORK IDENTITY — "qual conexão PocketBase autenticada realmente executa a chamada de rede"

O problema (D-083): `aliasLoader.mjs` mapeia o especificador `@/lib/pocketbaseClient`
para um cliente SINGLETON exportado por `pocketbaseClientOverride.js` — **independentemente de qual
módulo faz o `import`**. Sem tratamento, quando o ICON reutiliza `contratosService.js` (que faz
`import pb from '@/lib/pocketbaseClient'`), a chamada de rede resultante seria autenticada com a
conta técnica do IOPS, não do ICON — mesmo que a decisão de autorização
(Policy/Permission/Tool Registry) atribua corretamente a ação ao ICON.

**Por que isso não se corrige apenas trocando o que `aliasLoader.mjs` resolve**: resolução de
especificador ESM é por MÓDULO, não por CHAMADOR — `contratosService.js` é
uma única instância de módulo, importada de forma idêntica não importa quem a chama
transitivamente; não há, no import estático, nenhum sinal de "quem está chamando agora".

**A primitiva**: `agent-os-core::executarComoAgente(agentId, fn)` / `obterAgenteAtual()`
(`apps/agent-os-core/src/agentExecutionContext.js`), usando
`node:async_hooks::AsyncLocalStorage`, carrega o agente corrente pelo contexto assíncrono em vez do
grafo de imports.

**PD-39 está fechada**: `networkIdentityClient.js` (dispatcher) e `networkIdentityRegistry.js`
(registro por agente) ligam esse contexto ao ponto real de resolução do alias, e cada agente
registra o seu próprio cliente autenticado. Ver `NETWORK-IDENTITY.md` para o mecanismo completo,
incluindo o comportamento de fallback e o DENY (`NetworkIdentityError`) quando a identidade de rede
está ausente, inválida ou é de outro agente.

## 4. Resumo por camada

| Camada | Onde vive | Estado |
|---|---|---|
| AGENT IDENTITY | `agentRegistry.js` + `criarFundacaoAgente` | Implementada, wiring único |
| DOMAIN AUTHORIZATION | `{agente}Authorization.js` por domínio (hoje só `iconAuthorization.js`) | Implementada para ICON; genérica por desenho NÃO deve existir |
| NETWORK IDENTITY | `agentExecutionContext.js` + `networkIdentityRegistry.js`/`networkIdentityClient.js` | Implementada (PD-39 fechada) |
