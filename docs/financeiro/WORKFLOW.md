# Workflows Financeiros - Salutis Care OS

> **Documento mestre.**

## Sumario

1. [BPS-006 - Faturamento](#1-bps-006--faturamento)
2. [BPS-007 - Pagamento](#2-bps-007--pagamento)

---

## 1. BPS-006 - Faturamento

| | |
|---|---|
| **Tipo** | Business Process Specification (padrão v1.2 — ver `BPS-TEMPLATE.md`) |
| **Camada** | Business Process Layer (BPL) |
| **Usa a arquitetura de** | ADR-TOBE-003 / 003.5 / 004 / 004.5 / 004.9 (Architecture Baseline v1.0) |
| **Data** | 17/07/2026 |

> **O BPS-006 não produz fatos operacionais. Ele consome fatos operacionais publicados pelos processos anteriores (BPS-003 e BPS-004) para materializar o ciclo de faturamento.** Esta é a primeira mudança de domínio da coleção — de Comercial/Operacional/Assistencial para Financeiro — e reforça, logo na abertura, o princípio já congelado desde a Etapa 3: a Operação gera fatos, o Financeiro consome fatos, nunca o contrário (Princípio da Direção Única, ADR-TOBE-003 §2.2; AI-04).

---

### 0. Escopo e Invariantes

**Início e fim do processo:** dois pontos de entrada (ver §2) — fechamento de competência (periódico) ou solicitação extraordinária (pontual). Termina em `LANCAMENTO_FINANCEIRO_FATURADO` (fatura emitida). **Não inclui** a resposta do convênio/cliente à fatura (`aprovado`/`glosado`) nem o recebimento — isso é BPS-007 (Pagamento).

**Pode alterar:** Lançamento Financeiro (`[*] → pendente → faturado`).

**Não pode alterar:** Ocorrência, Alocação Operacional, Necessidade Operacional, Situação Operacional, Bloco Operacional, Contrato, Cliente, Paciente, Cobertura Contratual, Responsabilidade Financeira. Este processo **lê** Ocorrência (para saber o que está `concluida`) e Responsabilidade Financeira (para saber quem paga e como ratear) — nunca escreve em nenhuma das duas.

**Regra central deste BPS:** nenhuma Task aqui escreve, mesmo indiretamente, em qualquer entidade do núcleo Operacional. Uma glosa futura (BPS-007) não reabre nem altera a Ocorrência que a originou — a prova está inteiramente contida no Lançamento Financeiro (ADR-TOBE-004 §7.3, já formal).

**Não inclui (fronteiras explícitas com outros BPS):**
- Geração/execução da Ocorrência — BPS-003/BPS-004. Este BPS só lê o resultado (`concluida`).
- Resposta à fatura (`aprovado`/`glosado`) e recebimento/repasse — BPS-007 (Pagamento). Este BPS publica o Fato que o inicia (`LANCAMENTO_FINANCEIRO_EMITIDO`), mas não o resolve.

**Invariantes especialmente relevantes:**
- **AI-04** (Operação precede Financeiro / Direção Única) — é a própria razão de existir deste BPS; nenhuma Task consulta ou altera Ocorrência/Alocação além de leitura para consolidação.
- **AI-01** (SSOT) — Lançamento Financeiro é o único lugar onde um valor de cobrança final é persistido (ADR-TOBE-003 §4.10, AT-004); nenhuma Ocorrência ou Alocação guarda valor monetário próprio.
- **AI-06** (Workflow não contém regra de negócio) — o cálculo do valor a cobrar nunca vive em uma Task; é sempre o Domain Service (Financeiro/Pricing) quem calcula — mesma "Regra de Ouro" já usada no núcleo Comercial (ADR-TOBE-003 §4.10).
- **AI-11** (Propriedade única da máquina) — Lançamento Financeiro pertence exclusivamente ao módulo Financeiro (ADR-TOBE-003.5 §5.5).
- **Padrão de Referência** (ADR-TOBE-004.5 §5.1) — aplicado aqui: `FATURAMENTO_EXTRAORDINARIO_SOLICITADO` (Comando) é consumido uma única vez por Financeiro, que publica o Fato correspondente antes de qualquer Policy agir.

---

### 1. Objetivo

Consolidar Ocorrências `concluida` ainda não faturadas em Lançamentos Financeiros e emitir a fatura correspondente — sem jamais recalcular, reescrever ou questionar o que a Operação já registrou como fato consumado.

Diferente dos processos anteriores, o gatilho principal deste BPS não é predominantemente um Evento de Domínio — é, na prática, um **Evento Temporal** (fechamento de competência). Isso é tratado explicitamente desde o §2, para manter consistência com a classificação de eventos já formalizada no ADR-TOBE-003.5 (§2, quatro categorias).

---

### 2. Evento Inicial

| Evento | Categoria/Natureza | Cenário |
|---|---|---|
| `COMPETENCIA_DE_FATURAMENTO_FECHOU` *(novo — ver §7)* | Temporal, Gatilho | **Faturamento periódico** — job detecta o fechamento de um período de competência (ex.: mensal, por Contrato/Cliente) |
| `FATURAMENTO_EXTRAORDINARIO_SOLICITADO` *(novo — ver §7)* | Usuário, Comando | **Faturamento extraordinário** — solicitação explícita fora do ciclo normal (ex.: convênio exige submissão imediata de um atendimento específico) |

Ambos convergem para o mesmo Workflow (§4) — a diferença está apenas no escopo de Ocorrências consideradas (toda a competência vs. um conjunto explicitamente solicitado), nunca na lógica de consolidação em si.

> **Nota de refinamento sobre o exemplo do ADR-TOBE-004.5 §6:** aquele ADR usa `OCORRENCIA_CONCLUIDA` disparando diretamente "Workflow: Consolidar Faturamento" como demonstração didática de múltiplas Policies reagindo ao mesmo Fato. Este BPS refina esse exemplo para o comportamento real: `OCORRENCIA_CONCLUIDA` não dispara uma consolidação a cada Ocorrência (um Lançamento tipicamente agrupa muitas Ocorrências de um mesmo período/Responsabilidade Financeira) — ele apenas torna a Ocorrência **elegível** para a próxima consolidação, calculada por consulta (AI-01), nunca por um contador próprio. Não é uma contradição com o ADR — o exemplo permanece didaticamente correto sobre "múltiplas Policies, mesmo Fato"; este BPS é quem decide o gatilho real de consolidação.

---

### 3. Policies Envolvidas

| Policy | Reage a (Fato) | Condição | Inicia |
|---|---|---|---|
| Consolidar por Fechamento de Competência | `COMPETENCIA_DE_FATURAMENTO_FECHOU` | sempre | Workflow: Consolidar Faturamento (escopo = competência inteira) |
| Consolidar por Solicitação Extraordinária | `FATURAMENTO_EXTRAORDINARIO_AUTORIZADO` | sempre | Workflow: Consolidar Faturamento (escopo = Ocorrências explicitamente solicitadas) |
| Notificar Responsável Financeiro | `LANCAMENTO_FINANCEIRO_EMITIDO` | sempre | Workflow: Notificar Responsável |

---

### 4. Workflow (fluxo declarativo)

Lançamento Financeiro já usa a máquina formal e completa do ADR-TOBE-004 §7 — nenhuma parte deste processo é provisória.

**Aplicação direta (Comando → dono, sem Policy):**

| Comando | Dono | Efeito |
|---|---|---|
| `FATURAMENTO_EXTRAORDINARIO_SOLICITADO` | Financeiro | Valida que as Ocorrências indicadas estão `concluida` e ainda não faturadas; publica Fato `FATURAMENTO_EXTRAORDINARIO_AUTORIZADO` (ou rejeita, sem efeito) |
| `LANCAMENTO_FINANCEIRO_FATURADO` | Financeiro | Lançamento `pendente → faturado`, publica Fato `LANCAMENTO_FINANCEIRO_EMITIDO` *(novo — ver §7)* |

**Workflow orquestrado (mesmo nome já usado como exemplo no ADR-TOBE-004.5 §6, agora especificado por completo):**

| Workflow | Sequência de Tasks |
|---|---|
| Consolidar Faturamento | `VerificarConsolidacaoPendente` (consulta Ocorrências `concluida` no escopo, ainda sem Lançamento) → `CriarLancamentoFinanceiro` (agrupa por Responsabilidade Financeira/Centro de Custo — regra do Domain Service, não da Task; publica `LANCAMENTO_FINANCEIRO_GERADO`) → `EmitirFatura` (aplica `LANCAMENTO_FINANCEIRO_FATURADO`) |
| Notificar Responsável | `EnviarNotificacaoFatura` (Integration Adapter) |

---

### 5. Tasks

| Task | Idempotency key | Chama |
|---|---|---|
| `ValidarSolicitacaoExtraordinaria` | `solicitacao_id` (ou conjunto `ocorrencias_ids`) | Validator (Financeiro) |
| `VerificarConsolidacaoPendente` | `escopo_id` (competência + contrato, ou conjunto de `ocorrencias_ids`) | Domain Service (cálculo puro, sem escrita) |
| `CriarLancamentoFinanceiro` | `ocorrencias_ids` (conjunto, ordenado e normalizado) | Domain Service (Lançamento Financeiro — Financeiro; internamente usa o Pricing Engine já estabelecido na Etapa 2, AI-07) |
| `EmitirFatura` | `lancamento_id` | Domain Service (Lançamento Financeiro — Financeiro) |
| `EnviarNotificacaoFatura` | `lancamento_id + canal` | Integration Adapter |

---

### 6. Estados Afetados

| Entidade | Estado inicial | Estado final (caminho feliz) |
|---|---|---|
| Lançamento Financeiro | inexistente | `pendente → faturado` |

---

### 7. Eventos Publicados

| Evento | Categoria | Natureza | Consistência |
|---|---|---|---|
| `COMPETENCIA_DE_FATURAMENTO_FECHOU` *(novo)* | Temporal | Gatilho | Assíncrona — job periódico. |
| `FATURAMENTO_EXTRAORDINARIO_AUTORIZADO` *(novo)* | Domínio | Fato | Síncrona. |
| `LANCAMENTO_FINANCEIRO_GERADO` *(catálogo ADR-TOBE-003.5)* | Domínio | Fato | Eventual. |
| `LANCAMENTO_FINANCEIRO_EMITIDO` *(novo — ver nota)* | Domínio | Fato | Síncrona. |

> **Nota sobre os três eventos novos:** nenhum introduz entidade, estado ou transição nova. `COMPETENCIA_DE_FATURAMENTO_FECHOU` e `FATURAMENTO_EXTRAORDINARIO_AUTORIZADO` nomeiam os dois pontos de entrada já exigidos por este processo (§2). `LANCAMENTO_FINANCEIRO_EMITIDO` preenche, para Lançamento Financeiro, a mesma lacuna que `ALOCACAO_RECUSA_APLICADA` (BPS-004) e `COBERTURA_CONFIRMADA` (BPS-005) já preencheram para suas entidades — a regra geral do ADR-TOBE-004.5 §5 ("todo dono publica um Fato distinto do Comando de entrada, para cada transição") ainda não tinha sido aplicada ao Comando `LANCAMENTO_FINANCEIRO_FATURADO`; este BPS fecha essa lacuna.

> **Marco de fronteira com o BPS-007:** `LANCAMENTO_FINANCEIRO_EMITIDO` é o Fato que, no BPS-007, dispara o acompanhamento da fatura até `aprovado`/`glosado` e o recebimento. Este BPS o publica, mas não o resolve.

---

### 8. Compensações

| Falha em | Compensação |
|---|---|
| `CriarLancamentoFinanceiro` falha após `VerificarConsolidacaoPendente` já ter identificado o escopo | nenhum Lançamento é criado; nenhuma Ocorrência foi tocada (leitura pura); a próxima execução do Workflow reavalia o mesmo escopo com segurança (idempotência por `ocorrencias_ids`). |
| `EmitirFatura` falha após `LANCAMENTO_FINANCEIRO_GERADO` já ter sido publicado | o Lançamento permanece `pendente` (AI-02 — não regride, e também não avança sem o Comando explícito); retomada segura, sem duplicar o Lançamento já criado. |
| `EnviarNotificacaoFatura` falha | não é uma falha do processo financeiro em si — o Lançamento já está `faturado`; a notificação é reenviada, sem efeito sobre o estado do Lançamento (Direção Única — uma falha de notificação nunca reverte um fato já consumado). |

---

### 9. Regras de Negócio

- Definição de competência (mensal, quinzenal, por Contrato): configurável por Cliente/Contrato — **a confirmar** com o time financeiro, nunca hardcoded.
- Regra de agrupamento de Ocorrências em um único Lançamento (por Responsabilidade Financeira e Centro de Custo): vive inteiramente no Domain Service chamado por `CriarLancamentoFinanceiro`, nunca na definição da Task ou do Workflow (AI-06).
- Cálculo do valor cobrado: delegado ao Pricing Engine já estabelecido na Etapa 2 (determinístico, AI-07) — este BPS não define nem repete essa regra, apenas aciona.
- Uma solicitação extraordinária que tente incluir uma Ocorrência já coberta por um Lançamento existente é rejeitada por `ValidarSolicitacaoExtraordinaria` — nunca gera um segundo Lançamento para a mesma Ocorrência (AI-01).

---

### 10. Timeouts

| Timeout | Evento temporal | Reação |
|---|---|---|
| Lançamento `pendente` sem emissão por tempo prolongado | reaproveita o mesmo padrão de alerta-sem-transição já usado em `CONTRATO_ATIVACAO_PENDENTE_HA_MUITO_TEMPO` (BPS-001) e `ADMISSAO_ATRASADA` (BPS-002) — não introduz evento novo aqui | Notifica o time financeiro para acompanhamento manual; não força a emissão automaticamente (decisão de emitir permanece explícita). |

---

### 11. Observabilidade

Segue a hierarquia oficial (`BPS-TEMPLATE.md` v1.2): `tenant_id → case_id [reservado] → jornada_id → workflow_id → correlation_id → task_id`.

**Fechamento de competência:** rotina agendada, sem `jornada_id` próprio — mesmo tratamento já dado ao avanço de horizonte rolante no BPS-003 (§11).

**Solicitação extraordinária:** jornada de negócio própria, com `jornada_id` dedicado — nasce de uma decisão humana explícita (Comando), não de rotina.

**`jornada_origem_id` — limitação conhecida da convenção de observabilidade, não deficiência da arquitetura:** um Lançamento Financeiro tipicamente consolida Ocorrências de **múltiplas** jornadas de atendimento (BPS-004) distintas. Como `jornada_origem_id` é singular por definição (`BPS-TEMPLATE.md` v1.2), ele não consegue representar essa relação N:1 — a consolidação, por desenho, não atribui `jornada_origem_id`. Isso não é um erro nem uma lacuna a corrigir: é o sinal correto de que o domínio Financeiro opera sobre um **conjunto** de fatos operacionais, não sobre uma jornada específica — a própria natureza do processo, não uma falha de modelagem. A rastreabilidade real não se perde: o Lançamento Financeiro já carrega `ocorrencias_ids` (ADR-TOBE-003 §4.10), que permite reconstruir cada jornada de origem individualmente, só não como um único campo de observabilidade.

**Sobre um futuro mecanismo de agrupamento N:N:** este caso é evidência de que ele *poderia* um dia se justificar — mas **não há necessidade arquitetural comprovada neste momento**. A representação atual (`ocorrencias_ids` + reconstrução individual) continua válida e suficiente. Resolver isso agora seria antecipar um problema que ainda não existe — exatamente o tipo de decisão que o Backlog Arquitetural (`Salutis-CareOS_Backlog-Arquitetural.md`) existe para adiar com disciplina, não para essa nota tentar resolver sozinha.

---

### 12. KPIs do Processo

- Tempo médio entre o fechamento de competência e a emissão da fatura.
- Número de Ocorrências `concluida` aguardando a próxima competência (fila de consolidação pendente).
- Percentual de faturamentos extraordinários sobre o total — indicador de quanto o ciclo periódico está sendo insuficiente por si só.
- Valor médio por Lançamento Financeiro, segmentado por Responsabilidade Financeira.
- Tempo médio entre `LANCAMENTO_FINANCEIRO_GERADO` e `LANCAMENTO_FINANCEIRO_EMITIDO` (custo do passo de emissão em si, separado do de consolidação).

---

### 13. Checklist Arquitetural

- ☑ Não criou entidade nova — Lançamento Financeiro já existia (ADR-TOBE-003 §4.10, ADR-TOBE-004 §7).
- ☑ Não alterou arquitetura — nenhuma máquina, transição ou invariante foi modificada; os três eventos novos (§7) preenchem lacunas já previstas pela regra geral do ADR-TOBE-004.5 §5, sem mudança de comportamento.
- ☑ Todas as transições possuem Evento — inclusive a aplicação direta de `LANCAMENTO_FINANCEIRO_FATURADO` publica seu Fato resultante antes de qualquer Policy reagir (Padrão de Referência, ADR-TOBE-004.5 §5.1).
- ☑ Todas as Policies reagem a Fatos ou Gatilhos — nenhuma inscrita em Comando (§3); `FATURAMENTO_EXTRAORDINARIO_SOLICITADO` é aplicado diretamente pelo dono, sem Policy.
- ☑ Workflow declarativo — nenhuma Task calcula valor de cobrança ou decide regra de agrupamento; ambos vivem no Domain Service (§9).
- ☑ Tasks idempotentes — todas com `idempotency_key` declarada (§5).
- ☑ AI preservadas — AI-01, AI-04, AI-06, AI-11 verificadas explicitamente em §0; nenhuma das doze violada.
- ☑ Fitness Tests continuam válidos — em particular AT-004 (Lançamento Financeiro único lugar de valor monetário) e AT-013/AT-014/AT-015 (Financeiro não altera Ocorrência, Direção Única) são diretamente exercitados; nenhuma Task/Policy/Workflow deste BPS viola AT-001 a AT-045.

**Regra de escopo:** este documento descreve um único processo coeso — a consolidação e emissão de faturamento, independentemente do gatilho (periódico ou extraordinário). Não modela a resposta à fatura nem o recebimento — isso é BPS-007.

---

## 2. BPS-007 - Pagamento

| | |
|---|---|
| **Tipo** | Business Process Specification (padrão v1.2 — ver `BPS-TEMPLATE.md`) |
| **Camada** | Business Process Layer (BPL) |
| **Usa a arquitetura de** | ADR-TOBE-003 / 003.5 / 004 / 004.5 / 004.9 (Architecture Baseline v1.0) |
| **Data** | 17/07/2026 |

> **Contrato de escopo, em uma frase:** transformar um Lançamento Financeiro consolidado (BPS-006) em uma liquidação financeira registrada — `aprovado` ou `glosado`. Nada além disso. Este processo segue o **Princípio da Irreversibilidade Financeira** (ADR-TOBE-004.9 §5, formalizado a partir deste próprio BPS): após a liquidação, qualquer correção nasce como um novo evento compensatório — estorno, ajuste, crédito ou débito complementar —, nunca como alteração retroativa do lançamento já liquidado.

---

### 0. Escopo e Invariantes

**Início e fim do processo:** começa em `LANCAMENTO_FINANCEIRO_EMITIDO` (Fato que encerra o BPS-006). Termina quando o Lançamento Financeiro alcança um estado terminal já formal — `aprovado` ou `glosado` (ADR-TOBE-004 §7.2) — ou, no caminho de correção pós-liquidação, quando o Lançamento Financeiro compensatório correspondente alcança seu próprio estado terminal.

**Pode alterar:** Lançamento Financeiro (`faturado → aprovado` / `faturado → glosado`; criação de novos Lançamentos Financeiros compensatórios, nunca edição dos existentes).

**Não pode alterar:** Ocorrência, Alocação Operacional, Contrato, Cliente, Responsabilidade Financeira — mesma disciplina de Direção Única já aplicada no BPS-006.

**Não inclui (fronteiras explícitas, deliberadamente estreitas):**
- **Recebimento bancário / conciliação** — a máquina formal de Lançamento Financeiro (ADR-TOBE-004 §7) não vai além de `aprovado`; a confirmação de que o valor efetivamente entrou na conta não tem entidade no modelo atual. Registrado no backlog arquitetural (`Salutis-CareOS_Backlog-Arquitetural.md`, item 2), não modelado aqui.
- **Repasse ao profissional** — pagamento à cuidadora é um fluxo financeiro conceitualmente distinto da cobrança ao Cliente; não tem agregado modelado. Registrado no backlog (item 3), não modelado aqui.
- **Renegociação, inadimplência prolongada, acordos, cobrança judicial** — processos de negócio distintos, com seu próprio ciclo de vida e responsáveis; não nascem automaticamente de uma glosa, mesmo quando uma glosa é o gatilho real que os motivaria no mundo real. Se o domínio precisar deles, cada um merece seu próprio BPS.

**Invariantes especialmente relevantes:**
- **AI-02** (Monotonicidade) + **AI-03** (Imutabilidade Estrutural) — fundamento direto do Princípio da Irreversibilidade Financeira (ADR-TOBE-004.9 §5): `aprovado`/`glosado` são terminais, sem exceção.
- **AI-04** (Direção Única) — nenhuma Task deste processo escreve em Ocorrência ou Alocação Operacional, mesmo diante de uma glosa (ADR-TOBE-004 §7.3, já formal: "nenhuma transição correspondente na Ocorrência").
- **AI-11** (Propriedade única da máquina) — Lançamento Financeiro pertence exclusivamente a Financeiro.
- **Princípio da Intervenção Operacional** (ADR-TOBE-004.9 §4) — aplicado aqui de forma direta: uma glosa é ambígua (pode ser justificada, contestável, ou fruto de erro de submissão) — este processo notifica, nunca decide sozinho se cabe contestação, reenvio ou estorno.

---

### 1. Objetivo

Registrar o desfecho de cada Lançamento Financeiro faturado — aprovação ou glosa — e, quando uma correção pós-liquidação for necessária, aplicá-la exclusivamente por um novo Lançamento Financeiro compensatório, nunca por edição do original.

---

### 2. Evento Inicial

| Evento | Categoria/Natureza | Cenário |
|---|---|---|
| `LANCAMENTO_FINANCEIRO_EMITIDO` *(catálogo, adendo do BPS-006)* | Domínio, Fato | Ponto de entrada normal — fatura emitida, aguardando desfecho |
| `ESTORNO_LANCAMENTO_SOLICITADO` *(novo — ver §7)* | Usuário, Comando | Correção pós-liquidação — só válido sobre um Lançamento já `aprovado` ou `glosado` |

---

### 3. Policies Envolvidas

| Policy | Reage a (Fato) | Condição | Inicia |
|---|---|---|---|
| Notificar Glosa | `LANCAMENTO_FINANCEIRO_GLOSA_REGISTRADA` | sempre | Workflow: Notificar Coordenação Financeira sobre Glosa |
| Notificar Estorno Registrado | `LANCAMENTO_FINANCEIRO_ESTORNO_REGISTRADO` | sempre | Workflow: Notificar Coordenação Financeira sobre Estorno |

**Nota de design:** não existe uma Policy reagindo a `LANCAMENTO_FINANCEIRO_APROVACAO_REGISTRADA` porque, hoje, nenhum outro módulo/BPS precisa reagir a uma aprovação (Direção Única barra qualquer reação da Operação; nenhum BPS financeiro adicional está modelado ainda). O Fato é publicado mesmo assim (§7), por consistência com a regra geral (ADR-TOBE-004.5 §5) e para não fechar a porta a um consumidor futuro (ex.: Indicadores) sem exigir mudança de arquitetura quando ele existir.

---

### 4. Workflow (fluxo declarativo)

Lançamento Financeiro já usa a máquina formal e completa do ADR-TOBE-004 §7 — nenhuma parte deste processo é provisória.

**Aplicação direta (Comando → dono, sem Policy):**

| Comando | Dono | Efeito |
|---|---|---|
| `LANCAMENTO_FINANCEIRO_APROVADO` | Financeiro | Lançamento `faturado → aprovado`, publica Fato `LANCAMENTO_FINANCEIRO_APROVACAO_REGISTRADA` *(novo — ver §7)* |
| `LANCAMENTO_FINANCEIRO_GLOSADO` | Financeiro | Lançamento `faturado → glosado`, publica Fato `LANCAMENTO_FINANCEIRO_GLOSA_REGISTRADA` *(novo — ver §7)* |
| `ESTORNO_LANCAMENTO_SOLICITADO` | Financeiro | Valida que o Lançamento referenciado está `aprovado`/`glosado` (terminal); cria **novo** Lançamento Financeiro (`tipo = estorno` ou `ajuste`, `lancamento_original_id` apontando para o Lançamento original — campos aditivos, ver §7); publica `LANCAMENTO_FINANCEIRO_GERADO` (reaproveitado) e, ao concluir seu próprio ciclo, `LANCAMENTO_FINANCEIRO_ESTORNO_REGISTRADO` *(novo)* |

Não há Workflow orquestrado neste BPS — todas as transições relevantes são aplicações diretas do dono sobre sua própria máquina; nenhuma delas precisa alcançar outro módulo (ao contrário do BPS-004, onde `CHECK_OUT_REGISTRADO` precisava alcançar Alocação Operacional). As Policies do §3 existem só para notificação, não para orquestrar um efeito de escrita em outra entidade.

---

### 5. Tasks

| Task | Idempotency key | Chama |
|---|---|---|
| `RegistrarAprovacao` | `lancamento_id` | Domain Service (Lançamento Financeiro — Financeiro) |
| `RegistrarGlosa` | `lancamento_id` | Domain Service (Lançamento Financeiro — Financeiro) |
| `ValidarSolicitacaoDeEstorno` | `lancamento_original_id` | Validator (Financeiro) — confirma que o Lançamento é terminal antes de permitir o compensatório |
| `CriarLancamentoCompensatorio` | `lancamento_original_id + tipo` | Domain Service (Lançamento Financeiro — Financeiro) |
| `NotificarGlosa` | `lancamento_id` | Integration Adapter |
| `NotificarEstorno` | `lancamento_compensatorio_id` | Integration Adapter |

---

### 6. Estados Afetados

| Entidade | Estado inicial | Estado final |
|---|---|---|
| Lançamento Financeiro | `faturado` | `aprovado` (caminho feliz) |
| Lançamento Financeiro | `faturado` | `glosado` (caminho alternativo) |
| Lançamento Financeiro compensatório *(novo registro, não o original)* | inexistente | `pendente → faturado → aprovado/glosado` — segue exatamente a mesma máquina do ADR-TOBE-004 §7, sem exceção nem atalho |

---

### 7. Eventos Publicados

| Evento | Categoria | Natureza | Consistência |
|---|---|---|---|
| `LANCAMENTO_FINANCEIRO_APROVACAO_REGISTRADA` *(novo)* | Domínio | Fato | Síncrona |
| `LANCAMENTO_FINANCEIRO_GLOSA_REGISTRADA` *(novo)* | Domínio | Fato | Síncrona |
| `ESTORNO_LANCAMENTO_SOLICITADO` *(novo, já listado em §2)* | Usuário | Comando | Síncrona |
| `LANCAMENTO_FINANCEIRO_ESTORNO_REGISTRADO` *(novo)* | Domínio | Fato | Eventual |

> **Nota sobre os eventos novos:** nenhum introduz entidade, estado ou transição nova. Os dois primeiros preenchem, para Lançamento Financeiro, a mesma lacuna que `LANCAMENTO_FINANCEIRO_EMITIDO` já preencheu no BPS-006 (regra geral do ADR-TOBE-004.5 §5 aplicada aos Comandos `LANCAMENTO_FINANCEIRO_APROVADO`/`GLOSADO`, que ainda não tinham Fato próprio). `ESTORNO_LANCAMENTO_SOLICITADO` e `LANCAMENTO_FINANCEIRO_ESTORNO_REGISTRADO` nomeiam o mecanismo de correção compensatória — que usa a entidade Lançamento Financeiro já existente (um novo registro, com dois campos aditivos: `tipo` e `lancamento_original_id`, mesmo padrão de `origem_alocacao`/`origem_necessidade` já usado em BPS-004/005), não uma entidade nova.

---

### 8. Compensações

Esta seção, neste BPS específico, tem um significado quase literal — o processo inteiro *é* sobre compensação. Ainda assim, mantendo a distinção do template entre "compensação de falha de execução" (esta seção) e "compensação de negócio" (o mecanismo de estorno, já coberto em §4):

| Falha em | Compensação |
|---|---|
| `RegistrarAprovacao`/`RegistrarGlosa` falha no meio da aplicação | o Lançamento permanece `faturado` (nenhuma transição parcial é possível — a máquina de estados já é atômica por desenho); retomada seguindo o Comando original é segura, idempotente por `lancamento_id`. |
| `CriarLancamentoCompensatorio` falha após `ValidarSolicitacaoDeEstorno` já ter aprovado a solicitação | nenhum Lançamento compensatório é criado; o original permanece intocado (correto — nunca há estado intermediário inconsistente); nova tentativa é seguida com segurança, idempotente por `lancamento_original_id + tipo`. |
| `NotificarGlosa`/`NotificarEstorno` falham | não afeta o estado financeiro registrado — apenas a notificação é reenviada. |

---

### 9. Regras de Negócio

- Um Lançamento Financeiro `glosado` não gera automaticamente um estorno, reenvio ou renegociação — cada uma dessas ações é decisão explícita de um coordenador financeiro (Princípio da Intervenção Operacional), fora do escopo automatizado deste BPS.
- Um `ESTORNO_LANCAMENTO_SOLICITADO` só é aceito sobre um Lançamento em estado terminal (`aprovado`/`glosado`) — tentar estornar um Lançamento ainda `pendente`/`faturado` é rejeitado (a correção correta, nesse caso, é a via normal do próprio ciclo, não um estorno).
- O valor e o tipo de um Lançamento compensatório (estorno total, ajuste parcial, débito complementar) são decididos pelo Domain Service a partir dos parâmetros do Comando, nunca calculados dentro de uma Task (AI-06).

---

### 10. Timeouts

| Timeout | Evento temporal | Reação |
|---|---|---|
| Lançamento `faturado` sem resposta (aprovação/glosa) por tempo prolongado | reaproveita o mesmo padrão de alerta-sem-transição já usado nos BPS anteriores (BPS-001/002/006) — não introduz evento novo | Notifica o time financeiro; não força uma transição automaticamente (a resposta do pagador é sempre um Comando explícito). |

---

### 11. Observabilidade

Segue a hierarquia oficial (`BPS-TEMPLATE.md` v1.2): `tenant_id → case_id [reservado] → jornada_id → workflow_id → correlation_id → task_id`.

O caminho feliz (aprovação/glosa de um Lançamento já emitido) é tratado como continuação da mesma jornada de faturamento aberta no BPS-006 quando essa jornada existia (solicitação extraordinária); quando o Lançamento se originou de uma competência fechada (rotina, sem `jornada_id` no BPS-006), este BPS também não atribui `jornada_id` próprio — mesma regra de nulabilidade agora formal no `BPS-TEMPLATE.md` v1.2 (ausência = rotina autônoma).

Um estorno (`ESTORNO_LANCAMENTO_SOLICITADO`), por ser sempre uma decisão humana explícita e pontual, recebe seu próprio `jornada_id`, com `jornada_origem_id` apontando para a jornada do Lançamento original quando ela existir (mesmo caso de ausência por rotina se aplica, herdado).

---

### 12. KPIs do Processo

- Percentual de Lançamentos `faturado` que resultam em `aprovado` vs. `glosado`.
- Tempo médio entre `LANCAMENTO_FINANCEIRO_EMITIDO` e a resposta (aprovação/glosa).
- Número de estornos/ajustes por período, segmentado por `tipo` — indicador direto de qualidade do processo de faturamento (BPS-006): um volume alto de estornos sinala problema a montante, não neste BPS.
- Valor total estornado/ajustado sobre o valor total faturado no mesmo período.

---

### 13. Checklist Arquitetural

- ☑ Não criou entidade nova — Lançamento Financeiro já existia; o mecanismo compensatório reaproveita a mesma entidade com campos aditivos (`tipo`, `lancamento_original_id`), mesmo padrão já usado em BPS-004/005.
- ☑ Não alterou arquitetura — nenhuma máquina, transição ou invariante foi modificada; os quatro eventos novos (§7) preenchem lacunas já previstas pela regra geral do ADR-TOBE-004.5 §5; o Princípio da Irreversibilidade Financeira (ADR-TOBE-004.9 §5) é corolário de AI-02+AI-03, não uma 13ª invariante.
- ☑ Todas as transições possuem Evento — inclusive a criação do Lançamento compensatório reaproveita `LANCAMENTO_FINANCEIRO_GERADO`, já existente.
- ☑ Todas as Policies reagem a Fatos — nenhuma inscrita em Comando (§3); os três Comandos deste BPS são aplicados diretamente pelo dono (§4), sem Policy.
- ☑ Workflow declarativo — nenhuma Task decide se uma glosa deve ser contestada ou aceita; essa decisão é deixada explicitamente para um coordenador (§9, Princípio da Intervenção Operacional).
- ☑ Tasks idempotentes — todas com `idempotency_key` declarada (§5).
- ☑ AI preservadas — AI-02, AI-03, AI-04, AI-11 e os três princípios corolários (Compromisso Operacional, Intervenção Operacional, Irreversibilidade Financeira) verificados explicitamente em §0; nenhuma das doze violada.
- ☑ Fitness Tests continuam válidos — em particular AT-005/AT-006 (monotonicidade) e AT-013 (Financeiro não altera Ocorrência) são diretamente exercitados; nenhuma Task/Policy/Workflow deste BPS viola AT-001 a AT-045.

**Regra de escopo:** este documento descreve um único processo coeso — a liquidação de um Lançamento Financeiro e sua eventual correção compensatória. Não modela recebimento bancário, repasse ao profissional, renegociação, inadimplência ou cobrança judicial — todos registrados como fora de escopo (§0) ou no backlog arquitetural.

