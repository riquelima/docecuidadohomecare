# HISTORY — Por Que o Agent OS Tem a Forma Que Tem

> Herda de [`GLOBAL`](../GLOBAL/README.md). As outras pastas de `context/` descrevem **o que** o
> Agent OS é; esta descreve **por quê** — as decisões estruturais que produziram a forma atual e os
> defeitos que ensinaram cada regra. Um agente ou humano que só leia o "o quê" acaba propondo de
> novo alguma coisa que já foi descartada aqui por um motivo concreto.

## Runtime: híbrido, não serverless nem tudo-no-hook

A execução de agente vive em dois lugares por decisão explícita (`docs/ai/RUNTIME-DECISION.md`):
`pb_hooks` do PocketBase **detecta** o evento e enfileira; um serviço Node dedicado
(`apps/agent-runtime`) **consome** a fila e decide. Nenhum dos dois faz o trabalho do outro.

O que isso compra: os Services e Engines do Salutis (`pricingService.js`, `coverageService.js`, …)
são módulos JS puros, sem dependência de React, então o runtime reusa o código de negócio real em
vez de reimplementá-lo. Um hook do PocketBase, sozinho, não conseguiria — não tem o ecossistema de
módulos do `apps/web` à disposição.

## A fila é a fronteira, e ela é persistida

`agent_fila_analise` (IOPS) e `agent_gatilho_iesc` (IESC) não são detalhe de implementação: são o
contrato entre quem detecta e quem decide. Consequências que o desenho assume de propósito:

- O gatilho é assíncrono e idempotente — reprocessar um item da fila não pode produzir decisão
  duplicada.
- A fila sobrevive a uma queda do runtime; o evento não se perde porque o processo estava parado.
- `queue.js` é genérico o suficiente para servir modo manual em lote e modo contínuo (`iniciarLoop`),
  sem que o agente saiba em qual dos dois está rodando.

## Núcleo puro nas bordas adaptáveis

Todo agente de domínio segue a mesma separação: um **núcleo puro** (`iopsAgent.js`, `iescAgent.js`,
`iconAgent.js`, `icrmAgent.js`, `ipadAgent.js`) que nunca importa Service, Engine ou PocketBase
diretamente — tudo chega por injeção de dependência — e uma **borda** (`*Foundation.js`,
`*Scope.js`, `*Index.js`, `*Tools.js`) que faz registro, permissão, política e bootstrap.

A razão é concreta: mudança na fundação multiagente — registro no `agent-os-core`, Permission Model,
Policy Layer, chamada de Engine via Tool Registry — cabe inteiramente na borda, sem tocar no núcleo
de decisão. Um núcleo que importasse Services diretamente precisaria ser reescrito a cada uma dessas
mudanças, e cada reescrita é uma chance de alterar, sem querer, o comportamento já validado.

## `agent-os-core` é genérico por construção

`apps/agent-os-core` não conhece nenhum domínio de negócio. Ele oferece Agent Registry
(`agentRegistry.js`), Permission Model (`permissionModel.js`), Tool Registry (`toolRegistry.js`),
Policy Layer (`policyLayer.js`), Client Guard (`clientGuard.js`, proxy fail-closed sobre o cliente
PocketBase), Approval Layer (`approvalLayer.js`) e o Salutis Agent Adapter
(`salutisAgentAdapter.js`, contrato `executarAcaoDeAgente` para um harness externo invocar um agente
Salutis sem depender de schema de terceiro).

Essa fronteira é o que permite um harness externo ser adotado como runtime-base sem substituir a
arquitetura própria: "agente" de um harness conversacional e "agente" do Salutis são conceitos
estruturalmente diferentes — persona versus unidade de domínio — e fundi-los apagaria a governança
por domínio.

## Todo agente nasce em shadow, em LOW

Nenhum agente estreia escrevendo. IOPS e IESC operam em modo SHADOW: leem o dado real, decidem, e
gravam a decisão em collection própria (`agent_decisoes_cobertura`, `agent_analises_escala`) e em
`timeline_events` — nunca na collection operacional. ICON, ICRM e IPAD nasceram já sobre o
`agent-os-core`, em LOW, com escopo de leitura (a única exceção é o campo `observacoes` de `leads`,
escrito pelo ICRM).

A saída do shadow não é uma decisão de gosto: `docs/ai/SHADOW-EXIT-CRITERIA.md` define os limiares
numéricos, e eles ainda não foram avaliados com dado real de produção. O lifecycle E0→E8
(`docs/ai/AGENT-LIFECYCLE.md`) é o portão formal dessa progressão.

## RBAC de agente é isolado do RBAC humano

O papel `agente_sistema` **não** é um nono valor do enum `role` de `users`. Ele é um campo literal
(`papel_rbac`, com `agent_id`) na collection `agentes_tecnicos`, e o enforcement real acontece nas
API rules do PocketBase através de flags por agente (`is_agente_iops`, `is_agente_iesc`,
`is_agente_icrm`, `is_agente_icon`, `is_agente_ipad`, `is_agente_isa`). Ver
`docs/ai/AGENT-RBAC.md`.

Misturar as duas populações faria qualquer alteração no RBAC humano mexer, sem querer, no que um
agente alcança.

## O kill switch vive no banco, não no aplicativo

`agentes_tecnicos.ativo = false` faz o próprio PocketBase recusar a autenticação da conta técnica —
não é o runtime que decide parar de processar. Desligar um agente, portanto, não depende de o
processo do runtime estar saudável nem de ele cooperar. Ver `docs/ai/AGENT-KILL-SWITCH.md`.

## Escopo declarado e API Rule são um contrato único

A mesma classe de defeito apareceu duas vezes e virou regra:

- **D-023** — `iopsScope.js` concedia `agent_decisoes_cobertura: ['create']`, mas a checagem de
  idempotência dentro de `processarItemFila` também **lê** a collection (`.getFirstListItem`). Com
  apenas `create`, o Client Guard recusa a checagem do próprio agente.
- `iescScope.js` não incluía `agent_gatilho_iesc`, embora a API Rule do banco já permitisse o
  acesso — a fila do gatilho automático ficava inalcançável pelo próprio agente que a consome.

Nos dois casos o escopo declarado em código divergiu do que o banco autoriza, e o caminho só falha
quando exercitado de ponta a ponta através do Client Guard real. A regra que ficou: **toda migration
que muda o acesso de um agente altera, no mesmo movimento, o `*Scope.js` correspondente** — os dois
são faces do mesmo contrato. Ver `docs/ai/AGENT-GOVERNANCE.md` §10 e `docs/ai/AGENT-SCOPES.md`.

## Duas armadilhas do Tool Registry

- **O Tool Registry é sempre `async`** (D-028). Uma chamada que antes era um `import` síncrono para
  o Engine passa a devolver Promise ao virar tool; sem `await` o valor consumido é a Promise, não o
  resultado. Ver `docs/ai/TOOL-GOVERNANCE.md`.
- **Método de Engine perde o `this` ao atravessar o Registry** (D-035). Os Engines são singletons
  não-extensíveis; passar `ce.buscarDisponiveis` como valor solto quebra em tempo de execução. Por
  isso `engineTools.js` registra cada método já vinculado (`.bind(ce)`).

## Canal não determina domínio

IWA é a camada INGRESS do WhatsApp, não um especialista do CRM. Quem decide o domínio de destino é o
roteamento da ISA, a partir do conteúdo da mensagem — o canal por onde ela chegou é irrelevante para
essa decisão. Amarrar um canal a um domínio (por exemplo, "WhatsApp é do CRM porque capta lead")
colapsaria as duas camadas e tornaria impossível atender pelo mesmo canal um pedido de cobertura ou
financeiro. Ver [`../AGENTS/IWA.md`](../AGENTS/IWA.md) e `docs/ai/OMNICHANNEL-ARCHITECTURE.md` §1.

## Nomenclatura congelada

`docs/ai/AGENT-TAXONOMY.md` classifica cada elemento real da arquitetura em exatamente uma categoria
— UNIDADE DE INTELIGÊNCIA, AGENT, SUB-AGENT, SERVICE, SKILL, TOOL, WORKFLOW, EVENT, DOMAIN — para
que nem toda função vire "agente". As frentes corporativas de IRMA (IEN, IOP, IQA, IMG, IRH, IJUR,
IDAT, ISEC, IADM) são registry lógico, nenhuma delas classificada como `AGENT`.
`docs/ai/GOVERNANCE-FREEZE.md` é o documento que congela essa nomenclatura: renomear categoria ou
sigla exige decisão explícita de IRMA.

## Onde cada decisão está registrada

| Assunto | Documento |
|---|---|
| Decisões de agente numeradas (D-0NN) | `docs/ai/AGENT-GOVERNANCE.md`, `docs/ai/AGENT-REGISTRY.md` |
| Decisões arquiteturais do produto (DEC-NNN) | `docs/governanca/DECISIONS.md` |
| Governança congelada | `docs/ai/GOVERNANCE-FREEZE.md` |
| Lifecycle de agente | `docs/ai/AGENT-LIFECYCLE.md` |
| Taxonomia | `docs/ai/AGENT-TAXONOMY.md` |
| Decisão de runtime | `docs/ai/RUNTIME-DECISION.md` |
