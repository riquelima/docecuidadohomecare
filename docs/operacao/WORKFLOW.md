# Workflows de Operação — Salutis Care OS

> **Documento mestre.**

## Sumário

1. [BPS-002 — Admissão](#1-bps-002--admissão)
2. [BPS-003 — Geração Operacional](#2-bps-003--geração-operacional)
3. [BPS-004 — Execução do Atendimento](#3-bps-004--execução-do-atendimento)

---

## 1. BPS-002 — Admissão

| | |
|---|---|
| **Tipo** | Business Process Specification (padrão v1.1 — ver `BPS-TEMPLATE.md`) |
| **Camada** | Business Process Layer (BPL) |
| **Usa a arquitetura de** | ADR-TOBE-003 / 003.5 / 004 / 004.5 / 004.9 (Architecture Baseline v1.0) |
| **Data** | 17/07/2026 |

---

### 0. Escopo e Invariantes

**Início e fim do processo:** de `CONTRATO_ATIVADO` (o mesmo evento que encerra o BPS-001) até `SERVICO_EM_PREPARACAO`. Cobre a ativação formal dos papéis Cliente/Paciente sobre a Pessoa, a criação do Serviço e dos Blocos Operacionais iniciais (em `rascunho`), as configurações e validações estruturais mínimas — mas **não** inclui a geração de Ocorrências nem qualquer forma de atendimento. Esse é o limite formal com o BPS-003 (Geração Operacional), que começa exatamente onde este termina: Serviço Pronto → Recurrence Engine → Ocorrências.

**Pode alterar:** Cliente (ativação do papel), Paciente (ativação do papel), Cobertura Contratual, Responsabilidade Financeira, Serviço, Bloco Operacional (criação, sempre em `rascunho`).

**Não pode alterar:** Lead, Proposta, Contrato (este processo só lê seu estado `vigente` — nunca o modifica), Ocorrência, Alocação Operacional, Necessidade Operacional, Situação Operacional, Lançamento Financeiro.

**Invariantes especialmente relevantes:**
- **AI-01** (SSOT) — Cliente/Paciente são papéis ativados sobre a mesma Pessoa já cadastrada no BPS-001; nenhuma etapa deste processo recadastra identidade.
- **AI-03** (Imutabilidade Estrutural) — todo Bloco Operacional criado aqui nasce como uma versão nova, nunca editável depois; mesmo em `rascunho`, o Bloco segue a mesma disciplina de versionamento do núcleo Operacional.
- **AI-08** (Policies independentes) — demonstração explícita neste processo: `CONTRATO_ATIVADO` dispara, ao mesmo tempo e sem que uma conheça a outra, a Policy "Congelar Lead" do BPS-001 e a Policy "Ativar Papéis do Contrato" deste BPS-002. Nenhuma das duas sabe da existência da outra; remover uma não muda o comportamento da outra (AT-028).
- **AI-12** (Fronteira Declarativo/Operacional) — o Bloco Operacional criado aqui permanece inteiramente declarativo; nenhuma Ocorrência é gerada, nenhum consumidor operacional (Escala, Financeiro) lê este Bloco diretamente.

---

### 1. Objetivo

Transformar um Contrato recém-ativado em uma configuração operacional pronta para gerar Ocorrências — sem, em nenhum momento, realizar atendimento. Este é o **primeiro processo do Salutis Care OS que atravessa as três camadas de domínio** — Comercial, Operacional e Assistencial — dentro de uma única jornada de negócio:

```
[Comercial] [Operacional] [Assistencial]
CONTRATO_ATIVADO
 │
 ▼ (Policy: Ativar Papéis do Contrato)
ATIVAR_PAPEIS ──────► CLIENTE_ATIVADO
 │ PACIENTE_ATIVADO
 │ │
 │ ▼ (Fato consolidado)
 │ PAPEIS_DO_CONTRATO_ATIVADOS
 │ │
 │ ▼ (Policy: Preparar Serviço)
 │ CRIAR_SERVICO ─────► SERVICO_CRIADO
 │ │
 │ ▼
 │ CriarBlocosIniciais
 │ │
 │ ▼
 │ SERVICO_EM_PREPARACAO
```

O papel Cliente nasce no domínio Comercial (é quem contrata e responde financeiramente), o papel Paciente já aponta para o domínio Assistencial (é quem recebe o cuidado), e o Serviço/Bloco Operacional pertencem ao domínio Operacional. O objetivo deste BPS é justamente orquestrar essa transição sem que nenhuma das três camadas precise conhecer a lógica interna da outra — cada Policy reage só a um Fato, cada Workflow chama só as Tasks do seu próprio domínio.

---

### 2. Evento Inicial

`CONTRATO_ATIVADO` *(Domínio, Fato)* — o mesmo evento que encerra o BPS-001. Aqui ele funciona como **evento-ponte**: o primeiro Fato deste BPS-002 carrega um `jornada_origem_id` apontando para o `jornada_id` do BPS-001 que o originou (ver §11 e a nota em `BPS-TEMPLATE.md`).

---

### 3. Policies Envolvidas

| Policy | Reage a (Fato) | Condição | Inicia |
|---|---|---|---|
| Ativar Papéis do Contrato | `CONTRATO_ATIVADO` | sempre | Workflow: Ativar Cliente e Paciente |
| Preparar Serviço | `PAPEIS_DO_CONTRATO_ATIVADOS` | sempre | Workflow: Criar Serviço e Blocos Iniciais |

**Nota de design (AI-06/AI-08):** a Policy "Preparar Serviço" reage a um único Fato consolidado (`PAPEIS_DO_CONTRATO_ATIVADOS`), publicado pelo próprio Workflow "Ativar Cliente e Paciente" ao concluir suas duas ativações internas. A alternativa considerada — uma Policy que esperasse simultaneamente por `CLIENTE_ATIVADO` **e** `PACIENTE_ATIVADO` — foi descartada porque introduziria uma condição composta/stateful dentro da Policy, violando a regra de que Policies fazem apenas roteamento simples (AT-021). Consolidar o Fato dentro do Workflow, que já é o lugar certo para orquestrar sequência, mantém cada Policy com exatamente uma condição.

---

### 4. Workflow (fluxo declarativo)

> **Máquina provisória.** Segue o padrão do ADR-TOBE-004. Será formalizada com matriz completa (guard/action) quando o domínio correspondente receber ADR próprio. Aplica-se aos papéis Cliente/Paciente e **também ao Serviço** — o ADR-TOBE-003 (§10, "Decisões em Aberto") registrou explicitamente que a máquina de estados do Serviço (`preparação → ativo → suspenso → encerrado`) ainda não foi formalizada, e o ADR-TOBE-004 não a cobriu (suas seis máquinas formais são Ocorrência, Alocação Operacional, Necessidade Operacional, Situação Operacional, **Bloco Operacional** e Lançamento Financeiro). O Bloco Operacional, esse sim, já é formal desde o ADR-TOBE-004 §6 — não é provisório aqui.

| Workflow | Sequência de Tasks |
|---|---|
| Ativar Cliente e Paciente | `AtivarPapelPessoaComoCliente` → `AtivarPapelPessoaComoPaciente` → `CriarCoberturaContratual` → `CriarResponsabilidadeFinanceira` → publica `PAPEIS_DO_CONTRATO_ATIVADOS` |
| Criar Serviço e Blocos Iniciais | `CriarServico` (status inicial `preparacao`) → `CriarBlocosIniciais` (clona os Blocos-referência do Cenário vencedor como registros reais de Bloco Operacional, em `rascunho`) → `ValidarComposicaoInicial` (validação leve de completude) → publica `SERVICO_EM_PREPARACAO` |

**Nota sobre `ValidarComposicaoInicial`:** esta Task verifica apenas se todos os Blocos planejados no Cenário vencedor foram efetivamente criados — **não** reexecuta o guard de `exige_coexistencia` entre Blocos. Esse guard já está definido no núcleo Operacional (ADR-TOBE-003) e roda oficialmente na ativação de cada Bloco, dentro do BPS-003. Duplicá-lo aqui violaria AI-01 aplicado à própria lógica de validação (duas fontes de verdade para a mesma regra).

---

### 5. Tasks

| Task | Idempotency key | Chama |
|---|---|---|
| `AtivarPapelPessoaComoCliente` | `pessoa_id + contrato_id` | Domain Service (Pessoa) |
| `AtivarPapelPessoaComoPaciente` | `pessoa_id + contrato_id` | Domain Service (Pessoa) |
| `CriarCoberturaContratual` | `contrato_id + paciente_id` | Domain Service (Cobertura Contratual) |
| `CriarResponsabilidadeFinanceira` | `contrato_id + cliente_id` | Domain Service (Responsabilidade Financeira) |
| `CriarServico` | `contrato_id` | Domain Service (Serviço) |
| `CriarBlocosIniciais` | `servico_id + cenario_vencedor_id` | Domain Service (Bloco Operacional) |
| `ValidarComposicaoInicial` | `servico_id` | Validator (completude) |

---

### 6. Estados Afetados

| Entidade | Estado inicial | Estado final (caminho feliz) |
|---|---|---|
| Cliente | inexistente | `ativo` (papel ativado sobre a Pessoa) |
| Paciente | inexistente | `ativo` (papel ativado sobre a Pessoa) |
| Cobertura Contratual | `[*]` | `vigente` |
| Responsabilidade Financeira | `[*]` | `vigente` |
| Serviço | inexistente | `preparacao` |
| Bloco Operacional | inexistente | `rascunho` (N registros, um por Bloco planejado no Cenário vencedor) |

---

### 7. Eventos Publicados

| Evento | Categoria | Natureza |
|---|---|---|
| `CLIENTE_ATIVADO` | Domínio | Fato |
| `PACIENTE_ATIVADO` | Domínio | Fato |
| `PAPEIS_DO_CONTRATO_ATIVADOS` | Domínio | Fato *(consolidado, publicado pelo Workflow — ver nota §3)* |
| `SERVICO_CRIADO` | Domínio | Fato |
| `SERVICO_EM_PREPARACAO` | Domínio | Fato |
| `ADMISSAO_ATRASADA` | Temporal | Gatilho |

> **Marco de fronteira com o BPS-003:** `SERVICO_EM_PREPARACAO` é o evento que encerra este processo e que, no BPS-003, dispara a primeira Policy da Geração Operacional (Serviço Pronto → Recurrence Engine). Segue o mesmo padrão de fronteira já usado entre BPS-001 e BPS-002 (§2).

---

### 8. Compensações

| Falha em | Compensação |
|---|---|
| `CriarResponsabilidadeFinanceira` falha após `CriarCoberturaContratual` já ter concluído | reverte o registro de Cobertura Contratual criado; os papéis Cliente/Paciente já ativados **não** são desfeitos — permanecem `ativo` (mesmo padrão do BPS-001: só a transição mais recente e reversível é desfeita, nunca uma ativação de papel já concluída). Falha fica sinalizada para retomada manual. |
| `CriarBlocosIniciais` falha após `CriarServico` já ter concluído | Serviço permanece `preparacao`, mas recebe um marcador de pendência de recuperação (`pendente_revisao`); os Blocos parcialmente criados **não** são excluídos (AI-03 — nenhuma estrutura já persistida é removida), servindo de base para retomada manual do restante. |
| `ValidarComposicaoInicial` reprova (composição incompleta) | Serviço permanece `preparacao` com marcador de pendência; não publica `SERVICO_EM_PREPARACAO`; aciona o mesmo caminho de escalonamento do Timeout (§10). |

---

### 9. Regras de Negócio

Isoladas deliberadamente das seções de arquitetura/orquestração:

- A ordem de criação dos Blocos Iniciais segue exatamente a composição do Cenário vencedor da Proposta — nenhuma reconfiguração de composição acontece nesta etapa (reconfigurações são responsabilidade de processos operacionais posteriores, fora deste BPS).
- O Serviço só é considerado `pronto` (isto é, publica `SERVICO_EM_PREPARACAO` como conclusão bem-sucedida) quando **todos** os Blocos Iniciais planejados foram criados com sucesso — não existe estado de "parcialmente pronto".
- Existe um prazo-alvo configurável entre `CONTRATO_ATIVADO` e `SERVICO_EM_PREPARACAO` (valor de referência: 48 horas — **a confirmar** com o time operacional, nunca hardcoded em código) antes de escalar para acompanhamento manual.

---

### 10. Timeouts

| Timeout | Evento temporal | Reação |
|---|---|---|
| `SERVICO_EM_PREPARACAO` não alcançado dentro do prazo-alvo definido em §9 | `ADMISSAO_ATRASADA` *(Temporal, Gatilho)* | Policy inicia um Workflow de escalonamento para acompanhamento operacional manual. Não cancela o Serviço nem os Blocos já criados — apenas alerta; a admissão continua elegível para conclusão normal a qualquer momento (AI-02, Monotonicidade). |

---

### 11. Observabilidade

Segue a hierarquia oficial (`BPS-TEMPLATE.md`): `tenant_id → case_id [reservado] → jornada_id → workflow_id → correlation_id → task_id`.

Um novo `jornada_id` é atribuído no início deste processo (no recebimento de `CONTRATO_ATIVADO`), distinto do `jornada_id` do BPS-001. Como este processo nasce diretamente como consequência de uma jornada já concluída, seu primeiro evento carrega um `jornada_origem_id` apontando para o `jornada_id` do BPS-001 — a ponte pragmática descrita em `BPS-TEMPLATE.md`, usada enquanto `case_id` não é implementado.

Cada um dos dois Workflows do §4 recebe seu próprio `workflow_id`, fixo por toda a vida daquele Workflow (incluindo eventuais retries). Cada tentativa de execução desse Workflow recebe um novo `correlation_id`. Exemplo de retry aplicado a este processo:

```text
jornada_id (BPS-002)
 │ jornada_origem_id → jornada_id (BPS-001)
 ▼
workflow_id = "Criar Serviço e Blocos Iniciais" (fixo)
 │
attempt 1 → correlation_id = X (falha em CriarBlocosIniciais)
 ▼
attempt 2 → correlation_id = Y (sucesso)
```

`case_id` fica reservado — não utilizado neste processo. Ele se tornaria relevante no dia em que o sistema precisar agrupar, sob uma mesma Pessoa, tanto a jornada comercial quanto todas as jornadas de admissão/atendimento decorrentes ao longo do tempo — o encadeamento via `jornada_origem_id` é, hoje, a evidência concreta que justifica essa futura implementação.

---

### 12. KPIs do Processo

- Tempo médio Contrato Ativado → Serviço Pronto.
- Percentual de admissões concluídas dentro do prazo-alvo.
- Número médio de Blocos Iniciais criados por Serviço.
- Percentual de admissões com falha de composição (`ValidarComposicaoInicial` reprovada).
- Admissões pendentes além do prazo-alvo (`ADMISSAO_ATRASADA` disparado e ainda não resolvido).

---

### 13. Checklist Arquitetural

- ☑ Não criou entidade nova — Cliente, Paciente, Cobertura Contratual, Responsabilidade Financeira, Serviço e Bloco Operacional já existiam desde as Etapas 1/3.
- ☑ Não alterou arquitetura — máquinas de Cliente/Paciente e Serviço usadas como provisórias (ver nota corrigida em §4); Bloco Operacional usa a máquina formal já congelada no ADR-TOBE-004 §6.
- ☑ Todas as transições possuem Evento — nenhuma escrita direta de status descrita neste BPS.
- ☑ Todas as Policies reagem a Fatos — nenhuma inscrita em Comando; `PAPEIS_DO_CONTRATO_ATIVADOS` é Fato consolidado publicado por Workflow, não por escrita direta (§3).
- ☑ Workflow declarativo — nenhuma Task descreve lógica condicional de negócio no próprio nome/definição; `ValidarComposicaoInicial` deliberadamente não duplica o guard de vínculo entre Blocos (§4).
- ☑ Tasks idempotentes — todas com `idempotency_key` declarada (§5).
- ☑ AI preservadas — AI-01, AI-03, AI-08, AI-12 verificadas explicitamente em §0; nenhuma das doze violada.
- ☑ Fitness Tests continuam válidos — nenhuma Task/Policy/Workflow deste BPS viola AT-001 a AT-045.

**Regra de escopo:** este documento descreve um único processo coeso (Contrato Ativado → Serviço Pronto) — não foi necessário dividir.

---

## 2. BPS-003 — Geração Operacional

| | |
|---|---|
| **Tipo** | Business Process Specification (padrão v1.2 — ver `BPS-TEMPLATE.md`) |
| **Camada** | Business Process Layer (BPL) |
| **Usa a arquitetura de** | ADR-TOBE-003 / 003.5 / 004 / 004.5 / 004.9 (Architecture Baseline v1.0) |
| **Data** | 17/07/2026 |

> Este é o documento central da coleção BPS: é aqui que o modelo declarativo (Bloco Operacional, Regra de Geração, Vínculo entre Blocos, Situação Operacional) se transforma, via Generation Pipeline, em Ocorrências — a fonte única da verdade operacional (§2, ADR-TOBE-003). Praticamente todo processo operacional subsequente (BPS-004 a BPS-008) consome o que nasce aqui.

---

### 0. Escopo e Invariantes

**Início e fim do processo:** este BPS tem **três pontos de entrada distintos**, todos convergindo para o mesmo motor (Recurrence Engine / Generation Pipeline) — ver §2. O ponto de entrada principal é `SERVICO_EM_PREPARACAO` (fim do BPS-002). O processo termina quando as Ocorrências do horizonte de geração vigente estão materializadas e a triagem inicial de gaps de cobertura foi executada — isto é, no evento `NECESSIDADE_OPERACIONAL_ABERTA` (para cada gap sustentado identificado) ou, na ausência de qualquer gap, na conclusão silenciosa da geração.

**Pode alterar:** Bloco Operacional (ativação `rascunho → ativo`; leitura de versões para regeneração), Ocorrência (criação/materialização; cancelamento por efeito de regeneração — nunca edição de atributo estrutural), Necessidade Operacional (criação, `[*] → aberta`), Serviço (transição `preparacao → ativo`, ver nota de máquina provisória em §4).

**Não pode alterar:** Lead, Proposta, Contrato, Cliente, Paciente, Cobertura Contratual, Responsabilidade Financeira, Alocação Operacional, Lançamento Financeiro, Situação Operacional (este processo **lê** Situações vigentes para aplicá-las ao calendário — nunca cria, encerra ou edita uma Situação Operacional; isso é responsabilidade de um BPS de Coordenação Assistencial ainda não detalhado).

**Não inclui (fronteiras explícitas com outros BPS):**
- Preenchimento, divulgação ou negociação de uma Necessidade Operacional já aberta — isso é BPS-005 (Cobertura), independentemente de o gap ter nascido da geração inicial ou de uma ausência posterior; a Necessidade Operacional é a mesma entidade com o mesmo ciclo de vida (ADR-TOBE-004 §4) nos dois casos, só a jornada que a abre é diferente.
- Alocação Operacional, Check-in, Check-out — isso é BPS-004 (Execução do Atendimento).
- Registro, encerramento ou edição de Situação Operacional — pertence a um BPS de Coordenação Assistencial ainda não escrito (fora do escopo dos 8 BPS já listados no índice; sinalizado aqui como lacuna a decidir, não como bloqueio para este documento).

**Invariantes especialmente relevantes:**
- **AI-01** (SSOT) — a Necessidade Operacional criada aqui nunca guarda uma contagem de vagas própria; o gap em si continua sempre derivado de Ocorrência + Alocação Operacional (ADR-TOBE-003 §4.9).
- **AI-02** (Monotonicidade) — é o princípio mais tensionado por este processo: toda regra de regeneração (§4.1-b) existe justamente para garantir que uma Ocorrência já `confirmada`, `em_execucao`, `concluida` ou `nao_realizada` nunca seja tocada por uma nova versão de Bloco ou por uma Situação Operacional.
- **AI-03** (Imutabilidade Estrutural) — regenerar nunca edita uma Ocorrência existente; ou ela permanece intocada, ou é cancelada (novo evento), ou uma nova Ocorrência nasce ao lado.
- **AI-07** (Engines determinísticos) — este processo é, na prática, a aplicação concreta de AI-07: ver §4.1-c (Determinismo) para o contrato formal.
- **AI-12** (Fronteira Declarativo/Operacional) — este é o processo que *implementa* a fronteira: tudo antes da Ocorrência é declarativo (Bloco, Regra, Vínculo, Situação); tudo a partir dela é operacional.
- **Princípio do Compromisso Operacional** (ADR-TOBE-004.9, §3 — corolário nomeado de AI-02+AI-03, formalizado a partir deste próprio BPS) — uma Ocorrência `confirmada` representa um compromisso já assumido entre organização, profissional e paciente; §4.1-b é a aplicação direta desse princípio.

---

### 1. Objetivo

Transformar a configuração declarativa de um Serviço (seus Blocos Operacionais, Regras de Geração, Vínculos e Situações vigentes) em Ocorrências materializadas — de forma determinística, incremental e auditável — e identificar, entre essas Ocorrências, quais já nascem sem cobertura de Alocação dentro do prazo de antecedência configurado, abrindo uma Necessidade Operacional para cada gap sustentado.

Este processo cobre três cenários de negócio distintos, todos usando o mesmo motor:

1. **Geração inicial** — quando um Serviço acabado de ser admitido (BPS-002) tem seus Blocos ativados pela primeira vez.
2. **Regeneração por mudança declarativa** — quando um Bloco é versionado ou uma Situação Operacional entra/sai de vigência, e o horizonte futuro precisa refletir a nova configuração.
3. **Avanço do horizonte rolante** — quando o tempo passa e a janela de geração precisa se estender para manter sempre um horizonte futuro coberto (ex.: 60 dias à frente), sem que nada tenha mudado na configuração.

---

### 2. Evento Inicial

Três eventos, cada um abrindo um dos três cenários do §1 — nenhum deles é "o" evento inicial único, e essa é uma característica deliberada deste processo (ver §11 para como isso afeta a atribuição de `jornada_id`):

| Evento | Categoria/Natureza | Cenário |
|---|---|---|
| `SERVICO_EM_PREPARACAO` | Domínio, Fato | Geração inicial (herdado do BPS-002, com `jornada_origem_id`) |
| `BLOCO_OPERACIONAL_VERSIONADO` | Domínio, Fato *(catálogo ADR-TOBE-003.5)* | Regeneração por nova versão de Bloco |
| `SITUACAO_OPERACIONAL_INICIADA` / `SITUACAO_OPERACIONAL_ENCERRADA` | Domínio, Fato *(catálogo ADR-TOBE-003.5)* | Regeneração por Situação Operacional |
| `HORIZONTE_DE_GERACAO_AVANCOU` | Temporal, Gatilho *(catálogo ADR-TOBE-003.5)* | Avanço do horizonte rolante |

---

### 3. Policies Envolvidas

| Policy | Reage a (Fato/Gatilho) | Condição | Inicia |
|---|---|---|---|
| Ativar Blocos Iniciais | `SERVICO_EM_PREPARACAO` | sempre | Workflow: Ativar Blocos e Gerar Ocorrências Iniciais |
| Reprocessar Horizonte Futuro | `BLOCO_OPERACIONAL_VERSIONADO` | sempre | Workflow: Regenerar Intervalo Afetado |
| Aplicar Situação ao Calendário | `SITUACAO_OPERACIONAL_INICIADA` | sempre | Workflow: Regenerar Intervalo Afetado |
| Retomar Geração Normal | `SITUACAO_OPERACIONAL_ENCERRADA` | sempre | Workflow: Regenerar Intervalo Afetado |
| Estender Horizonte Rolante | `HORIZONTE_DE_GERACAO_AVANCOU` | sempre | Workflow: Estender Geração para Novo Horizonte |
| Identificar Necessidades Operacionais | `OCORRENCIA_GERADA` *(qualquer origem acima)* | Ocorrência entra no prazo de antecedência configurado sem Alocação confirmada — avaliado pelo Reconciliador, não pontualmente a cada Ocorrência isolada (ver nota) | Workflow: Reconciliar Necessidades Operacionais |

**Nota de design — por que "Identificar Necessidades Operacionais" não é um simples roteamento 1:1:** o catálogo já definido em ADR-TOBE-003.5 descreve a origem de `NECESSIDADE_OPERACIONAL_ABERTA` como "Reconciliador (detecta Ocorrência sem Alocação confirmada **dentro do prazo de antecedência**)" — não "toda vez que uma Ocorrência nasce". Modelar essa Policy como reagindo diretamente a cada `OCORRENCIA_GERADA` individual gerando ruído (milhares de Ocorrências futuras não precisam de atenção imediata) contrariaria a intenção original do desenho. Por isso, o Workflow "Reconciliar Necessidades Operacionais" roda como uma reconciliação periódica (job diário, mesmo padrão temporal de `HORIZONTE_DE_GERACAO_AVANCOU`), e não como reação síncrona a cada Ocorrência — a Policy acima está simplificada nesta tabela para preservar a leitura "um Fato aciona uma Policy", mas na prática o gatilho operacional é temporal. Isso é formalizado como novo evento no §7 (`PRAZO_DE_ANTECEDENCIA_VERIFICADO`), fiel ao mesmo padrão já usado por `HORIZONTE_DE_GERACAO_AVANCOU` — não introduz entidade, estado ou transição nova, apenas nomeia explicitamente um job que o catálogo original já previa em prosa mas não como evento nomeado.

---

### 4. Workflow (fluxo declarativo)

> **Máquina provisória — aplica-se apenas à transição do Serviço.** O Serviço usa `preparacao → ativo` neste processo, mas sua máquina completa (`preparação → ativo → suspenso → encerrado`) segue não formalizada — ADR-TOBE-003 §10 registrou essa lacuna e ADR-TOBE-004 não a cobriu (ver correção já aplicada em BPS-002 §4). Ocorrência, Bloco Operacional e Necessidade Operacional, por outro lado, **não são provisórios aqui** — usam as máquinas formais e completas do ADR-TOBE-004 §2, §4 e §6.
>
> **Nota de backlog:** a ausência de máquina formal do Serviço é uma decisão consciente, não uma lacuna esquecida. Quem de fato evolui no tempo, neste núcleo, são Bloco Operacional, Ocorrência e Alocação Operacional — o Serviço funciona, na prática, como um agregado que os organiza. É bem possível que o Serviço nunca precise de uma máquina de estados rica, e isso é uma conclusão aceitável, não um risco pendente. Fica registrado para que uma etapa futura não trate a ausência de ADR formal como um erro a corrigir sem antes reavaliar se há necessidade real.

| Workflow | Sequência de Tasks |
|---|---|
| Ativar Blocos e Gerar Ocorrências Iniciais | `ValidarVinculosEntreBlocos` (guard `exige_coexistencia`, estrutural) → `AtivarBloco` (por Bloco: `rascunho → ativo`, publica `BLOCO_OPERACIONAL_ATIVADO`) → `TransicionarServicoParaAtivo` → `ExecutarGenerationPipeline` (horizonte completo, ver §4.1-a) → publica `OCORRENCIA_GERADA` (uma por Ocorrência materializada, conforme catálogo) |
| Regenerar Intervalo Afetado | `DeterminarIntervaloAfetado` (calcula a partir de qual data a mudança se aplica; nunca inclui uma data/horário onde já existe Ocorrência `em_execucao` — se detectado, interrompe com erro explícito, nunca prossegue silenciosamente) → `AplicarRegrasDeRegeneracao` (§4.1-b: decide permanece / cancela / sinaliza para Revisão Operacional / nasce, por Ocorrência do intervalo) → `SinalizarOcorrenciaParaRevisaoOperacional` (só para as `confirmada` que saem do resultado — ver §4.1-b) → `ExecutarGenerationPipeline` (escopado só ao intervalo afetado, ver §4.1-d) → publica `OCORRENCIA_GERADA` (para as novas), `CANCELAMENTO_SOLICITADO` (para as `prevista`/`pendente_*` que deixam de existir) e `OCORRENCIA_SINALIZADA_PARA_REVISAO_OPERACIONAL` (para as `confirmada` divergentes) |
| Estender Geração para Novo Horizonte | `CalcularNovoLimiteDoHorizonte` → `ExecutarGenerationPipeline` (escopado só à fatia nova do horizonte) → publica `OCORRENCIA_GERADA` |
| Reconciliar Necessidades Operacionais | `VarrerOcorrenciasDentroDoPrazoDeAntecedencia` → `AvaliarGapSustentado` (por Bloco — descarta gap pontual/isolado) → `CriarNecessidadeOperacional` (para os gaps sustentados) → publica `NECESSIDADE_OPERACIONAL_ABERTA` |

#### 4.1 Contrato do Recurrence Engine neste processo

Estas quatro subseções detalham o comportamento do Generation Pipeline especificamente como ele é acionado pelos Workflows acima — sem redefinir nada do que já está congelado em ADR-TOBE-003 §5 (os 8 estágios do Pipeline permanecem exatamente os mesmos; o que muda é o **escopo** de cada acionamento).

##### a) Janela de Geração

- **Horizonte:** configurável por Serviço — não fixado como regra arquitetural. Valor padrão recomendado: 60 dias corridos a partir da data de execução (ajustável por operador, sem exigir mudança de código).
- **Geração inicial** (Workflow "Ativar Blocos..."): roda o Pipeline para o horizonte completo, do dia de ativação até `hoje + horizonte`. Não há nada a preservar — é a primeira execução para aquele Bloco.
- **Geração incremental** (Workflow "Estender Geração..."): a cada avanço do relógio (`HORIZONTE_DE_GERACAO_AVANCOU`, job diário), o Pipeline roda apenas para a fatia nova do horizonte (o dia que acabou de entrar na janela configurada) — nunca para o horizonte inteiro de novo.
- **Idempotência:** reexecutar o Pipeline para a mesma janela, mesmo Bloco e mesmas Situações vigentes nunca duplica uma Ocorrência já persistida para a mesma combinação `data + bloco_operacional_id` (Estágio 8, já formalizado no ADR-TOBE-003 §5) — isso é o que permite reprocessar uma janela com segurança em caso de falha/retry sem produzir efeito colateral duplo.

##### b) Regras de Regeneração

Quando um Bloco é versionado ou uma Situação Operacional muda de vigência, o intervalo afetado (a partir da data de efeito até o fim do horizonte vigente) é recalculado. A tabela abaixo resume o destino de cada Ocorrência existente nesse intervalo; a explicação de cada linha vem em seguida.

| Estado da Ocorrência | Regeneração |
|---|---|
| Prevista / Pendente (supervisão, autorização, conflito) | Recalcula — permanece se a nova configuração ainda a produz; cancela se não |
| Confirmada | **Nunca cancela automaticamente** — Revisão Operacional (ver abaixo) |
| Em execução | **Proibido** — nunca é sequer avaliada; se a `DeterminarIntervaloAfetado` encontrar uma, é erro de configuração, não um caso normal (§4) |
| Concluída | Nunca toca |
| Não realizada | Nunca toca |
| Cancelada | Nunca recria automaticamente — se a nova configuração exige aquela mesma data, **nasce uma nova Ocorrência** (registro novo); a cancelada nunca é reaberta (AI-02) |

**Detalhamento por estado:**

| Estado atual da Ocorrência existente | Pertence ao resultado da nova geração? | Ação |
|---|---|---|
| `concluida`, `em_execucao`, `nao_realizada` (estados que já passaram por execução, ou terminais) | Irrelevante | **Nenhuma** — nunca tocada, sob nenhuma circunstância (AI-02). |
| `cancelada` (terminal) | Irrelevante | **Nenhuma** sobre o registro existente — se a nova configuração produz aquela data, nasce uma Ocorrência nova e distinta (`OCORRENCIA_GERADA`), nunca a cancelada é reaberta. |
| `confirmada` (já tem Alocação vinculada — representa o Princípio do Compromisso Operacional, ADR-TOBE-004.9 §3) | Sim | Nenhuma — permanece como está; a nova configuração não precisa recriá-la. |
| `confirmada` (já tem Alocação vinculada) | **Não** (a nova configuração não a produziria) | **Nenhum cancelamento automático.** Publica `OCORRENCIA_SINALIZADA_PARA_REVISAO_OPERACIONAL` (§7) — a Ocorrência permanece `confirmada`, sem qualquer transição de estado; a divergência fica registrada para decisão explícita de um coordenador. Ver design abaixo. |
| `prevista` / `pendente_supervisao` / `pendente_autorizacao` / `pendente_conflito` (ainda sem Alocação) | Sim | Nenhuma — permanece. |
| `prevista` / `pendente_supervisao` / `pendente_autorizacao` / `pendente_conflito` (ainda sem Alocação) | **Não** | **Cancelada** — publica `CANCELAMENTO_SOLICITADO`, reaproveitando a transição já existente na matriz do ADR-TOBE-004 §2.2 (`prevista → cancelada`); nenhuma transição nova é introduzida. |
| Não existe ainda, mas a nova configuração a produz | — | **Nasce** — `OCORRENCIA_GERADA`, Estágio 8, mesmo caminho da geração inicial. |

**Por que a linha de `confirmada` que sai do resultado é a mais sensível:** cancelar automaticamente uma Ocorrência que já tem um profissional alocado seria uma mudança silenciosa em um compromisso já assumido — exatamente o que o **Princípio do Compromisso Operacional** (ADR-TOBE-004.9 §3, formalizado a partir desta decisão) existe para impedir. Esta é agora uma decisão validada, não mais proposta.

**Design de "Revisão Operacional" — por que é um evento sem entidade nova, não uma entidade:** a alternativa mais óbvia seria criar uma entidade "Revisão Operacional" ou "Pendência Operacional" para representar essa divergência como um registro com ciclo de vida próprio. Rejeitei essa alternativa porque o BPL opera sob a regra explícita de que nenhum processo introduz entidade de domínio nova sem antes passar por ADR. A divergência é, em vez disso, modelada como um par de eventos que não alteram a máquina de estados da Ocorrência:

- `OCORRENCIA_SINALIZADA_PARA_REVISAO_OPERACIONAL` *(Domínio, Fato)* — publicado pela Task `SinalizarOcorrenciaParaRevisaoOperacional`; a Ocorrência permanece `confirmada` (nenhuma transição).
- `REVISAO_OPERACIONAL_RESOLVIDA` *(Usuário, Comando)* — publicado quando um coordenador trata a divergência (mantém como está, cancela manualmente via `CANCELAMENTO_SOLICITADO`, ou substitui a Alocação). Este evento está **fora do escopo deste BPS** — pertence ao futuro BPS de Coordenação Assistencial (mesma lacuna já registrada em §0) — listado aqui apenas como o contraponto natural do evento de sinalização, para que a semântica fique completa mesmo antes desse BPS existir.
- **Detecção de "revisão ainda aberta":** por AI-01, não existe um campo próprio guardando esse estado — é sempre calculado (mesmo padrão já usado para o gap de Necessidade Operacional): uma Ocorrência tem revisão em aberto se existe um `OCORRENCIA_SINALIZADA_PARA_REVISAO_OPERACIONAL` sem um `REVISAO_OPERACIONAL_RESOLVIDA` correspondente mais recente.

Essa escolha de design está sujeita à sua validação, especialmente se a Coordenação Assistencial, quando modelada, revelar necessidade de um ciclo de vida mais rico (múltiplos candidatos a resolução, histórico de tentativas) — nesse caso, o ADR próprio para essa etapa reavaliaria se uma entidade "Revisão Operacional" passa a se justificar, seguindo a mesma régua já usada para decidir a favor da Necessidade Operacional em ADR-TOBE-003 §4.9.

##### c) Determinismo

> **Contrato formal do Recurrence Engine:** dada a mesma entrada — o mesmo Bloco Operacional na mesma versão, as mesmas Situações Operacionais vigentes, e o mesmo horizonte de geração como parâmetro explícito — o Generation Pipeline produz sempre exatamente o mesmo conjunto de Ocorrências, em qualquer momento em que for executado, quantas vezes for executado (AI-07, AT-024, AT-025).

Isso implica, por desenho:
- Nenhum estágio do Pipeline consulta `now()` internamente — a data de referência ("hoje", para efeito de cálculo de horizonte) entra sempre como parâmetro explícito da execução, nunca lida do relógio do sistema no meio do cálculo.
- Nenhum estágio usa aleatoriedade (nem para desempate — por isso a Regra de Geração já tem `prioridade`/`ordem_execucao`/`created` como cadeia de desempate totalmente determinística, ADR-TOBE-003 §4.4).
- Duas execuções do Pipeline para a mesma janela, no mesmo Bloco, produzem o mesmo resultado — isso é o que torna seguro reexecutar uma janela após falha (retry) sem análise manual prévia.

##### d) Performance Comportamental (contrato de comportamento, não de banco de dados)

- **Regra central:** regeneração nunca recalcula o horizonte inteiro do zero. Ela recalcula apenas o intervalo afetado — do ponto de mudança (data de efeito do novo Bloco, ou `vigencia_inicio`/`vigencia_fim` da Situação Operacional) até o fim do horizonte vigente, ou até a próxima fronteira de Situação Operacional já conhecida, o que vier primeiro.
- **Geração inicial é a única execução de horizonte completo** — porque não há nada a preservar; toda execução subsequente (regeneração ou avanço rolante) é sempre incremental.
- **Por que isso importa mais do que parece:** com milhares de pacientes e múltiplos Blocos por Contrato, recalcular o horizonte inteiro a cada pequena mudança (uma Situação Operacional pontual, por exemplo) tornaria o sistema progressivamente mais lento à medida que a base cresce. Escopar sempre ao intervalo afetado mantém o custo de uma regeneração proporcional ao tamanho da mudança, não ao tamanho da base instalada — este é um requisito de comportamento, a ser validado na Etapa 6 (Modelo de Dados) com os índices adequados, mas a regra em si (nunca recalcular o que não mudou) é arquitetural e vale independentemente da tecnologia de persistência escolhida.

#### 4.2 Garantias do Pipeline (contrato/SLA arquitetural do Recurrence Engine)

Síntese das subseções acima e das regras já congeladas em ADR-TOBE-003 §5, reunidas aqui como um contrato único e citável — o "o que você pode assumir sempre que verdade" sobre o Generation Pipeline, para quem for construir ou consumir qualquer processo que dependa dele:

| Garantia | Onde está provada |
|---|---|
| Nunca duplica Ocorrências | Estágio 8, idempotência por `data + bloco_operacional_id` (ADR-TOBE-003 §5; §4.1-a) |
| Nunca altera histórico | AI-03, Imutabilidade Estrutural — nenhuma Ocorrência já persistida é editada, só criada ou cancelada |
| Nunca remove uma execução concluída | AI-02 + Princípio do Compromisso Operacional (ADR-TOBE-004.9 §3) — `concluida`/`em_execucao`/`nao_realizada` nunca são tocadas (§4.1-b) |
| Sempre determinístico | §4.1-c — mesma entrada, mesma saída, sempre |
| Sempre idempotente | §4.1-a — reexecutar a mesma janela é seguro |
| Pode ser interrompido e retomado | Estágios 1-7 são puros (sem escrita); só o Estágio 8 escreve; uma falha a qualquer momento não deixa estado parcial inconsistente (§8, Compensações) |

Esta tabela não introduz nenhuma regra nova — é a consolidação, num único lugar, de garantias que já estavam provadas espalhadas pelo ADR-TOBE-003 e por este próprio documento. Fica registrada aqui porque um contrato disperso em vários documentos tende a ser esquecido; um contrato único e nomeado tende a ser citado.

---

### 5. Tasks

| Task | Idempotency key | Chama |
|---|---|---|
| `ValidarVinculosEntreBlocos` | `servico_id` | Validator (guard estrutural, ADR-TOBE-003 §4.5) |
| `AtivarBloco` | `bloco_operacional_id` | Domain Service (Bloco Operacional) |
| `TransicionarServicoParaAtivo` | `servico_id` | Domain Service (Serviço) |
| `ExecutarGenerationPipeline` | `bloco_operacional_id + janela_inicio + janela_fim` | Recurrence Engine (determinístico, AI-07) |
| `DeterminarIntervaloAfetado` | `evento_causador_id` (id do `BLOCO_OPERACIONAL_VERSIONADO` ou `SITUACAO_OPERACIONAL_INICIADA`/`ENCERRADA`) | Domain Service (cálculo puro, sem I/O) |
| `AplicarRegrasDeRegeneracao` | `bloco_operacional_id + intervalo_afetado` | Domain Service (Ocorrência) — aplica a tabela do §4.1-b |
| `SinalizarOcorrenciaParaRevisaoOperacional` | `ocorrencia_id + evento_causador_id` | Domain Service (Ocorrência) — publica evento, sem transição de estado (§4.1-b) |
| `CalcularNovoLimiteDoHorizonte` | `bloco_operacional_id + data_execucao_job` | Domain Service (cálculo puro) |
| `VarrerOcorrenciasDentroDoPrazoDeAntecedencia` | `data_execucao_job` (execução única por dia) | Domain Service (Reconciliador) |
| `AvaliarGapSustentado` | `bloco_operacional_id + janela_avaliada` | Domain Service (Reconciliador) |
| `CriarNecessidadeOperacional` | `bloco_operacional_id + ocorrencias_ids` | Domain Service (Necessidade Operacional) |

---

### 6. Estados Afetados

| Entidade | Estado inicial | Estado final (caminho feliz) |
|---|---|---|
| Serviço | `preparacao` | `ativo` |
| Bloco Operacional | `rascunho` | `ativo` (geração inicial) / `ativo → substituido` (regeneração por versionamento, ADR-TOBE-004 §6) |
| Ocorrência | inexistente | `prevista` / `pendente_supervisao` / `pendente_autorizacao` / `pendente_conflito` (conforme ADR-TOBE-004 §2) |
| Ocorrência (regeneração, caso aplicável) | `prevista` etc. | `cancelada` (só quando deixa de ser produzida pela nova configuração e ainda não tinha Alocação — §4.1-b) |
| Ocorrência (regeneração, caso `confirmada` divergente) | `confirmada` | **`confirmada` — inalterado.** Recebe apenas o evento `OCORRENCIA_SINALIZADA_PARA_REVISAO_OPERACIONAL` (§4.1-b); nenhuma transição de estado ocorre (Princípio do Compromisso Operacional). |
| Necessidade Operacional | inexistente | `aberta` (só para gaps sustentados identificados pelo Reconciliador) |

---

### 7. Eventos Publicados

| Evento | Categoria | Natureza | Consistência |
|---|---|---|---|
| `BLOCO_OPERACIONAL_ATIVADO` *(catálogo ADR-TOBE-004 §8)* | Usuário | Comando | Síncrona |
| `OCORRENCIA_GERADA` *(catálogo ADR-TOBE-003.5)* | Domínio | Fato | Eventual — publicado ao final do Estágio 8 do Pipeline, dentro da mesma execução, mas consumido de forma assíncrona pelo Reconciliador. |
| `CANCELAMENTO_SOLICITADO` *(catálogo ADR-TOBE-003.5, reaproveitado — não é evento novo)* | Usuário | Comando | Síncrona (quando manual, via coordenador) / Eventual (quando disparado pela Task `AplicarRegrasDeRegeneracao`) |
| `OCORRENCIA_SINALIZADA_PARA_REVISAO_OPERACIONAL` *(novo — ver design em §4.1-b)* | Domínio | Fato | Eventual — publicado pela Task de regeneração; não transiciona a Ocorrência (permanece `confirmada`). |
| `PRAZO_DE_ANTECEDENCIA_VERIFICADO` *(novo — formaliza o job já implícito na definição de `NECESSIDADE_OPERACIONAL_ABERTA` no catálogo original)* | Temporal | Gatilho | Assíncrona — job diário, independente de qualquer chamada síncrona. |
| `NECESSIDADE_OPERACIONAL_ABERTA` *(catálogo ADR-TOBE-003.5)* | Domínio | Fato | Assíncrona — depende do job de reconciliação ter rodado. |

> **Contraponto fora de escopo:** `REVISAO_OPERACIONAL_RESOLVIDA` *(Usuário, Comando)* é o evento que encerraria uma revisão aberta por `OCORRENCIA_SINALIZADA_PARA_REVISAO_OPERACIONAL` — não é publicado por este BPS, pertence ao futuro BPS de Coordenação Assistencial (§0). Listado aqui só para que a semântica do par de eventos fique completa.

> **Nota sobre os dois eventos genuinamente novos (`OCORRENCIA_SINALIZADA_PARA_REVISAO_OPERACIONAL` e `PRAZO_DE_ANTECEDENCIA_VERIFICADO`):** nenhum dos dois adiciona entidade, estado ou transição nova a nenhuma das seis máquinas do núcleo operacional — o primeiro é um Fato sem efeito transicional (§4.1-b), o segundo nomeia explicitamente, como Gatilho Temporal, um job que o próprio ADR-TOBE-003.5 já previa em prosa ("Reconciliador... dentro do prazo de antecedência") mas nunca havia registrado como evento nomeado no catálogo formal. Ambos seguem o mesmo precedente já usado no ADR-TOBE-004 §8 (novos eventos identificados durante a modelagem, incorporados por adendo). Recomendo incorporar os dois formalmente ao catálogo do ADR-TOBE-003.5 na próxima consolidação.

> **Marco de fronteira com o BPS-005:** `NECESSIDADE_OPERACIONAL_ABERTA` é o evento que, quando publicado, poderá futuramente disparar a Policy inicial do BPS-005 (Cobertura) — a mesma entidade e o mesmo evento servem tanto ao gap detectado na geração inicial quanto a um gap aberto por ausência posterior; o que muda é apenas qual jornada de negócio o originou.

---

### 8. Compensações

| Falha em | Compensação |
|---|---|
| `AtivarBloco` falha para um Bloco específico, com outros já ativados | os Blocos já `ativo` permanecem assim (AI-02 — não regride); o Bloco com falha permanece `rascunho`, sinalizado para retomada manual; `TransicionarServicoParaAtivo` não roda até todos os Blocos planejados estarem `ativo` (mesmo padrão de "tudo ou nada" já usado em BPS-002 para os Blocos Iniciais). |
| `ExecutarGenerationPipeline` falha no meio da janela (ex.: Estágio 5 lança exceção para uma data específica) | nenhuma Ocorrência é persistida para a execução que falhou (Estágio 8 é a única etapa com escrita — os estágios 1-7 são puros); reexecução é segura por desenho (idempotência, §4.1-a), sem necessidade de rollback explícito. |
| `AplicarRegrasDeRegeneracao` identifica uma Ocorrência `confirmada` fora do novo resultado (linha sensível do §4.1-b) | não é uma falha — é o caminho normal dessa regra: publica `OCORRENCIA_SINALIZADA_PARA_REVISAO_OPERACIONAL` e segue; a Ocorrência permanece `confirmada` até um coordenador decidir (Princípio do Compromisso Operacional), não é uma compensação. |
| `SinalizarOcorrenciaParaRevisaoOperacional` falha após `AplicarRegrasDeRegeneracao` já ter identificado a divergência | a divergência continua existindo (a Ocorrência segue `confirmada`, sem sinalização publicada); a próxima execução de regeneração para o mesmo intervalo a identifica novamente — mesma lógica de segurança já usada para `CriarNecessidadeOperacional` logo abaixo. |
| `CriarNecessidadeOperacional` falha após `AvaliarGapSustentado` já ter identificado o gap | o gap continua existindo (Ocorrência ainda sem Alocação) — a próxima execução do Reconciliador (`PRAZO_DE_ANTECEDENCIA_VERIFICADO`, dia seguinte) o identifica novamente; nenhuma compensação é necessária porque a Necessidade Operacional nunca é a fonte da verdade sobre o gap (AI-01), então uma falha aqui não perde informação. |

---

### 9. Regras de Negócio

Isoladas deliberadamente das seções de arquitetura/orquestração:

- Horizonte de geração: configurável por Serviço, não fixado como regra arquitetural. Valor padrão recomendado: 60 dias corridos.
- Prazo de antecedência para reconciliação de Necessidades Operacionais: valor de referência a definir por Categoria Profissional (ex.: perfis mais escassos podem precisar de antecedência maior) — **a confirmar**, nunca hardcoded.
- **Decisão validada (§4.1-b):** uma Ocorrência `confirmada` que deixa de ser produzida por uma nova versão de Bloco **nunca** é cancelada automaticamente — publica `OCORRENCIA_SINALIZADA_PARA_REVISAO_OPERACIONAL` e aguarda decisão explícita de um coordenador. Fundamento formal: Princípio do Compromisso Operacional (ADR-TOBE-004.9 §3). Alternativa descartada: cancelamento automático com notificação — rejeitada por remover, sem solicitação, um compromisso já assumido com um profissional.
- Um gap é considerado "sustentado" (elegível a virar Necessidade Operacional) quando persiste além de uma janela mínima de reavaliação — valor de referência a definir (ex.: o gap continua presente em 2 execuções consecutivas do Reconciliador) — **a confirmar**, para evitar abertura de Necessidades para gaps que se resolveriam sozinhos entre um ciclo e outro (ex.: uma Alocação em processamento assíncrono que confirma minutos depois).

---

### 10. Timeouts

| Timeout | Evento temporal | Reação |
|---|---|---|
| Bloco permanece `rascunho` além de um prazo esperado após `SERVICO_EM_PREPARACAO` (falha de ativação não resolvida) | reaproveita o mesmo padrão de `ADMISSAO_ATRASADA` do BPS-002 — não introduz evento novo aqui, apenas estende o alcance do já existente | Policy do BPS-002 continua responsável por esse alerta; este BPS não duplica o mecanismo. |
| Necessidade Operacional aberta sem preenchimento dentro da vigência de resolução | `NECESSIDADE_OPERACIONAL_EXPIROU` *(catálogo ADR-TOBE-003.5, já formal em ADR-TOBE-004 §4)* | Fora do escopo deste BPS — tratado no processo de preenchimento (BPS-005). |

---

### 11. Observabilidade

Segue a hierarquia oficial (`BPS-TEMPLATE.md` v1.2): `tenant_id → case_id [reservado] → jornada_id → workflow_id → correlation_id → task_id`.

Este processo tem uma particularidade de observabilidade que os anteriores não tinham: **nem toda execução merece um `jornada_id` próprio.**

| Cenário (§1) | Recebe `jornada_id`? | Detalhe |
|---|---|---|
| Geração inicial (`SERVICO_EM_PREPARACAO`) | **Sim** | Jornada de negócio com início e fim claros; carrega `jornada_origem_id` apontando para o `jornada_id` do BPS-002 (mesmo padrão já formalizado). |
| Regeneração por versionamento de Bloco | **Sim** | Também é um evento de negócio discreto, com início e fim claros (da mudança até a regeneração concluída) — mas **não** carrega `jornada_origem_id`, porque não nasce de uma jornada anterior concluída, nasce de uma decisão operacional independente (ex.: coordenador ajustou a composição de um Bloco). |
| Regeneração por Situação Operacional | **Sim** | Mesma lógica da linha acima. |
| Avanço do horizonte rolante | **Não** | É rotina de manutenção recorrente (job diário), não uma jornada de negócio — identificada apenas por `workflow_id`/`correlation_id`, no mesmo espírito de um cron job. Atribuir `jornada_id` a cada execução diária, para sempre, criaria ruído sem valor de rastreabilidade real. |
| Reconciliação de Necessidades Operacionais | **Não** | Mesma lógica — rotina periódica, não jornada. Quando encontra um gap sustentado e publica `NECESSIDADE_OPERACIONAL_ABERTA`, esse evento é que poderá originar uma nova jornada no BPS-005, com seu próprio `jornada_origem_id` apontando de volta — não para "a jornada deste BPS" (que não existe nesse caso), mas para o `workflow_id` da execução específica do Reconciliador que o identificou (exceção documentada ao padrão jornada→jornada, porque aqui a origem é uma rotina, não uma jornada de negócio).

Cada Workflow do §4 recebe seu próprio `workflow_id`, fixo durante toda sua execução (incluindo retries); cada tentativa recebe um novo `correlation_id`, seguindo exatamente o padrão já formalizado no `BPS-TEMPLATE.md`.

---

### 12. KPIs do Processo

- Tempo médio entre `SERVICO_EM_PREPARACAO` e a primeira geração completa de Ocorrências.
- Número de Ocorrências geradas por execução do Pipeline (inicial vs. incremental).
- Percentual de execuções do Pipeline que regeneram menos de X% do horizonte total (mede a aderência à regra de §4.1-d — não recalcular o que não mudou).
- Número de Ocorrências sinalizadas para Revisão Operacional (`OCORRENCIA_SINALIZADA_PARA_REVISAO_OPERACIONAL`) por saírem do resultado de uma regeneração (§4.1-b) — indicador de quanto a operação está mudando configuração já comprometida.
- Tempo médio até a resolução de uma Revisão Operacional (`REVISAO_OPERACIONAL_RESOLVIDA`, quando esse BPS existir) — mede o custo real das divergências para o coordenador, mesmo com a resolução fora do escopo deste processo.
- Percentual de Necessidades Operacionais abertas que se resolvem antes do prazo de antecedência expirar (ainda na geração/reconciliação, sem chegar a acionar BPS-005 sob pressão).
- Tempo médio de execução do job de reconciliação (indicador de saúde de performance, não de negócio).

---

### 13. Checklist Arquitetural

- ☑ Não criou entidade nova — Serviço, Bloco Operacional, Ocorrência e Necessidade Operacional já existiam desde as Etapas 1/3/4; "Revisão Operacional" foi deliberadamente modelada como par de eventos, não como entidade (design explicado em §4.1-b), justamente para preservar esta regra.
- ☑ Não alterou arquitetura — nenhuma máquina de estado, transição ou invariante foi modificada; `OCORRENCIA_SINALIZADA_PARA_REVISAO_OPERACIONAL` e `PRAZO_DE_ANTECEDENCIA_VERIFICADO` são eventos novos, mas não entidade/estado/transição (nota em §7); a correção em `BLOCO_OPERACIONAL_CRIADO` (ADR-TOBE-003.5) foi puramente documental, sem mudança de comportamento (registrada e já aplicada); o Princípio do Compromisso Operacional (ADR-TOBE-004.9 §3) é corolário nomeado de AI-02+AI-03, não uma 13ª invariante.
- ☑ Todas as transições possuem Evento — inclusive o cancelamento por regeneração reaproveita `CANCELAMENTO_SOLICITADO`, já existente.
- ☑ Todas as Policies reagem a Fatos ou Gatilhos — nenhuma inscrita em Comando (§3 lista Fatos e Gatilhos apenas).
- ☑ Workflow declarativo — nenhuma Task descreve lógica condicional de negócio no próprio nome/definição; a tabela de decisão do §4.1-b vive como Regra de Negócio explícita (§9), não codificada dentro de uma Task genérica.
- ☑ Tasks idempotentes — todas com `idempotency_key` declarada (§5); `ExecutarGenerationPipeline` herda a idempotência já formal do Estágio 8 (ADR-TOBE-003 §5).
- ☑ AI preservadas — AI-01, AI-02, AI-03, AI-07, AI-12 e o Princípio do Compromisso Operacional verificados explicitamente em §0; nenhuma das doze violada.
- ☑ Fitness Tests continuam válidos — em particular AT-024/AT-025 (determinismo) e AT-005/AT-006 (monotonicidade) são diretamente exercitados por este processo; nenhuma Task/Policy/Workflow deste BPS viola AT-001 a AT-045.

**Regra de escopo:** este documento descreve um único processo coeso — a geração e regeneração operacional, incluindo a identificação (não o preenchimento) de gaps de cobertura. Os três pontos de entrada (§2) e a distinção jornada/rotina (§11) foram avaliados deliberadamente contra a regra "um BPS, um processo": todos compartilham o mesmo motor, as mesmas entidades afetadas e o mesmo conjunto de invariantes — não são processos independentes acidentalmente agrupados, são facetas do mesmo processo. Se, no futuro, a Coordenação Assistencial (registro de Situação Operacional) ganhar Tasks/Workflows próprios com regras de negócio substanciais, isso deve nascer como um BPS novo (não listado nos 8 originais), não ser anexado a este.

---

## 3. BPS-004 — Execução do Atendimento

| | |
|---|---|
| **Tipo** | Business Process Specification (padrão v1.2 — ver `BPS-TEMPLATE.md`) |
| **Camada** | Business Process Layer (BPL) |
| **Usa a arquitetura de** | ADR-TOBE-003 / 003.5 / 004 / 004.5 / 004.9 (Architecture Baseline v1.0) |
| **Data** | 17/07/2026 |

> Fronteira herdada diretamente da sua orientação metodológica para este documento: **BPS-003 responde "o que deve acontecer". BPS-004 responde "o que efetivamente aconteceu".** Este processo trata o atendimento como a execução de uma Ocorrência já existente — nunca cria, move ou regenera Ocorrências; apenas consome o que o BPS-003 já materializou, movimenta sua máquina de estados através de Eventos explícitos, e publica os Fatos que os processos seguintes (BPS-005, BPS-006) consomem.

---

### 0. Escopo e Invariantes

**Início e fim do processo:** começa quando uma Ocorrência já materializada (`prevista`, ou `pendente_*` já resolvida por outro processo) recebe uma proposta de Alocação Operacional. Termina quando a Ocorrência alcança um estado terminal do ciclo de execução: `concluida` (atendimento realizado), `nao_realizada` (check-in nunca ocorreu) ou `cancelada` (cancelamento após já ter Alocação confirmada — cancelamento antes disso é tratado pelo próprio BPS-003/regeneração).

**Pode alterar:** Alocação Operacional (ciclo completo: `proposta → aceita/recusada → confirmada → concluida/substituida`), Ocorrência (transições de estado apenas: `prevista/pendente_* → confirmada → em_execucao → concluida`, ou `→ nao_realizada`, ou `→ cancelada` — nunca um atributo estrutural, AI-03).

**Não pode alterar:** Bloco Operacional, Regra de Geração, Vínculo entre Blocos, Situação Operacional, Necessidade Operacional (fecha como consequência indireta de `ALOCACAO_CONFIRMADA`, via o Reconciliador já descrito no BPS-003 — dono do fechamento é o módulo Cobertura, não este processo), Lançamento Financeiro.

**Regra central deste BPS:** nenhuma Task aqui cria, edita ou regenera uma Ocorrência. Toda Ocorrência que este processo manipula já existe antes do primeiro evento deste BPS.

**Não inclui (fronteiras explícitas com outros BPS):**
- Geração e regeneração de Ocorrências — BPS-003.
- Abertura e preenchimento de uma Necessidade Operacional por ausência do profissional alocado — BPS-005 (Cobertura). Este BPS publica o Fato que inicia esse processo (`OCORRENCIA_NAO_REALIZADA`, `ALOCACAO_RECUSA_APLICADA`), mas não o resolve.
- Consolidação/faturamento — BPS-006. Este BPS publica `OCORRENCIA_CONCLUIDA`, que é o Fato disparador do BPS-006, mas não gera nenhum Lançamento Financeiro.
- **Registros assistenciais detalhados estão fora do escopo desta versão e dependem de futura decisão arquitetural.**

**Decisão (17/07/2026):** "evoluções e anexos" não vira ADR agora. A necessidade foi identificada aqui, mas nenhum agregado foi decidido — não sabemos ainda se o domínio precisa de Evolução Assistencial, Registro Clínico, Evidência Operacional, Anexo, Assinatura, Checklist, ou um único agregado que englobe todos esses conceitos, e decidir isso sem um requisito funcional concreto arriscaria uma escolha estrutural prematura. Registrado como item reservado no backlog arquitetural (`Salutis-CareOS_Backlog-Arquitetural.md`, item 1 — "Registro Assistencial", nome provisório) — só vira ADR quando um processo concreto exigir a decisão.

**Invariantes especialmente relevantes:**
- **AI-02** (Monotonicidade) — check-in/check-out nunca regridem; uma Ocorrência `nao_realizada` ou `concluida` é terminal, sem exceção (ADR-TOBE-004 §2.2, linhas "Não").
- **AI-03** (Imutabilidade Estrutural) — a execução real (horário de check-in, horário de check-out) é registrada como parte da transição de estado, nunca como edição retroativa de `hora_inicio`/`hora_fim` planejados.
- **AI-05** (Evento precede Estado) + a regra de ADR-TOBE-004.5 §5 (dono da máquina publica um Fato por transição aplicada, distinto do Comando de entrada) — seguida à risca neste processo, ver §4.
- **AI-09** (Tasks idempotentes) — citado explicitamente já no ADR-TOBE-004.5 §8: "um duplo toque no botão, ou um retry do app, não pode gerar duas Ocorrências `em_execucao`".
- **AI-11** (Propriedade única da máquina) — as Tasks deste processo nunca escrevem `status` diretamente; chamam sempre o Domain Service do dono correto (Ocorrência → Motor Operacional; Alocação Operacional → Escalas), mesmo quando o evento de entrada (ex.: `CHECK_OUT_REGISTRADO`) é conceitualmente "do processo de Execução" — a autoridade de escrita continua com o dono formal, não com este BPS.
- **Princípio do Compromisso Operacional** (ADR-TOBE-004.9 §3) — este processo é, em grande parte, a própria realização do compromisso: confirmar, iniciar e concluir são exatamente os passos em que o compromisso registrado no BPS-003 se cumpre.

---

### 1. Objetivo

Levar uma Ocorrência já planejada, através de eventos explícitos, do momento em que um profissional é alocado até a conclusão (ou não realização) do atendimento — sem jamais editar diretamente o que foi planejado, apenas registrando o que de fato aconteceu.

---

### 2. Evento Inicial

`ALOCACAO_PROPOSTA` *(Usuário, Comando — exceção deliberada já registrada no catálogo, ADR-TOBE-003.5 §3.1)*. Pode se originar de duas formas, ambas usando o mesmo mecanismo:

- **Direta:** um coordenador aloca um profissional a uma Ocorrência que nunca teve gap detectado (o caminho mais comum, hoje sem app do profissional).
- **Como resolução de uma Necessidade Operacional** (BPS-005): quando um gap é preenchido, o mecanismo de preenchimento do BPS-005 usa esta mesma Alocação Operacional — este BPS não é reiniciado como jornada própria nesse caso; a proposta nasce como uma Task do Workflow de preenchimento do BPS-005, chamando o mesmo Domain Service (Escalas). Ver §11 para como isso afeta a atribuição de `jornada_id`.

---

### 3. Policies Envolvidas

Comandos aceitos pelo dono da máquina são aplicados diretamente pelo Domain Service correspondente (sem Policy — a Policy só entra quando uma máquina reage ao Fato publicado por *outra* máquina, cross-módulo). As Policies abaixo cobrem exatamente essas reações cross-módulo:

| Policy | Reage a (Fato) | Condição | Inicia |
|---|---|---|---|
| Confirmar Ocorrência ao Confirmar Alocação | `ALOCACAO_CONFIRMADA` | sempre | Workflow: Confirmar Ocorrência |
| Concluir Alocação ao Concluir Ocorrência | `OCORRENCIA_CONCLUIDA` | sempre | Workflow: Concluir Alocação |
| Sinalizar Ausência ao Não Realizar | `OCORRENCIA_NAO_REALIZADA` | sempre | Workflow: Publicar Sinal de Ausência *(apenas republica o Fato já existente para observabilidade de BPS-005 — não resolve nada aqui, ver §0)* |

**Nota de wiring — por que `CHECK_IN_REGISTRADO`/`CHECK_OUT_REGISTRADO` não aparecem nesta tabela:** são Comandos aplicados diretamente pelo dono da máquina de Ocorrência (Motor Operacional), sem passar por Policy — a orquestração cross-módulo só é necessária quando o efeito precisa alcançar uma entidade de *outro* módulo. `CHECK_IN_REGISTRADO` só afeta Ocorrência (Motor Operacional aplicando em si mesmo); por isso é tratado no §4 como aplicação direta, não como reação de Policy.

**Correção obrigatória, agora formalizada como padrão citável:** o wiring correto (Comando → dono aplica e publica Fato → Policy reage ao Fato → outro dono atualiza) deixou de ser uma nota isolada deste BPS e virou o **Padrão de Referência do ADR-TOBE-004.5 §5.1** (adendo, originado exatamente nesta discussão), com este mesmo caso — `CHECK_OUT_REGISTRADO` → `OCORRENCIA_CONCLUIDA` → Alocação — como exemplo canônico. A matriz de Alocação Operacional do ADR-TOBE-004 §3.2 também foi corrigida, com nota cruzada para o §5.1. Não é uma contradição entre os dois ADRs — é a mesma transição, com a mecânica de disparo agora explícita e vinculante para qualquer revisão futura.

---

### 4. Workflow (fluxo declarativo)

Ocorrência, Alocação Operacional já usam as máquinas formais e completas do ADR-TOBE-004 §2 e §3 — nenhuma parte deste processo é provisória.

**Aplicações diretas (Comando → dono da máquina, sem Policy):**

| Comando | Dono | Efeito |
|---|---|---|
| `ALOCACAO_PROPOSTA` | Escalas | Alocação `[*] → proposta` |
| `ALOCACAO_CONFIRMADA` (confirmação direta, sem app) | Escalas | Alocação `proposta → confirmada`, publica Fato `ALOCACAO_CONFIRMADA` |
| `PROFISSIONAL_ACEITOU_VIA_APP` *(Fato Externo, integração futura)* | Escalas | Alocação `proposta → aceita` |
| `ALOCACAO_RECUSADA` | Escalas | Alocação `proposta → recusada` (terminal), publica Fato `ALOCACAO_RECUSA_APLICADA` (novo — ver §7) |
| `ALOCACAO_SUBSTITUIDA` | Escalas | Alocação anterior `→ substituida` (preservada, nunca removida); nova Alocação nasce e segue o mesmo caminho de proposta/confirmação |
| `CHECK_IN_REGISTRADO` | Motor Operacional | Ocorrência `confirmada → em_execucao`, publica Fato `OCORRENCIA_INICIADA` |
| `CHECK_OUT_REGISTRADO` | Motor Operacional | Ocorrência `em_execucao → concluida`, publica Fato `OCORRENCIA_CONCLUIDA` |
| `CANCELAMENTO_SOLICITADO` (Ocorrência já confirmada, ainda não iniciada) | Motor Operacional | Ocorrência `confirmada → cancelada`, publica Fato `OCORRENCIA_CANCELADA` |
| `JANELA_DE_EXECUCAO_EXPIROU_SEM_CHECKIN` *(Temporal, Gatilho — job)* | Motor Operacional | Ocorrência `confirmada → nao_realizada`, publica Fato `OCORRENCIA_NAO_REALIZADA` |

**Workflows orquestrados (Fato → Policy → Workflow, cross-módulo):**

| Workflow | Sequência de Tasks |
|---|---|
| Confirmar Ocorrência | `ConfirmarOcorrencia` (chama Motor Operacional; Ocorrência `prevista/pendente_* → confirmada`, publica Fato `OCORRENCIA_CONFIRMADA`) |
| Concluir Alocação | `ConcluirAlocacao` (chama Escalas; Alocação `confirmada → concluida`) |
| Publicar Sinal de Ausência | `RepublicarParaCobertura` (não altera nenhum estado — apenas garante que o Fato `OCORRENCIA_NAO_REALIZADA` está visível como marco de fronteira para o BPS-005, ver §7) |

---

### 5. Tasks

| Task | Idempotency key | Chama |
|---|---|---|
| `PropoOrConfirmarAlocacao` *(cobre `ALOCACAO_PROPOSTA`/`ALOCACAO_CONFIRMADA`/`ALOCACAO_RECUSADA`)* | `alocacao_id` (ou `ocorrencia_id + profissional_id + versao_tentativa` na criação) | Domain Service (Alocação Operacional — Escalas) |
| `SubstituirAlocacao` | `alocacao_anterior_id + alocacao_nova_id` | Domain Service (Alocação Operacional — Escalas) |
| `ConfirmarOcorrencia` | `ocorrencia_id + alocacao_id` | Domain Service (Ocorrência — Motor Operacional) |
| `RegistrarCheckIn` | `ocorrencia_id` (não `+timestamp` — um segundo toque no mesmo `ocorrencia_id` não gera novo efeito, AI-09) | Domain Service (Ocorrência — Motor Operacional) |
| `RegistrarCheckOut` | `ocorrencia_id` | Domain Service (Ocorrência — Motor Operacional) |
| `ConcluirAlocacao` | `alocacao_id + ocorrencia_id` | Domain Service (Alocação Operacional — Escalas) |
| `CancelarOcorrenciaConfirmada` | `ocorrencia_id` | Domain Service (Ocorrência — Motor Operacional) |
| `AplicarNaoRealizacao` *(job, aplica o Gatilho)* | `ocorrencia_id + data_execucao_job` | Domain Service (Ocorrência — Motor Operacional) |
| `RepublicarParaCobertura` | `ocorrencia_id + evento_causador_id` | Barramento de Eventos (apenas garante visibilidade — sem efeito de escrita) |

---

### 6. Estados Afetados

| Entidade | Estado inicial | Estado final (caminho feliz) |
|---|---|---|
| Alocação Operacional | inexistente | `proposta → confirmada → concluida` |
| Ocorrência | `prevista` / `pendente_*` | `confirmada → em_execucao → concluida` |

**Caminhos alternativos (mesmas entidades, fora do caminho feliz):**

| Entidade | De | Para | Evento |
|---|---|---|---|
| Alocação Operacional | `proposta` | `recusada` (terminal) | `ALOCACAO_RECUSADA` |
| Alocação Operacional | `proposta`/`confirmada` | `substituida` (terminal, preservada) | `ALOCACAO_SUBSTITUIDA` |
| Ocorrência | `confirmada` | `nao_realizada` (terminal) | `JANELA_DE_EXECUCAO_EXPIROU_SEM_CHECKIN` |
| Ocorrência | `confirmada` | `cancelada` (terminal) | `CANCELAMENTO_SOLICITADO` |

---

### 7. Eventos Publicados

| Evento | Categoria | Natureza | Consistência |
|---|---|---|---|
| `ALOCACAO_CONFIRMADA` *(catálogo ADR-TOBE-003.5)* | Domínio | Fato | Síncrona |
| `ALOCACAO_RECUSA_APLICADA` *(novo — formaliza, para Alocação, a regra geral do ADR-TOBE-004.5 §5: o dono publica um Fato distinto do Comando de entrada `ALOCACAO_RECUSADA`)* | Domínio | Fato | Síncrona |
| `OCORRENCIA_CONFIRMADA` / `OCORRENCIA_INICIADA` / `OCORRENCIA_CONCLUIDA` / `OCORRENCIA_NAO_REALIZADA` / `OCORRENCIA_CANCELADA` *(catálogo ADR-TOBE-004.5 §12)* | Domínio | Fato | Síncrona (publicados na mesma transação que a transição) |

> **Nota sobre `ALOCACAO_RECUSA_APLICADA`:** o ADR-TOBE-004.5 §12 já havia formalizado os cinco Fatos de Ocorrência (adendo citado acima), mas deixou explícito que "a mesma regra geral se aplica... às demais entidades... quando a Etapa 5 precisar de uma Policy específica sobre ela" — sem enumerá-los. Este BPS é o primeiro a precisar de um Fato próprio de Alocação além de `ALOCACAO_CONFIRMADA`/`ALOCACAO_SUBSTITUIDA` (que já eram Fato desde o catálogo original). `ALOCACAO_RECUSA_APLICADA` cobre essa lacuna para o Comando `ALOCACAO_RECUSADA`, seguindo o padrão `<ENTIDADE>_<ESTADO_ALCANÇADO>` já estabelecido — nenhuma entidade, estado ou transição nova, só o Fato que faltava nomear.

> **Marcos de fronteira:** `OCORRENCIA_CONCLUIDA` é o evento que, no BPS-006, dispara a Policy de faturamento (aliás já demonstrado como exemplo no próprio ADR-TOBE-004.5 §6). `OCORRENCIA_NAO_REALIZADA` e `ALOCACAO_RECUSA_APLICADA` são os eventos que, no BPS-005, poderão disparar a abertura de uma Necessidade Operacional por ausência — este BPS os publica, mas não os resolve (§0).

---

### 8. Compensações

| Falha em | Compensação |
|---|---|
| `ConfirmarOcorrencia` falha após `ALOCACAO_CONFIRMADA` já ter sido aceito | a Alocação permanece `confirmada` (AI-02 — não regride); a Ocorrência permanece no estado anterior, sinalizada para retomada — próxima tentativa reprocessa com segurança (idempotência por `ocorrencia_id + alocacao_id`). |
| `RegistrarCheckIn`/`RegistrarCheckOut` falham após o Comando ter sido aceito pelo dono | não há compensação — a transição, uma vez aplicada pelo dono da máquina, é definitiva (AI-02); uma falha aqui é falha de *notificação* dos consumidores a jusante, não de aplicação do estado — o Fato é reemitido, nunca a transição é revertida. |
| `ConcluirAlocacao` falha após `OCORRENCIA_CONCLUIDA` já ter sido publicado | a Ocorrência permanece `concluida` (correta — Direção Única não permite que uma falha no lado de Escalas reverta o que já aconteceu na Operação); a Alocação fica sinalizada para retomada manual, sem bloquear o BPS-006, que já pode reagir a `OCORRENCIA_CONCLUIDA` normalmente. |
| `AplicarNaoRealizacao` (job) falha para uma Ocorrência específica | a próxima execução do job reavalia a mesma Ocorrência (idempotente por `ocorrencia_id`); nenhuma perda, apenas atraso na detecção. |

---

### 9. Regras de Negócio

- Tolerância de atraso para check-in: configurável, não bloqueia o registro (ADR-TOBE-004 §2.2, nota "tolerância de atraso é parametrizável") — valor de referência a definir com o time operacional.
- Janela de expiração sem check-in (`JANELA_DE_EXECUCAO_EXPIROU_SEM_CHECKIN`): valor de referência já citado no ADR-TOBE-004.5 §9 como exemplo — 30 minutos após o horário previsto + tolerância — **a confirmar** com o time operacional, nunca hardcoded.
- Substituição de profissional (`ALOCACAO_SUBSTITUIDA`) é permitida em qualquer momento antes do check-in; após `em_execucao`, a troca de profissional no meio do atendimento é um cenário que este BPS não cobre — fica registrado como lacuna, não como decisão de que "não acontece".
- Cancelamento de uma Ocorrência já `confirmada` (antes do check-in) é sempre uma decisão explícita de um coordenador — nunca automático (mesma disciplina do Princípio do Compromisso Operacional, ainda que a Ocorrência aqui não tenha chegado a `em_execucao`).

---

### 10. Timeouts

| Timeout | Evento temporal | Reação |
|---|---|---|
| Ocorrência `confirmada` sem check-in dentro da janela | `JANELA_DE_EXECUCAO_EXPIROU_SEM_CHECKIN` *(catálogo ADR-TOBE-003.5, já formal)* | Ocorrência `→ nao_realizada`, publica `OCORRENCIA_NAO_REALIZADA` — fronteira com BPS-005 (§7). |

---

### 11. Observabilidade

Segue a hierarquia oficial (`BPS-TEMPLATE.md` v1.2): `tenant_id → case_id [reservado] → jornada_id → workflow_id → correlation_id → task_id`.

Cada execução completa deste processo — de `ALOCACAO_PROPOSTA` até um estado terminal da Ocorrência — é uma jornada de negócio genuína (tem início e fim claros, é o próprio atendimento) e recebe seu próprio `jornada_id`.

**`jornada_origem_id`:** presente apenas quando a Ocorrência em questão nasceu de uma execução do BPS-003 que, por sua vez, também tinha `jornada_id` próprio (geração inicial ou regeneração por evento de negócio — ver BPS-003 §11). Quando a Ocorrência nasceu de um avanço de horizonte rolante (rotina, sem `jornada_id` no BPS-003), este BPS simplesmente não carrega `jornada_origem_id` — não há uma jornada de origem para apontar, e isso é o comportamento correto, não uma lacuna.

**Ressalva de volume (nova, específica deste processo):** diferente dos processos anteriores, este é o primeiro cuja cardinalidade de jornadas é potencialmente enorme — uma por Ocorrência executada, possivelmente milhares por dia em escala. Isso não muda o modelo (cada atendimento é, de fato, uma jornada de negócio discreta), mas é um ponto de atenção explícito para a Etapa 6 (Modelo de Dados): a tabela/índice de jornadas precisa ser desenhada para esse volume desde o início, não como observabilidade "gratuita".

---

### 12. KPIs do Processo

- Tempo médio entre `ALOCACAO_PROPOSTA` e `ALOCACAO_CONFIRMADA`.
- Percentual de Ocorrências `confirmada` que chegam a `em_execucao` dentro da janela (sem virar `nao_realizada`).
- Percentual de Alocações `recusada` sobre o total de `proposta` (indicador de qualidade do matching profissional↔Ocorrência).
- Número de substituições (`ALOCACAO_SUBSTITUIDA`) por período — indicador de estabilidade da escala.
- Tempo médio de execução (`OCORRENCIA_INICIADA` → `OCORRENCIA_CONCLUIDA`) comparado à duração planejada da Ocorrência (`hora_inicio`/`hora_fim`).
- Percentual de Ocorrências `nao_realizada` sobre o total `confirmada` — indicador direto de risco assistencial.

---

### 13. Checklist Arquitetural

- ☑ Não criou entidade nova — Ocorrência e Alocação Operacional já existiam; "evoluções e anexos" ficou registrado no backlog arquitetural, não como ADR nem como decisão unilateral (§0).
- ☑ Não alterou arquitetura — nenhuma máquina, transição ou invariante foi modificada; `ALOCACAO_RECUSA_APLICADA` é Fato novo, mas preenche uma lacuna já prevista em ADR-TOBE-004.5 §12 ("quando a Etapa 5 precisar"), não uma mudança de comportamento; o wiring Comando→Fato→Policy entre `CHECK_OUT_REGISTRADO` e a Alocação Operacional foi formalizado como Padrão de Referência em ADR-TOBE-004.5 §5.1, com correção cruzada aplicada em ADR-TOBE-004 §3.2.
- ☑ Este processo nunca cria, edita ou regenera uma Ocorrência — confirmado linha a linha em §4/§5 (regra central deste BPS, §0).
- ☑ Todas as transições possuem Evento — inclusive as aplicações diretas (§4) partem sempre de um Comando nomeado, nunca de escrita implícita.
- ☑ Todas as Policies reagem a Fatos — nenhuma inscrita em Comando (§3); a nota de wiring do §3 existe justamente para blindar essa regra.
- ☑ Workflow declarativo — nenhuma Task decide regra de negócio; tolerâncias/janelas vivem em §9, não em código de Task.
- ☑ Tasks idempotentes — todas com `idempotency_key` declarada (§5); check-in/check-out explicitamente protegidos contra duplo toque (AI-09, ADR-TOBE-004.5 §8).
- ☑ AI preservadas — AI-02, AI-03, AI-05, AI-09, AI-11 e o Princípio do Compromisso Operacional verificados explicitamente em §0; nenhuma das doze violada.
- ☑ Fitness Tests continuam válidos — em particular AT-030/AT-032 (idempotência de check-in/check-out) e AT-038/AT-039 (propriedade única da máquina) são diretamente exercitados; nenhuma Task/Policy/Workflow deste BPS viola AT-001 a AT-045.

**Regra de escopo:** este documento descreve um único processo coeso — a execução de uma Ocorrência já materializada, do momento em que ganha um profissional alocado até seu desfecho. Não modela geração (BPS-003), cobertura de ausência (BPS-005) nem faturamento (BPS-006) — apenas publica os Fatos que os inicia. Registros assistenciais detalhados (evoluções, anexos) estão fora do escopo desta versão por decisão explícita, não por lacuna — ver §0 e `Salutis-CareOS_Backlog-Arquitetural.md`.

**Este documento está fechado dentro do escopo atual:** cobre consumo da Ocorrência, check-in, check-out, transições de estado, publicação de Eventos, atualização da Alocação via Policy, e encerramento operacional — nada além disso, e nada a menos.

