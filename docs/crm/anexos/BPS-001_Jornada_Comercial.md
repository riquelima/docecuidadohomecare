# BPS-001 — Jornada Comercial

| | |
|---|---|
| **Tipo** | Business Process Specification (padrão v1.1 — ver `BPS-TEMPLATE.md`) |
| **Camada** | Business Process Layer (BPL) |
| **Usa a arquitetura de** | ADR-TOBE-003 / 003.5 / 004 / 004.5 / 004.9 (Architecture Baseline v1.0) |
| **Data** | 17/07/2026 (revisado — incorpora Seção 0, 9, 12, 13, a hierarquia de identificadores, e a correção de escopo que move Cliente/Paciente/Cobertura Contratual/Responsabilidade Financeira para o BPS-002) |

---

## 0. Escopo e Invariantes

**Início e fim do processo:** da criação do Lead até a Ativação do Contrato — o processo termina exatamente quando o Contrato transiciona para `vigente` e publica `CONTRATO_ATIVADO`. **Não inclui** a materialização dos papéis Cliente/Paciente, Cobertura Contratual, Responsabilidade Financeira, nem qualquer configuração operacional subsequente — esse é o escopo do BPS-002 (Admissão), que nasce como consequência direta do mesmo `CONTRATO_ATIVADO`.

**Pode alterar:** Lead, Necessidade Assistencial, Cenário Comercial, Proposta, Contrato.

**Não pode alterar:** Cliente, Paciente, Cobertura Contratual, Responsabilidade Financeira, Ocorrência, Alocação Operacional, Necessidade Operacional, Situação Operacional, Bloco Operacional, Lançamento Financeiro.

> **Correção de escopo (17/07/2026):** a versão original deste BPS incluía a ativação dos papéis Cliente/Paciente, Cobertura Contratual e Responsabilidade Financeira dentro do workflow de Ativação do Contrato. Isso foi corrigido para alinhar com o limite explícito definido para o BPS-002 ("Contrato Ativado → Preparação Operacional → Serviço Pronto", incluindo a ativação dos papéis Cliente/Paciente). A fronteira formal entre os dois processos passa a ser, sem ambiguidade, o evento `CONTRATO_ATIVADO`.

**Invariantes especialmente relevantes:**
- **AI-01** (SSOT) — é o motivo de existir a entidade Pessoa: nenhuma etapa deste processo recadastra nome/CPF/contato.
- **AI-05** (Evento precede Estado) — toda transição de Lead/Proposta/Contrato neste processo nasce de um Fato publicado, nunca de escrita direta.
- **AI-10** (Dependências unidirecionais) — as Policies deste processo nunca chamam Workflow de outro BPS diretamente; a ponte para o núcleo Operacional (BPS-002/003) é sempre o Fato `CONTRATO_ATIVADO`.
- **AI-12** (Fronteira Declarativo/Operacional) — generalizada aqui: este processo nunca lê nem escreve Bloco Operacional, Ocorrência ou qualquer entidade do núcleo Operacional diretamente.

---

## 1. Objetivo

Conduzir um contato comercial (Lead) até um Contrato `vigente`, aplicando os três Gates definidos na Etapa 2 (contato mínimo, dados contratuais mínimos, integridade residual do futuro Cliente) e preservando o Snapshot Comercial imutável na Proposta. A materialização formal dos papéis Cliente/Paciente sobre a Pessoa é responsabilidade do BPS-002, iniciado pelo mesmo evento que encerra este processo.

---

## 2. Evento Inicial

`LEAD_CRIADO` *(Domínio, Fato)* — publicado assim que o Comando `LEAD_REGISTRADO` *(Usuário, Comando)* é aceito.

---

## 3. Policies Envolvidas

| Policy | Reage a (Fato) | Condição | Inicia |
|---|---|---|---|
| Avançar para Necessidade Assistencial | `LEAD_QUALIFICADO` | 1ª atividade registrada no Lead | Workflow: Levantar Necessidade Assistencial |
| Compor Cenário Comercial | `NECESSIDADE_ASSISTENCIAL_REGISTRADA` | sempre | Workflow: Montar Cenário e Calcular Pricing |
| Gerar Proposta | `CENARIO_COMERCIAL_CALCULADO` | operador decide incluir o Cenário numa Proposta | Workflow: Gerar/Atualizar Proposta Comercial |
| Registrar Conversão | `PROPOSTA_APROVADA` | vencedor definido entre os Cenários da Proposta | Workflow: Converter Proposta em Contrato |
| Ativar Contrato | `CONTRATO_ASSINADO` | Gate 3 satisfeito | Workflow: Ativar Contrato |
| Expirar Proposta | `PROPOSTA_VALIDADE_EXPIROU` *(Temporal, Gatilho)* | Proposta ainda em `enviada`/`em_negociacao` | Workflow: Expirar Proposta |

---

## 4. Workflow (fluxo declarativo)

> **Máquina provisória.** Segue o padrão do ADR-TOBE-004. Será formalizada com matriz completa (guard/action) quando o domínio Comercial receber ADR próprio.

| Workflow | Gate aplicado | Sequência de Tasks |
|---|---|---|
| Levantar Necessidade Assistencial | — | `RegistrarNecessidadeAssistencial` → `SugerirBlocosCandidatos` |
| Montar Cenário e Calcular Pricing | — | `ComporCenario` → `CalcularPricing` (Pricing Engine) → `RegistrarCenario` |
| Gerar/Atualizar Proposta Comercial | Gate 1 (contato mínimo) | `ValidarContatoLead` → `VincularCenarioAProposta` (cria a Proposta se não existir; senão só adiciona relação — nunca versiona por causa de um novo Cenário) |
| Converter Proposta em Contrato | Gate 2 (dados contratuais mínimos) | `ValidarDadosContratuais` → `EspelharCenarioVencedor` → `CriarContratoRascunho` |
| Ativar Contrato | Gate 3 (integridade residual do futuro Cliente) | `ValidarIntegridadeCliente` → `AtivarContrato` (Contrato transiciona para `vigente`, publica `CONTRATO_ATIVADO`) → `CongelarLead` |
| Expirar Proposta | — | `MarcarPropostaExpirada` → `NotificarComercial` |

---

## 5. Tasks

| Task | Idempotency key | Chama |
|---|---|---|
| `RegistrarNecessidadeAssistencial` | `lead_id` | Domain Service (Lead/Necessidade Assistencial) |
| `SugerirBlocosCandidatos` | `necessidade_assistencial_id` | Engine de sugestão (lê Templates Operacionais) |
| `ComporCenario` | `necessidade_assistencial_id + versao_tentativa` | Domain Service (Cenário Comercial) |
| `CalcularPricing` | `cenario_id` | Pricing Engine (determinístico, AI-07) |
| `RegistrarCenario` | `cenario_id` | Domain Service (Cenário Comercial) |
| `ValidarContatoLead` | `lead_id` | Validator (Gate 1) |
| `VincularCenarioAProposta` | `proposta_id + cenario_id` | Domain Service (Proposta) |
| `ValidarDadosContratuais` | `proposta_id` | Validator (Gate 2) |
| `EspelharCenarioVencedor` | `proposta_id` | Domain Service (Proposta) |
| `CriarContratoRascunho` | `proposta_id` | Domain Service (Contrato) |
| `ValidarIntegridadeCliente` | `contrato_id` | Validator (Gate 3) |
| `AtivarContrato` | `contrato_id` | Domain Service (Contrato) |
| `CongelarLead` | `lead_id` | Domain Service (Lead) |
| `MarcarPropostaExpirada` | `proposta_id` | Domain Service (Proposta) |
| `NotificarComercial` | `proposta_id` | Integration Adapter |

---

## 6. Estados Afetados

| Entidade | Estado inicial | Estado final (caminho feliz) |
|---|---|---|
| Lead | `novo` | `qualificado` → `em_necessidade_assistencial` → `em_proposta` → `convertido` |
| Necessidade Assistencial | `[*]` | `registrada` |
| Cenário Comercial | `rascunho` | `calculado` → `enviado` → `selecionado` → `aprovado` (vencedor) / `arquivado` (demais) |
| Proposta | `[*]` | `rascunho` → `enviada` → `em_negociacao` → `aprovada` |
| Contrato | `[*]` | `rascunho` → `enviado` → `assinado` → `vigente` |

---

## 7. Eventos Publicados

| Evento | Categoria | Natureza |
|---|---|---|
| `LEAD_CRIADO` | Domínio | Fato |
| `LEAD_QUALIFICADO` | Domínio | Fato |
| `NECESSIDADE_ASSISTENCIAL_REGISTRADA` | Domínio | Fato |
| `CENARIO_COMERCIAL_CALCULADO` | Domínio | Fato |
| `PROPOSTA_CRIADA` | Domínio | Fato |
| `PROPOSTA_APROVADA` | Domínio | Fato |
| `CONTRATO_CRIADO` | Domínio | Fato |
| `CONTRATO_ASSINADO` | Domínio | Fato |
| `CONTRATO_ATIVADO` | Domínio | Fato |
| `PROPOSTA_VALIDADE_EXPIROU` | Temporal | Gatilho |

> **Marco de fronteira entre domínios:** `CONTRATO_ATIVADO` é o único evento deste processo consumido fora dele. É o Fato que encerra o BPS-001 (Comercial) e, simultaneamente, dispara a Policy "Ativar Papéis do Contrato" do BPS-002 (Admissão) — sem que um processo conheça o outro (AI-08). O primeiro evento do BPS-002 carrega um `jornada_origem_id` apontando de volta para o `jornada_id` deste processo (ver §11 e a nota correspondente em `BPS-TEMPLATE.md`).

---

## 8. Compensações

| Falha em | Compensação |
|---|---|
| `CriarContratoRascunho` após `EspelharCenarioVencedor` já ter rodado | reverte o espelhamento — Proposta volta a `aprovada` sem Contrato associado. |
| `CongelarLead` falha após `AtivarContrato` já ter concluído | Contrato permanece `vigente` — AI-02 (Monotonicidade) proíbe reverter uma transição já efetivada; a falha de congelamento do Lead fica sinalizada para retomada manual, sem impacto sobre o Contrato nem sobre o BPS-002, que já foi disparado. |

---

## 9. Regras de Negócio

Isoladas deliberadamente das seções de arquitetura/orquestração — são decisões de produto, não de estrutura, e ficam sujeitas a confirmação/ajuste pelo time comercial sem qualquer impacto arquitetural:

- Uma Proposta expira após um número de dias corridos sem decisão do cliente, configurável por parâmetro comercial (valor de referência: 30 dias — a confirmar com o time comercial, nunca hardcoded em código).
- Só pode haver 1 Cenário `aprovado` por Necessidade Assistencial (herdada da Etapa 1 — E2.2/RN-08 do levantamento AS IS).
- Gate 1 exige ao menos um meio de contato válido (telefone ou e-mail) antes de gerar Proposta.
- Gate 2 exige tipo de atendimento e valor mensal preenchidos antes de converter em Contrato.
- Gate 3 exige documento fiscal válido da Pessoa que assumirá o papel de Cliente antes da Ativação — a validação ocorre aqui, como pré-condição; a materialização formal do papel Cliente em si acontece no BPS-002.
- Um Ajuste Comercial (desconto/reajuste, ADR-TOBE-003 não aplica aqui — é decisão da Etapa 2) acima de um percentual configurável exige aprovação de uma alçada superior antes de `EspelharCenarioVencedor` rodar — regra de negócio a formalizar com o time comercial, não uma restrição arquitetural.

---

## 10. Timeouts

| Timeout | Evento temporal | Reação |
|---|---|---|
| Proposta sem decisão do cliente pelo prazo definido em §9 | `PROPOSTA_VALIDADE_EXPIROU` | Policy "Expirar Proposta" (§3) — Proposta vai para `expirada`. |
| Contrato `assinado` sem Ativação por tempo prolongado | `CONTRATO_ATIVACAO_PENDENTE_HA_MUITO_TEMPO` *(Temporal, Gatilho — adendo)* | Não expira automaticamente — apenas sinaliza para acompanhamento comercial, sem transição de estado. |

---

## 11. Observabilidade

Segue a hierarquia oficial (`BPS-TEMPLATE.md`): `tenant_id → jornada_id → workflow_id → correlation_id → task_id`. Um `jornada_id` é atribuído em `LEAD_CRIADO` e propagado até `CONTRATO_ATIVADO` ou um encerramento (`perdido`/`cancelado`/Proposta `expirada`); cada Workflow do §4 recebe seu próprio `workflow_id`, e cada tentativa de execução desse Workflow (incluindo retries) recebe um novo `correlation_id`, permitindo distinguir uma nova tentativa de uma execução original sem perder o vínculo com a mesma orquestração. `case_id` fica reservado — não utilizado neste processo, já que a jornada comercial de um Lead não se agrupa, por ora, com nenhuma jornada de outro domínio.

---

## 12. KPIs do Processo

- Tempo médio Lead → Proposta.
- Tempo médio Proposta → Contrato assinado.
- Taxa de conversão Lead → Contrato Ativado.
- Percentual de Propostas expiradas.
- Percentual de Propostas aprovadas.
- Contratos ativados por período.
- Abandono por etapa do funil (`novo`, `qualificado`, `em_necessidade_assistencial`, `em_proposta`).
- Número médio de Cenários por Proposta.

---

## 13. Checklist Arquitetural

- ☑ Não criou entidade nova — todas as entidades já existiam desde a Etapa 1/2.
- ☑ Não alterou arquitetura — máquinas de estado usadas como provisórias, sem redefinir o Architecture Baseline.
- ☑ Todas as transições possuem Evento — nenhuma escrita direta de status descrita neste BPS.
- ☑ Todas as Policies reagem a Fatos — nenhuma inscrita em Comando (§3 só lista Fatos e um Gatilho).
- ☑ Workflow declarativo — nenhuma Task descreve lógica condicional de negócio no próprio nome/definição.
- ☑ Tasks idempotentes — todas com `idempotency_key` declarada (§5).
- ☑ AI preservadas — AI-01, AI-05, AI-10, AI-12 verificadas explicitamente em §0; nenhuma das doze violada.
- ☑ Contratos arquiteturais (AT-001 a AT-045) respeitados — nenhuma Task/Policy/Workflow deste BPS os viola.

**Regra de escopo:** este documento descreve um único processo coeso (Lead → Contrato Ativado) — não foi necessário dividir.
