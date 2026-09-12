# WORKFLOW.md — Pipeline Comercial e Máquinas de Estado

> **Nota de reconciliação (fusão real, não apenas concatenação):** as
> Seções 1 e 2 são as fontes de verdade **vigentes** (datadas de
> 2026-07-06 e 2026-07-13 respectivamente, states do Lead com 8 códigos:
> `novo_lead → contato_inicial → estudo_comercial → proposta_enviada →
> negociacao → ganho/perdido/cancelado`). A Seção 3 (`STATE_MACHINE_CRM.md`,
> 2026-07-05) é **anterior** a ambas e descreve um desenho de Lead
> **diferente e superado** (10 estados: `novo → em_pre_triagem →
> qualificado →...`), nunca implementado dessa forma — o pipeline real
> implementado é o das Seções 1/2. A Seção 3 permanece útil como registro
> histórico do desenho original e, principalmente, pelas partes que
> **não têm equivalente** nas Seções 1/2: os estados de Plano Assistencial
> e Contrato (já implementados, reaproveitados sem alteração) e o desenho
> ⚪ planejado de Implantação (ainda sem implementação em nenhum dos
> outros documentos oficiais). Por isso ela é mantida na íntegra abaixo,
> claramente marcada como **desenho original, parcialmente superado**.
>
> **Atualização — Programa de Implementação ADR-CRM-004 (2026-08-16):** a
> contradição registrada acima entre esta nota (8 estados) e o corpo da
> Seção 1 abaixo (que ainda cita `proposta_rascunho` como estado do Lead,
> preservado verbatim do `COMMERCIAL_STATE_MACHINE.md` original) foi
> investigada e resolvida a favor dos **8 estados**: `proposta_rascunho`,
> `contrato_rascunho` e `contrato_vigente` eram estados emprestados de
> Proposta/Contrato, gravados em `leads.status` por workflows de outros
> agregados — nunca estados genuínos do Lead (achado e decisão formalizados
> em `ADR-CRM-004-Separacao-Pipeline-Comercial-e-Workflow-Operacional.md` e
> `ADR-CRM-004_ENCERRAMENTO_OFICIAL.md`). O código (`leadEngine.STATUS_LEAD`,
> `workflowExecutor.js`, `workflowDefinitions.js`, catálogo
> `leads_catalogos`) foi corrigido para os 8 estados nesta mesma data. Ver a
> nota pontual na Seção 1 (§1. LEAD) abaixo.

---

## Seção 1 — Máquina de Estados Oficial do Comercial (vigente)

> Fonte original: `COMMERCIAL_STATE_MACHINE.md` — cobre Lead, Estudo
> Comercial, Cenário Comercial, Proposta e Contrato. **Esta é a fonte de
> verdade para o estado atual de cada entidade da cadeia comercial.**

# COMMERCIAL_STATE_MACHINE.md — Máquina de Estados oficial do Comercial

> 2026-07-13 (E2.2) · Documento ÚNICO das máquinas de estado da cadeia Lead → EC → Cenário → Proposta → Contrato.
> Fontes de verdade no código: `leadEngine`, `estudoComercialService`, `simulacaoEngine` (Cenário), `propostaVersioningEngine`, `contratosShared`/`useContratos`. Invariantes protegidos por testes permanentes (`scenario-invariants.test.js`, ADT). Alterar qualquer transição = revisão deste documento + teste correspondente.

---

## 1. LEAD (pipeline CRM)

> **⚠️ Nota pontual — Programa de Implementação ADR-CRM-004 (2026-08-16):**
> a linha "Estados" abaixo é o texto original do `COMMERCIAL_STATE_MACHINE.md`
> (2026-07-13), preservado verbatim por política de fusão deste documento
> (ver nota no topo do arquivo). Ela cita `proposta_rascunho` como estado do
> Lead e `GERAR_PROPOSTA_RASCUNHO → proposta_rascunho` como gatilho — **isso
> deixou de ser verdade em 2026-08-16**: `proposta_rascunho` era um estado
> emprestado de Proposta, nunca um estado genuíno do Lead (mesma causa raiz
> de `contrato_rascunho`/`contrato_vigente`, ver Seção 2 abaixo e
> `ADR-CRM-004_ENCERRAMENTO_OFICIAL.md`). O estado e a transição corretos e
> atualmente implementados são os 8 da Seção 2:
> `novo_lead → contato_inicial → estudo_comercial → proposta_enviada →
> negociacao → ganho` (terminais `perdido`/`cancelado`). O step que gravava
> `proposta_rascunho` em `leads.status` foi removido de
> `GERAR_PROPOSTA_RASCUNHO` (workflowDefinitions.js/workflowExecutor.js).

**Estados:** `novo_lead → contato_inicial → estudo_comercial → proposta_rascunho → proposta_enviada → negociacao → ganho` · terminais: `ganho` (positivo, congela o Lead), `perdido`, `cancelado` · reabertura: `perdido → negociacao`.
**Eventos/gatilhos:** 1ª atividade → contato_inicial; WF `CONVERSAO_LEAD_EC` → estudo_comercial; WF `GERAR_PROPOSTA_RASCUNHO` → proposta_rascunho; contrato Vigente (WF `ATIVACAO_CONTRATO`) → ganho + `cliente_id` retroativo.
**Bloqueios:** `ganho` = somente-leitura definitivo (ADR-D034). Kanban nunca transiciona terminais por arrasto.

## 2. ESTUDO COMERCIAL

**Estados observados no código:** `rascunho → simulacao → precificado → publicado` (+`versao`/`vigente` — versionamento próprio com vigência única).
**Regras:** versão nova via `criarNovaVersao` (anterior vira não-vigente); `publicarComoProposta` exige `pricing_atual` calculado (EC005); congela como fonte comercial na conversão.
**Bloqueios:** nenhuma edição direta em versões não-vigentes.

## 3. CENÁRIO COMERCIAL (`estudos_comerciais_simulacoes` — R2.1, mig 106)

```
rascunho → calculado → em_negociacao → enviado → selecionado → aprovado
 ↘ arquivado (terminal oficial) · descartado (terminal LEGACY = arquivado)
```

**Transições válidas (superset, `simulacaoEngine.TRANSICOES_VALIDAS`):** rascunho→{calculado, arquivado}; calculado→{em_negociacao, selecionado, aprovado, rascunho, arquivado}; em_negociacao→{enviado, selecionado, aprovado, rascunho, arquivado}; enviado→{selecionado, aprovado, arquivado}; selecionado→{aprovado, enviado, arquivado}; aprovado→{arquivado}.
**Eventos (timeline `entity_type='cenario'`):** criado · duplicado_de · preco_alterado · comentario · nova_versao · aprovado (com `decision_id`) · arquivado.
**Regras:** favorito = só visual (R4.3, nunca decide); Base = mais antigo sem linhagem, nunca some; versão nova exige motivo (SM010); exclusão só rascunho/calculado, nunca o Base, e converte-se em arquivamento se houver registros de trabalho (R4.4).
**Bloqueios (imutabilidade R2.2):** enviado/selecionado/aprovado/arquivado nunca são editados — alteração = duplicar/nova versão. **Invariantes:** vencedor único; favorito único; Base único (testados).

## 4. PROPOSTA

```
rascunho → enviada → em_negociacao → aprovada → convertida
 ↘ rejeitada · expirada (terminais)
internos: historica (versão substituída) · processando_versionamento (DEC-005)
```

**Eventos/auditoria:** envio (canal/data/quem — C3, mig 093); aceite (forma/quem/data + **`decision_id` imutável em campo próprio — mig 109**, propagado ao Contrato — mig 110 + `simulacao_id` = vencedor — E1/E2); conversão (WF `CONVERSAO_PROPOSTA` → contrato rascunho). `workflow_id` (mig 093) permanece reservado para execuções de workflow. **Imutabilidade do `decision_id` (homologação E2.4): nunca muda depois de gravado, em nenhuma entidade — ADITIVO é uma NOVA decisão comercial e aponta para um NOVO `decision_id`; jamais sobrescrever o existente** (regra completa em `ENGINE_BOUNDARIES.md`).
**Regras:** edição decidida SEMPRE pelo status persistido (`decidirAcao`); alteração comercial em comunicada → NOVA_VERSAO (V anterior → historica); **aceite-com-vencedor NUNCA versiona** (E2.1 — o cliente escolheu opção já comunicada) e dispara: espelho da projeção oficial + regeneração de `proposta_itens` + decisão de vencedor nos cenários (E2.2).
**Bloqueios:** terminais nunca editáveis; `processando_versionamento` exige recuperação explícita (Continuar/Cancelar); status internos nunca selecionáveis manualmente.

## 5. CONTRATO

```
rascunho → enviado → assinado → vigente → suspenso ⇄ / encerrado
```

**Eventos/auditoria:** envio/assinatura (canal/forma/quem — C3, mig 094); ativação = WF `ATIVACAO_CONTRATO` (cria Cliente + Paciente + PAD + Config Faturamento, congela o Lead) — nunca transição simples.
**Regras:** edição livre só em rascunho; mudança pós-assinatura = **Aditivo** (nunca reabre a proposta); rascunho é descartável (nada downstream nasceu).
**Bloqueios:** vigente/encerrado não editam; aditivo só em vigente.

---

## Cadeia de decisão (visão única)

```
Lead(ganho⇠ativação) EC(publicado) Cenário(aprovado│demais arquivados)
 └──────────────┴──────────────┘
 Proposta(aprovada + decision_id + espelho do vencedor)
 └→ convertida → Contrato(rascunho→…→vigente)
 └→ Cliente/Paciente/PAD/Faturamento
```

Pendentes de fase: snapshot da negociação (`opcoes[]`, E2.3) · consumo downstream declarado (E2.4) · reabertura explícita aprovada/convertida→negociação com contrato rascunho (E3) · evento `cenario.aprovado` (E4).

---

## Seção 2 — Pipeline Comercial: detalhamento dos 8 estados do Lead

> Fonte original: `PIPELINE_COMERCIAL.md` — complementa a Seção 1
> com o diagrama completo, transições automáticas/manuais e a regra
> de congelamento do Lead.

# PIPELINE_COMERCIAL.md — Máquina de Estados do Lead (Pipeline CRM)

> **EPIC-CRM-002 — Consolidação do Fluxo Comercial Oficial**
>
> Este documento define os estados oficiais do Pipeline Comercial
> (`leads.status`), suas transições (automáticas e manuais), a regra do
> Lead congelado e onde cada estado é consumido (Kanban, Dashboard).
>
> Versão: 2.0.0 · Criado em: 2026-07-05 · Revisado em: 2026-07-06
> Status: ATIVO — sincronizado com `DOMAIN_MODEL_CRM.md` v1.1.0
>
> **Revisão 2.0.0 (EPIC-CRM-002)**: reescrito para refletir a máquina de
> estados aprovada. Mudanças vs. v1.0.0:
> - Removidos estados intermediários sem uso real (`em_atendimento`,
> `pre_triagem`, `qualificado`) — pipeline simplificado para 8 estados.
> - Adicionada regra de **congelamento** do Lead ao atingir `ganho`.
> - Adicionadas **transições automáticas** (domínio decide, Kanban reflete).
> - Fonte de verdade: `DOMAIN_MODEL_CRM.md` §6.1.

---

## 1. Os 8 estados oficiais (ordem do funil)

| # | Código | Rótulo | Natureza |
|---|--------|--------|----------|
| 1 | `novo_lead` | Novo Lead | Status inicial (atribuído automaticamente) |
| 2 | `contato_inicial` | Contato Inicial | 1ª interação registrada |
| 3 | `estudo_comercial` | Estudo Comercial | EC criado a partir do Lead |
| 4 | `proposta_enviada` | Proposta Enviada | Simulação aprovada → Proposta gerada |
| 5 | `negociacao` | Negociação | Cliente negociando |
| 6 | `ganho` | Ganho | **Terminal positivo** — Lead congelado |
| 7 | `perdido` | Perdido | **Terminal negativo** (reativável) |
| 8 | `cancelado` | Cancelado | **Terminal neutro** |

---

## 2. Diagrama de estados

```
 ┌───────────────────────────────────────────┐
 │ CANCELADO (terminal) │
 └───────────────────────────────────────────┘
 ▲ ▲ ▲ ▲ ▲
 │ │ │ │ │
┌──────────┐ ┌─────────────┴─┐ ┌┴───────────────┐ ┌─┴───────────────┐
│ NOVO LEAD│───▶│CONTATO INICIAL│───▶│ESTUDO COMERCIAL│───▶│PROPOSTA ENVIADA │
└──────────┘ └───────────────┘ └────────────────┘ └───────┬─────────┘
 │
 ▼
 ┌───────────┐ ┌─────────────────────┐
 │ PERDIDO │◀───│ NEGOCIAÇÃO │
 │ │ │ │
 └─────┬─────┘ └──────────┬──────────┘
 │ │
 │ (reabertura) ▼
 │ ┌─────────────────┐
 └───────────▶│ GANHO │
 │ (Lead congela) │
 └─────────────────┘
```

---

## 3. Transições automáticas (domínio decide, Kanban reflete)

O Kanban **apenas reflete** o estado atual. Quem decide as transições é o
domínio (leadEngine + leadService), disparadas por ações de negócio:

| Ação do usuário / sistema | Transição automática |
|--------------------------|---------------------|
| 1ª atividade comercial registrada para este Lead | `novo_lead` → `contato_inicial` |
| Estudo Comercial criado a partir do Lead | (estado atual) → `estudo_comercial` |
| Simulação aprovada → Proposta gerada automaticamente | `estudo_comercial` → `proposta_enviada` |
| Proposta aceita (workflow `CONVERSAO_PROPOSTA`) | (estado atual) → `ganho` |

**Nunca**: uma transição automática de pipeline cria, altera ou deleta
qualquer entidade por conta própria — apenas muda o campo `leads.status`
e registra na timeline. A criação de EC, Proposta, Cliente, Paciente etc.
é sempre responsabilidade do Service/Workflow correspondente.

---

## 4. Transições manuais permitidas

| De | Para | Condição |
|----|------|----------|
| Qualquer não-terminal | `cancelado` | Livre |
| Qualquer não-terminal | `perdido` | Livre |
| `perdido` | `negociacao` | Reabertura (Lead volta a ser editável) |
| Estados adjacentes | Próximo/anterior | Livre (pipeline não impõe ordem rígida de avanço) |

**Restrição**: uma vez no estado `ganho`, **nenhuma transição é permitida**
(ver §5).

---

## 5. Regra do Lead congelado

Quando `leads.status = 'ganho'`:

- O Lead torna-se **somente-leitura**.
- Não aceita mais mudanças de status (nenhuma transição, manual ou
 automática).
- Não aceita novas atividades comerciais.
- Não aceita novos Estudos Comerciais.
- `leads.cliente_id` é preenchido com o id do Cliente recém-criado pelo
 workflow.

**Motivo**: o Lead cumpriu seu papel (captação → qualificação). Toda
operação futura ocorre no **Cliente** — que é a âncora permanente da
relação comercial.

**Exceção**: `cancelado` e `perdido` também são terminais, mas `perdido`
permite reabertura para `negociacao` (o contato pode voltar). `Cancelado`
é irrevogável (ex: contato duplicado, engano).

---

## 6. Por que é um catálogo configurável

Os 8 valores acima vivem em `leads_catalogos` (collection, tipo=`status`),
não em constantes JS hardcoded. Adicionar, renomear ou reordenar um
estágio não exige alteração de código — apenas edição da collection.

`leadEngine.validarTransicaoStatus` valida a **estrutura** da transição
(não pode faltar o novo status, não pode ser igual ao atual, Lead congelado
não aceita transição). Nunca hardcoda a lista de estados.

---

## 7. Onde o Pipeline é consumido

- **Kanban** (`LeadsPage.jsx`) — uma coluna por entrada de
 `leads_catalogos` (tipo=`status`, ordenada por `ordem`).
- **Lista/Tabela** (`LeadsPage.jsx`) — mesma fonte de dados, projeção
 diferente.
- **Dashboard Oficial** (`dashboardEngine`) — contagem por status,
 indicadores de taxa de conversão (ganhos / (ganhos + perdidos)).
- **Indicadores rápidos na LeadsPage** — total, ganhos, perdidos, taxa.

---

## 8. Relação com a máquina de estados da Proposta

O Pipeline do Lead e a máquina de estados da Proposta são **independentes**:

| Entidade | Máquina de estados | Escopo |
|----------|-------------------|--------|
| Lead | `novo_lead` →... → `ganho` | Pipeline CRM (funil comercial) |
| Proposta | `rascunho` → `enviada` → `em_negociacao` → `aprovada`/`recusada`/`expirada` | Ciclo de vida do documento comercial |

A Proposta não move o Lead diretamente. O que move o Lead é a **ação de
negócio** (aprovar simulação, aceitar proposta via workflow) — nunca uma
mudança de campo na Proposta.

---

## Referências

- — **fonte de verdade** (§6.1)
- `docs/crm/anexos/LEADS_ARCHITECTURE.md` — schema real de Lead
- — visão geral do domínio
- `apps/pocketbase/pb_migrations/1782500015_038_created_leads_catalogos.js` — seeds do catálogo

---

## Seção 3 — Anexo histórico: desenho original das máquinas de estado (E1, 2026-07-05)

> ⚠️ **PARCIALMENTE SUPERADO.** Fonte original:.
> As subseções "1. Lead" e "2. Proposta" abaixo descrevem um desenho
> **anterior** e **diferente** do que está vigente nas Seções 1/2 acima —
> mantidas apenas como registro histórico do desenho original (EPIC-DES-001).
> As subseções "3. Plano Assistencial", "4. Contrato" e "6. Estados
> operacionais já existentes" **continuam válidas** (documentam mecanismo
> já implementado, sem conflito com as Seções 1/2). A subseção "5.
> Implantação" continua **⚪ planejada** — nenhum outro documento oficial
> do CRM cobre esse desenho ainda.

# STATE_MACHINE_CRM.md — Estados e Transições da Jornada Comercial e Operacional

> **EPIC-DES-001**. Modelagem de estados — nenhuma collection ou
> `operationalStateEngine` alterado por este documento. Onde já existe um
> catálogo de estados real (Contrato, Plano Assistencial), este documento
> **reaproveita exatamente o que já existe**; onde não existe (Lead,
> Proposta formal, Implantação), propõe o desenho para implementação futura.
>
> Versão: 1.0.0 · Criado em: 2026-07-05

## Achado de Fase 0 relevante

O `operationalStateEngine` hoje modela estados apenas para **5 entidades
operacionais/pós-venda**: `estados_paciente` (9), `estados_contrato` (5),
`estados_plano_assistencial` (4), `estados_escala` (6), `estados_atendimento`
(6) — todos com campos de permissão (`permite_*`) por registro, mas **sem
tabela formal de transições** (só documento, via `businessRulesEngine`
BR-055, tem transições explícitas hoje). Além disso, `workflowExecutor.js`
chama `ose.validarTransicao?.(...)` com optional chaining — **esse método
não existe** em `operationalStateEngine/index.js` hoje, ou seja, a
validação de transição de estado do paciente durante alta/óbito é hoje um
no-op silencioso. Este é um débito técnico pré-existente, não introduzido
por esta EPIC — registrado para que a implementação futura das novas
máquinas de estado (Lead, Implantação) não repita o padrão de "campo de
permissão sem validação de transição real".

**Não existe** `estados_proposta` nem `estados_lead` em nenhuma migration.
`propostas.status` é hoje um campo `select` simples, sem catálogo
parametrizável nem validação de transição.

## 1. Lead ⚪ planejado

| Estado | Significado | Quem pode transicionar | Permissões |
|---|---|---|---|
| `novo` | acabou de entrar, pré-triagem pendente | Comercial / ISA (automático) | Editável, sem avaliação ainda |
| `em_pre_triagem` | pré-triagem em andamento | Comercial / ISA | — |
| `qualificado` | pré-triagem concluída, apto para Avaliação | Comercial | Habilita agendamento de Avaliação Inicial |
| `desqualificado` | descartado (fora de área, não é público-alvo, etc.) | Comercial | Terminal — só reabertura manual |
| `em_avaliacao` | Avaliação Inicial agendada/em andamento | Comercial/Enfermagem | — |
| `avaliado` | Avaliação concluída, Plano Proposto gerado | Sistema (evento `AvaliacaoConcluida`) | Habilita Simulações |
| `em_simulacao` | Simulações em andamento | Comercial | — |
| `proposta_enviada` | Proposta gerada e enviada | Sistema (evento `PropostaCriada`) | — |
| `convertido` | Proposta aceita, virou Contrato | Sistema (evento `PropostaAceita`) | Terminal — Lead permanece como histórico |
| `perdido` | Proposta recusada ou Lead abandonado após envio | Comercial | Terminal |

```mermaid
stateDiagram-v2
 [*] --> novo
 novo --> em_pre_triagem
 em_pre_triagem --> qualificado
 em_pre_triagem --> desqualificado
 qualificado --> em_avaliacao
 em_avaliacao --> avaliado
 avaliado --> em_simulacao
 em_simulacao --> proposta_enviada
 proposta_enviada --> convertido
 proposta_enviada --> perdido
 desqualificado --> [*]
 convertido --> [*]
 perdido --> [*]
```

## 2. Proposta 🟡 existe campo `status`, sem catálogo parametrizável

Estados atuais (`propostas.status`, já implementado):
`rascunho / enviada / em_negociacao / aprovada / rejeitada / expirada / convertida`.

Transições observadas no código real: `workflowExecutor.js` marca
`convertida` ao final de `CONVERSAO_PROPOSTA` (`marcar_proposta_convertida`).
Nenhuma outra transição está codificada formalmente hoje (a UI de
`PropostasPage.jsx` provavelmente permite mudança manual de status, sem
validação de transição).

```mermaid
stateDiagram-v2
 [*] --> rascunho
 rascunho --> enviada
 enviada --> em_negociacao
 em_negociacao --> aprovada
 em_negociacao --> rejeitada
 enviada --> expirada
 aprovada --> convertida
 rejeitada --> [*]
 expirada --> [*]
 convertida --> [*]
```

**Gap registrado** (não corrigido nesta EPIC): sem tabela formal de
transições nem `motivo_perda`/`motivo_revisao` — ver `USER_JOURNEYS.md` §8
e `ROADMAP_CRM.md`.

## 3. Plano Assistencial 🟢 já implementado (reaproveitado sem alteração)

Dois catálogos coexistem hoje (confirmados por auditoria):

- `planos_assistenciais.status` (schema): `rascunho / vigente / substituido / encerrado`.
- `estados_plano_assistencial` (OSE, catálogo parametrizável): `vigente / em_revisao / suspenso / expirado`, com permissões `permite_gerar_escala/permite_alteracoes/permite_consulta`.

```mermaid
stateDiagram-v2
 [*] --> rascunho
 rascunho --> vigente: ativarVersao()
 vigente --> substituido: nova versão ativada
 vigente --> encerrado
 substituido --> [*]
 encerrado --> [*]
```

**Nova regra desta EPIC (aditiva, sem alterar o mecanismo)**: a primeira
versão de um Plano pode agora nascer em estágio de Proposta (`rascunho`,
vinculada a `proposta_id` em vez de `contrato_id` — ver gap de schema em
`USER_JOURNEYS.md` §5) e, na Implantação, uma nova versão (`origem:
'implantacao'`) é criada e promovida a `vigente` — usando exatamente o
mecanismo `duplicarVersao()`/`ativarVersao()` já existente em
`usePlanoAssistencial.js`.

## 4. Contrato 🟢 já implementado (reaproveitado sem alteração)

- `contratos.status`: `ativo / suspenso / encerrado`.
- `estados_contrato` (OSE): `ativo / suspenso / em_renovacao / encerrado / cancelado`, permissões `permite_faturamento/permite_novos_atendimentos/permite_alteracoes/permite_consulta`.

```mermaid
stateDiagram-v2
 [*] --> ativo
 ativo --> suspenso
 ativo --> em_renovacao
 suspenso --> ativo
 em_renovacao --> ativo
 ativo --> encerrado
 ativo --> cancelado
 suspenso --> encerrado
 encerrado --> [*]
 cancelado --> [*]
```

Workflows já existentes que operam esses estados: `RENOVACAO_CONTRATUAL`,
`CANCELAMENTO_CONTRATO`, `REAJUSTE_CONTRATUAL`, `ALTA_PACIENTE`
(indiretamente encerra contrato).

## 5. Implantação ⚪ planejado

| Estado | Significado | Responsável | Permissões |
|---|---|---|---|
| `planejada` | Contrato assinado, checklist ainda não iniciado | Coordenação | — |
| `em_andamento` | Checklist sendo executado (documentos/equipe/escalas/treinamentos) | Coordenação/Enfermagem | Edição do checklist |
| `bloqueada` | Pendência externa (ex.: documento faltando, equipe indisponível) | Coordenação | Somente leitura até desbloqueio |
| `concluida` | Checklist 100%, data de início real registrada | Sistema (todos os itens concluídos) | Terminal — dispara `ImplantacaoConcluida` |
| `cancelada` | Implantação abortada (ex.: cliente desistiu após contrato) | Coordenação/Comercial | Terminal |

```mermaid
stateDiagram-v2
 [*] --> planejada
 planejada --> em_andamento
 em_andamento --> bloqueada
 bloqueada --> em_andamento
 em_andamento --> concluida
 planejada --> cancelada
 em_andamento --> cancelada
 concluida --> [*]
 cancelada --> [*]
```

## 6. Estados operacionais já existentes (referência, sem alteração)

Paciente (9), Escala (6), Atendimento (6) — ver `MASTER_ARCHITECTURE.md`
§4.2 e migration `1782300000_025_operational_state_collections.js`. A
jornada nova entrega o Paciente Oficial já no estado inicial `ativo`
(`estados_paciente`), consistente com o fluxo atual de
`AssistenteImplantacaoPage.jsx`/`PacienteFormModal.jsx`.

## Referências

- `docs/crm/anexos/USER_JOURNEYS.md` — jornada e status de implementação de cada etapa.
- — eventos disparados em cada transição.
- `docs/crm/anexos/AUTOMATION_BLUEPRINT.md` — automações acionadas por transição.
- `apps/web/src/lib/operationalStateEngine/` — mecanismo real hoje (Contrato/Plano/Paciente/Escala/Atendimento).
