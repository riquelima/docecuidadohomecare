# ADR-CRM-004 — Separação entre Pipeline Comercial e Workflow Operacional

**Status:** 🟢 **Aprovada e implementada em 16/08/2026.** O texto abaixo é o da
proposta original (🟡 PROPOSTA, 27/07/2026) e foi preservado como registro da
decisão; o desfecho está no `ADR_INDEX.md` do CRM e nas notas de atualização de
`docs/crm/WORKFLOW.md` §Seção 1/§Seção 2.
**Data:** 27/07/2026
**Origem:** auditoria ARCH-007 (BUG-010 · Sprint 10C, interrompida)
**Supersede parcialmente:** `docs/crm/WORKFLOW.md` §Seção 2, v2.0.0 (mantém os 8 estados; redefine o alcance)
**Relacionadas:** ADR-D022/D023 (Lead qualifica, não converte) · ADR-D031/D032 (Cliente nasce no Contrato Vigente) · DEC-006/ADR-D034 (congelamento do Lead)

> **Nenhuma linha de código, migration ou documento existente foi alterada
> na produção desta ADR.** Ela descreve um destino, não um estado.

---

## 1. MOTIVAÇÃO

A implementação do `leadEngine` diverge do Pipeline Comercial documentado
(`docs/crm/WORKFLOW.md` §Seção 2): a engine carrega 11 estados, a documentação
define 8. Alinhar a engine à implementação apagaria um contrato documentado, e a
auditoria ARCH-007 revelou que a divergência é sintoma, não causa.

---

## 2. PROBLEMA

### 2.1 Quatro representações do mesmo ciclo

| Fonte | Estados | Onde |
|---|---|---|
| Documentação | **8** | `docs/crm/WORKFLOW.md` §Seção 2, v2.0.0 (ATIVO) |
| Engine | **11** | `leadEngine.STATUS_LEAD` |
| Banco | **19 ativos** (23 registros) | `leads_catalogos`, migrations 050 + 092 |
| Interface | **6 colunas** | Kanban, após `COLUNAS_OCULTAS_NO_KANBAN` |

Nenhuma é subconjunto limpo da outra. `proposta_enviada` e `negociacao` são
oficiais na documentação **e** ocultos no Kanban.

### 2.2 A causa: espelhamento de estado entre agregados

Os estados `proposta_rascunho`, `contrato_rascunho` e `contrato_vigente` **não
são escritos por nenhuma ação de CRM**. São gravados em `leads.status` por
workflows de outros agregados:

| Estado | Escrito por | Agregado real |
|---|---|---|
| `proposta_rascunho` | `GERAR_PROPOSTA_RASCUNHO` | Proposta |
| `contrato_rascunho` | `CONVERSAO_PROPOSTA` | Contrato |
| `contrato_vigente` | `ATIVACAO_CONTRATO` | Contrato |

Um funil cujo dono não controla os próprios estados não é um funil — é uma
projeção disfarçada de máquina de estados.

### 2.3 O sistema já reconhece o problema — e o contorna

`LeadsPage.jsx:52-62`, comentário do próprio time:

> *"Proposta Aceita/Contrato Enviado/Contrato Assinado/Paciente Ativo/Início do
> Atendimento **espelham o ciclo de vida próprio de Proposta/Contrato**
> (`status_comercial`/`status_contratual`, migration 095) — **cada um já visível
> na página do respectivo módulo**, e a visão consolidada por Lead vem no
> Bloco 3 (Timeline operacional completa)."*

> *"sem esta lista, cada um vira uma coluna própria no Kanban (regressão
> visível: **board saltou de 5 para 14 colunas**, a maioria vazia)."*

Migration 092:

> *"`estudo_comercial`/`simulacao`/`proposta_rascunho` são mantidos (representam
> **sub-etapas internas** do Estudo/Proposta)."*

A conclusão arquitetural já foi tirada. O que falta é implementá-la como
separação de agregados em vez de como lista de exceções na camada de
apresentação. **`COLUNAS_OCULTAS_NO_KANBAN` é esta ADR escrita em forma de
código** — cresceu de 5 para 13 entradas em uma migration, e cada estado novo
exige lembrar de ocultá-lo.

---

## 3. MODELO ATUAL (Etapa 1)

| Agregado | Dono do estado | Quem transiciona | Consumidores |
|---|---|---|---|
| **Lead** | `leads.status` | CRM **e** 3 workflows externos | Kanban, filtros, dashboard, relatórios, `statusColors` |
| **Proposta** | `propostas.status` + `status_comercial` (mig 095) | `propostaVersioningService`, workflows | PropostasPage, Document Center |
| **Contrato** | `contratos.status` + `status_contratual` (mig 095) | `CONVERSAO_PROPOSTA`, `ATIVACAO_CONTRATO` | ContratosPage, Financeiro |
| **Documento SDP** | `documentos_gerados.status` | Document Engine | Document Center |

**Anomalia:** só o Lead tem dois donos. Proposta, Contrato e Documento têm um.

---

## 4. MODELO FUTURO (Etapa 2)

| Agregado | Máquina | Estados | Avança por |
|---|---|---|---|
| **Lead** | Pipeline Comercial | **8** (`docs/crm/WORKFLOW.md` §Seção 2) | ação humana do operador |
| **Proposta** | Workflow Comercial | `status_comercial` (mig 095) | evento de sistema |
| **Contrato** | Workflow Contratual | `status_contratual` (mig 095) | evento de sistema |
| **Documento** | Workflow Documental (SDP) | já isolado | Document Engine |

Regra única: **cada estado tem exatamente um dono, e o dono é quem o transiciona.**

Nada precisa ser criado no banco — `status_comercial` e `status_contratual` já
existem desde a migration 095 (`1782900029_095_ajustes_bloco1_v2.js`).

---

## 5. COMUNICAÇÃO ENTRE AGREGADOS (Etapa 3)

**Como um Lead sabe que existe proposta emitida / contrato vigente / atendimento
iniciado, sem copiar estado?**

| Mecanismo | Avaliação |
|---|---|
| **Referência (FK)** | ✅ **já existe** — `lead.estudo_comercial_id`, `proposta.lead_id`, `contrato.lead_id`. Basta consultar, não copiar. |
| **Evento de domínio** | ✅ **já existe** — `DomainEventBus` com 40 eventos catalogados (`LeadCriado`, `LeadConvertido`, `PropostaPublicada`, `ContratoCriado`, `PacienteCriado`…). |
| **Timeline** | ✅ **já existe** — collection `timeline_events` (`entity_type`, `entity_id`, `event_type`, `actor`, `payload`, `created`). |
| **Projeção de leitura** | ✅ padrão já adotado — `DocumentProjection` (ADR-019). |
| **Cópia de estado** | ❌ **o que se quer eliminar** |

**Nenhuma infraestrutura nova é necessária.** Os quatro mecanismos corretos já
estão implementados e em uso. O espelhamento é redundante com eles.

### Lacuna identificada

O catálogo `domainEvents/eventTypes.js` **não declara** `ContratoAtivado`,
`ClienteCriado` nem `PlanoAssistencialCriado`, embora `ATIVACAO_CONTRATO`
publique esses nomes. A Timeline Consolidada depende deles. **Registrar os três
no catálogo é pré-requisito da Fase 2** desta migração.

---

## 6. TIMELINE CONSOLIDADA (Etapa 4)

Projeção de leitura sobre `timeline_events`, filtrando por `lead_id` e pelas FKs
que dele descendem. **Eventos, nunca estados.**

```
LeadCriado entity_type=lead actor=operador
ContatoRegistrado entity_type=lead actor=operador
EstudoComercialCriado entity_type=estudo origem=WF CONVERSAO_LEAD_EC
PropostaPublicada entity_type=proposta origem=WF GERAR_PROPOSTA_RASCUNHO
PropostaEnviada entity_type=proposta
ContratoCriado entity_type=contrato origem=WF CONVERSAO_PROPOSTA
ContratoAtivado entity_type=contrato origem=WF ATIVACAO_CONTRATO
PacienteCriado entity_type=paciente origem=WF ATIVACAO_CONTRATO
AtendimentoCriado entity_type=atendimento
```

Durante todo esse percurso, `leads.status` muda **duas vezes**: para
`estudo_comercial` (ação do operador) e para `ganho` (congelamento na ativação,
DEC-006/ADR-D034). Todo o resto vive na Timeline.

---

## 7. IMPACTO (Etapa 5)

| Componente | Dependência do espelhamento | Impacto |
|---|---|---|
| `leadEngine.STATUS_LEAD` / `TRANSICOES_PERMITIDAS` | remover 3 estados | **ALTO** |
| `workflowExecutor.avancarLeadPropostaRascunhoWF` | grava `proposta_rascunho` | **ALTO** |
| `CONVERSAO_PROPOSTA` / `ATIVACAO_CONTRATO` | gravam estados de contrato | **ALTO** |
| Leads existentes na base | podem estar em estado a remover | **ALTO** |
| `statusColors.js` | Proposta e Contrato **importam** `LEAD_PIPELINE_HEX` | **MÉDIO** |
| `LeadsPage` / `COLUNAS_OCULTAS_NO_KANBAN` | deixa de ser necessária | **MÉDIO** (simplificação) |
| `useLeadCatalogos` | fallback com os 3 estados | **BAIXO** |
| `leads_catalogos` (migrations 050/092) | catálogo com 19 ativos | **MÉDIO** |
| Dashboards / filtros / relatórios | agrupam por `leads.status` | **MÉDIO** |
| SDP / Document Center | nenhuma | **NENHUM** |
| Financeiro / Escalas | nenhuma | **NENHUM** |

`statusColors.js` merece destaque: Proposta e Contrato **importam as cores do
pipeline de Lead**. É acoplamento visual espelhando o acoplamento de domínio —
mesmo sintoma, outra camada.

---

## 8. ESTRATÉGIA DE MIGRAÇÃO (Etapa 6)

| Pergunta | Resposta |
|---|---|
| Migrar sem downtime? | **Sim** — todas as fases são aditivas ou reversíveis |
| Compatibilidade reversa? | **Sim** — nenhum estado é apagado do catálogo (padrão das migrations 050/092: desativar, nunca deletar) |
| Projection Layer? | **Sim** — Timeline Consolidada, padrão já usado em `DocumentProjection` |
| Event Adapter? | **Não** — o `DomainEventBus` já existe; falta apenas declarar 3 eventos |
| Feature Flag? | **Não recomendado** — o projeto não tem mecanismo ativo de feature flags (`featureFlagsService` está em `_to_delete`). Usar fases reversíveis. |

### Fases

**Fase 0 — Fundação (aditiva, risco nulo)**
Declarar `ContratoAtivado`, `ClienteCriado`, `PlanoAssistencialCriado` no catálogo
de eventos. Nada consome ainda.

**Fase 1 — Timeline Consolidada (aditiva, risco baixo)**
Projeção de leitura por Lead. O espelhamento continua intacto. Ao final, a
Timeline mostra o mesmo que o `leads.status` espelhado — **é o critério de
paridade**.

**Fase 2 — Desacoplamento visual (risco baixo)**
`statusColors.js`: paletas próprias para Proposta e Contrato, sem importar
`LEAD_PIPELINE_HEX`.

**Fase 3 — Parar de escrever (risco médio) — ponto de não retorno**
Remover das definições de workflow os passos que gravam `leads.status` com
estados de outro agregado. Leads passam a percorrer apenas os 8 estados.
`COLUNAS_OCULTAS_NO_KANBAN` é esvaziada.

**Fase 4 — Saneamento do catálogo (risco médio)**
Desativar (`ativo=false`, nunca deletar) os estados não pertencentes ao Pipeline
Comercial. Leads históricos preservam o valor; a Timeline supre a leitura.

**Fase 5 — Alinhamento final (risco baixo)**
`leadEngine.STATUS_LEAD` volta a 8, sem que o contrato documentado do Pipeline
Comercial precise ser alterado.

---

## 9. O CONTRATO ARQUITETURAL DOS 8 ESTADOS (Etapa 7)

> ### Resposta: **A) Contrato arquitetural correto**

`STATUS_LEAD` com 8 estados e a transição `proposta_enviada → ganho` em
`validarTransicaoStatus` codificam o **Pipeline Comercial puro**, exatamente como
`docs/crm/WORKFLOW.md` §Seção 2 o define. É esse contrato que vale, não os 11
estados hoje presentes na engine.

Justificativa:

1. **Concorda com a documentação ATIVA**, sincronizada com o modelo de domínio
 do CRM (`docs/crm/ARCHITECTURE.md` §Seção 2, v1.1.0).
2. **A transição direta `proposta_enviada → ganho` é a correta do ponto de vista
 do CRM.** Do ponto de vista do funil, entre "proposta enviada" e "ganho" há
 negociação e aceite — não `contrato_rascunho`/`contrato_vigente`, que são
 estados do Contrato.
3. **O contrato sobreviveu a três ondas de expansão** (migrations 050, 092, 095)
 sem ser alterado. Não é uma definição esquecida; é a especificação que resistiu.
4. **Se fosse atualizado para 11**, passaria a descrever um modelo que nem o
 banco (19) nem o Kanban (6) reconhecem — criando a **quinta** versão da
 verdade.

Recomendação: **manter os 8 estados como contrato** até a Fase 5. Quando a engine
voltar a eles sem que a documentação precise ceder, a migração terminou.

---

## 10. ALTERNATIVAS CONSIDERADAS

| Alternativa | Avaliação |
|---|---|
| **A — Atualizar a documentação para 11 estados** | ❌ O banco tem 19 e o Kanban 6. Documentar 11 não reconcilia nada; cria a quinta versão. |
| **B — Remover os 3 estados da implementação, sem mais** | ❌ Quebra 3 workflows e leads existentes. Trata o sintoma; o próximo estado de Proposta/Contrato recria o problema. |
| **C — Duas máquinas de estado + Timeline** | ✅ **Adotada.** Cada estado com um dono; comunicação por evento/referência. Elimina a causa. |
| **D — Manter como está** | ❌ Custo já demonstrado: regressão de 5→14 colunas, lista de exceções que cresce a cada migration, quatro modelos divergentes e um contrato documentado permanentemente contrariado pela engine. |

---

## 11. RISCOS

| Risco | Severidade | Mitigação |
|---|---|---|
| Leads históricos em estado desativado | **Alta** | Nunca deletar do catálogo (padrão 050/092); Timeline supre a leitura |
| Perda de visibilidade operacional no Kanban | Média | Fase 1 (Timeline) **antes** da Fase 3 (parar de escrever) |
| Dashboards que agrupam por `leads.status` | Média | Inventariar na Fase 1; migrar para Timeline/FK |
| Fase 3 é ponto de não retorno | Média | Exigir paridade da Timeline validada na Fase 1 |
| Escopo confundido com BUG-010 | Baixa | Esta ADR **não** é Sprint do BUG-010; é refatoração arquitetural própria |

---

## 12. CRITÉRIOS DE ACEITAÇÃO

1. `leadEngine.STATUS_LEAD` tem exatamente os **8** estados de `docs/crm/WORKFLOW.md` §Seção 2
2. `STATUS_LEAD` e `validarTransicaoStatus` chegam ao alvo sem que o contrato
 documentado precise ser reescrito
3. Nenhum workflow grava `leads.status` com estado de outro agregado
4. `COLUNAS_OCULTAS_NO_KANBAN` deixa de existir
5. Timeline Consolidada exibe a jornada completa sem consultar `leads.status`
6. `statusColors.js`: Proposta e Contrato não importam `LEAD_PIPELINE_HEX`
7. Nenhum lead histórico fica sem rótulo legível

---

## 13. ROLLBACK

| Fase | Reversibilidade |
|---|---|
| 0 — eventos | Total — apenas remover as 3 declarações |
| 1 — Timeline | Total — projeção de leitura, nada escreve |
| 2 — cores | Total — restaurar imports |
| 3 — parar de escrever | **Parcial** — restaurar os passos de workflow reverte o comportamento futuro, mas leads que percorreram o novo fluxo não terão os estados intermediários gravados. **Ponto de não retorno.** |
| 4 — catálogo | Total — `ativo=true` |
| 5 — engine | Total — restaurar as constantes |

Recomendação: Fases 0–2 podem ser aprovadas em bloco (aditivas, risco baixo).
A Fase 3 exige aprovação própria, com a paridade da Timeline demonstrada.

---

## 14. DECISÃO (texto original da proposta)

Esta ADR foi submetida como **PROPOSTA**, exigindo aprovação de quem detém a
autoridade sobre o modelo de domínio comercial — o mesmo que aprovou a Jornada
de 16 etapas em 2026-07-11 (migration 092).

Enquanto essa aprovação não veio:
- o alinhamento entre `leadEngine` e o Pipeline Comercial documentado permanecia
 **bloqueado por decisão arquitetural**;
- a Categoria B do BUG-010 permanecia **parcialmente aberta** (1 de 5);
- nenhuma implementação estava autorizada.

A aprovação veio em 16/08/2026 e a migração foi executada — ver o cabeçalho
deste documento e o `ADR_INDEX.md` do CRM.
