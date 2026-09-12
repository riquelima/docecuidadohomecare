# AGENT-IDENTITY.md — Identidade Não-Humana de Agente (Missão 007, Etapa 1)

> **IMPLEMENTADO.** Formaliza o que já existia implicitamente desde a Missão 004/005: cada agente
> Salutis (IOPS, IESC) tem uma identidade própria, não-humana, com estado, permissões e credenciais
> isoladas do RBAC humano. Esta missão dá nome/schema explícito a essa identidade — não cria um novo
> mecanismo de enforcement.

## 1. Os dois planos de identidade de agente (já existentes, agora nomeados)

Um agente Salutis tem identidade em **dois planos complementares**, cada um resolvendo uma
preocupação diferente:

| Plano | Onde vive | O que resolve | Desde |
|---|---|---|---|
| **Identidade de execução/governança** | `agent-os-core` (`agentRegistry.js`, em memória de processo) | autonomia, permissões declaradas, kill switch operacional, auditoria de decisão | Missão 005 |
| **Identidade de credencial/RBAC** | PocketBase (`agentes_tecnicos`, collection de auth isolada) | autenticação real contra o banco, API Rules, kill switch de dado | Missão 004 |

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
| `versao` | string | chamador | metadado livre de versão/build (usado desde a Missão 006 para rastrear runtime) |
| `papelRbac` | `'agente_sistema'` | chamador (**novo — Missão 007**) | espelha o campo homônimo de `agentes_tecnicos`; ver `AGENT-RBAC.md` |
| `estado`/`ativo` | boolean | `definirAtivo()` | kill switch operacional — `false` bloqueia toda `autorizarExecucaoAutomatica()` |
| `autonomiaAtual`/`autonomiaMaxima` | enum LOW/MEDIUM/HIGH/CRITICAL | chamador (na criação) | nunca aumentados por código do próprio agente — só por um `registrarAgente()` explícito de uma missão futura |
| `actorId` | string | chamador ou default `agente:<agentId lowercase>` | identidade usada em `timeline_events.actor` |

`papelRbac: 'agente_sistema'` foi adicionado de forma **aditiva** em `iopsFoundation.js::registrarIOPS()`
e `iescFoundation.js::registrarIESC()` — nenhum outro campo do registro de IOPS/IESC mudou.

## 3. Campos de identidade — Credencial (`agentes_tecnicos`, migrations 217/226)

| Campo | Tipo | Desde | Descrição |
|---|---|---|---|
| `email`/`password` (auth) | auth PocketBase | migration 217 | credencial real de autenticação (superuser-scoped por conta, nunca compartilhada com humano) |
| `is_agente_iops`/`is_agente_iesc` | bool | 217/222 | flag de enforcement REAL usada pelas API Rules das collections 219-225 (mecanismo que continua em vigor, não substituído) |
| `ativo` | bool | 217 | kill switch de dado — lido por `isAtivo()` em `index.js`/`iescIndex.js` a cada iteração |
| `papel_rbac` | select (`"agente_sistema"`) | **226 (Missão 007)** | nome explícito, consultável, do papel RBAC não-humano — ver `AGENT-RBAC.md` |
| `agent_id` | text (`^[A-Z]{2,10}$`) | **226 (Missão 007)** | ponte explícita para o `agentId` do Agent Registry (`"IOPS"`, `"IESC"`) |

## 4. Kill switch — dois níveis, propositalmente distintos

- **Nível de infraestrutura** (`AGENT_IESC_TRIGGER_ENABLED=0`, variável de ambiente do `pb_hook`):
 desliga a *produção* de trabalho (o cron para de enfileirar), sem tocar no agente em si.
- **Nível de agente** (`agentes_tecnicos.ativo=false`, lido por `isAtivo()`): desliga o *consumo*
 de trabalho (o loop para de processar itens já enfileirados) — mesmo mecanismo para IOPS e IESC,
 reusado sem alteração.

Os dois níveis são independentes por desenho: desligar a produção não interrompe o processamento de
itens já na fila; desligar o consumo não impede novos itens de se acumularem (idempotentes, sem
efeito colateral) até o agente voltar a ficar ativo.

## 5. Auditoria de identidade

Toda execução autorizada (`autorizarExecucaoAutomatica`) carrega `agentId`/`actorId`/`correlationId`
até `timeline_events`, que agora também recebe `decisao_id`/`analise_id` (Etapa 5, Missão 007) —
rastreabilidade completa de qual identidade de agente produziu qual registro de auditoria, sem
depender de inferência por nome de coleção.

## 6. O que esta etapa explicitamente NÃO fez

Não foi criado nenhum RBAC humano novo, nenhuma collection nova de identidade (reuso total de
`agentes_tecnicos`), nenhum aumento de permissão além dos dois campos aditivos, e nenhuma mudança
ao mecanismo real de enforcement das API Rules (continua sendo o booleano `is_agente_*`, não o novo
`agent_id`/`papel_rbac`, que são metadado explícito — ver justificativa completa na migration 226).
