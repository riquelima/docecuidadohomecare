# JORNADA_PACIENTE.md — Arquitetura da Jornada e do Agregado Paciente

> **STATUS: APROVADA (com correção) em 2026-07-14 — implementação
> autorizada a partir da Fase A redefinida (§8).** Nenhum código,
> migration ou collection foi criado até este ponto do documento; a
> execução segue o plano de fases abaixo.
>
> Versão: 0.2.0 (corrigida e aprovada) · Criado em: 2026-07-14
>
> **Correção do usuário (2026-07-14)**: a versão 0.1.0 propunha uma nova
> collection `implantacoes` e um novo status intermediário
> `paciente.status = 'implantacao'`, gating a criação do Paciente Ativo.
> **Isso foi rejeitado explicitamente** — o usuário determinou que o
> fluxo oficial já consolidado deve ser mantido sem alteração: **o
> Contrato assinado gera o Cliente; é a partir do Cliente que ocorre toda
> a configuração operacional (modalidade de atendimento, equipe, escalas,
> PAD, financeiro, documentos)**. Não há novo módulo intermediário nem
> novo estado bloqueando `ATIVACAO_CONTRATO`. As seções §4, §6, §7 e §8
> abaixo foram reescritas para refletir essa correção — a versão 0.1.0
> (com collection/status novos) está formalmente descartada.

---

## 1. Auditoria completa (achados de código real)

### 1.1 Já existe modelagem oficial — e ela já contém a resposta do usuário

Antes de desenhar qualquer coisa nova, a auditoria encontrou que **a
jornada comercial já tem dois documentos congelados** que cobrem boa
parte do que foi pedido:

- `USER_JOURNEYS.md` (ADR-D019, EPIC-DES-001) — fonte oficial única da
 jornada do cliente.
- `DOMAIN_MODEL_CRM.md` (ADR-D027/D029/D031/D032, EPIC-CRM-002) —
 **"APROVADO E CONGELADO"**, glossário Lead/Cliente/Paciente, fonte
 oficial de cada dado, máquinas de estado.
- `STATE_MACHINE_CRM.md` (EPIC-DES-001) — já contém, na íntegra, uma
 máquina de estados para **Implantação** (`planejada → em_andamento →
 bloqueada/concluida/cancelada`), marcada ⚪ *planejada* — **desenhada,
 aprovada como documento, nunca implementada**.

**Achado crítico nº 1 — inconsistência entre os dois documentos oficiais**:

- `USER_JOURNEYS.md` (fluxograma e diagrama ER) descreve: `Contrato →
 Implantação → conclui → cria Paciente`. Implantação **antecede** e
 **origina** o Paciente.
- `DOMAIN_MODEL_CRM.md` §5 e ADR-D031/D032 descrevem: `Contrato(Vigente)
 → workflow ATIVACAO_CONTRATO cria Cliente + Paciente(ativo) + Plano +
 Config Faturamento simultaneamente` — e só depois disso ocorre
 "Implantação" (sem definição formal do que isso significa nesse ponto).

Ou seja: **os dois documentos "oficiais" discordam sobre se o Paciente
nasce antes ou depois da Implantação.** Isso não foi resolvido em nenhuma
EPIC anterior. A sugestão do usuário (Contrato não deveria criar
Paciente Ativo instantaneamente) é, na prática, **a mesma direção já
apontada por `USER_JOURNEYS.md`** — só nunca foi reconciliada com
`DOMAIN_MODEL_CRM.md` nem implementada. Este documento propõe a
reconciliação (§4).

### 1.2 O que existe em código, hoje

| Item | Realidade encontrada |
|---|---|
| `workflowExecutor.js` / `ATIVACAO_CONTRATO` (WF-021) | **Mecanismo vivo.** No instante em que `Contrato.status → 'vigente'`, cria atomicamente: Cliente, Paciente (`status: 'ativo'` — já direto, sem checkpoint humano), `config_faturamento`, competência inicial, Plano Assistencial. Comentário no próprio código já chama isso de "Implantação Automática do Paciente". |
| `workflowDefinitions.js` / `IMPLANTACAO_PACIENTE` (WF-001) | **Código morto.** Grep completo em `components/` e `pages/` não encontrou nenhum chamador. Era acionado por `AssistenteImplantacaoPage.jsx`, que **não existe mais** no código atual (só sobrevive em comentários de outros arquivos explicando uma refatoração anterior). O desenho de passos desse workflow morto (validar dados → criar paciente → salvar modalidade → salvar escala padrão → gerar escala inicial → calcular projeção → publicar eventos) é, porém, um bom esqueleto de **checklist de Implantação** — reaproveitável conceitualmente (não como código) no desenho novo. |
| `PacientesPage.jsx` | **Boa notícia, já resolvido por EPIC-CORE-001**: o botão "Novo Paciente" já abre `EstudoComercialFormModal`, não `PacienteFormModal`. A criação ad-hoc de paciente fora do fluxo comercial já foi fechada. `PacienteFormModal` hoje só é usado para **editar** paciente existente. |
| `PacienteFormModal.jsx` (850 linhas) | 6 abas (Dados / Escala Cliente / Financeiro / Contrato / Equipamentos / Histórico) num único formulário — **não é wizard**. Mistura, no mesmo registro `pacientes`, dados genuinamente pessoais (nome/cpf/telefone/endereço/nascimento/diagnóstico) com dados **contratuais e comerciais duplicados** (`numero_contrato`, `status_contrato`, `data_assinatura`, `inicio_vigencia`, `fim_vigencia`, `responsavel_financeiro`, `cpf_responsavel`, `tipo_cobranca` + ~15 campos de precificação, `equipamentos_locados`). Isso viola ADR-D027 (Fonte Oficial Única) — esses dados já têm fonte oficial própria em `contratos`/`config_faturamento`. |
| `PacienteDetalheModal.jsx` (255 linhas) | Modal somente-leitura com **apenas 3 abas**: Financeiro (KPIs + gráfico 6 meses, boa qualidade), Contratos (`ContratoDocumentosSection`), Documentos (`PacienteAnexosSection`). **Não é uma Tela 360°** — faltam Dados, Comercial, Assistencial, Operacional, Timeline por completo. |
| `pacientesService.js` (69 linhas) | DAL puro (CRUD), sem regra de negócio — correto e não precisa mudar. |
| Collections relacionadas (`INVENTARIO_COLECOES.md`) | `pacientes`, `contratos`, `planos_assistenciais`, `atendimentos`, `escalas_padrao`, `profissional_clientes`, `recebimentos_clientes`, `config_faturamento`, `propostas`, `eventos_assistenciais` — todas já existem. **Não existe** `implantacoes`. Não foi confirmado neste audit se `clientes` (prevista em `DOMAIN_MODEL_CRM.md` como nova) já foi de fato criada — item a verificar na Fase A de implementação, não bloqueia esta proposta. **Não existe** nenhuma collection de "Supervisões" — tratado como gap aberto, não escopo desta EPIC (ver §7). |

### 1.3 Conclusão da auditoria

Não é necessário desenhar a jornada comercial do zero — **ela já existe,
está congelada e é boa**. O trabalho real desta EPIC é: (a) reconciliar a
única inconsistência real encontrada (Implantação antes/depois do
Paciente), (b) desenhar o que de fato nunca foi desenhado — o **agregado
Paciente** e a **Tela 360°** — e (c) decidir o destino do Wizard de
Cadastro à luz do que já foi resolvido por EPIC-CORE-001.

---

## 2. Arquitetura do agregado Paciente

```mermaid
flowchart TB
 subgraph AGG["Paciente (aggregate root)"]
 DP["Dados Pessoais\n(pacientes: nome, cpf, nascimento,\nsexo, endereço) — 🟢 reusar, limpar"]
 end
 AGG --> RESP["Responsáveis / Contatos\n🟡 hoje campo solto em `pacientes`\n→ mover para relação com `clientes`"]
 AGG --> DOC["Documentos\n🟢 PacienteAnexosSection (DMS) — reusar tal qual"]
 AGG --> PLANO["Plano Assistencial\n🟢 `planos_assistenciais` versionado — reusar tal qual"]
 AGG --> ESC["Escalas\n🟢 `escalas_padrao` / `atendimentos` — reusar tal qual"]
 AGG --> FIN["Financeiro\n🟡 `config_faturamento`/`recebimentos_clientes` já existem\n→ parar de duplicar em `pacientes`"]
 AGG --> CONT["Contratos\n🟡 `contratos` já existe\n→ `pacientes` deve referenciar, não duplicar"]
 AGG --> TL["Timeline\n🟢 `timeline_events` (genérico entity_type+entity_id) — reusar tal qual"]
 AGG --> OCO["Ocorrências\n🟡 provável sobreposição com `eventos_assistenciais`\n→ confirmar na Fase A, não criar novo"]
 AGG --> SUP["Supervisões\n⚪ não encontrada nenhuma collection hoje\n→ FORA DE ESCOPO desta EPIC (sem 2º consumidor provado ainda)"]
 AGG --> CONFIG["Configuração Operacional\n(conceito de UX, não entidade nova)\nmodalidade · equipe · escalas · PAD · financeiro · documentos"]
```

Regra explícita: nenhuma seta acima implica criar collection nova, exceto
onde marcado. A maioria já existe — o problema nunca foi falta de dados,
foi **dados no lugar errado** (Financeiro/Contrato duplicados dentro de
`pacientes`) e **falta de uma tela que amarre tudo** (§5).

---

## 3. Fluxogramas

### 3.1 Jornada ponta a ponta (corrigida — fluxo consolidado mantido)

```mermaid
flowchart LR
 LEAD[Lead] --> EC[Estudo Comercial]
 EC --> SIM[Simulações]
 SIM --> PROP[Proposta]
 PROP --> ACEITE[Aceite]
 ACEITE --> CTR_R["Contrato (Rascunho)"]
 CTR_R --> REV["Revisão / Assinatura"]
 REV --> CTR_V["Contrato (Vigente)"]
 CTR_V -->|ATIVACAO_CONTRATO, sem alteração| CLI["Cliente criado"]
 CLI -->|mesmo workflow, sem alteração| PAC["Paciente criado\nstatus = 'ativo' (como hoje)"]
 CLI -->|mesmo workflow, sem alteração| PLANO_V["Plano Assistencial\n(versão inicial)"]
 CLI -->|mesmo workflow, sem alteração| FIN_CFG["Config Faturamento\n+ Competência inicial"]
 PAC --> CONFIG["Configuração Operacional\n(a partir do Cliente/Paciente já criados)\nmodalidade · equipe · escalas · PAD · financeiro · documentos"]
 CONFIG --> OPER["Operação\n(Escalas/Atendimentos)"]
```

**Nota**: `ATIVACAO_CONTRATO` **não é alterado**. "Implantação" deixa de
ser um módulo/estado que antecede ou bloqueia o Paciente — passa a ser o
**rótulo conceitual da configuração operacional** que já acontece hoje
(ou deveria acontecer de forma mais guiada) logo após Cliente/Paciente
existirem. Não há gate, não há novo status.

### 3.2 Estados de Implantação — descartados

A máquina de estados de `STATE_MACHINE_CRM.md` §5
(`planejada/em_andamento/bloqueada/concluida/cancelada`) **não será
adotada** por esta EPIC — criaria exatamente o módulo intermediário que o
usuário determinou não introduzir. Fica registrado como **arquitetura
preparada, mas não acionada agora** (mesmo critério de `DEC-008`: sem 2
consumidores reais, sem gatilho concreto, não implementar).

---

## 4. Jornada Oficial do Paciente — mantida, sem novo módulo intermediário

As etapas **Lead → Contrato (Vigente) → Cliente/Paciente/Plano/Financeiro**
já estão 100% especificadas em `USER_JOURNEYS.md`/`DOMAIN_MODEL_CRM.md` e
**permanecem exatamente como estão implementadas hoje** — `ATIVACAO_CONTRATO`
não é alterado, `pacientes.status` continua nascendo `ativo`, sem estágio
intermediário.

| Estado | Objetivo | Requisito de entrada | Requisito de saída | Responsável | Eventos gerados |
|---|---|---|---|---|---|
| **Contrato Vigente** (gatilho) | Formalizar vínculo jurídico | Contrato assinado | Dispara `ATIVACAO_CONTRATO` (sem alteração) | Comercial/Coordenação | `ContratoAtivado` |
| **Cliente / Paciente / Plano / Financeiro criados** | Mesmo mecanismo de hoje, sem alteração | Contrato vigente | — | Sistema (workflow) | `ClienteCriado`, `PacienteCriado`, `ContratoCriado` (já existem) |
| **Configuração Operacional** (conceito, não estado de banco) | Guiar a Coordenação pela configuração real do atendimento: modalidade, equipe, escalas, PAD, financeiro, documentos — a partir do Cliente/Paciente já existentes | Paciente já criado (`ativo`) | Configuração completa (mesmos critérios de hoje) | Coordenação/Enfermagem | Sem eventos novos — reusa os já existentes de cada sub-mecanismo (Plano, Escala, Financeiro, Documentos) |
| **Em Atendimento** | Operação diária (já 100% implementado, sem alteração) | Paciente ativo e configurado | Alta/Óbito/Suspensão | Operação | — |
| **Alta / Óbito / Encerrado** | Já implementado via `ALTA_PACIENTE`/`OBITO_PACIENTE` (workflow existente) — sem alteração | — | — | — | — |

**Decisão de modelagem**: não há novo valor de status, não há nova
collection. "Implantação" é tratada como **um wizard/checklist de UI**
que organiza, para o usuário, passos que hoje já existem mas estão
espalhados (configurar modalidade em `PacienteFormModal`, escala em tela
própria, PAD em `planos_assistenciais`, financeiro em
`config_faturamento`, documentos no DMS) — sem criar nenhum novo dado
nem gate no banco.

---

## 5. Tela 360° do Paciente

**Achado**: não existe hoje nenhuma tela equivalente — `PacienteDetalheModal`
cobre só 3 das 7 seções pedidas, e é um modal (contêiner errado para o
volume de informação de uma visão 360°).

**Proposta**: promover o conteúdo para uma **página** nova
(`/pacientes/:id`, fora de modal), reaproveitando tudo que já existe:

| Seção | Fonte de dados (já existente, reusar) | Status |
|---|---|---|
| Dados | `pacientesService` — só campos pessoais, após limpeza (§7) | 🟡 requer limpeza de campos |
| Comercial | `leadService`/`estudoComercialService`/`propostasService`/`contratosService` (leitura por `cliente_id`) | 🟢 dados já existem, só leitura nova |
| Financeiro | Lógica já existente em `PacienteDetalheModal` (KPIs + gráfico 6 meses) — migrar como está | 🟢 reusar sem reescrever |
| Assistencial | `planoAssistencialService` (versões, diagnóstico, equipamentos, medicamentos) | 🟢 reusar |
| Operacional | Escalas/Atendimentos/Coberturas/Ocorrências (`escalas_padrao`, `atendimentos`, `eventos_assistenciais`) | 🟢 reusar |
| Documentos | `ContratoDocumentosSection` + `PacienteAnexosSection` — já existem, comprovados | 🟢 reusar sem alteração |
| Timeline | `timeline_events` (mecanismo genérico já desenhado em `DOMAIN_MODEL_CRM.md`) | 🟢 reusar |

Nenhum componente novo de Design System é necessário — `Tabs` (shadcn)
já é usado em todo o sistema. **Não é um Wizard** (não há passos
sequenciais nem submissão) — não deve usar `WizardLayout`.

---

## 6. Wizard de Cadastro do Paciente — decisão técnica

Pergunta do usuário: cadastro em Wizard único, em etapas posteriores, ou
via Implantação?

**Resposta, com justificativa (corrigida)**: **via Cliente/Paciente já
criados pelo fluxo consolidado — não existe "Wizard de Cadastro de
Paciente" isolado, nem novo módulo de Implantação bloqueando nada**,
porque:

1. EPIC-CORE-001 já fechou a criação ad-hoc de paciente (`PacientesPage`
 redireciona para `EstudoComercialFormModal`). Criar um segundo caminho
 de cadastro de paciente contradiria essa decisão já tomada.
2. Dados pessoais/clínicos do paciente **já nascem no Estudo Comercial**
 (fonte oficial, ADR-D020) e são copiados para `pacientes` no
 `ATIVACAO_CONTRATO`, **sem alteração** — reescrevê-los num wizard novo
 duplicaria dado com fonte oficial já definida (violaria ADR-D027).
3. O que falta não é um cadastro novo, é **organizar em um único lugar
 guiado** os passos de configuração operacional que já existem hoje,
 espalhados: modalidade de atendimento, equipe inicial, escala inicial,
 confirmação do Plano Assistencial (PAD), confirmação financeira,
 documentos. Proposta: um **wizard de configuração pós-criação** —
 reusa 100% o Wizard Design System (`WizardLayout
 variant="fullscreen"`, mesmo padrão do `VisitaTecnicaWizard`) —
 operando sobre o Paciente **já criado e já `ativo`** (sem gate, sem
 novo status), como uma conveniência de UX para a Coordenação, não como
 uma etapa de máquina de estados. É o **segundo consumidor real** do
 Wizard Design System fora do CRM comercial, validando o critério de
 aceite já definido na Fase 3.
4. `PacienteFormModal` continua existindo, mas só como **edição** de
 paciente já ativo — e deve perder os campos contratuais/comerciais
 duplicados (§7), não ganhar mais campos.

---

## 7. Separação de dados e impactos

### 7.1 Separação por domínio (campos hoje em `PacienteFormModal`/`pacientes`)

| Domínio | Campos | Situação hoje | Ação proposta |
|---|---|---|---|
| Pessoais | nome, cpf, telefone, email, endereço, nascimento, sexo | Corretos em `pacientes` | Manter |
| Assistenciais | diagnóstico, tipo_atendimento, escala_personalizada, equipamentos_locados | Corretos em `pacientes`/`planos_assistenciais` | Manter (equipamentos pode migrar para Plano Assistencial no futuro, não urgente) |
| Operacionais | tipo_atendimento, escala_personalizada | Corretos | Manter |
| **Comerciais/Contratuais — Grupo 1 (parentesco)** | parentesco_responsavel | ✅ **Homologado (Fase C1, 2026-07-14)** — Fonte Oficial `pacientes.parentesco_cliente` (já existente, migration 046). Backfill migration 122. Escrita congelada no campo legado; leitura com fallback | Concluído — ver `MATRIZ_CONSOLIDACAO_FONTE_OFICIAL_PACIENTE.md` |
| **Comerciais/Contratuais — Grupo 2 (dados contratuais)** | numero_contrato, inicio_vigencia, fim_vigencia, data_inicio_contrato, data_fim_contrato | ✅ **Homologado (Fase C1, 2026-07-14)** — Fonte Oficial `contratos.numero`/`vigencia_inicio`/`vigencia_fim`. Backfill migration 123. `data_assinatura` migrado só na leitura (prioriza `contratos.data_assinatura`); escrita inalterada por decisão explícita (fora do escopo da DEC-010/Grupo 5, que tratou exclusivamente de `status_contrato`) | Concluído — ver `MATRIZ_CONSOLIDACAO_FONTE_OFICIAL_PACIENTE.md` |
| **Comerciais/Contratuais — Grupo 3 (responsável financeiro)** | responsavel_financeiro, cpf/telefone/email/whatsapp_responsavel | ✅ **Homologado (Fase C1, 2026-07-14)** — Fonte Oficial `clientes.*` (cadastro/contato, DEC-009); `contratos` mantém Snapshot Jurídico próprio quando necessário, sem retroatividade sobre documentos já emitidos. Backfill migration 124. Gap conhecido: `{{responsavel.rg}}`/`{{responsavel.endereco}}` sem Fonte Oficial definida (pré-existente, fora do escopo) | Concluído — ver `MATRIZ_CONSOLIDACAO_FONTE_OFICIAL_PACIENTE.md` |
| **Comerciais/Contratuais — Grupo 4 (histórico)** | historico_alteracoes | ⏸️ **Bloqueado — dependência externa** (aguarda validação definitiva da Timeline/`timeline_events` antes de migrar a escrita; sem decisão de produto pendente, mecanismo já existe) | Bloqueado por dependência externa |
| **Comerciais/Contratuais — Grupo 5 (status_contrato)** | status_contrato | ✅ **Homologado (Fase C1, 2026-07-14)** — DEC-010 concluiu que `status_contrato` e `contratos.status` são o mesmo domínio contratual (não domínios distintos); `contratos.status` é a Fonte Oficial, `status_contrato` congelado, `renovacao` tratado como evento do ciclo de vida (WF-018), não estado. Migration 125 (auditoria, sem escrita) | Concluído — ver `MATRIZ_CONSOLIDACAO_FONTE_OFICIAL_PACIENTE.md` |
| **Financeiros** | tipo_cobranca + ~15 campos de precificação, dia_faturamento, dia_vencimento, percentual_imposto | ⏸️ **Fora da Fase C1** — `financialEngine` ainda lê exclusivamente de `pacientes`; migração passa a ser uma EPIC própria (Fase C2), com levantamento de leituras, estratégia com fallback, comparação de cálculo antigo×novo e plano de rollback antes de qualquer remoção | Bloqueado — EPIC própria |

**Nota (2026-07-14)**: a estratégia adotada para os Grupos 1 e 2 foi
incremental — migrar a Fonte Oficial e congelar o campo legado, **preservando
a UX atual** de `PacienteFormModal` (os campos continuam editáveis na mesma
tela). A transformação de `PacienteFormModal` numa tela predominantemente de
leitura (linkada à tela de Contrato), originalmente proposta nesta seção,
**fica para uma EPIC futura de simplificação de experiência** — consolidação
de dado e simplificação de interface são objetivos diferentes, tratados em
momentos diferentes (decisão do usuário, Fase C1).

**Risco explícito**: migrar esses campos para fora de `pacientes` é uma
mudança de schema com dado em produção — não deve ser feita junto com a
Implantação (§8, Fase E é isolada e deliberadamente por último).

### 7.2 Impactos por camada (corrigido — sem novo módulo)

| Camada | Impacto |
|---|---|
| Banco | **Nenhuma collection nova, nenhum valor de status novo.** `ATIVACAO_CONTRATO` permanece byte-a-byte igual. |
| Serviços | Nenhum serviço novo de "Implantação". Apenas o novo consumo, por um wizard de UI, dos services já existentes (`planoAssistencialService`, `escalaEngineService`, `pacientesService`, `financialService`, DMS). |
| Workflow | Nenhuma alteração em `ATIVACAO_CONTRATO`. `IMPLANTACAO_PACIENTE` (WF-001, já morto) permanece marcado como deprecado na documentação, sem exclusão de código nesta fase. |
| Hooks | Nenhum previsto. |
| Documentos | Sem alteração — DMS já pronto, só novo consumidor (o wizard de configuração). |
| Financeiro | Sem alteração — Config/competência continuam nascendo no Contrato Vigente exatamente como hoje. |
| Escalas | Sem alteração de mecanismo — o wizard apenas guia o preenchimento do que já existe (`escalas_padrao`). |
| Timeline | Nenhum evento novo obrigatório — o wizard pode opcionalmente publicar um evento de UX (`ConfiguracaoOperacionalConcluida`) só se houver necessidade real comprovada; não implementar de saída (mesmo critério `DEC-008`). |

---

## 8. Plano de implementação em fases (corrigido)

| Fase | Entrega | Valida |
|---|---|---|
| **A — Wizard de Configuração Operacional** | `WizardLayout fullscreen` (2º consumidor real do Design System) guiando modalidade, equipe, escala inicial, confirmação de Plano Assistencial, confirmação financeira, documentos — operando sobre Paciente já `ativo`, sem novo dado de banco | Fluxo ponta a ponta funcional, sem alterar `ATIVACAO_CONTRATO` |
| **B — Tela 360°** | Nova página `/pacientes/:id`, migrando `PacienteDetalheModal` + novas abas (Dados/Comercial/Assistencial/Operacional/Timeline) | Todas as 7 seções navegáveis com dado real |
| **C — Limpeza de campos** (isolada, por último, por ser a de maior risco) | Remover escrita duplicada de campos comerciais/financeiros em `pacientes`/`PacienteFormModal`, passando a exibi-los em modo leitura a partir de `contratos`/`config_faturamento` | Sem perda de dado, `PacienteFormModal` só lê o que não é dele |
| **D — Homologação** | E2E do fluxo completo Contrato→Cliente/Paciente→Configuração Operacional | Testes reais executados, não só desenhados |

**Removido desta versão** (rejeitado pelo usuário, mantido só como
registro histórico): Fase de "Fundação de dados" com nova collection
`implantacoes` e novo status `pacientes.status = 'implantacao'`.

---

## Fase A — Relatório de Implementação (concluída, 2026-07-14)

**Diagnóstico**: Escala Padrão e Plano Assistencial já tinham lógica de
negócio corretamente isolada em hooks/services (`useEscalaPadrao`,
`usePlanoAssistencial`, `escalaEngineService`) — só faltava separar o
"container" (modal) do "formulário" para permitir reuso no Wizard.
Financeiro não teve extração (`ConfigFinanceiraPage` é administração geral,
não um formulário por paciente); "Equipe" foi fundida na etapa Escala
(mesma decisão no sistema hoje).

**Arquivos extraídos** (estrutural, sem alteração de regra/payload):
- `EscalaPadraoForm.jsx` — estado, efeitos e JSX movidos de `EscalaPadraoModal.jsx`.
- `PlanoForm.jsx` — estado, efeitos e JSX movidos de `PlanoFormModal.jsx`.

**Arquivos reescritos como wrappers finos** (só container, mesma API pública):
- `EscalaPadraoModal.jsx` — agora só `BaseModal` + `<EscalaPadraoForm ref/>`.
- `PlanoFormModal.jsx` — agora só `BaseModal` + `<PlanoForm ref/>`.

**Arquivos novos** (sem extração — lógica nova, pequena, de confirmação):
- `WizardConfiguracaoOperacional.jsx` — orquestrador (`WizardLayout
 variant="fullscreen"`), 5 etapas: Modalidade, Escala/Equipe (reusa
 `EscalaPadraoForm`), Plano Assistencial (reusa `PlanoForm`), Financeiro
 (leitura de `config_faturamento`, sem escrita), Documentos (reusa
 `PacienteAnexosSection`, sem alteração).

**Arquivos reutilizados sem nenhuma modificação**: `PacienteAnexosSection.jsx`,
`useEscalaPadrao.js`, `usePlanoAssistencial.js`, `escalaEngineService.js`,
`pacientesService.js`, `contratosService.js`, `financeiroService.js`,
todos os componentes do Wizard Design System (`components/wizard/*`).

**Entry point** (mínimo, Fase B fará a Tela 360° definitiva): botão
"Configurar Atendimento" adicionado em `PacienteDetalheModal.jsx` via
`headerExtra` do `BaseModal` — abre `WizardConfiguracaoOperacional` sem
alterar nenhum comportamento existente da tela.

**Como o Wizard reutiliza sem duplicar**: `EscalaPadraoForm`/`PlanoForm`
expõem `submit: Promise<boolean>` via `useImperativeHandle` — o mesmo
componente é montado dentro de `BaseModal` (modal antigo) ou dentro de
`WizardLayout` (wizard novo); só o container e quem dispara `submit`
mudam (botão do modal vs. `validate` da etapa do wizard). Nenhuma lógica
de validação, cálculo ou persistência existe em dois lugares.

**Impactos identificados**: nenhum schema/collection alterado; nenhum
workflow alterado; `PacienteFormModal.jsx` não foi tocado (permanece como
está — sua limpeza de campos comerciais é Fase C, deliberadamente
separada). Risco de regressão nos dois modais extraídos é baixo — a
extração preservou literalmente o mesmo código (estado, efeitos, payloads,
mensagens), só movendo onde ele mora.

**Validação realizada**: revisão manual linha-a-linha comparando cada
arquivo extraído com o original (nenhuma lógica reescrita); verificação
de sintaxe via `esbuild` — `EscalaPadraoForm.jsx`, `PlanoForm.jsx` e
`WizardConfiguracaoOperacional.jsx` compilaram sem erros. `EscalaPadraoModal.jsx`,
`PlanoFormModal.jsx` e `PacienteDetalheModal.jsx` não puderam ser validados
por `esbuild` nesta sessão devido a uma limitação conhecida do ambiente
sandbox (a visão montada via shell fica dessincronizada de escritas
recentes — já documentada em fases anteriores); a ferramenta de leitura de
arquivos (fonte de verdade) confirma os 3 arquivos como sintaticamente
corretos e completos. **Pendência explícita**: recomenda-se ao usuário
rodar `npm run dev`/`npm run build` localmente para confirmar compilação
antes de considerar a Fase A homologada.

---

## Fase A — Ajustes pós-aprovação (2026-07-14)

Dois ajustes arquiteturais solicitados antes de iniciar a Fase B:

**1. Desacoplamento da ação "Configurar Atendimento"**. O wizard não é
mais aberto/mantido pelo `PacienteDetalheModal`. Criado
`lib/pacienteWizards/` (mesmo padrão do `toast` da sonner — um singleton
de módulo, não um Context React, justamente para permitir chamadores
não-React como `workflowExecutor.js` ou uma futura ISA):
- `store.js` — `abrirConfiguracaoOperacional(paciente)` (chamável de
 qualquer lugar) + `_subscribe` (usado só pelo host).
- `PacienteWizardsHost.jsx` — montado uma única vez em `App.jsx` (ao lado
 do `<Toaster/>`), escuta a store e renderiza o wizard correto.
- `PacienteDetalheModal.jsx` agora só chama
 `abrirConfiguracaoOperacional(paciente)` no clique do botão — não guarda
 mais estado do wizard, não o renderiza mais. É um consumidor temporário;
 a Tela 360°, o Dashboard ou um Workflow futuro chamam a mesma função.

**2. Convenção de Formulários Reutilizáveis**. Nova pasta
`components/forms/` (mesmo padrão de `components/wizard/`), com
`EscalaPadraoForm.jsx` e `PlanoForm.jsx` movidos para lá + barrel
`components/forms/index.js`. Convenção completa documentada em
`docs/design-system/anexos/REUSABLE_FORMS.md` (contrato: sem container próprio,
`submit` via ref, props mínimas padronizadas, delega 100% ao
hook/service existente, só extrai com 2+ consumidores reais). Os caminhos
antigos (`components/EscalaPadraoForm.jsx`, `components/PlanoForm.jsx`)
viraram re-exports finos por compatibilidade.

Nenhuma regra de negócio, payload ou fluxo foi alterado por estes dois
ajustes — são reorganizações estruturais puras.

---

## Fase B — Arquitetura proposta do Workspace do Paciente (IMPLEMENTADA — ver nota de revalidação)

> **Estado atual do código.** Esta fase, descrita abaixo como "PROPOSTA — aguardando implementação da UI", já está implementada no código atual: rota `/pacientes/:id` registrada em `apps/web/src/App.jsx` (`<Route path="/pacientes/:id" element={<PacienteWorkspacePage />} />`), componente `apps/web/src/pages/PacienteWorkspacePage.jsx`, e as 7 abas descritas abaixo existem uma a uma em `apps/web/src/pages/pacienteWorkspace/tabs/` (`ResumoTab.jsx`, `AssistencialTab.jsx`, `OperacionalTab.jsx`, `ComercialTab.jsx`, `FinanceiroTab.jsx`, `DocumentosTab.jsx`, `TimelineTab.jsx`). `PacienteDetalheModal.jsx` não é mais importado por nenhum ponto de entrada ativo do código (movido para `components/_to_delete/`), confirmando que a proposta de absorção pelo Workspace foi executada. O restante do texto desta seção (rationale/decisão histórica) foi mantido como está — é registro de decisão, não uma afirmação de estado atual do código.

> **Renomeação oficial (2026-07-14)**: "Tela 360° do Paciente" passa a se
> chamar **Workspace do Paciente** — não é um formulário, é o primeiro
> **Workspace** do Salutis Care OS: um módulo-referência para operar um
> registro central do sistema no dia a dia (ver conceito formal em
> `docs/design-system/anexos/WORKSPACE_PATTERN.md`, ADR-D035). O nome técnico do
> componente/rota pode continuar como está (`/pacientes/:id`) — a
> renomeação é conceitual/documental, não de código.

### Achado prévio relevante

`clienteService.js` e `timelineService.js` **já existem** (não confirmados
na auditoria original — resolvido agora): `clientes` já foi implementada
(não é mais um gap de `DOMAIN_MODEL_CRM.md`), e
`timelineService.listarPorEntidade('paciente', pacienteId)` já existe e
serve exatamente o que a aba Timeline precisa. Isso reduz o risco da aba
Comercial e da aba Timeline — ambas já têm fonte de dados pronta, não
apenas planejada.

### Decisão em aberto — container da tela (para sua revisão)

Hoje **100% das telas de detalhe do sistema são modais** — não existe
nenhuma rota `/algo/:id` em `App.jsx` (só rotas de lista, ex.: `/pacientes`,
`/contratos`). A Tela 360° é a primeira candidata a mudar isso. Duas
opções, sem decisão tomada:

| Opção | Prós | Contras |
|---|---|---|
| **A — Rota dedicada** `/pacientes/:id` | Link direto/bookmarkável, botão voltar do navegador funciona, compartilhável entre coordenadoras, consistente com "uma das telas mais importantes do sistema" merecer URL própria | Primeiro precedente de rota de detalhe no app — exige padrão novo (loading ao acessar direto por URL, 404 se paciente não existe, integração com breadcrumb) |
| **B — Overlay fullscreen** (mesmo padrão visual de `VisitaTecnicaWizard`, mas sem ser Wizard) | Zero mudança de rotas, 100% consistente com o padrão atual do sistema | Sem link direto, sem botão voltar nativo, mais um "estado de overlay" a gerenciar |

**Decisão (aprovada pelo usuário)**: Opção A — rota dedicada
`/pacientes/:id`. O Workspace do Paciente inaugura o conceito de
"páginas de domínio" (Workspaces) no Salutis Care OS, por representar um
workspace operacional — não um formulário. **Este padrão não é
generalizado para outros módulos agora**; só quando um segundo Workspace
real for construído (Profissional, Contrato, PAD ou ISA) é que qualquer
código compartilhado poderá ser extraído — mesmo critério de `DEC-008`.

### Navegação — preservação de contexto de origem

A URL compartilhável permanece limpa: `/pacientes/:id`, sem query params.
Ao navegar de dentro do app (Dashboard, CRM, Escalas, Financeiro), o
chamador usa `navigate(path, { state: { from: 'dashboard' } })` do React
Router — o breadcrumb do Workspace lê esse `state` e mostra "← Dashboard".
Sem `state` (link direto, favorito, refresh), o breadcrumb cai no padrão
"← Pacientes". Todo módulo que hoje abre `PacienteDetalheModal` converge
para essa navegação — nenhum módulo abre mais um modal de detalhe de
paciente.

### Estrutura da página (revisada após validação do wireframe)

```
Workspace do Paciente — rota /pacientes/:id
│
├── Breadcrumb (contextual — ver seção de Navegação acima)
│
├── Barra de Ações Operacionais (persistente, substitui o "Header" simples)
│ ├── Identidade: avatar/iniciais, nome, status (Ativo/Inativo), idade,
│ │ responsável/cliente
│ └── Ações rápidas: Editar · Configurar Atendimento
│ (abrirConfiguracaoOperacional, já pronta) · Nova Ocorrência ·
│ Gerar Documento · menu "⋮" (demais ações)
│
├── Faixa de KPIs (persistente, abaixo da barra de ações — visível em
│ qualquer aba, não rola com o conteúdo)
│ Receita · Margem · Próxima Supervisão · Próximo Faturamento ·
│ Escala de Hoje
│
├── Tabs (shadcn Tabs — ordem priorizada por uso diário)
│ ├── Resumo (substitui "Dados" — dashboard operacional do paciente)
│ ├── Assistencial
│ ├── Operacional
│ ├── Comercial
│ ├── Financeiro
│ ├── Documentos
│ └── Timeline
│
└── Área de conteúdo (2 colunas nas telas largas)
 ├── Coluna principal — conteúdo da aba ativa (rola independente)
 └── Coluna lateral (persistente, mesma em qualquer aba)
 ├── Alertas (independente da Timeline — ex.: cobertura em aberto,
 │ documento vencendo, pagamento atrasado)
 └── Atividade recente (prévia da Timeline, itens CLICÁVEIS — cada
 um navega para o módulo relacionado: Escala, PAD, Contrato...)
```

### Blocos por aba — responsabilidade, fonte de dados, navegação

| Aba | Blocos | Fonte de dados (já existente) | Responsabilidade | Navegação |
|---|---|---|---|---|
| **Resumo** (nova — substitui "Dados") | Equipe de hoje · Plano Assistencial (versão vigente + complexidade) · Últimos atendimentos · Documentos pendentes | `escalasService`, `usePlanoAssistencial`, `atendimentosService`, DMS | Dashboard operacional — o que a Coordenação precisa ver primeiro ao abrir o paciente, todo dia | Cada card linka para a aba/tela correspondente |
| **Assistencial** | Diagnóstico/condição clínica · Plano Assistencial vigente + histórico de versões · Medicamentos/Equipamentos/Restrições | `pacientesService`, `usePlanoAssistencial` (`fetchPlanos`/`fetchItens`) | Visão clínica — leitura, com atalho para nova versão | Abre `PlanoFormModal` (existente) para editar/nova versão |
| **Operacional** | Escala vigente (resumo) · Atendimentos recentes · Coberturas/Trocas · Ocorrências | `escalasService`, `atendimentosService`, `coverageService`, `eventos_assistenciais` (confirmar serviço no início da implementação) | Visão do dia a dia operacional — leitura | Abre `EscalaPadraoModal`/wizard para ajustar |
| **Comercial** | Origem (Lead/canal/responsável comercial) · Simulações · Propostas · Contratos (vigente + histórico) | `leadService`, `estudoComercialService`, `propostasService`, `contratosService` | Rastrear a jornada comercial de origem — só leitura | Cada item linka para a tela/modal já existente — nenhuma edição nasce aqui |
| **Financeiro** | Desempenho (KPIs + gráfico 6 meses — já existe, migra de `PacienteDetalheModal` sem reescrever) · Configuração de Faturamento (mesmo bloco de leitura já criado na etapa Financeiro do Wizard) · Recebimentos/Inadimplência | `atendimentosService` (já usado hoje), `financeiroService.configFaturamento`, `financeiroService` (recebimentos) | Visão financeira completa — leitura; lançar pagamento continua nas telas financeiras próprias | Link para Configuração Financeira/Recebimentos |
| **Documentos** | Documentos do contrato + anexos do paciente | `ContratoDocumentosSection`, `PacienteAnexosSection` (ambos já existem, reusados sem alteração) | Repositório documental | Upload/download já funcionam como hoje |
| **Timeline** | Linha do tempo cronológica completa de todos os eventos do paciente (itens clicáveis, mesma navegação da prévia lateral) | `timelineService.listarPorEntidade('paciente', pacienteId)` (já existe) | Auditoria/histórico universal | Cada evento navega para a entidade de origem |

**Nota sobre a ordem das abas**: `Resumo → Assistencial → Operacional`
antes de `Comercial → Financeiro` — prioriza o que a Coordenação/
Enfermagem usa todo dia; Comercial/Financeiro continuam acessíveis, só
não são mais a primeira coisa vista ao abrir o paciente.

**Nota sobre Alertas**: fonte de dados a definir no início da
implementação (provável: derivado de regras já existentes —
`escalaEngineService`/`coverageService` para cobertura, DMS para validade
de documento, `financeiroService` para inadimplência — sem criar engine
nova; ver `businessRulesEngine` já existente antes de propor qualquer
lógica nova).

### Relação com `PacienteDetalheModal`

Proposta mantida: o Workspace **absorve** o conteúdo de
`PacienteDetalheModal` (Financeiro + Contratos + Documentos já existem
lá, prontos para migrar); o modal é removido dos pontos de entrada,
substituído por navegação. Não mantemos os dois permanentemente (ADR-D027).

---

## Referências

- `docs/design-system/anexos/REUSABLE_FORMS.md`
- `docs/crm/anexos/USER_JOURNEYS.md` (ADR-D019)
- (ADR-D027/D029/D031/D032)
-
- `docs/design-system/anexos/WIZARD_DESIGN_SYSTEM.md`
-
-

---

## Documentos relacionados

Este documento é o master de arquitetura do módulo Pacientes (promovido de `JORNADA_PACIENTE.md`). Documentos complementares:

**Especificações funcionais de documentos clínicos/cadastrais** (anexos, sem alteração de conteúdo — cada um define um tipo de registro distinto gerado pelo sistema):
- [anexos/FICHA_CADASTRO_PACIENTE.md](anexos/FICHA_CADASTRO_PACIENTE.md)
- [anexos/FICHA_CADASTRO_CLIENTE.md](anexos/FICHA_CADASTRO_CLIENTE.md)
- anexos/PLANO_TERAPEUTICO.md
- [anexos/EVOLUCAO_ATENDIMENTO.md](anexos/EVOLUCAO_ATENDIMENTO.md)
- [anexos/INTERCORRENCIA.md](anexos/INTERCORRENCIA.md)
- anexos/RELATORIO_ENFERMAGEM.md

- `ENCERRAMENTO_FASE_C1_CONSOLIDACAO_FONTE_OFICIAL.md`
- `MATRIZ_CONSOLIDACAO_FONTE_OFICIAL_PACIENTE.md`
- `HOMOLOGACAO_FASE_B_WORKSPACE_PACIENTE.md`
- `MATRIZ_ASSISTENCIAL_DOCE_CUIDADO.md` (versão original, pré-fusão)
- `PLANO_ASSISTENCIAL.md` (versão original, pré-fusão)
