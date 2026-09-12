# Identidade Não-Humana de Agente

> **IMPLEMENTADO.** Cada agente Salutis (IOPS, IESC) tem uma identidade própria, não-humana, com
> estado, permissões e credenciais isoladas do RBAC humano. Este documento dá nome e schema
> explícitos a essa identidade; ela não é, em si, um mecanismo de enforcement.

## 1. Os dois planos de identidade de agente

Um agente Salutis tem identidade em **dois planos complementares**, cada um resolvendo uma
preocupação diferente:

| Plano | Onde vive | O que resolve |
|---|---|---|
| **Identidade de execução/governança** | `agent-os-core` (`agentRegistry.js`, em memória de processo) | autonomia, permissões declaradas, kill switch operacional, auditoria de decisão |
| **Identidade de credencial/RBAC** | PocketBase (`agentes_tecnicos`, collection de auth isolada) | autenticação real contra o banco, API Rules, kill switch de dado |

Os dois planos são **deliberadamente separados** (nenhuma fusão): `agentRegistry.js` não guarda
senha nem token; `agentes_tecnicos` não guarda `autonomiaAtual`/histórico de decisão. A ponte entre
os dois é o campo comum `agentId` (`"IOPS"`, `"IESC"`), presente nos dois lados.

## 2. Campos de identidade — Agent Registry (`agentRegistry.js`, `registrarAgente()`)

| Campo | Tipo | Preenchido por | Descrição |
|---|---|---|---|
| `agentId` | string | chamador | identificador único e estável do agente (`"IOPS"`, `"IESC"`) |
| `nome` | string | chamador | nome legível (ex.: `"IOPS — Intelligence Operações/Cobertura"`) |
| `dominio` | string | chamador | domínio de negócio (`"cobertura"`, `"escalas"`) |
| `camada` | enum | chamador | posição na topologia (`DOMINIO`, ver `AGENT-TOPOLOGY.md`) |
| `versao` | string | chamador | metadado livre de versão/build, usado para rastrear runtime |
| `papelRbac` | `'agente_sistema'` | chamador | espelha o campo homônimo de `agentes_tecnicos`; ver `AGENT-RBAC.md` |
| `estado`/`ativo` | boolean | `definirAtivo()` | kill switch operacional — `false` bloqueia toda `autorizarExecucaoAutomatica()` |
| `autonomiaAtual`/`autonomiaMaxima` | enum LOW/MEDIUM/HIGH/CRITICAL | chamador (na criação) | nunca aumentados por código do próprio agente — só por um `registrarAgente()` explícito, em mudança de código revisada |
| `actorId` | string | chamador ou default `agente:<agentId lowercase>` | identidade usada em `timeline_events.actor` |

`papelRbac: 'agente_sistema'` é declarado em `iopsFoundation.js::registrarIOPS()`
e `iescFoundation.js::registrarIESC()`.

## 3. Campos de identidade — Credencial (`agentes_tecnicos`, migrations 217/226)

| Campo | Tipo | Migration | Descrição |
|---|---|---|---|
| `email`/`password` (auth) | auth PocketBase | 217 | credencial real de autenticação (superuser-scoped por conta, nunca compartilhada com humano) |
| `is_agente_iops`/`is_agente_iesc` | bool | 217/222 | flag de enforcement REAL usada pelas API Rules das collections 219-225 |
| `ativo` | bool | 217 | kill switch de dado — lido por `isAtivo()` em `index.js`/`iescIndex.js` a cada iteração |
| `papel_rbac` | select (`"agente_sistema"`) | 226 | nome explícito, consultável, do papel RBAC não-humano — ver `AGENT-RBAC.md` |
| `agent_id` | text (`^[A-Z]{2,10}$`) | 226 | ponte explícita para o `agentId` do Agent Registry (`"IOPS"`, `"IESC"`) |

## 4. Kill switch — dois níveis, propositalmente distintos

- **Nível de infraestrutura** (`AGENT_IESC_TRIGGER_ENABLED=0`, variável de ambiente do `pb_hook`):
 desliga a *produção* de trabalho (o cron para de enfileirar), sem tocar no agente em si.
- **Nível de agente** (`agentes_tecnicos.ativo=false`, lido por `isAtivo()`): desliga o *consumo*
 de trabalho (o loop para de processar itens já enfileirados) — mesmo mecanismo para IOPS e IESC.

Os dois níveis são independentes por desenho: desligar a produção não interrompe o processamento de
itens já na fila; desligar o consumo não impede novos itens de se acumularem (idempotentes, sem
efeito colateral) até o agente voltar a ficar ativo.

## 5. Auditoria de identidade

Toda execução autorizada (`autorizarExecucaoAutomatica`) carrega `agentId`/`actorId`/`correlationId`
até `timeline_events`, que também recebe `decisao_id`/`analise_id` —
rastreabilidade completa de qual identidade de agente produziu qual registro de auditoria, sem
depender de inferência por nome de coleção.

## 6. O que esta identidade explicitamente NÃO é

Não há RBAC humano novo, nem collection nova de identidade (reuso total de
`agentes_tecnicos`), nem permissão concedida além dos campos de metadado. O mecanismo real de
enforcement das API Rules continua sendo o booleano `is_agente_*`, nunca o
`agent_id`/`papel_rbac`, que são metadado explícito — ver justificativa completa na migration 226.
