# ARCHITECTURE.md — Arquitetura e Modelo de Domínio do CRM

> Ver também: [`anexos/LEADS_ARCHITECTURE.md`](anexos/LEADS_ARCHITECTURE.md)
> (schema real do Lead implementado) e
> [`anexos/ESTUDO_COMERCIAL.md`](anexos/ESTUDO_COMERCIAL.md) (núcleo do
> Estudo Comercial) — documentos complementares, não fundidos aqui por
> tratarem de escopo mais específico/implementação, não de arquitetura
> geral.

---

## Seção 1 — Arquitetura Geral do CRM

> Fonte original: `CRM_ARCHITECTURE.md`

# CRM_ARCHITECTURE.md — Arquitetura do CRM e Jornada Comercial

> **EPIC-CRM-002 — Consolidação do Fluxo Comercial Oficial**
>
> Este documento descreve a arquitetura funcional do domínio CRM do Salutis
> Care OS. Leitura obrigatória antes de qualquer alteração no fluxo
> comercial.
>
> Versão: 2.0.0 · Criado em: 2026-07-05 · Revisado em: 2026-07-06
> Status: ATIVO — sincronizado com `DOMAIN_MODEL_CRM.md` v1.1.0
>
> **Revisão 2.0.0 (EPIC-CRM-002, 2026-07-06)**: documento reescrito para
> refletir o modelo de domínio definitivo aprovado. Decisões anteriores
> (EPIC-DES-001, EPIC-CRM-001, EPIC-CORE-001) que conflitem com este
> documento estão **superadas**. A fonte de verdade do modelo de domínio
> é.
>
> **Alterações principais vs. versão anterior**:
> - `avaliacoes_iniciais` como collection separada → **eliminada**. A
> avaliação clínica vive como campos do Estudo Comercial (abas na UI).
> - `simulacoes` como JSON no EC → **promovida a collection própria**
> (`estudos_comerciais_simulacoes`).
> - `lead_followups` → **substituída por `atividades_comerciais`** (genérica).
> - Timeline em JSON → **promovida a collection `timeline_events`**.
> - Nova entidade **`clientes`** (permanente, nasce no aceite).
> - Lead torna-se **somente-leitura** após qualificação.

---

## 1. Visão geral — por que o CRM é um domínio próprio

O CRM cobre tudo o que vem **antes** da operação: captação, qualificação,
avaliação, simulação, proposta e conversão. Entrega um Paciente + Contrato
+ Plano Assistencial Oficial prontos para o domínio Operacional — nunca
duplicando `pricingEngine`, `comercialEngine` ou `workflowEngine`.

```
Lead (CRM) → EC (CRM) → Simulações (CRM) → Proposta (CRM)
 → Workflow (Orquestração) → Cliente + Paciente + Contrato (Operação)
```

---

## 2. Entidades do domínio CRM

### 2.1 Lead (CRM puro — captação e pipeline)

**Responsabilidade**: registrar de onde veio o contato, rastrear o pipeline
comercial, registrar atividades. **Não armazena** dados de paciente,
avaliação clínica ou necessidade informada.

**Ciclo de vida**: nasce no 1º contato → vive durante o pipeline →
torna-se **somente-leitura** ao atingir status `ganho` (Lead qualifica,
não converte — ver `DOMAIN_MODEL_CRM.md` §1.1).

**Campos**: `codigo`, `nome`, `telefone`, `whatsapp`, `email`, `cidade`,
`estado`, `bairro`, `origem` (catálogo), `campanha`, `responsavel_id`,
`status` (catálogo — máquina de estados), `temperatura` (catálogo), `tags`,
`observacoes`, `data_primeiro_contato`, `data_ultimo_contato`,
`proximo_followup`, `cliente_id` (preenchido no aceite).

**Schema real**: `LEADS_ARCHITECTURE.md` §2 (EPIC-CRM-001) + expansão
EPIC-CRM-002 (`bairro`, `campanha`, `cliente_id`).

### 2.2 Cliente (relação comercial permanente)

**Responsabilidade**: âncora de toda a relação com quem contrata e paga.
Persiste após o Lead desaparecer operacionalmente.

**Ciclo de vida**: nasce **exclusivamente** no aceite da Proposta (workflow
`CONVERSAO_PROPOSTA`). Um Cliente existente pode abrir novos Estudos
Comerciais diretamente (sem novo Lead).

**Campos**: `codigo`, `nome`, `telefone`, `whatsapp`, `email`, `cpf_cnpj`,
`parentesco_paciente`, `endereco`, `cidade`, `estado`, `cep`, `bairro`,
`complemento`, `melhor_horario_contato`, `responsavel_financeiro`,
`observacoes`, `lead_id` (origem), `status` (ativo/inativo/prospecto),
`criado_por`.

**Relacionamentos**: 1:N Estudos Comerciais, 1:N Pacientes, 1:N Contratos,
1:N Propostas.

### 2.3 Estudo Comercial (centro do processo)

**Responsabilidade**: estudo completo de UM paciente potencial. Concentra
dados do paciente, avaliação clínica, necessidade informada, plano
assistencial (hipótese) e pricing.

**Não é mais necessária** a entidade `avaliacoes_iniciais` como collection
separada — a avaliação clínica vive como grupo de campos (aba) dentro do
Estudo Comercial. Motivo: a avaliação não tem responsabilidade
suficientemente distinta para justificar uma entidade própria; tudo o que
ela contém faz parte do processo comercial de estudo do paciente.

**Campos adicionados na EPIC-CRM-002** (além dos já existentes):
- `lead_id` (relation)
- `cliente_id` (relation, opcional — retroativamente preenchido no aceite)
- ~25 campos de paciente, avaliação e necessidade (ver
 `DOMAIN_MODEL_CRM.md` §"Estudo Comercial")

**Schema real**: `ESTUDO_COMERCIAL.md` + expansão EPIC-CRM-002.

### 2.4 Simulações (collection própria)

**Responsabilidade**: cenários de atendimento com pricing calculado. Cada
cenário é um registro auditável com status (rascunho/calculado/aprovado/
descartado).

**Por que collection e não JSON**: histórico, auditoria, IA, dashboard,
comparações, permissões, anexos.

**Collection**: `estudos_comerciais_simulacoes` (1:N com EC).

**Regra preservada**: nunca reimplementa `pricingEngine` — cada simulação
é uma chamada delegada ao motor, nunca uma fórmula paralela.

### 2.5 Proposta

**Responsabilidade**: documento comercial formal enviado ao cliente.
Imutável após emissão (Snapshot Comercial).

**Nasce automaticamente** quando um cenário (simulação) é aprovado.
Nunca criada manualmente.

**Máquina de estados própria** (independente do Lead):
`rascunho → enviada → em_negociacao → aprovada / recusada / expirada`

### 2.6 Atividades Comerciais (substitui follow-ups)

**Responsabilidade**: qualquer interação comercial (ligação, WhatsApp,
visita, reunião, tarefa, lembrete). Genérica, vinculada a qualquer
entidade via `entity_type` + `entity_id`.

**Collection**: `atividades_comerciais` (substitui `lead_followups`).

### 2.7 Timeline Events (histórico universal)

**Responsabilidade**: registro auditável de tudo o que acontece em qualquer
entidade do sistema. Reutilizável por Lead, Cliente, EC, Proposta,
Paciente, Contrato, Competência.

**Collection**: `timeline_events` (`entity_type`, `entity_id`, `event_type`,
`actor`, `payload`, `created`).

---

## 3. Fluxo oficial — Jornada Comercial Completa

```
Lead → Contato → Estudo Comercial → Simulações → Proposta
 → Negociação → Aceite → Workflow → Cliente + Paciente + Contrato
 → Plano Assistencial → Implantação → Operação
```

Detalhamento completo em `DOMAIN_MODEL_CRM.md` §5.

---

## 4. Simulação × Pricing Engine

```mermaid
flowchart LR
 EC["Estudo Comercial"] --> Simulacao["estudos_comerciais_simulacoes (N cenários)"]
 Simulacao --> Pricing["pricingEngine.calcularPrecificacao (delegação pura)"]
 Pricing --> Resultado["simulacao.resultado_pricing (persistido)"]
 Resultado -->|"cenário aprovado"| Proposta["Proposta (Snapshot Comercial imutável)"]
```

**Regras**:
- Simulação nunca reimplementa `pricingEngine` — só orquestra chamadas.
- Proposta só nasce quando existe cenário aprovado (`status = 'aprovado'`).
- Snapshot Comercial é cópia congelada, nunca fonte de cálculo.

---

## 5. WhatsApp — porta de entrada (planejado, sem implementação)

A arquitetura de WhatsApp/Evolution API permanece conforme modelada
originalmente — sem alterações nesta EPIC. O canal alimenta:
- `leads` (criação ou anexo à timeline)
- `atividades_comerciais` (tipo=`whatsapp`)
- `timeline_events` (histórico completo de mensagens)

Identificação do Lead por telefone (chave natural). Mensagem de número
já conhecido nunca cria Lead duplicado.

---

## 6. IA (ISA) — planejado, sem implementação

Superfície de dados para a IA:
- `estudos_comerciais` (avaliação + necessidade + simulações)
- `timeline_events` (histórico completo)
- `atividades_comerciais` (interações)

A IA **sugere**, nunca **decide**:
- Sugestão de Plano Assistencial a partir da avaliação clínica
- Sugestão de equipe via `coverageEngine` existente
- Resumo automático de histórico/avaliação
- Preenchimento assistido de campos

---

## 7. Implantação (planejado — EPIC-IMPL-001)

Entidade `implantacoes` permanece planejada conforme a versão anterior
deste documento. Nenhuma alteração pela EPIC-CRM-002.

Resumo: nasce após Contrato existir, consome Plano Assistencial já criado
pelo workflow, possui checklist de documentos/equipe/escalas. A
`AssistenteImplantacaoPage.jsx` será realinhada na EPIC-IMPL-001.

---

## 8. Decisões que este documento NÃO introduz

Este documento é uma **sincronização** com `DOMAIN_MODEL_CRM.md`, não uma
nova decisão arquitetural. Todas as decisões foram aprovadas e congeladas
no documento de modelo de domínio (v1.1.0, 2026-07-06).

---

## Referências

- — **fonte de verdade** do modelo de domínio CRM
- §4.9 — visão consolidada
- `docs/crm/anexos/LEADS_ARCHITECTURE.md` — schema real de Lead (EPIC-CRM-001)
- — máquina de estados do Lead
- `docs/crm/anexos/ESTUDO_COMERCIAL.md` — schema do EC (EPIC-CORE-001)
- — catálogo de eventos
- — ordem de dependência das EPICs

---

## Seção 2 — Modelo de Domínio da Jornada Comercial

> Fonte original: `DOMAIN_MODEL_CRM.md`

# DOMAIN_MODEL_CRM.md — Modelo de Domínio da Jornada Comercial

> **EPIC-CRM-002 — Consolidação do Fluxo Comercial Oficial**
>
> Este documento é a fonte de verdade do modelo de domínio da Jornada
> Comercial do Salutis Care OS. Nenhuma migration, collection, engine,
> service ou workflow desta EPIC pode ser implementado sem que este
> documento esteja aprovado e congelado.
>
> Versão: 1.1.0 · Criado em: 2026-07-06 · Revisado em: 2026-07-06
> Status: APROVADO E CONGELADO
>
> **Revisão 1.1.0**: incorpora decisão de que Lead QUALIFICA (não converte)
> para Cliente. Lead torna-se somente-leitura após qualificação. Cliente
> existente recebe novos Estudos diretamente (sem novo Lead). Fases de
> implementação invertidas: documentação primeiro, migrations por último.
>
> **Regra de governança**: nenhuma nova collection, engine, service ou
> workflow deve ser implementado em qualquer domínio do Salutis Care OS
> sem antes passar por uma EPIC de arquitetura do domínio correspondente.

---

## 1. Glossário — Quem é quem

| Conceito | Definição | Quando nasce | Permanente? |
|----------|-----------|-------------|-------------|
| **Lead** | Contato comercial que procurou a empresa. É pré-venda. Existe apenas no contexto de captação e pipeline CRM. | No primeiro contato (qualquer canal). | Registro histórico. Torna-se **somente-leitura** após qualificar para Cliente. Nunca é deletado, nunca é "convertido" — apenas qualifica. |
| **Cliente** | Pessoa (física ou jurídica) que efetivamente entrou em relacionamento comercial com a empresa. Quem contrata e paga. | No aceite da Proposta (workflow de conversão). Criado **a partir** do Lead, nunca "no lugar" dele. | Sim. Âncora permanente de toda a relação: contratos, pacientes, faturamento, financeiro. Recebe novos Estudos Comerciais diretamente (sem novo Lead). |
| **Paciente** | Pessoa que recebe o cuidado. Não decide, não paga (na maioria dos casos). | No workflow de conversão (junto com Contrato e Plano). | Sim. Entidade operacional central. |
| **Responsável** | Quem acompanha o dia a dia do paciente. Pode ser o cliente, pode não ser. | Registrado dentro do Estudo Comercial (campo). Formalizado no relacionamento Cliente↔Paciente. | Sim. Mantido como atributo de relacionamento. |

---

## 1.1 Princípio: Lead qualifica, não converte

```
Lead
 │
 ├── permanece para auditoria (somente-leitura)
 │
 └── qualifica
 │
 ▼
 Cliente (nova entidade, criada a partir do Lead)
```

**O Lead NÃO é atualizado para Cliente.** Um novo registro de Cliente é
criado contendo os dados de contato originais do Lead. O Lead permanece
intacto como registro histórico da origem daquela oportunidade.

### Regra do Lead congelado

Após gerar Cliente:

- Lead torna-se **somente-leitura**.
- Não muda mais de status no pipeline.
- Não recebe novas atividades comerciais.
- Não recebe novos Estudos Comerciais.
- Toda operação futura ocorre no **Cliente**.

### Cliente existente — nova oportunidade

Quando um Cliente já existente retorna (ex: quer contratar para outro
familiar, ou renova após pausa):

```
Cliente existente
 ↓
Novo Estudo Comercial (direto, sem Lead)
 ↓
Novas Simulações
 ↓
Nova Proposta
 ↓
Novo Contrato
```

**NÃO se cria novo Lead.** O Lead é exclusivamente a porta de entrada
para contatos novos que ainda não são clientes.

---

## 2. Entidades temporárias vs. permanentes

| Entidade | Natureza | Ciclo de vida |
|----------|----------|---------------|
| Lead | Temporária (CRM) | Nasce no 1º contato → morre operacionalmente após aceite |
| Atividade Comercial | Temporária (CRM) | Vinculada a Lead/Cliente/EC. Histórica. |
| Estudo Comercial | Transicional | Nasce do Lead → vive durante toda a negociação → congela na conversão |
| Simulação | Transicional | Nasce dentro do EC → uma é aprovada → gera Proposta |
| Proposta | Transicional | Nasce da simulação aprovada → aceita/recusada/expirada |
| Cliente | Permanente | Nasce no aceite → vive indefinidamente |
| Paciente | Permanente | Nasce no workflow → vive indefinidamente |
| Contrato | Permanente | Nasce no workflow → encerrado/renovado |
| Plano Assistencial | Permanente | Nasce no workflow → versionado |

---

## 3. Fonte Oficial de cada dado

### Princípio: Fonte Oficial Única

> **Nenhuma informação pode ter duas Fontes Oficiais.** Se um dado existe
> em mais de um lugar, apenas um deles é a Fonte Oficial — os demais são
> cópias de leitura (Snapshots) ou referências (relations). Qualquer
> alteração ocorre exclusivamente na Fonte Oficial; os consumidores leem
> de lá ou do Snapshot congelado no momento da emissão.

| Informação | Fonte Oficial | Onde NÃO vive (ou vive como cópia) |
|-----------|---------------|-------------------------------------|
| Canal de captação (origem, campanha) | **Lead** | Cliente, EC, Proposta |
| Status do pipeline CRM | **Lead.status** | Proposta, EC |
| Temperatura comercial | **Lead.temperatura** | — |
| Contato do contratante (telefone, email) | **Cliente** (definitivo) | Lead (cópia inicial, congelada) |
| Parentesco com paciente | **Cliente** | Lead, EC |
| CPF/CNPJ do contratante | **Cliente** | Lead, EC |
| Nome/endereço/dados do paciente | **Estudo Comercial** | Lead, Cliente |
| Avaliação clínica (mobilidade, condições, riscos) | **Estudo Comercial** | Lead |
| Necessidade informada (tipo atendimento, urgência) | **Estudo Comercial** | Lead |
| Plano assistencial (hipótese) | **Estudo Comercial** | — |
| Cenários de atendimento + pricing | **Simulação** (collection) | EC (nunca json) |
| Pricing oficial calculado | **Simulação.resultado_pricing** | Proposta (só Snapshot) |
| Snapshot Comercial (imutável) | **Proposta** | — |
| Máquina de estados da Proposta | **Proposta.status** | Lead.status |
| Paciente oficial (pós-aceite) | **`pacientes`** | EC, Lead |
| Contrato oficial (pós-aceite) | **`contratos`** | EC |
| Plano Assistencial oficial | **`planos_assistenciais`** | EC (apenas hipótese) |
| Histórico/auditoria universal | **`timeline_events`** | JSON em qualquer collection |
| Interações comerciais | **`atividades_comerciais`** | JSON no Lead |
| Precificação (cálculo) | **Pricing Engine** | Nunca reimplementada em outro lugar |
| Grau de parentesco do responsável financeiro do Paciente | **`pacientes.parentesco_cliente`** | `pacientes.parentesco_responsavel` (legado, congelado — ✅ homologado, Fase C1 Grupo 1, migration 122, 2026-07-14) |
| Número/vigência do contrato do Paciente | **`contratos.numero`/`.vigencia_inicio`/`.vigencia_fim`** | `pacientes.numero_contrato`/`.inicio_vigencia`/`.fim_vigencia`/`.data_inicio_contrato`/`.data_fim_contrato` (legado, congelado — ✅ homologado, Fase C1 Grupo 2, migration 123, 2026-07-14) |
| Dados cadastrais/contato do responsável financeiro do Paciente | **`clientes.*`** (DEC-009) | `pacientes.responsavel_financeiro`/`cpf_responsavel`/`telefone_responsavel`/`whatsapp_responsavel`/`email_responsavel` (legado, congelado — ✅ homologado, Fase C1 Grupo 3, migration 124, 2026-07-14). `contratos` mantém Snapshot Jurídico próprio quando necessário — documentos já emitidos nunca retroagem. **Gap conhecido**: `{{responsavel.rg}}`/`{{responsavel.endereco}}` seguem sem Fonte Oficial definida (pré-existente, preservado só por compatibilidade — ver Matriz de Consolidação) |
| Estado do ciclo de vida contratual do Paciente | **`contratos.status`** (rascunho/enviado/assinado/vigente/suspenso/encerrado) | `pacientes.status_contrato` (legado, congelado — ✅ homologado, Fase C1 Grupo 5, DEC-010, migration 125 — auditoria sem escrita, 2026-07-14). DEC-010 concluiu que os dois campos são o mesmo domínio (não domínios distintos); `renovacao` é tratado como **evento** do ciclo de vida (WF-018 — Renovação Contratual), não um estado persistente, e por isso não recebe correspondente novo |

---

## 4. Perguntas estruturais — Respostas formais

### Um mesmo Lead pode gerar vários Estudos Comerciais?

**Sim.** Mesmo responsável, mesma família, diferentes pacientes. Ou mesmo paciente em momentos diferentes (nova necessidade após 6 meses).

Relação: `Lead 1:N Estudos Comerciais`.

### Um mesmo Cliente pode ter vários Pacientes?

**Sim.** Exemplo: filho contrata para pai e mãe. Empresa contrata para vários colaboradores.

Relação: `Cliente 1:N Pacientes`.

### Um Estudo Comercial pode ter várias Simulações?

**Sim.** Cenários 24h, 12h diurno, seg-sex, fim de semana — cada um com pricing próprio.

Relação: `Estudo Comercial 1:N Simulações`.

### Uma Simulação aprovada gera exatamente uma Proposta?

**Sim.** 1 cenário aprovado = 1 Proposta com Snapshot imutável.

Relação: `Simulação 1:1 Proposta` (quando aprovada).

### Em que momento nasce o Cliente?

**Quando o Contrato muda para status "Vigente"** (ADR-D031, TASK-HML-004).
Não mais no aceite da Proposta (ADR-D024 revogada).

Motivo: o aceite comercial não garante vínculo jurídico formalizado.
O Cliente somente deve existir quando houver um contrato efetivamente
vigente. Isso evita banco cheio de "clientes" que nunca formalizaram.

O Contrato nasce como **Rascunho** no aceite da Proposta, passa por
revisão/assinatura, e ao ser ativado (Vigente), dispara automaticamente
a criação de: Cliente + Paciente + Plano Assistencial.

### O `cliente_id` é obrigatório no Estudo Comercial?

**Não.** O Cliente ainda não existe nessa fase. O `cliente_id` no EC é opcional e preenchido retroativamente pelo workflow após criar o Cliente.

### Lead e Cliente podem coexistir?

**Sim.** O Lead permanece como registro histórico (somente-leitura). O
`lead.cliente_id` é preenchido no momento da qualificação para
rastreabilidade. Operacionalmente, o Lead para de ser relevante — toda
operação futura ocorre no Cliente.

### Cliente existente pode abrir nova oportunidade?

**Sim.** Um Cliente já existente que retorna (ex: novo paciente na família,
renovação após pausa) abre um novo Estudo Comercial **diretamente**, sem
criar novo Lead. O Lead é exclusivamente a porta de entrada para contatos
novos que ainda não são clientes.

### Relacionamento Cliente ↔ Paciente — como fica o parentesco?

O campo `parentesco` vive na relação (no Paciente: `paciente.cliente_id` + `paciente.parentesco_cliente`). Preparado para futura entidade `relacionamentos` se a complexidade crescer (ex: múltiplos responsáveis por paciente).

---

## 5. Fluxo Oficial — Jornada Comercial Completa

```
Lead
 ↓
Contato Inicial (1ª atividade comercial)
 ↓
Estudo Comercial (Lead → EC, dados copiados)
 ↓
Simulações (N cenários com pricing)
 ↓
Proposta (cenário aprovado → Proposta automática)
 ↓
Negociação (EC pode ser alterado → Proposta atualizada)
 ↓
Aceite
 ↓
Contrato (Rascunho — nasce 100% preenchido do Lead/EC/Proposta)
 ↓
Revisão / Assinatura
 ↓
Contrato (Vigente)
 ↓
Workflow ATIVACAO_CONTRATO
 ├── Cria Cliente (dados de contato do Lead/EC)
 ├── Cria Paciente (dados do EC: nome, endereço, clínico)
 ├── Cria Plano Assistencial Oficial (do EC.plano_estudo)
 └── Cria Config Faturamento
 ↓
Lead → status 'ganho', torna-se somente-leitura
Lead.cliente_id ← novo Cliente
EC.cliente_id ← novo Cliente (retroativo)
Proposta.cliente_id ← novo Cliente (retroativo)
Contrato.cliente_id ← novo Cliente
 ↓
Implantação
 ↓
Operação
```

**Cadeia de Fontes Oficiais (ADR-D032):**
- Lead → coleta inicial (fotografia da captação)
- Estudo Comercial → fonte comercial (avaliação + pricing)
- Proposta → snapshot comercial (imutável)
- Contrato → **fonte oficial jurídica**
- Cliente → cadastro administrativo
- Paciente → cadastro assistencial
- Plano Assistencial → execução assistencial

**Cliente existente — nova oportunidade (sem Lead):**
```
Cliente existente
 ↓
Novo Estudo Comercial (direto)
 ↓
Simulações → Proposta → Aceite → Novo Contrato → Novo Paciente
```

---

## 6. Máquinas de Estado

### 6.1 Lead (Pipeline CRM)

> o diagrama abaixo (herdado
> de `DOMAIN_MODEL_CRM.md` v1.1.0) está desatualizado frente ao código. O enum real
> (`STATUS_LEAD` em `apps/web/src/lib/leadEngine/index.js`) tem 3 estados adicionais
> não listados aqui: `proposta_rascunho` (entre `estudo_comercial` e
> `proposta_enviada`), `contrato_rascunho` e `contrato_vigente` (entre `negociacao` e
> `ganho`) — este último reflete a regra vigente de que o Cliente nasce quando o
> Contrato fica Vigente (§4 acima, ADR-D031), não no aceite da Proposta. A versão em
> `WORKFLOW.md` §1 (`COMMERCIAL_STATE_MACHINE.md`, marcada "vigente") já inclui
> `proposta_rascunho`, mas também não lista `contrato_rascunho`/`contrato_vigente`
> como estados do Lead — nenhum dos dois documentos reflete o enum completo hoje
> implementado. Divergência objetiva registrada; correção do diagrama fica pendente
> de decisão do PO sobre qual nível de detalhe estes documentos devem manter.

```
novo_lead → contato_inicial → estudo_comercial → proposta_enviada → negociacao → ganho
 ↘ perdido
Qualquer (não-terminal) → cancelado (terminal)
perdido → negociacao (reabertura)
ganho = terminal positivo (Lead torna-se SOMENTE-LEITURA)
cancelado = terminal neutro
```

**Transições automáticas (domínio decide, Kanban reflete):**

| Gatilho | Transição |
|---------|-----------|
| 1ª atividade comercial registrada para este Lead | `novo_lead` → `contato_inicial` |
| Estudo Comercial criado a partir do Lead | → `estudo_comercial` |
| Simulação aprovada → Proposta gerada | → `proposta_enviada` |
| Proposta aceita (workflow de conversão) | → `ganho` |

**Transições manuais permitidas:**
- Qualquer não-terminal → `cancelado`
- Qualquer não-terminal → `perdido`
- `perdido` → `negociacao` (reabertura)

**Regra do Lead congelado (§1.1):** quando `status = 'ganho'`:
- Lead torna-se somente-leitura
- Não aceita novas atividades comerciais
- Não aceita novos Estudos Comerciais
- Não muda mais de status
- `lead.cliente_id` é preenchido com o id do Cliente criado pelo workflow

### 6.2 Proposta (independente do Lead)

```
rascunho → enviada → em_negociacao → aprovada
 → recusada
 → expirada
```

| Transição | Gatilho |
|-----------|---------|
| `rascunho` → `enviada` | Proposta marcada como enviada ao cliente |
| `enviada` → `em_negociacao` | Cliente solicita alteração/desconto |
| `em_negociacao` → `aprovada` | Cliente aceita → dispara workflow |
| `enviada`/`em_negociacao` → `recusada` | Cliente recusa |
| `enviada` → `expirada` | Validade vence |

### 6.3 Estudo Comercial

```
em_andamento → simulacao → precificado → publicado → convertido
 → arquivado
```

| Transição | Gatilho |
|-----------|---------|
| `em_andamento` → `simulacao` | 1ª simulação adicionada |
| `simulacao` → `precificado` | Cenário aprovado (pricing calculado) |
| `precificado` → `publicado` | Proposta gerada |
| `publicado` → `convertido` | Workflow de conversão executado |
| Qualquer → `arquivado` | Usuário descarta o estudo |

---

## 7. Collections — Resumo de alterações

### Novas (4)

| Collection | Responsabilidade |
|-----------|-----------------|
| `clientes` | Relação comercial permanente. Âncora de contratos/pacientes/financeiro. |
| `estudos_comerciais_simulacoes` | Cenários de atendimento com pricing. Auditável, versionável. |
| `atividades_comerciais` | Qualquer interação (substitui `lead_followups`). |
| `timeline_events` | Histórico universal. Reutilizável por todo o sistema. |

### Expandidas (3)

| Collection | Campos adicionados |
|-----------|-------------------|
| `leads` | `bairro`, `campanha`, `cliente_id` |
| `estudos_comerciais` | `lead_id`, `cliente_id` (opcional), ~25 campos de paciente/avaliação/necessidade |
| `propostas` | `lead_id`, `cliente_id`, `simulacao_id` |

### Novas relations em existentes (2)

| Collection | Campo | Tipo |
|-----------|-------|------|
| `contratos` | `cliente_id` | relation |
| `pacientes` | `cliente_id`, `parentesco_cliente` | relation + text |

### Deprecada (1)

| Collection | Substituída por |
|-----------|----------------|
| `lead_followups` | `atividades_comerciais` |

> "deprecada" aqui é a
> decisão de arquitetura (EPIC-CRM-002), não o estado real do código hoje.
> `lead_followups` (`COL_FUP`) segue ativamente criada e lida em
> `apps/web/src/services/leadService.js` (`listarFollowups`/`criarFollowup`) — a
> Fase 5 (Migrations, §11) desta EPIC, que deprecaria de fato a collection, não foi
> executada. `atividades_comerciais` existe e é usada (`atividadeService.js`), mas
> como collection adicional, não substituta — as duas convivem no código atual.

---

## 8. Domain Events

| Evento | Novo? | Publicado por | Consumido por |
|--------|-------|--------------|---------------|
| `LeadCriado` | Existe | leadService | Dashboard, Timeline |
| `StatusLeadAlterado` | Existe | leadService | Dashboard, Timeline |
| `LeadConvertido` | Existe | leadService | Timeline |
| `AtividadeRegistrada` | **NOVO** | atividadeService | Timeline |
| `EstudoComercialCriado` | Existe | estudoComercialService | Timeline |
| `SimulacaoCriada` | Existe | simulacaoService | Timeline |
| `SimulacaoAprovada` | **NOVO** | simulacaoService | Timeline, gera Proposta |
| `PropostaGerada` | **NOVO** | estudoComercialService | Timeline, Lead status |
| `PropostaAceita` | **NOVO** | workflow | Timeline, cria Cliente |
| `ClienteCriado` | **NOVO** | workflow | Timeline, Dashboard |
| `PacienteCriado` | Existe | workflow | Timeline |
| `ContratoCriado` | Existe | workflow | Timeline |

---

## 9. Preparações para o futuro (não implementar agora)

| Conceito | Decisão |
|----------|---------|
| **Família** (agrupamento de pacientes) | Previsto. Não implementar. Quando necessário: collection `familias` com `cliente_id`, `pacientes` passa a ter `familia_id` opcional. |
| **Relacionamentos** (parentesco estruturado) | Previsto. Hoje: campo `parentesco_cliente` em `pacientes`. Futuro: collection `relacionamentos` (entity_a, entity_b, tipo, papel_a, papel_b). |
| **WhatsApp / Evolution API** | `atividades_comerciais` com `tipo='whatsapp'` já suporta. Canal de entrada futuro alimenta Lead + Timeline. |
| **IA (ISA)** | `timeline_events` + `estudos_comerciais` (avaliação + simulações) são a superfície de dados que a IA consome. |
| **Geolocalização** | Campo futuro em `leads` (`lat`, `lng`). Não implementar agora. |

---

## 10. Regra de governança

> **Nenhuma nova collection, engine, service ou workflow deve ser
> implementado em qualquer domínio do Salutis Care OS sem antes passar
> por uma EPIC de arquitetura do domínio correspondente.**

> **Nenhum Workflow pode acessar `pb.collection(...)` diretamente.**
> Todo acesso ao banco ocorre exclusivamente através dos respectivos
> Services. Workflows orquestram Services — nunca IO direto.
> (ADR-D029, EPIC-CRM-002 Fase 4)

Este documento é o artefato dessa EPIC para o domínio CRM/Comercial.

---

## 11. Fases de implementação (após aprovação deste documento)

| Fase | Entrega | Valida |
|------|---------|--------|
| **1 — Documentação** | Atualizar MASTER_ARCHITECTURE, CRM_ARCHITECTURE, PIPELINE_COMERCIAL, ROADMAP_CRM, ESTUDO_COMERCIAL, ADR_INDEX, USER_JOURNEYS, CHANGELOG para refletir o modelo definitivo | Docs consistentes e congelados |
| **2 — Engines** | `leadEngine` (máquina de estados rígida + regra do Lead congelado) + `simulacaoEngine` (validações de cenário) + `clienteEngine` (validações de criação) | Testes unitários |
| **3 — Services** | `clienteService`, `simulacaoService`, `atividadeService`, `timelineService` + expandir `leadService` e `estudoComercialService` | Operações de domínio funcionais |
| **4 — Workflow** | Expandir `CONVERSAO_PROPOSTA`: criar Cliente + Paciente + Contrato + Plano — mapeando dados do EC sem redigitação | Conversão ponta a ponta funcional |
| **5 — Migrations** | Criar 4 collections novas + expandir 3 existentes + deprecar `lead_followups` | PocketBase inicia sem erros, schema validado |
| **6 — UI** | `LeadFormModal` (CRM puro) + `EstudoComercialFormModal` (abas) + `SimulacaoPanel` + auto-geração de Proposta ao aprovar cenário | Fluxo ponta a ponta na interface |
| **7 — Dashboard** | Indicadores via Domain Events (nunca consulta CRM direto) | Dashboard reflete pipeline automaticamente |

---

## Referências

-
-
- `docs/crm/anexos/ESTUDO_COMERCIAL.md`
-
- `docs/crm/anexos/LEADS_ARCHITECTURE.md`
-
-

---

## Seção 3 — Eventos de Domínio da Jornada Comercial e Operacional

> Fonte original: `DOMAIN_EVENTS_CRM.md`

# DOMAIN_EVENTS_CRM.md — Eventos de Domínio da Jornada Comercial e Operacional

> **EPIC-DES-001**. Catálogo de modelagem — nenhum evento aqui é
> implementado por este documento. `eventTypes.js`/`registry.js`/`bus.js`
> continuam exatamente como estão hoje; este documento define o que deve
> ser adicionado quando as EPICs futuras da jornada forem implementadas.
>
> Versão: 1.0.0 · Criado em: 2026-07-05

## 1. Estado real do sistema de eventos hoje (auditoria)

- `apps/web/src/lib/domainEvents/eventTypes.js` cataloga **21 tipos** hoje
 (Paciente ×3, Contrato ×3, Escala ×3, Documento ×3, Atendimento ×2,
 Financeiro/transação ×4, Financeiro/motor F1 ×3, Competência ×5 +
 1 reservado). **Nenhum evento de Proposta, Lead, Plano Assistencial ou
 Implantação existe hoje neste catálogo.**
- `bus.js` é o event bus real (`DomainEventBus`, fire-and-forget,
 `subscribe`/`publish`, handlers isolados por try/catch). `registry.js`
 **não é** o bus — é um catálogo declarativo (`EVENT_REGISTRY`) de
 metadados por evento (`publicadores`, `consumidores`, `status`,
 `integrado`). 12 dos 21 eventos estão marcados `integrado: true`; os
 demais são declarados mas não confirmadamente publicados em código.
- Publishers confirmados por grep hoje: `competenciaService.js`
 (Competência ×5), `workflowEvents.js` (eventos internos do motor de
 Workflow — `WORKFLOW_INICIADO/ETAPA_CONCLUIDA/CONCLUIDO/CANCELADO/ERRO`,
 não fazem parte do catálogo `TIPOS_EVENTO`), `coverageEngine/resolver.js`
 (`CoberturaEncontrada`/`CoberturaNaoEncontrada`/`ProfissionalSelecionado`
 — também fora do catálogo formal, "soltos").

Esta divergência (eventos declarados vs. eventos publicados de fato) é uma
pendência de arquitetura já existente, não introduzida nem corrigida por
esta EPIC — registrada aqui para que a implementação futura não assuma que
tudo que está no `registry.js` já funciona.

## 2. Novos eventos propostos (a adicionar em `eventTypes.js` quando implementados)

Nomenclatura segue exatamente a convenção já usada (`SujeitoVerboNoPassado`,
PascalCase, sem prefixo de domínio).

| Evento | Disparado quando | Consumidores esperados |
|---|---|---|
| `LeadCriado` | Novo Lead registrado (qualquer canal) | Notificação ao comercial responsável; timeline |
| `LeadQualificado` | Pré-triagem concluída, Lead segue para Avaliação | Agendamento de Avaliação Inicial |
| `LeadDesqualificado` | Pré-triagem descarta o contato | Arquivamento; métricas de funil |
| `AvaliacaoConcluida` | Avaliação Inicial marcada `concluida` | Geração automática (IA) do Plano Assistencial Proposto |
| `PlanoAssistencialProposto` | Primeira versão do Plano criada a partir da Avaliação | Habilita Simulações |
| `SimulacaoCriada` | Comparativo de cenários salvo | Nenhum automático — decisão humana de qual cenário seguir |
| `PropostaCriada` | Proposta gerada a partir do cenário escolhido | Notificação; início do prazo de validade |
| `PropostaAceita` | Cliente aprova a proposta | Dispara workflow `CONVERSAO_PROPOSTA` (já existe) |
| `PropostaRecusada` | Cliente recusa | Métricas de funil; motivo de perda (gap de schema, ver `USER_JOURNEYS.md` §8) |
| `ContratoGerado` | `comercialEngine.criarContratoCompleto` retorna sucesso, oriundo de Proposta | Cria `implantacoes` |
| `ContratoAssinado` | Assinatura formal registrada | Libera início da Implantação |
| `ImplantacaoCriada` | Registro de `implantacoes` criado | Notifica responsável; inicia checklist |
| `ImplantacaoConcluida` | Checklist 100%, data de início real preenchida | Dispara criação do Paciente Oficial (ou promove Plano para `vigente` se paciente já existir via fluxo direto) |
| `PacienteCriado` | *(já existe no catálogo hoje)* | Reaproveitado sem alteração — ver `eventTypes.js:22` |
| `AtendimentoIniciado` | *(equivalente a `AtendimentoCriado`, já existe)* | Reaproveitado — ver `eventTypes.js:42` |
| `CompetenciaAberta` | *(já existe e já publicado hoje)* | Reaproveitado — ver `eventTypes.js:71`, `competenciaService.js` |

**Nota sobre reaproveitamento**: `ContratoCriado` já existe no catálogo
(`eventTypes.js:27`) — o novo `ContratoGerado` acima é **o mesmo evento**,
citado com o nome literal do enunciado da EPIC; a implementação futura
deve usar o nome já catalogado (`ContratoCriado`) em vez de criar um
segundo evento equivalente. Mantido aqui como "ContratoGerado" apenas para
rastreabilidade com o texto original da EPIC — a tabela de mapeamento
abaixo (§3) resolve essa equivalência explicitamente.

## 3. Mapeamento evento-da-EPIC → evento-já-catalogado (evitar duplicação)

| Nome citado na EPIC | Já existe como | Ação futura |
|---|---|---|
| `ContratoGerado` | `ContratoCriado` (`eventTypes.js:27`) | Reusar o existente, não criar novo |
| `AtendimentoIniciado` | `AtendimentoCriado` (`eventTypes.js:42`) | Reusar o existente |
| `CompetenciaAberta` | `CompetenciaAberta` (`eventTypes.js:71`, já publicado) | Reusar sem alteração |
| `PacienteCriado` | `PacienteCriado` (`eventTypes.js:22`) | Reusar sem alteração |
| `LeadCriado`, `LeadQualificado`, `AvaliacaoConcluida`, `PlanoAssistencialProposto`, `SimulacaoCriada`, `PropostaCriada`, `PropostaAceita`, `ImplantacaoCriada`, `ImplantacaoConcluida` | Não existem | Adicionar em `eventTypes.js` na EPIC de implementação correspondente (ver `ROADMAP_CRM.md`) |

## 4. Diagrama de fluxo de eventos (ponta a ponta)

```mermaid
flowchart TD
 LeadCriado --> LeadQualificado
 LeadQualificado --> AvaliacaoConcluida
 AvaliacaoConcluida --> PlanoAssistencialProposto
 PlanoAssistencialProposto --> SimulacaoCriada
 SimulacaoCriada --> PropostaCriada
 PropostaCriada --> PropostaAceita
 PropostaAceita -->|"workflow CONVERSAO_PROPOSTA (já existe)"| ContratoCriado["ContratoCriado (já existe)"]
 ContratoCriado --> ImplantacaoCriada
 ImplantacaoCriada --> ImplantacaoConcluida
 ImplantacaoConcluida --> PacienteCriadoEv["PacienteCriado (já existe)"]
 PacienteCriadoEv --> EscalaGerada["EscalaGerada (já existe)"]
 EscalaGerada --> AtendimentoCriado["AtendimentoCriado (já existe)"]
 AtendimentoCriado --> CompetenciaAbertaEv["CompetenciaAberta (já existe)"]
 CompetenciaAbertaEv --> CompetenciaFechadaEv["CompetenciaFechada (já existe)"]
```

## 5. Regra de implementação futura

Quando qualquer evento novo desta lista for implementado, ele deve:

1. Ser adicionado a `TIPOS_EVENTO` em `eventTypes.js`, nunca criado como
 string solta (repetindo o padrão já identificado como divergência em
 `coverageEngine`/`workflowEvents` — não perpetuar essa inconsistência).
2. Ser registrado em `EVENT_REGISTRY` (`registry.js`) com `publicadores`,
 `consumidores` e `integrado` reais — nunca declarado sem publisher de
 fato (mesma divergência do §1, não repetir).
3. Ser publicado via `bus.js` (`publish`), nunca via um bus paralelo.

## Referências

- `docs/crm/anexos/USER_JOURNEYS.md` — jornada completa.
- — transições que disparam cada evento.
- `docs/crm/anexos/AUTOMATION_BLUEPRINT.md` — o que cada evento aciona automaticamente.
- `apps/web/src/lib/domainEvents/eventTypes.js` / `registry.js` / `bus.js` — implementação real hoje.
