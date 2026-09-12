# ADR-TOBE-004 — Máquinas de Estado do Núcleo Operacional

| | |
|---|---|
| **Status** | Proposto |
| **Fase** | AFD-COM-002 (TO BE) |
| **Etapa** | 4 de 8 |
| **Data** | 17/07/2026 |
| **Depende de** | ADR-TOBE-003 (Núcleo Operacional), ADR-TOBE-003.5 (Catálogo de Eventos) |
| **Bloqueia** | ADR-TOBE-005 (Orquestração e Workflows) |

---

## 1. Método

Nenhum estado foi desenhado antes de se perguntar, para cada entidade: quais eventos do catálogo (ADR-TOBE-003.5) a afetam → quais transições esses eventos tornam válidas → quais transições precisam ficar explicitamente proibidas → sob que condição (guard) → com que efeito colateral (action) → e quem tem autoridade para disparar, respeitando o dono definido em §5.5 do ADR-TOBE-003.5. Os diagramas de estado de cada entidade, que aparecem depois da matriz em cada seção, são a projeção visual dessa matriz — nunca o ponto de partida.

Toda matriz desta ADR segue as mesmas sete colunas:

| Estado Atual | Evento | Guard (pré-condição) | Próximo Estado | Permitido | Action (efeito colateral) | Observações |
|---|---|---|---|---|---|---|

`Permitido = Não` é usado deliberadamente para registrar as transições proibidas mais importantes (não é uma lista exaustiva de todo par estado×evento impossível — seria redundante; são os casos em que a proibição não é óbvia e merece ficar documentada, sobretudo os que a Monotonicidade Operacional (§2.1, ADR-TOBE-003) explicitamente barra).

Durante a modelagem, esta etapa revelou lacunas pontuais no catálogo de eventos — a seção 8 lista os novos eventos identificados, já classificados por Categoria e Natureza, como adendo ao ADR-TOBE-003.5.

---

## 2. Ocorrência

**Dono da máquina:** Motor Operacional (Recurrence Engine + Generation Pipeline).

### 2.1 Diagrama

```mermaid
stateDiagram-v2
 [*] --> prevista: OCORRENCIA_GERADA (sem pendência)
 [*] --> pendente_supervisao: OCORRENCIA_GERADA (vínculo habilita não satisfeito)
 [*] --> pendente_autorizacao: OCORRENCIA_GERADA (regra requer_autorizacao)
 [*] --> pendente_conflito: VINCULO_ENTRE_BLOCOS_VIOLADO

 pendente_supervisao --> confirmada: SUPERVISAO_SATISFEITA + ALOCACAO_CONFIRMADA
 pendente_autorizacao --> confirmada: AUTORIZACAO_EXTERNA_RECEBIDA (autorizado)
 pendente_autorizacao --> cancelada: AUTORIZACAO_EXTERNA_RECEBIDA (negado)
 pendente_conflito --> confirmada: VINCULO_CONFLITO_RESOLVIDO_MANUALMENTE
 pendente_conflito --> cancelada: CANCELAMENTO_SOLICITADO

 prevista --> confirmada: ALOCACAO_CONFIRMADA
 prevista --> cancelada: CANCELAMENTO_SOLICITADO
 prevista --> cancelada: SITUACAO_OPERACIONAL_INICIADA (suspensão, na vigência)
 pendente_supervisao --> cancelada: CANCELAMENTO_SOLICITADO
 pendente_autorizacao --> cancelada: CANCELAMENTO_SOLICITADO

 confirmada --> em_execucao: CHECK_IN_REGISTRADO
 confirmada --> nao_realizada: JANELA_DE_EXECUCAO_EXPIROU_SEM_CHECKIN
 confirmada --> cancelada: CANCELAMENTO_SOLICITADO

 em_execucao --> concluida: CHECK_OUT_REGISTRADO

 concluida --> [*]
 nao_realizada --> [*]
 cancelada --> [*]
```

### 2.2 Matriz formal de transições

| Estado Atual | Evento | Guard | Próximo Estado | Permitido | Action | Observações |
|---|---|---|---|---|---|---|
| [*] | `OCORRENCIA_GERADA` | nenhum vínculo/regra pendente | prevista | Sim | cria registro imutável | caminho padrão |
| [*] | `OCORRENCIA_GERADA` | vínculo `habilita_supervisiona` não satisfeito | pendente_supervisao | Sim | cria registro | aguarda Ocorrência do Bloco supervisor |
| [*] | `OCORRENCIA_GERADA` | regra `requer_autorizacao` ativa | pendente_autorizacao | Sim | cria registro | aguarda `AUTORIZACAO_EXTERNA_RECEBIDA` |
| [*] | `VINCULO_ENTRE_BLOCOS_VIOLADO` | `comportamento_se_violado = gera_pendente_conflito` | pendente_conflito | Sim | cria registro sinalizado | visível ao coordenador para resolução |
| pendente_supervisao | `SUPERVISAO_SATISFEITA` + `ALOCACAO_CONFIRMADA` | Ocorrência do Bloco supervisor está `confirmada` | confirmada | Sim | vincula `alocacao_ativa_id` | — |
| pendente_autorizacao | `AUTORIZACAO_EXTERNA_RECEBIDA` | `autorizado = true` | confirmada | Sim | registra autorização | — |
| pendente_autorizacao | `AUTORIZACAO_EXTERNA_RECEBIDA` | `autorizado = false` | cancelada | Sim | registra motivo | — |
| pendente_conflito | `VINCULO_CONFLITO_RESOLVIDO_MANUALMENTE` | coordenador ajustou vigência/vínculo | confirmada | Sim | registra resolução | — |
| prevista | `ALOCACAO_CONFIRMADA` | — | confirmada | Sim | vincula `alocacao_ativa_id` | — |
| prevista / pendente_supervisao / pendente_autorizacao / pendente_conflito / confirmada | `CANCELAMENTO_SOLICITADO` | Ocorrência ainda não iniciou execução | cancelada | Sim | registra motivo | — |
| prevista / confirmada | `SITUACAO_OPERACIONAL_INICIADA` | `tipo = suspensao` e data da Ocorrência dentro da vigência | cancelada | Sim | registra `origem = situacao_operacional` | Bloco não é tocado — só as Ocorrências afetadas |
| confirmada | `CHECK_IN_REGISTRADO` | Ocorrência ainda não expirou | em_execucao | Sim | registra horário real de início | tolerância de atraso é parametrizável, não bloqueia |
| confirmada | `JANELA_DE_EXECUCAO_EXPIROU_SEM_CHECKIN` | horário previsto + tolerância já passou sem check-in | nao_realizada | Sim | registra ausência | nunca regride para `prevista` |
| em_execucao | `CHECK_OUT_REGISTRADO` | — | concluida | Sim | registra horário real de fim | fecha o ciclo, habilita `LANCAMENTO_FINANCEIRO_GERADO` |
| confirmada | `ALOCACAO_SUBSTITUIDA` *(adendo, formalizado no BPS-005)* | a nova Alocação já está `confirmada` para a mesma Ocorrência (ADR-TOBE-004 §3.2) | confirmada | Sim | re-vincula `alocacao_ativa_id` à nova Alocação | **não é uma nova transição de status** — a Ocorrência permanece `confirmada` (self-loop); formaliza como ela acompanha uma substituição já aprovada na máquina de Alocação Operacional, lacuna que a matriz original não enumerava explicitamente |
| **prevista** | `CHECK_OUT_REGISTRADO` | — | — | **Não** | — | check-in é obrigatório antes — exemplo citado na sua revisão |
| **em_execucao** | `CANCELAMENTO_SOLICITADO` | — | — | **Não** | — | já em execução; correção precisa de fluxo de exceção próprio (fora do escopo desta ADR) |
| **concluida** | qualquer evento | — | — | **Não** | — | terminal — Monotonicidade (§2.1, ADR-TOBE-003) |
| **nao_realizada** | qualquer evento | — | — | **Não** | — | terminal — Monotonicidade |
| **cancelada** | qualquer evento | — | — | **Não** | — | terminal — Monotonicidade |

### 2.3 Invariantes de domínio

- `data`, `hora_inicio`, `hora_fim` e `bloco_operacional_id` nunca mudam após a criação (§4.7, ADR-TOBE-003) — só o `status` transiciona.
- Uma vez em `concluida`, `nao_realizada` ou `cancelada`, nenhum evento altera o registro (Monotonicidade).
- Uma Ocorrência nunca é removida fisicamente — apenas transita para `cancelada`.
- Só existe `em_execucao`/`concluida` se existiu um `CHECK_IN_REGISTRADO` prévio — não há atalho.
- Uma substituição de profissional (`ALOCACAO_SUBSTITUIDA`) nunca faz a Ocorrência regredir de `confirmada` — apenas atualiza a referência `alocacao_ativa_id` (linha adicionada acima).

---

## 3. Alocação Operacional

**Dono da máquina:** Escalas.

### 3.1 Diagrama

```mermaid
stateDiagram-v2
 [*] --> proposta: ALOCACAO_PROPOSTA
 proposta --> aceita: PROFISSIONAL_ACEITOU_VIA_APP
 proposta --> recusada: ALOCACAO_RECUSADA
 proposta --> confirmada: ALOCACAO_CONFIRMADA (confirmação direta)
 aceita --> confirmada: ALOCACAO_CONFIRMADA
 proposta --> substituida: ALOCACAO_SUBSTITUIDA
 confirmada --> substituida: ALOCACAO_SUBSTITUIDA
 confirmada --> concluida: CHECK_OUT_REGISTRADO (na Ocorrência vinculada)
 recusada --> [*]
 concluida --> [*]
 substituida --> [*]
```

### 3.2 Matriz formal de transições

| Estado Atual | Evento | Guard | Próximo Estado | Permitido | Action | Observações |
|---|---|---|---|---|---|---|
| [*] | `ALOCACAO_PROPOSTA` | Ocorrência ainda não `confirmada` por outra Alocação | proposta | Sim | cria registro | — |
| proposta | `PROFISSIONAL_ACEITOU_VIA_APP` | — | aceita | Sim | registra aceite | depende de integração futura (app) |
| proposta | `ALOCACAO_RECUSADA` | — | recusada | Sim | reabre Necessidade Operacional, se existir | terminal para esta Alocação |
| proposta | `ALOCACAO_CONFIRMADA` | confirmação direta do coordenador, sem app | confirmada | Sim | vincula à Ocorrência | caminho de hoje, sem app do profissional |
| aceita | `ALOCACAO_CONFIRMADA` | — | confirmada | Sim | vincula à Ocorrência | — |
| proposta / confirmada | `ALOCACAO_SUBSTITUIDA` | nova Alocação já criada para a mesma Ocorrência | substituida | Sim | preserva vínculo à Alocação nova (`alocacao_nova_id`) | nunca é removida, só marcada terminal |
| confirmada | `CHECK_OUT_REGISTRADO` (na Ocorrência) ***(ver correção abaixo)*** | — | concluida | Sim | — | espelha o fechamento da Ocorrência |
| **recusada / concluida / substituida** | qualquer evento | — | — | **Não** | — | terminais |

> **Correção de wiring (identificada no BPS-004, 17/07/2026):** a linha acima descreve corretamente a transição, mas a coluna "Evento" precisa ser lida com precisão: Alocação Operacional (dona: Escalas) não se inscreve no Comando `CHECK_OUT_REGISTRADO` — esse Comando é consumido uma única vez, pelo Motor Operacional, dono da máquina de Ocorrência. A transição de Alocação para `concluida` reage ao Fato resultante `OCORRENCIA_CONCLUIDA`, publicado pelo Motor Operacional ao aceitar o Comando (ADR-TOBE-004.5, §5 e §5.1 — Padrão de Referência). Nenhuma entidade, estado ou transição muda; é a mesma transição, com a mecânica de disparo agora explícita e consistente com a regra "Policies reagem a Fatos, nunca a Comandos".

### 3.3 Invariantes de domínio

- No máximo uma Alocação em `confirmada` por Ocorrência em um dado instante.
- Alocação substituída nunca é removida — permanece como registro histórico com `status = substituida`.
- `profissional_id` e `ocorrencia_id` são imutáveis após a criação; uma troca de profissional é sempre uma substituição (nova Alocação), nunca uma edição da existente.

---

## 4. Necessidade Operacional

**Dono da máquina:** Cobertura.

### 4.1 Diagrama

```mermaid
stateDiagram-v2
 [*] --> aberta: NECESSIDADE_OPERACIONAL_ABERTA
 aberta --> em_divulgacao: NECESSIDADE_OPERACIONAL_PUBLICADA_MANUALMENTE
 em_divulgacao --> em_negociacao: CANDIDATURA_RECEBIDA_VIA_ISA
 aberta --> preenchida: NECESSIDADE_OPERACIONAL_RECONCILIADA
 em_divulgacao --> preenchida: NECESSIDADE_OPERACIONAL_RECONCILIADA
 em_negociacao --> preenchida: NECESSIDADE_OPERACIONAL_RECONCILIADA
 aberta --> expirada: NECESSIDADE_OPERACIONAL_EXPIROU
 em_divulgacao --> expirada: NECESSIDADE_OPERACIONAL_EXPIROU
 em_negociacao --> expirada: NECESSIDADE_OPERACIONAL_EXPIROU
 aberta --> cancelada: NECESSIDADE_OPERACIONAL_CANCELADA_MANUALMENTE
 em_divulgacao --> cancelada: NECESSIDADE_OPERACIONAL_CANCELADA_MANUALMENTE
 em_negociacao --> cancelada: NECESSIDADE_OPERACIONAL_CANCELADA_MANUALMENTE
 preenchida --> [*]
 expirada --> [*]
 cancelada --> [*]
```

### 4.2 Matriz formal de transições

| Estado Atual | Evento | Guard | Próximo Estado | Permitido | Action | Observações |
|---|---|---|---|---|---|---|
| [*] | `NECESSIDADE_OPERACIONAL_ABERTA` | reconciliador detectou gap sustentado (não pontual) | aberta | Sim | cria registro, referencia Ocorrências cobertas | — |
| aberta | `NECESSIDADE_OPERACIONAL_PUBLICADA_MANUALMENTE` | — | em_divulgacao | Sim | envia a canais configurados | — |
| em_divulgacao | `CANDIDATURA_RECEBIDA_VIA_ISA` | — | em_negociacao | Sim | registra candidato | — |
| aberta / em_divulgacao / em_negociacao | `NECESSIDADE_OPERACIONAL_RECONCILIADA` | todas as Ocorrências cobertas já têm Alocação `confirmada` | preenchida | Sim | fecha automaticamente | inclusive quando o preenchimento veio por fora do fluxo de divulgação (§4.9, ADR-TOBE-003) |
| aberta / em_divulgacao / em_negociacao | `NECESSIDADE_OPERACIONAL_EXPIROU` | vigência de resolução esgotada sem preenchimento total | expirada | Sim | — | — |
| aberta / em_divulgacao / em_negociacao | `NECESSIDADE_OPERACIONAL_CANCELADA_MANUALMENTE` | — | cancelada | Sim | registra motivo | ex.: Bloco de origem foi encerrado |
| **preenchida** | qualquer evento | — | — | **Não** | — | terminal — se a Alocação resultante for depois recusada/substituída, **nasce uma nova** Necessidade Operacional; a preenchida nunca reabre (Monotonicidade) |
| **expirada / cancelada** | qualquer evento | — | — | **Não** | — | terminais |

### 4.3 Invariantes de domínio

- Necessidade Operacional nunca é a fonte da verdade sobre "existe vaga" — ela só reage ao que Ocorrência + Alocação já mostram (§4.9, ADR-TOBE-003).
- Uma Necessidade `preenchida` jamais reabre; um novo gap gera um novo registro.

---

## 5. Situação Operacional

**Dono da máquina:** Coordenação Assistencial.

### 5.1 Diagrama

```mermaid
stateDiagram-v2
 [*] --> agendada: SITUACAO_OPERACIONAL_REGISTRADA_MANUALMENTE (vigência futura)
 [*] --> vigente: SITUACAO_OPERACIONAL_REGISTRADA_MANUALMENTE (vigência já iniciada)
 [*] --> vigente: EVENTO_CLINICO_REGISTRADO
 agendada --> vigente: SITUACAO_OPERACIONAL_VIGENCIA_INICIOU
 agendada --> cancelada: SITUACAO_OPERACIONAL_CANCELADA_MANUALMENTE
 vigente --> encerrada: SITUACAO_OPERACIONAL_VIGENCIA_ENCERROU
 vigente --> encerrada: SITUACAO_OPERACIONAL_CANCELADA_MANUALMENTE
 encerrada --> [*]
 cancelada --> [*]
```

### 5.2 Matriz formal de transições

| Estado Atual | Evento | Guard | Próximo Estado | Permitido | Action | Observações |
|---|---|---|---|---|---|---|
| [*] | `SITUACAO_OPERACIONAL_REGISTRADA_MANUALMENTE` | `vigencia_inicio > hoje` | agendada | Sim | cria registro | — |
| [*] | `SITUACAO_OPERACIONAL_REGISTRADA_MANUALMENTE` | `vigencia_inicio <= hoje` | vigente | Sim | publica `SITUACAO_OPERACIONAL_INICIADA` | aplica efeito imediato sobre o Bloco |
| [*] | `EVENTO_CLINICO_REGISTRADO` | — | vigente | Sim | publica `SITUACAO_OPERACIONAL_INICIADA` em cascata | ex.: internação |
| agendada | `SITUACAO_OPERACIONAL_VIGENCIA_INICIOU` | `hoje = vigencia_inicio` | vigente | Sim | publica `SITUACAO_OPERACIONAL_INICIADA` | gatilho temporal |
| agendada | `SITUACAO_OPERACIONAL_CANCELADA_MANUALMENTE` | ainda não iniciou | cancelada | Sim | — | evita efeito nunca aplicado |
| vigente | `SITUACAO_OPERACIONAL_VIGENCIA_ENCERROU` | `hoje > vigencia_fim` | encerrada | Sim | Bloco volta a gerar sozinho | gatilho temporal |
| vigente | `SITUACAO_OPERACIONAL_CANCELADA_MANUALMENTE` | — | encerrada | Sim | Bloco volta a gerar sozinho | encerramento antecipado deliberado |
| **encerrada / cancelada** | qualquer evento | — | — | **Não** | — | terminais |

### 5.3 Invariantes de domínio

- Situação Operacional nunca edita o Bloco Operacional — é sempre um registro adjacente, com vigência própria (§4.6, ADR-TOBE-003).
- Duas Situações Operacionais do mesmo `tipo` sobre o mesmo Bloco não podem ter vigências sobrepostas (checado no Generation Pipeline, estágio 4).

---

## 6. Bloco Operacional

**Dono da máquina:** Configuração de Serviço.

### 6.1 Diagrama

```mermaid
stateDiagram-v2
 [*] --> rascunho: BLOCO_OPERACIONAL_CRIADO
 rascunho --> ativo: BLOCO_OPERACIONAL_ATIVADO
 ativo --> substituido: BLOCO_OPERACIONAL_VERSIONADO
 ativo --> encerrado: BLOCO_OPERACIONAL_ENCERRADO
 substituido --> [*]
 encerrado --> [*]
```

### 6.2 Matriz formal de transições

| Estado Atual | Evento | Guard | Próximo Estado | Permitido | Action | Observações |
|---|---|---|---|---|---|---|
| [*] | `BLOCO_OPERACIONAL_CRIADO` | — | rascunho | Sim | cria registro | ainda não gera Ocorrências |
| rascunho | `BLOCO_OPERACIONAL_ATIVADO` | vínculos `exige_coexistencia` satisfeitos; Serviço em Preparação ou Ativo | ativo | Sim | dispara primeira execução do Pipeline | — |
| rascunho | `BLOCO_OPERACIONAL_ATIVADO` | vínculo `exige_coexistencia` **não** satisfeito | — | **Não** | — | ativação estrutural bloqueada (§4.5, ADR-TOBE-003) |
| ativo | `BLOCO_OPERACIONAL_VERSIONADO` | — | substituido | Sim | nova versão nasce em `rascunho`→`ativo`; reprocessa só o horizonte futuro | versão anterior nunca é apagada |
| ativo | `BLOCO_OPERACIONAL_ENCERRADO` | — | encerrado | Sim | Pipeline para de gerar novas Ocorrências | Ocorrências já materializadas não são afetadas |
| **substituido / encerrado** | qualquer evento | — | — | **Não** | — | terminais para esta versão específica |

### 6.3 Invariantes de domínio

- Toda edição de um Bloco `ativo` gera nova versão — nunca um `UPDATE` sobre a versão vigente.
- Um Bloco `substituido` ou `encerrado` nunca volta a gerar Ocorrências, mesmo que uma versão futura reative a mesma configuração (nasceria como um novo registro).

---

## 7. Lançamento Financeiro

**Dono da máquina:** Financeiro.

### 7.1 Diagrama

```mermaid
stateDiagram-v2
 [*] --> pendente: LANCAMENTO_FINANCEIRO_GERADO
 pendente --> faturado: LANCAMENTO_FINANCEIRO_FATURADO
 faturado --> aprovado: LANCAMENTO_FINANCEIRO_APROVADO
 faturado --> glosado: LANCAMENTO_FINANCEIRO_GLOSADO
 aprovado --> [*]
 glosado --> [*]
```

### 7.2 Matriz formal de transições

| Estado Atual | Evento | Guard | Próximo Estado | Permitido | Action | Observações |
|---|---|---|---|---|---|---|
| [*] | `LANCAMENTO_FINANCEIRO_GERADO` | todas as Ocorrências referenciadas estão `concluida` | pendente | Sim | consolida valor | nunca inclui Ocorrência não concluída |
| pendente | `LANCAMENTO_FINANCEIRO_FATURADO` | — | faturado | Sim | emite fatura | — |
| faturado | `LANCAMENTO_FINANCEIRO_APROVADO` | — | aprovado | Sim | — | — |
| faturado | `LANCAMENTO_FINANCEIRO_GLOSADO` | — | glosado | Sim | registra motivo da glosa | **nenhuma transição correspondente na Ocorrência** — prova direta do Princípio da Direção Única (§2.2, ADR-TOBE-003) |
| **aprovado / glosado** | qualquer evento | — | — | **Não** | — | terminais |

### 7.3 Invariantes de domínio

- Um Lançamento Financeiro nunca escreve de volta em Ocorrência ou Alocação Operacional, em nenhuma de suas transições — inclusive a glosa, que fica inteiramente contida neste agregado.

---

## 8. Adendo ao Catálogo de Eventos (ADR-TOBE-003.5) — lacunas identificadas nesta etapa

A modelagem das seis máquinas de estado revelou eventos que o catálogo original não previa explicitamente. Registrados aqui para incorporação formal ao ADR-TOBE-003.5:

| Evento novo | Categoria | Natureza | Entidade principal | Descrição breve |
|---|---|---|---|---|
| `SUPERVISAO_SATISFEITA` | Domínio | Fato | Ocorrência | Publicado quando o reconciliador detecta que a Ocorrência do Bloco supervisor (vínculo `habilita_supervisiona`) está `confirmada`. |
| `VINCULO_CONFLITO_RESOLVIDO_MANUALMENTE` | Usuário | Comando | Ocorrência | Coordenador ajusta manualmente a vigência/vínculo que causou um `pendente_conflito`. |
| `NECESSIDADE_OPERACIONAL_CANCELADA_MANUALMENTE` | Usuário | Comando | Necessidade Operacional | Coordenador cancela um gap que não será mais preenchido (ex.: Bloco de origem foi encerrado). |
| `SITUACAO_OPERACIONAL_VIGENCIA_INICIOU` | Temporal | Gatilho | Situação Operacional | Job detecta que a `vigencia_inicio` de uma Situação `agendada` chegou. |
| `SITUACAO_OPERACIONAL_CANCELADA_MANUALMENTE` | Usuário | Comando | Situação Operacional | Encerramento antecipado deliberado, antes ou durante a vigência. |
| `BLOCO_OPERACIONAL_ATIVADO` | Usuário | Comando | Bloco Operacional | Ativação formal de um Bloco em `rascunho`, sujeita a validação de vínculos. |
| `BLOCO_OPERACIONAL_ENCERRADO` | Usuário | Comando | Bloco Operacional | Encerramento deliberado de um Bloco `ativo`, sem substituição por nova versão. |
| `LANCAMENTO_FINANCEIRO_FATURADO` | Usuário | Comando | Lançamento Financeiro | Financeiro emite a fatura sobre um lançamento `pendente`. |
| `LANCAMENTO_FINANCEIRO_APROVADO` | Usuário | Comando | Lançamento Financeiro | Aprovação da cobrança — pelo financeiro interno ou por retorno do convênio. |

Este é exatamente o tipo de retroalimentação que a ordem "eventos antes de estados" foi desenhada para produzir de forma controlada: nenhuma dessas lacunas exigiu redesenhar uma máquina já definida — apenas completar o catálogo.

---

## 9. Fecho da Etapa 4

Com as seis máquinas de estado, suas matrizes completas de transição (incluindo guards, actions e proibições explícitas) e o catálogo de eventos já reconciliado, o núcleo comportamental do Salutis Care OS está formalmente definido. Fico no aguardo da sua validação antes de avançar para a **Etapa 5 — Orquestração e Workflows**, onde essas máquinas passam a ser efetivamente acionadas em sequência multi-entidade (o equivalente operacional ao Workflow Engine já usado no núcleo Comercial).
