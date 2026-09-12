# AGENT-SCOPES.md — Três Noções Distintas de Identidade (Missão 016)

> Achado central da Missão 016 (enunciado, seção 3: "separar claramente AGENT IDENTITY ≠ DOMAIN
> AUTHORIZATION ≠ NETWORK IDENTITY"). Até a Missão 015 essas três noções nunca haviam sido nomeadas
> separadamente na documentação — cada uma existia em código, mas espalhada, o que dificultava
> raciocinar sobre o que PD-39 (Missão 015) realmente significava. Este documento formaliza a
> separação e classifica CADA uma como CONFIRMADO (já implementada e correta) ou PENDENTE.

## 1. AGENT IDENTITY — "quem o agente É" — CONFIRMADO, correta desde a Missão 005

O registro no Agent Registry (`agentRegistry.js`): `id, nome, camada, dominio, autonomiaAtual,
autonomiaMaxima, ativo, actorId, escopo, papelRbac, versao`. Imutável após `registrarAgente`
(congelado com `Object.freeze`); a única mutação permitida é `ativo` via `definirAtivo` (kill
switch). Um agente nunca escolhe sua própria identidade — ela é declarada pelo bootstrap
(`{agent}Foundation.js`) uma única vez, no código-fonte, nunca em runtime a partir de um parâmetro
de requisição.

Nesta missão: generalizado via `criarFundacaoAgente` (`AGENT-IDENTITY-FOUNDATION.md`) — mesma
garantia estrutural, wiring compartilhado.

## 2. DOMAIN AUTHORIZATION — "o que uma IDENTIDADE (de usuário/paciente/etc.) pode ver DENTRO do
domínio" — CONFIRMADO, correta desde a Missão 015 (ICON), deliberadamente NÃO generalizada

Esta é uma pergunta completamente diferente de AGENT IDENTITY: não é "o agente ICON pode executar
a ação `consultar_contrato`" (isso é Policy Layer — nível de AGENTE), é "esta identidade de PACIENTE
específica pode ver ESTE contrato específico" (isso é `iconAuthorization.js::autorizarAcessoContrato`
— nível de REGISTRO). Esta camada é, por desenho, **específica de cada domínio** — a regra "paciente
só vê o próprio contrato via `paciente_id`" não faz sentido nenhum para o domínio de Escalas (IESC)
ou Cobertura (IOPS). **Não existe, e não deveria existir, uma versão genérica desta camada** — cada
futuro agente de domínio (ICRM/IPAD/IFIN) precisará escrever a sua própria, grounded nos seus
próprios FKs/relations reais (mesma disciplina de `iconAuthorization.js`: nunca inferir vínculo por
texto livre).

Nesta missão: nenhuma mudança em `iconAuthorization.js`. A propagação automática de `identidade`
(`AGENT-ID-PROPAGATION.md`) alimenta esta camada com o mesmo formato que já usava desde a Missão
015 — apenas elimina a necessidade de o CHAMADOR da ISA duplicar manualmente algo que a própria ISA
já resolveu.

## 3. NETWORK IDENTITY — "qual conexão PocketBase autenticada realmente executa a chamada de rede"
— PENDENTE (PD-39, reafirmado; fato, não corrigido nesta missão)

Achado da Missão 015 (D-083): `aliasLoader.mjs` mapeia o especificador `@/lib/pocketbaseClient`
para o cliente SINGLETON exportado por `pocketbaseClientOverride.js` — **independentemente de qual
módulo faz o `import`**. Quando ICON reutiliza `contratosService.js` (que faz
`import pb from '@/lib/pocketbaseClient'`), a chamada de rede resultante é autenticada com a conta
técnica do IOPS, não do ICON — mesmo que a decisão de autorização (Policy/Permission/Tool Registry)
já atribua corretamente a ação ao ICON.

**Por que isso é estruturalmente difícil de corrigir apenas trocando o que `aliasLoader.mjs`
resolve**: resolução de especificador ESM é por MÓDULO, não por CHAMADOR — `contratosService.js` é
uma única instância de módulo, importada de forma idêntica não importa quem a chama
transitivamente; não há, no import estático, nenhum sinal de "quem está chamando agora".

**Primitiva criada nesta missão (não conectada)**: `agent-os-core::executarComoAgente(agentId, fn)`
/ `obterAgenteAtual()` (`apps/agent-os-core/src/agentExecutionContext.js`), usando
`node:async_hooks::AsyncLocalStorage`. Testada isoladamente (aninhamento, isolamento entre chamadas
concorrentes, estado padrão) — mas **deliberadamente NÃO conectada** a
`pocketbaseClientOverride.js`/`aliasLoader.mjs`, porque essa conexão exigiria alterar o único
arquivo de rede já usado em produção pelo IOPS Shadow, violando a garantia explícita desta missão
("não modificar comportamento funcional de IOPS Shadow" / "zero side effects").

**PD-39 permanece PENDENTE** — reclassificado (não resolvido) nesta missão como um problema de
NETWORK IDENTITY especificamente, com uma primitiva pronta para uma futura missão dedicada de
"conectar `agentExecutionContext` ao `pocketbaseClientOverride.js`, com plano de regressão explícito
para IOPS Shadow".

## 4. Resumo — o que mudou nesta missão, por camada

| Camada | Estado antes da Missão 016 | Estado depois |
|---|---|---|
| AGENT IDENTITY | Correto, mas duplicado 3x | Correto, generalizado (`criarFundacaoAgente`) |
| DOMAIN AUTHORIZATION | Correto, específico de ICON | Inalterado (correto por desenho não ser genérico) |
| NETWORK IDENTITY | PENDENTE (PD-39), sem nome formal | PENDENTE (PD-39, reafirmado), com nome formal + primitiva pronta (`agentExecutionContext.js`) |
