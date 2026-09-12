# BPS-005 — Cobertura / Substituição

| | |
|---|---|
| **Tipo** | Business Process Specification (padrão v1.2 — ver `BPS-TEMPLATE.md`) |
| **Camada** | Business Process Layer (BPL) |
| **Usa a arquitetura de** | ADR-TOBE-003 / 003.5 / 004 / 004.5 / 004.9 (Architecture Baseline v1.0) |
| **Data** | 17/07/2026 |

> **BPS-005 não planeja nem executa atendimentos. Ele gerencia desvios entre o planejamento materializado (BPS-003) e a execução operacional (BPS-004).** Não introduz um terceiro estágio no ciclo de vida da Ocorrência — trabalha inteiramente com o que as duas máquinas já formais (Necessidade Operacional, Alocação Operacional) e os Fatos que BPS-003/BPS-004 já publicam oferecem.
>
> **Mudança de natureza, registrada aqui deliberadamente:** os BPS até agora seguiram a progressão `Planejamento (BPS-001/002/003) → Execução (BPS-004)`. O BPS-005 é o primeiro documento inteiramente dedicado a `Exceção` — não descreve o caminho feliz, descreve recuperação operacional. Isso muda o que "correto" significa aqui: não é entregar o resultado mais rápido, é entregar o resultado certo sem presumir demais sobre uma situação ambígua (ver Princípio da Intervenção Operacional, ADR-TOBE-004.9 §4, formalizado a partir deste próprio documento).

---

## 0. Escopo e Invariantes

**Início e fim do processo:** três pontos de entrada distintos (ver §2), todos convergindo para o mesmo ciclo de vida de Necessidade Operacional (ADR-TOBE-004 §4) e/ou Alocação Operacional (ADR-TOBE-004 §3). Termina quando a Necessidade Operacional aberta alcança um estado terminal (`preenchida`, `expirada` ou `cancelada`) — ou, no caso mais simples de uma recusa de candidatura já coberta por uma Necessidade em aberto, quando essa mesma Necessidade eventualmente se resolve pelo ciclo já em curso.

**Pode alterar:** Necessidade Operacional (ciclo completo — é o dono formal deste processo, módulo Cobertura), Alocação Operacional (criação de novas propostas, confirmações, substituições — em nome de uma cobertura), Ocorrência (**apenas** a re-vinculação de `alocacao_ativa_id` quando uma substituição troca o profissional de uma Ocorrência já `confirmada` — nunca uma transição de `status`; formalizado como adendo no ADR-TOBE-004 §2.2, originado exatamente por este BPS).

**Não pode alterar:** Bloco Operacional, Regra de Geração, Vínculo entre Blocos, Situação Operacional, Serviço, Lançamento Financeiro. Este processo também **não** faz a Ocorrência regredir de estado em nenhuma circunstância — mesmo quando o profissional originalmente confirmado falha em comparecer, a Ocorrência correspondente já é `nao_realizada` (terminal) antes deste BPS entrar em ação; nada aqui a reabre.

**Não inclui (fronteiras explícitas com outros BPS):**
- Geração e regeneração de Ocorrências — BPS-003.
- Execução em si (check-in, check-out, conclusão de Ocorrência) — BPS-004. Este BPS consome os Fatos que o BPS-004 publica (`OCORRENCIA_NAO_REALIZADA`, `ALOCACAO_RECUSA_APLICADA`), nunca os produz.
- Faturamento — BPS-006.
- Registros assistenciais (evoluções, anexos) — fora de escopo do BPL nesta fase (`Salutis-CareOS_Backlog-Arquitetural.md`, item 1).

**Invariantes especialmente relevantes:**
- **AI-01** (SSOT) — reforçado aqui como em nenhum outro BPS: a Necessidade Operacional nunca é a fonte da verdade sobre "existe vaga"; mesmo quando este processo a abre por uma ausência comunicada, quem confirma que a vaga está de fato preenchida continua sendo a combinação Ocorrência + Alocação (ADR-TOBE-003 §4.9).
- **AI-02** (Monotonicidade) — uma Necessidade Operacional `preenchida` nunca reabre; se a Alocação resultante depois falhar de novo, **nasce uma nova** Necessidade Operacional (ADR-TOBE-004 §4.2, já formal). A Ocorrência já `nao_realizada` também nunca é tocada por este processo.
- **AI-05** + **Padrão de Referência (ADR-TOBE-004.5 §5.1, agora generalizado)** — todo ponto de entrada deste processo que se origina de um Comando (`COBERTURA_SOLICITADA`) é consumido uma única vez pelo dono correspondente, que publica o Fato correspondente antes de qualquer Policy agir.
- **AI-08** (Policies independentes) — este processo tem, por natureza, múltiplos pontos de entrada Fato-driven (§2) que nunca se conhecem entre si; cada um abre seu próprio caminho para o mesmo ciclo de vida de Necessidade Operacional.
- **AI-11** (Propriedade única da máquina) — Necessidade Operacional pertence a Cobertura; Alocação Operacional pertence a Escalas; Ocorrência pertence ao Motor Operacional. Este BPS nunca escreve diretamente em nenhuma delas fora do seu dono formal — inclusive a re-vinculação de `alocacao_ativa_id` é aplicada pelo Motor Operacional, acionado por Fato, nunca por este processo diretamente.

---

## 1. Objetivo

Resolver, de forma orquestrada e sem introduzir um novo conceito de "vaga", qualquer divergência entre o que o BPS-003 planejou e o que o BPS-004 conseguiu efetivamente executar: uma vaga que nunca foi preenchida na geração inicial, uma candidatura recusada antes da confirmação, ou um profissional já confirmado que não poderá mais comparecer.

---

## 2. Evento Inicial

Três pontos de entrada, cada um alimentando o mesmo ciclo de vida de Necessidade Operacional:

| Evento | Categoria/Natureza | Origem | Cenário |
|---|---|---|---|
| `NECESSIDADE_OPERACIONAL_ABERTA` | Domínio, Fato *(catálogo ADR-TOBE-003.5)* | Reconciliador do BPS-003 | Gap detectado na geração inicial (Ocorrência nunca teve Alocação proposta) |
| `COBERTURA_SOLICITADA` *(novo — ver §7)* | Usuário, Comando | Coordenador (hoje) / futura integração ISA | Um profissional já confirmado avisa que não poderá comparecer — substituição precisa ser buscada |
| `ALOCACAO_RECUSA_APLICADA` | Domínio, Fato *(catálogo, adendo do BPS-004)* | BPS-004 | Uma candidatura proposta (ainda não confirmada) foi recusada |

Um quarto Fato do BPS-004, `OCORRENCIA_NAO_REALIZADA`, também é consumido por este processo, mas não abre uma Necessidade Operacional automaticamente — ver §3, Policy "Alertar Ausência Não Comunicada".

---

## 3. Policies Envolvidas

| Policy | Reage a (Fato) | Condição | Inicia |
|---|---|---|---|
| Iniciar Divulgação de Cobertura | `NECESSIDADE_OPERACIONAL_ABERTA` | sempre | Workflow: Divulgar e Negociar Cobertura |
| Reabrir ou Abrir Cobertura ao Recusar Candidatura | `ALOCACAO_RECUSA_APLICADA` | sempre | Workflow: Verificar Necessidade Associada |
| Alertar Ausência Não Comunicada | `OCORRENCIA_NAO_REALIZADA` | sempre | Workflow: Notificar Coordenação sobre Não Realização *(não abre Necessidade Operacional — ver nota)* |
| Reconciliar Cobertura ao Confirmar Alocação | `ALOCACAO_CONFIRMADA` | existe Necessidade Operacional em aberto cobrindo a Ocorrência | Workflow: Reconciliar Cobertura |
| Escalar Cobertura Expirada | `NECESSIDADE_OPERACIONAL_EXPIROU` | sempre | Workflow: Notificar Coordenação sobre Cobertura Expirada |

**Nota de design — por que `OCORRENCIA_NAO_REALIZADA` não abre Necessidade Operacional automaticamente:** a Ocorrência que não foi realizada já é terminal — nada a fazer por ela (AI-02). O que pode precisar de ação é o *futuro* (outras Ocorrências do mesmo Bloco, se o mesmo padrão se repetir), mas decidir isso exige julgamento humano — presumir que uma ausência é um padrão, e não um evento isolado, é exatamente o tipo de decisão que uma Policy não pode tomar sozinha. Esta é a aplicação concreta do **Princípio da Intervenção Operacional** (ADR-TOBE-004.9 §4, formalizado a partir desta decisão): quando um evento admite múltiplas interpretações de negócio, o sistema sinaliza e aguarda decisão humana, nunca presume. Por isso este caminho apenas notifica; se um coordenador julgar necessário agir sobre Ocorrências futuras, ele mesmo dispara `COBERTURA_SOLICITADA` para elas.

**Nota de design — condição da Policy "Reconciliar Cobertura":** esta é a única Policy deste BPS com uma condição além de "sempre" — verificar se existe Necessidade Operacional em aberto para a Ocorrência é uma consulta de roteamento (existe ou não existe), não uma regra de negócio (AT-021 permanece respeitado: é um guard elementar, não uma composição de condições de domínio).

---

## 4. Workflow (fluxo declarativo)

Necessidade Operacional, Alocação Operacional e Ocorrência já usam as máquinas formais do ADR-TOBE-004 §2, §3 e §4 — nenhuma parte deste processo é provisória.

**Aplicação direta (Comando → dono, sem Policy):**

| Comando | Dono | Efeito |
|---|---|---|
| `COBERTURA_SOLICITADA` | Cobertura | Necessidade Operacional `[*] → aberta` (novo guard alternativo — ver §7), publica Fato `NECESSIDADE_OPERACIONAL_ABERTA`, com `origem_necessidade = substituicao_por_ausencia` |

**Workflows orquestrados:**

| Workflow | Sequência de Tasks |
|---|---|
| Divulgar e Negociar Cobertura | `PublicarNecessidade` (`NECESSIDADE_OPERACIONAL_PUBLICADA_MANUALMENTE`, `aberta → em_divulgacao`) → *(aguarda)* `RegistrarCandidatura` (`CANDIDATURA_RECEBIDA_VIA_ISA`, `em_divulgacao → em_negociacao`) → `ProporAlocacaoParaCandidato` (`ALOCACAO_PROPOSTA`) |
| Verificar Necessidade Associada | `VerificarNecessidadeAtivaParaOcorrencia` → **se existe** Necessidade `aberta`/`em_divulgacao`/`em_negociacao` cobrindo a Ocorrência: nenhuma ação adicional (a candidatura recusada era uma entre várias possíveis; o ciclo de divulgação já em curso continua) → **se não existe**: `AbrirNecessidadeOperacional` (`[*] → aberta`, `origem_necessidade = recusa_de_candidatura`) |
| Notificar Coordenação sobre Não Realização | `NotificarNaoRealizacao` (Integration Adapter — alerta, sem efeito de escrita) |
| Reconciliar Cobertura | `ReconciliarNecessidade` (`NECESSIDADE_OPERACIONAL_RECONCILIADA`, `* → preenchida`) → `AtualizarVinculoDaOcorrencia` (**só quando a origem era substituição de um profissional já confirmado**: chama Motor Operacional para reaplicar `ALOCACAO_SUBSTITUIDA` sobre a Ocorrência, re-vinculando `alocacao_ativa_id` — ADR-TOBE-004 §2.2, adendo) → publica `COBERTURA_CONFIRMADA` (só quando `origem_necessidade ∈ {substituicao_por_ausencia, recusa_de_candidatura}` — ver §7) |
| Notificar Coordenação sobre Cobertura Expirada | `NotificarExpiracao` (Integration Adapter — alerta, sem efeito de escrita) |

---

## 5. Tasks

| Task | Idempotency key | Chama |
|---|---|---|
| `PublicarNecessidade` | `necessidade_operacional_id` | Domain Service (Necessidade Operacional — Cobertura) |
| `RegistrarCandidatura` | `necessidade_operacional_id + profissional_id` | Domain Service (Necessidade Operacional — Cobertura) |
| `ProporAlocacaoParaCandidato` | `necessidade_operacional_id + profissional_id` | Domain Service (Alocação Operacional — Escalas) |
| `VerificarNecessidadeAtivaParaOcorrencia` | `ocorrencia_id + evento_causador_id` | Domain Service (cálculo puro, sem escrita) |
| `AbrirNecessidadeOperacional` | `ocorrencia_id + evento_causador_id` | Domain Service (Necessidade Operacional — Cobertura) |
| `NotificarNaoRealizacao` | `ocorrencia_id` | Integration Adapter |
| `ReconciliarNecessidade` | `necessidade_operacional_id` | Domain Service (Necessidade Operacional — Cobertura) |
| `AtualizarVinculoDaOcorrencia` | `ocorrencia_id + alocacao_nova_id` | Domain Service (Ocorrência — Motor Operacional) |
| `NotificarExpiracao` | `necessidade_operacional_id` | Integration Adapter |

---

## 6. Estados Afetados

| Entidade | Estado inicial | Estado final (caminho feliz) |
|---|---|---|
| Necessidade Operacional | `[*]` | `aberta → em_divulgacao → em_negociacao → preenchida` |
| Alocação Operacional | `[*]` | `proposta → confirmada` (nova Alocação, para o candidato resultante) |
| Ocorrência (só quando origem = substituição) | `confirmada` | `confirmada` — inalterado, apenas `alocacao_ativa_id` re-vinculado (adendo ADR-TOBE-004 §2.2) |

**Caminhos alternativos:**

| Entidade | De | Para | Evento |
|---|---|---|---|
| Necessidade Operacional | `aberta`/`em_divulgacao`/`em_negociacao` | `expirada` | `NECESSIDADE_OPERACIONAL_EXPIROU` |
| Necessidade Operacional | `aberta`/`em_divulgacao`/`em_negociacao` | `cancelada` | `NECESSIDADE_OPERACIONAL_CANCELADA_MANUALMENTE` |
| Alocação Operacional (candidato não escolhido) | `proposta` | `recusada` | `ALOCACAO_RECUSADA` → `ALOCACAO_RECUSA_APLICADA` |

---

## 7. Eventos Publicados

| Evento | Categoria | Natureza | Consistência |
|---|---|---|---|
| `COBERTURA_SOLICITADA` *(novo)* | Usuário | Comando | Síncrona |
| `NECESSIDADE_OPERACIONAL_ABERTA` *(catálogo, reaproveitado — guard novo, não evento novo)* | Domínio | Fato | Síncrona (quando via `COBERTURA_SOLICITADA`) / Assíncrona (quando via reconciliador do BPS-003) |
| `COBERTURA_CONFIRMADA` *(novo)* | Domínio | Fato | Eventual |

> **Nota sobre `COBERTURA_SOLICITADA`:** novo Comando — mas não introduz entidade, estado ou transição nova. É um segundo guard para a mesma transição `[*] → aberta` de Necessidade Operacional, que já tinha um guard (o do reconciliador). Formaliza explicitamente a origem "substituição por ausência comunicada", registrada no campo aditivo `origem_necessidade` (catálogo: `gap_geracao_inicial`, `substituicao_por_ausencia`, `recusa_de_candidatura`) — não uma nova entidade, apenas um campo de rastreabilidade na já existente Necessidade Operacional, no mesmo espírito do já existente `origem_alocacao` em Alocação Operacional (ADR-TOBE-003 §4.8).

> **Nota sobre `COBERTURA_CONFIRMADA`:** publicado apenas quando a Necessidade Operacional resolvida teve origem em substituição ou recusa (não na geração inicial) — é o marco de fronteira que fecha, de forma nomeada, uma jornada de cobertura reativa. Não substitui `NECESSIDADE_OPERACIONAL_RECONCILIADA` (que continua sendo o Fato formal da transição de estado); é um Fato adicional, publicado no mesmo instante, para dar a esse tipo específico de resolução um nome citável em KPIs e dashboards.

> **Decisão — por que não existe `COBERTURA_EXPIRADA`:** avaliei introduzi-lo, mas decidi não fazer isso. `NECESSIDADE_OPERACIONAL_EXPIROU` (já formal desde o ADR-TOBE-003.5) cobre exatamente o mesmo conceito — uma Necessidade Operacional que não foi preenchida a tempo, independentemente da origem. Nomear um segundo evento para o mesmo fato reproduziria precisamente o padrão de vocabulário paralelo que a AFD-COM-001 documentou como problema no AS IS (`propostas.status` × `propostas.status_comercial`) — e que este projeto vem evitando desde a Etapa 1.

---

## 8. Compensações

| Falha em | Compensação |
|---|---|
| `ProporAlocacaoParaCandidato` falha após `RegistrarCandidatura` já ter concluído | a candidatura permanece registrada; a Necessidade permanece `em_negociacao`; nova tentativa de proposta é segura (idempotência por `necessidade_operacional_id + profissional_id`). |
| `AtualizarVinculoDaOcorrencia` falha após `ReconciliarNecessidade` já ter fechado a Necessidade como `preenchida` | a Necessidade permanece `preenchida` (AI-02 — não regride); a Ocorrência mantém o `alocacao_ativa_id` anterior temporariamente, sinalizada para retomada — a nova Alocação já está `confirmada` (fonte de verdade correta), então nenhum dado é perdido, apenas a referência de conveniência na Ocorrência fica desatualizada até a retomada. |
| `AbrirNecessidadeOperacional` falha após `VerificarNecessidadeAtivaParaOcorrencia` já ter concluído (recusa sem Necessidade associada) | a Ocorrência permanece sem Alocação confirmada; o próximo ciclo do Reconciliador do BPS-003 a detecta novamente (mesma rede de segurança já documentada em BPS-003 §8). |

---

## 9. Regras de Negócio

- `COBERTURA_SOLICITADA` só é aceito para uma Ocorrência com Alocação `confirmada` — solicitar cobertura para uma Ocorrência ainda `prevista` não faz sentido (ela já está no fluxo normal de preenchimento inicial, BPS-003).
- Uma candidatura recusada não impede novas candidaturas para a mesma Necessidade Operacional — a Necessidade só fecha quando a Ocorrência tem Alocação `confirmada` (reconciliação), nunca por esgotamento de tentativas.
- Prazo de vigência de resolução de uma Necessidade Operacional (antes de `NECESSIDADE_OPERACIONAL_EXPIROU`): valor de referência a definir, possivelmente diferente para o caso `substituicao_por_ausencia` (mais urgente, janela menor) versus `gap_geracao_inicial` (menos urgente, janela maior, conforme prazo de antecedência do BPS-003) — **a confirmar** com o time operacional.

---

## 10. Timeouts

| Timeout | Evento temporal | Reação |
|---|---|---|
| Necessidade Operacional sem preenchimento dentro da vigência | `NECESSIDADE_OPERACIONAL_EXPIROU` *(catálogo, já formal)* | Policy "Escalar Cobertura Expirada" (§3) — notifica coordenação; não cancela nem reabre nada automaticamente. |

---

## 11. Observabilidade

Segue a hierarquia oficial (`BPS-TEMPLATE.md` v1.2): `tenant_id → case_id [reservado] → jornada_id → workflow_id → correlation_id → task_id`.

Cada abertura de Necessidade Operacional é uma jornada de negócio própria, com `jornada_id` dedicado. O `jornada_origem_id` varia conforme a origem (`origem_necessidade`, §7) — demonstração concreta do DAG já formalizado no `BPS-TEMPLATE.md`, com **duas origens possíveis convergindo para o mesmo tipo de jornada filha**:

```text
BPS-003 (execução de rotina, sem jornada_id)
 │
 ▼ NECESSIDADE_OPERACIONAL_ABERTA (origem = gap_geracao_inicial)
BPS-005 — jornada de cobertura (sem jornada_origem_id, pois a origem foi rotina)

BPS-004 — jornada de execução (jornada_id próprio)
 │
 ▼ ALOCACAO_RECUSA_APLICADA (origem = recusa_de_candidatura)
BPS-005 — jornada de cobertura, com jornada_origem_id → jornada_id do BPS-004
```

Quando `COBERTURA_SOLICITADA` é o gatilho, a decisão de atribuir `jornada_origem_id` depende de quem/o quê publicou o Comando: se um coordenador o fez a partir de uma tela sem contexto de jornada anterior, não há origem a registrar; se uma futura integração (ISA) o fizer como consequência de uma mensagem dentro de uma conversa já rastreada, essa conversa se torna a origem — este segundo caso é apenas reservado, não implementado agora (mesmo status do app do profissional, sem publisher real hoje).

---

## 12. KPIs do Processo

- Tempo médio de resolução de uma Necessidade Operacional, segmentado por `origem_necessidade` (gap inicial vs. substituição por ausência vs. recusa de candidatura) — a hipótese é que os três têm perfis de urgência muito diferentes, e misturá-los em uma média única esconderia isso.
- Percentual de Necessidades Operacionais resolvidas antes da expiração, por origem.
- Percentual de candidaturas recusadas sobre o total de propostas (`ALOCACAO_RECUSA_APLICADA` / `ALOCACAO_PROPOSTA`).
- Número de Ocorrências `nao_realizada` que geraram `COBERTURA_SOLICITADA` manual para Ocorrências futuras do mesmo Bloco (indicador indireto de padrão de ausência, mesmo sem o sistema presumir isso automaticamente).
- Tempo médio entre `COBERTURA_SOLICITADA` e a primeira candidatura registrada.

---

## 13. Checklist Arquitetural

- ☑ Não criou entidade nova — Necessidade Operacional e Alocação Operacional já existiam; `origem_necessidade` é campo aditivo na entidade já existente, mesmo padrão de `origem_alocacao` (ADR-TOBE-003 §4.8).
- ☑ Não alterou arquitetura — nenhuma máquina, transição de status ou invariante foi modificada; a única adição à matriz de Ocorrência (ADR-TOBE-004 §2.2) é um self-loop que não muda `status`, formalizando um mecanismo já aprovado (substituição de Alocação); `COBERTURA_SOLICITADA` e `COBERTURA_CONFIRMADA` são eventos novos, sem entidade/estado/transição nova.
- ☑ Todas as transições possuem Evento — inclusive a Necessidade Operacional aberta por `COBERTURA_SOLICITADA` reaproveita a transição `[*] → aberta` já existente, com guard adicional.
- ☑ Todas as Policies reagem a Fatos — nenhuma inscrita em Comando (§3); `COBERTURA_SOLICITADA` é aplicado diretamente pelo dono, sem Policy (Padrão de Referência, ADR-TOBE-004.5 §5.1).
- ☑ Workflow declarativo — nenhuma Task decide se uma ausência é padrão ou evento isolado; essa decisão foi deliberadamente deixada para um coordenador (§3, nota de design).
- ☑ Tasks idempotentes — todas com `idempotency_key` declarada (§5).
- ☑ AI preservadas — AI-01, AI-02, AI-05, AI-08, AI-11 verificadas explicitamente em §0; nenhuma das doze violada.
- ☑ Fitness Tests continuam válidos — em particular AT-002 (Necessidade Operacional nunca guarda contagem própria) e AT-028/AT-029 (isolamento de Policy) são diretamente exercitados; nenhuma Task/Policy/Workflow deste BPS viola AT-001 a AT-045.

**Regra de escopo:** este documento descreve um único processo coeso — a resolução de desvios de cobertura, independentemente de sua origem. Os três pontos de entrada (§2) foram avaliados contra a regra "um BPS, um processo": todos convergem para o mesmo ciclo de vida de Necessidade Operacional, com o mesmo conjunto de invariantes — são facetas do mesmo processo, não processos independentes agrupados por conveniência.
