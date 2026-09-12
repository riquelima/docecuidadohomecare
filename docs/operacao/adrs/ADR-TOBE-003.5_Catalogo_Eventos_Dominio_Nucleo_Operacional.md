# ADR-TOBE-003.5 — Catálogo de Eventos de Domínio do Núcleo Operacional

| | |
|---|---|
| **Status** | Proposto — fundamento para a Etapa 4 |
| **Fase** | AFD-COM-002 (TO BE) |
| **Etapa** | 3.5 de 8 (intermediária, inserida entre a Etapa 3 e a Etapa 4) |
| **Data** | 17/07/2026 |
| **Depende de** | ADR-TOBE-003 (Núcleo Operacional) |
| **Bloqueia** | ADR-TOBE-004 (Máquinas de Estado), ADR-TOBE-005 (Orquestração/Workflows) |

---

## 1. Por que este ADR existe antes da Máquina de Estados

Uma máquina de estados desenhada primeiro tende a nascer acoplada à tela que a operador (o botão que o coordenador clica vira, sem querer, a própria definição da transição). Invertendo a ordem — evento primeiro, estado depois —, a causa de cada transição fica explícita e independente de qualquer interface: a mesma transição pode ser disparada por uma tela, por um job agendado, por uma integração externa ou por outro evento em cascata, sem que a máquina de estados precise saber a diferença.

Isso formaliza como regra de governança:

> **Nenhuma camada do sistema pode escrever `status = X` diretamente sobre Ocorrência, Alocação Operacional, Necessidade Operacional, Situação Operacional ou Bloco Operacional. Toda transição de estado é, sem exceção, uma reação a um evento explícito e nomeado.**

Na prática (detalhado na Etapa 4): uma tela ou job nunca atualiza um status; ele publica um evento (`CHECK_IN_REGISTRADO`, por exemplo), e é a máquina de estados de Ocorrência — e só ela — que decide, a partir desse evento, qual transição se aplica. Isso é o mesmo padrão que o Workflow Engine do AS IS já usa entre etapas (nenhuma tela escreve direto no PocketBase), agora estendido a todo o núcleo operacional e explicitado como contrato de eventos.

### 1.1 Esclarecimento formal: isto não é Event Sourcing

A regra acima, lida sem contexto, sugere um mecanismo de persistência baseado em eventos (Event Sourcing puro — onde o estado é reconstruído a partir do replay de todos os eventos). **Não é essa a decisão.** Registro explícito, para não deixar margem a essa leitura equivocada por quem for implementar ou herdar este projeto:

> **O Salutis Care OS não adota Event Sourcing como mecanismo de persistência. Os estados atuais continuam sendo materializados nas entidades (Ocorrência, Alocação Operacional, Necessidade Operacional, Situação Operacional, Bloco Operacional, Lançamento Financeiro guardam seu `status` corrente, como colunas normais). Entretanto, toda alteração de estado deve ser originada por um Evento de Domínio explícito. Os eventos representam a causa da mudança; o estado representa sua consequência materializada.**

Na prática, isso significa: leitura continua sendo direta e rápida (uma consulta ao registro atual, sem replay de histórico); o evento é publicado como parte da mesma transação que grava o novo estado (não é uma fonte de verdade concorrente, é o registro da causa); e o histórico de eventos existe para auditoria, integrações e observabilidade — não para reconstrução de estado. Se, em uma etapa futura, o volume ou a necessidade de auditoria justificar Event Sourcing completo para alguma entidade específica, isso será uma decisão nova, com ADR próprio — não uma consequência automática deste princípio.

---

## 2. Taxonomia dos Eventos

| Categoria | Definição | Quem publica |
|---|---|---|
| **Eventos de Domínio** | Nascem de uma regra que já vive dentro do próprio núcleo operacional — são a consequência natural de outra ação já modelada (o Pipeline gerou uma Ocorrência, uma Alocação foi confirmada). | O próprio núcleo (Engines/Pipeline/Services) |
| **Eventos de Integração** | Nascem fora do núcleo — de um sistema externo, de uma integração futura (app do profissional, ISA/WhatsApp, convênio, calendário municipal) ou de outro módulo do Salutis Care OS (ex.: Assistencial). | Adaptadores de integração |
| **Eventos Temporais** | Nascem exclusivamente da passagem do tempo — nenhuma ação humana ou de sistema os dispara diretamente, um job agendado os detecta. | Jobs/scheduler |
| **Eventos de Usuário** | Nascem de uma ação humana explícita e deliberada dentro do próprio sistema (coordenador, futuramente o profissional via app). | Camada de UI/hook |

---

## 3. Catálogo

### 3.1 Eventos de Domínio

Natureza predominante: **Fato** — são consequências que o próprio núcleo já considera certas. A exceção deliberada está marcada abaixo.

| Evento | Natureza | Origem | Payload mínimo | Entidades afetadas | Transição(ões) possível(is) |
|---|---|---|---|---|---|
| `BLOCO_OPERACIONAL_CRIADO` | Fato | Configuração de Serviço | `bloco_id`, `servico_id`, `versao` | Bloco Operacional | `[*] → rascunho`. **Não** dispara o Pipeline — ver correção abaixo. |
| `BLOCO_OPERACIONAL_VERSIONADO` | Fato | Edição de um Bloco existente | `bloco_id`, `versao_anterior_id`, `versao_nova_id` | Bloco Operacional, Ocorrências futuras | Dispara reprocessamento do Pipeline **só para o horizonte futuro** — Ocorrências já materializadas no passado nunca são tocadas (Monotonicidade, §2.1 do ADR-TOBE-003). |
| `VINCULO_ENTRE_BLOCOS_VIOLADO` | Fato | Generation Pipeline, estágio 3 (Validação de vínculos) | `vinculo_id`, `bloco_origem_id`, `bloco_destino_id`, `tipo` | Ocorrência (candidata) | Ocorrência nasce `pendente_conflito` em vez de `prevista`, ou a geração é bloqueada — conforme `comportamento_se_violado` do Vínculo. |
| `SITUACAO_OPERACIONAL_INICIADA` | Fato | Registro de uma Situação Operacional (manual ou por evento de integração) | `situacao_id`, `bloco_afetado_id`, `tipo`, `vigencia_inicio` | Bloco (indiretamente), Ocorrências dentro da vigência | Ocorrências futuras ainda não materializadas passam a considerar a Situação; Ocorrências já `prevista`/`confirmada` dentro da vigência transitam para `cancelada` (se `suspensao`) — nunca regridem. |
| `SITUACAO_OPERACIONAL_ENCERRADA` | Fato | Fim de vigência ou encerramento manual | `situacao_id`, `vigencia_fim` | Bloco original | O Bloco volta a gerar sozinho a partir do próximo ciclo do Pipeline. |
| `OCORRENCIA_GERADA` | Fato | Generation Pipeline, estágio 8 (Persistência) | `ocorrencia_id`, `bloco_operacional_id`, `data`, `hora_inicio`, `hora_fim` | Ocorrência (criação) | `[*] → prevista` / `pendente_supervisao` / `pendente_autorizacao`. |
| `NECESSIDADE_OPERACIONAL_ABERTA` | Fato | Reconciliador (detecta Ocorrência sem Alocação confirmada dentro do prazo de antecedência) | `necessidade_id`, `ocorrencias_ids`, `bloco_id` | Necessidade Operacional (criação) | `[*] → aberta`. |
| `NECESSIDADE_OPERACIONAL_RECONCILIADA` | Fato | Reconciliador, sempre após `ALOCACAO_CONFIRMADA` | `necessidade_id` | Necessidade Operacional | `* → preenchida` — fecha automaticamente, mesmo se a Alocação não veio do próprio fluxo de divulgação. |
| `ALOCACAO_PROPOSTA` | **Comando** (exceção deliberada — ver nota) | Coordenador ou preenchimento automático de Necessidade | `alocacao_id`, `ocorrencia_id`, `profissional_id`, `origem_alocacao` | Alocação Operacional (criação) | `[*] → proposta`. |
| `ALOCACAO_CONFIRMADA` | Fato | Aceite do profissional ou confirmação direta do coordenador | `alocacao_id` | Alocação Operacional, Ocorrência | Alocação: `proposta/aceita → confirmada`; Ocorrência: `prevista/pendente_* → confirmada`. |
| `ALOCACAO_SUBSTITUIDA` | Fato | Nova Alocação criada para a mesma Ocorrência | `alocacao_anterior_id`, `alocacao_nova_id` | Alocação Operacional (ambas) | A anterior transita para `substituida` (estado terminal, preservado). |
| `LANCAMENTO_FINANCEIRO_GERADO` | Fato | Consolidação de Ocorrências `concluida` | `lancamento_id`, `ocorrencias_ids` | Lançamento Financeiro | `[*] → pendente`. |

> **Nota sobre `ALOCACAO_PROPOSTA`:** este é o evento em que Categoria e Natureza mais claramente divergem, e por isso vale como exemplo do que a classificação por Natureza resolve. A Categoria (Domínio) descreve *onde o conceito vive* — dentro do núcleo operacional, independentemente de quem o disparou. A Natureza (Comando) descreve *o que o evento realmente é*: um convite que ainda pode ser aceito ou recusado, nunca um fato consumado — mesmo quando é o próprio Pipeline, e não um coordenador humano, quem o propõe. Tratar `ALOCACAO_PROPOSTA` como Fato seria um erro de modelagem: filas/retries que assumissem "isto já aconteceu" quebrariam o fluxo de aceite.

> **Correção (identificada no BPS-003, 17/07/2026):** a descrição original de `BLOCO_OPERACIONAL_CRIADO` afirmava que ele "dispara a primeira execução do Generation Pipeline". Isso contradizia a matriz formal já aprovada no ADR-TOBE-004 (§6.2), que distingue explicitamente `rascunho` (criado, ainda sem geração — "ainda não gera Ocorrências") de `ativo` (só após `BLOCO_OPERACIONAL_ATIVADO`, cuja Action é justamente "dispara primeira execução do Pipeline"). A tabela acima já foi corrigida para refletir a versão vigente, que é a do ADR-TOBE-004: um Bloco em `rascunho` — como os criados pelo BPS-002 durante a Admissão — nunca gera Ocorrências até ser formalmente ativado. Correção puramente documental (nenhuma entidade, estado, transição ou invariante mudou); registrada aqui pelo mesmo princípio de rastreabilidade já usado no adendo do ADR-TOBE-004 §8.

### 3.2 Eventos de Integração

Natureza única desta categoria: **Fato Externo** — o núcleo trata como verdade dada por um sistema fora de seu controle direto, sujeita no máximo a uma validação de formato, nunca a uma regra de negócio interna.

| Evento | Natureza | Origem | Payload mínimo | Entidades afetadas | Transição(ões) possível(is) |
|---|---|---|---|---|---|
| `PROFISSIONAL_ACEITOU_VIA_APP` | Fato Externo | Futuro app do profissional | `alocacao_id`, `profissional_id`, `timestamp` | Alocação Operacional | `proposta → aceita`. |
| `CANDIDATURA_RECEBIDA_VIA_ISA` | Fato Externo | Integração WhatsApp/IA (roadmap "coordenadora virtual") | `necessidade_id`, `profissional_id`, `canal` | Necessidade Operacional | `em_divulgacao → em_negociacao`. |
| `CALENDARIO_MUNICIPAL_ATUALIZADO` | Fato Externo | Integração externa de feriados/calendário | `calendario_id`, `data`, `tipo_dia` | Regra de Geração (`calendario_municipal`) | Nenhuma transição de entidade diretamente — invalida o cache de geração futura, disparando reprocessamento do Pipeline para os Blocos que usam essa regra. |
| `AUTORIZACAO_EXTERNA_RECEBIDA` | Fato Externo | Integração com convênio/plano de saúde (futura) | `ocorrencia_id` ou `bloco_id`, `autorizado` (bool) | Ocorrência | `pendente_autorizacao → confirmada` (se autorizado) ou `→ cancelada` (se negado). |
| `EVENTO_CLINICO_REGISTRADO` (ex.: `PACIENTE_INTERNADO`) | Fato Externo | Futuro módulo Assistencial | `paciente_id`, `tipo_evento`, `timestamp` | — (indireto) | Não altera nenhuma entidade operacional diretamente; publica, em cascata, um `SITUACAO_OPERACIONAL_INICIADA` (tipo `suspensao`) sobre o(s) Bloco(s) daquele Paciente. |

### 3.3 Eventos Temporais

Natureza única desta categoria: **Gatilho** — nenhum deles afirma um fato de negócio por si só; todos apenas provocam uma reavaliação, cujo resultado é que publica o Fato correspondente (ex.: o gatilho `SITUACAO_OPERACIONAL_VIGENCIA_ENCERROU` é quem publica o Fato `SITUACAO_OPERACIONAL_ENCERRADA`).

| Evento | Natureza | Origem | Payload mínimo | Entidades afetadas | Transição(ões) possível(is) |
|---|---|---|---|---|---|
| `HORIZONTE_DE_GERACAO_AVANCOU` | Gatilho | Job agendado (ex.: diário) | `nova_data_limite` | Dispara o Generation Pipeline para todos os Blocos ativos | Produz novos `OCORRENCIA_GERADA` conforme o horizonte rolante avança. |
| `JANELA_DE_EXECUCAO_EXPIROU_SEM_CHECKIN` | Gatilho | Job agendado (varre Ocorrências `confirmada` cujo horário já passou) | `ocorrencia_id` | Ocorrência | `confirmada → nao_realizada` — nunca regride para `prevista` (Monotonicidade). |
| `NECESSIDADE_OPERACIONAL_EXPIROU` | Gatilho | Job agendado (vigência sem preenchimento) | `necessidade_id` | Necessidade Operacional | `aberta/em_divulgacao/em_negociacao → expirada`. |
| `SITUACAO_OPERACIONAL_VIGENCIA_ENCERROU` | Gatilho | Job agendado (checa `vigencia_fim`) | `situacao_id` | Situação Operacional | Publica `SITUACAO_OPERACIONAL_ENCERRADA` (§3.1). |

### 3.4 Eventos de Usuário

Natureza única desta categoria: **Comando** — toda ação humana explícita é, por definição, uma solicitação sujeita a validação (guard conditions), nunca um fato automaticamente aceito.

| Evento | Natureza | Origem | Payload mínimo | Entidades afetadas | Transição(ões) possível(is) |
|---|---|---|---|---|---|
| `CHECK_IN_REGISTRADO` | Comando | Coordenador (hoje) / profissional via app (futuro) | `ocorrencia_id`, `profissional_id`, `timestamp`, `geolocalizacao` (opcional) | Ocorrência | `confirmada → em_execucao`. |
| `CHECK_OUT_REGISTRADO` | Comando | Idem | `ocorrencia_id`, `timestamp` | Ocorrência | `em_execucao → concluida`. |
| `CANCELAMENTO_SOLICITADO` | Comando | Coordenador | `ocorrencia_id` ou `bloco_id`, `motivo` | Ocorrência (uma ou N, se em nível de Bloco) | `prevista/confirmada → cancelada`. |
| `SITUACAO_OPERACIONAL_REGISTRADA_MANUALMENTE` | Comando | Coordenador (ex.: internação informada manualmente) | `bloco_afetado_id`, `tipo`, `vigencia_inicio`, `vigencia_fim`, `motivo` | Situação Operacional | `[*] → vigente` — publica `SITUACAO_OPERACIONAL_INICIADA`. |
| `NECESSIDADE_OPERACIONAL_PUBLICADA_MANUALMENTE` | Comando | Coordenador decide divulgar um gap já detectado | `necessidade_id`, `canais` | Necessidade Operacional | `aberta → em_divulgacao`. |
| `ALOCACAO_RECUSADA` | Comando | Profissional (via app ou registrado pelo coordenador) | `alocacao_id`, `motivo` | Alocação Operacional | `proposta → recusada` (terminal para esta Alocação) — pode reabrir a Necessidade Operacional correspondente. |
| `LANCAMENTO_FINANCEIRO_GLOSADO` | Comando | Financeiro (ação humana) | `lancamento_id`, `motivo_glosa` | **Somente** Lançamento Financeiro | `faturado → glosado`. Nenhuma transição sobre Ocorrência — este é o exemplo mais direto do Princípio da Direção Única (§2.2 do ADR-TOBE-003): o Financeiro reage à Operação, nunca o contrário. |

---

## 4. Exemplo ponta a ponta (ilustra causalidade em cascata)

```mermaid
flowchart LR
 EV1[EVENTO_CLINICO_REGISTRADO\nPACIENTE_INTERNADO] --> EV2[SITUACAO_OPERACIONAL_INICIADA\ntipo=suspensao]
 EV2 --> T1[Bloco Cuidador:\npróximas Ocorrências\nnão são geradas]
 T1 --> EV3[SITUACAO_OPERACIONAL_ENCERRADA]
 EV3 --> T2[Bloco Cuidador:\ngeração normal retoma]

 EV4[CHECK_IN_REGISTRADO] --> T3[Ocorrência:\nconfirmada → em_execucao]
 T3 --> EV5[CHECK_OUT_REGISTRADO]
 EV5 --> T4[Ocorrência:\nem_execucao → concluida]
 T4 --> EV6[LANCAMENTO_FINANCEIRO_GERADO]
```

Nos dois exemplos, o evento é sempre a causa registrada explicitamente — nunca uma tela decidindo "o status agora é X".

---

## 5. Como este catálogo alimenta a Etapa 4

A Etapa 4 (Máquinas de Estado) deixa de ser um desenho novo e passa a ser, essencialmente, um agrupamento deste catálogo por entidade afetada. Prévia de cobertura, para confirmar que nenhuma entidade com estado ficou sem evento que a movimente:

| Entidade | Eventos que a afetam (desta lista) |
|---|---|
| **Ocorrência** | `OCORRENCIA_GERADA`, `VINCULO_ENTRE_BLOCOS_VIOLADO`, `ALOCACAO_CONFIRMADA`, `AUTORIZACAO_EXTERNA_RECEBIDA`, `CHECK_IN_REGISTRADO`, `CHECK_OUT_REGISTRADO`, `JANELA_DE_EXECUCAO_EXPIROU_SEM_CHECKIN`, `CANCELAMENTO_SOLICITADO`, `SITUACAO_OPERACIONAL_INICIADA` |
| **Alocação Operacional** | `ALOCACAO_PROPOSTA`, `ALOCACAO_CONFIRMADA`, `ALOCACAO_SUBSTITUIDA`, `PROFISSIONAL_ACEITOU_VIA_APP`, `ALOCACAO_RECUSADA` |
| **Necessidade Operacional** | `NECESSIDADE_OPERACIONAL_ABERTA`, `NECESSIDADE_OPERACIONAL_RECONCILIADA`, `CANDIDATURA_RECEBIDA_VIA_ISA`, `NECESSIDADE_OPERACIONAL_EXPIROU`, `NECESSIDADE_OPERACIONAL_PUBLICADA_MANUALMENTE` |
| **Situação Operacional** | `SITUACAO_OPERACIONAL_INICIADA`, `SITUACAO_OPERACIONAL_ENCERRADA`, `EVENTO_CLINICO_REGISTRADO`, `SITUACAO_OPERACIONAL_VIGENCIA_ENCERROU`, `SITUACAO_OPERACIONAL_REGISTRADA_MANUALMENTE` |
| **Bloco Operacional** | `BLOCO_OPERACIONAL_CRIADO`, `BLOCO_OPERACIONAL_VERSIONADO`, `CALENDARIO_MUNICIPAL_ATUALIZADO` (indireto) |
| **Lançamento Financeiro** | `LANCAMENTO_FINANCEIRO_GERADO`, `LANCAMENTO_FINANCEIRO_GLOSADO` |

Nenhuma entidade com estado próprio ficou sem pelo menos um evento de cada natureza aplicável — o que dá segurança de que a Etapa 4 pode ser desenhada como pura consequência deste catálogo, sem precisar inventar transição nova no meio do caminho.

---

## 5.5 Propriedade das Máquinas de Estado (adendo aprovado)

> **Cada entidade com máquina de estados própria tem exatamente um módulo dono. Somente o módulo dono pode aplicar uma transição sobre ela. Qualquer outro módulo que precise de uma mudança de estado publica um evento e aguarda o dono reagir — nunca escreve o status diretamente, nem por meio de outro módulo.**

| Entidade | Dono da Máquina | Por quê |
|---|---|---|
| **Ocorrência** | Motor Operacional (Recurrence Engine + Generation Pipeline) | É quem materializa a Ocorrência e quem primeiro decide seu status inicial; check-in/check-out são reações que ele também processa. |
| **Alocação Operacional** | Escalas | Módulo onde coordenadores efetivamente gerenciam quem está designado a cada Ocorrência. |
| **Necessidade Operacional** | Cobertura | Módulo (hoje manual, amanhã também IA/ISA) responsável por resolver gaps de preenchimento. |
| **Situação Operacional** | Coordenação Assistencial | Suspensões/substituições nascem tipicamente de decisões clínico-assistenciais, não de quem monta a escala. |
| **Bloco Operacional** | Configuração de Serviço | Mesmo módulo que cria/versiona o Bloco dentro do Contrato — natural extensão de quem já é dono da configuração. |
| **Lançamento Financeiro** | Financeiro | Consumidor final da cadeia (§2.2 do ADR-TOBE-003) — nenhum outro módulo pode alterar seu status. |

Esta regra é o que impede, por desenho, a classe de bug mais comum em sistemas com muitos módulos: dois lugares diferentes do sistema tentando mover o mesmo estado por caminhos diferentes, cada um assumindo que é o único a fazê-lo. Combinada com a regra de §1 ("nenhuma camada escreve status diretamente"), ela fecha o cerco: não só toda transição nasce de um evento, como todo evento só é *aplicado* pelo módulo dono daquela entidade — mesmo que outro módulo tenha sido quem o publicou.

---

## 6. Riscos e observações

| Risco / observação | Nota |
|---|---|
| Catálogo tende a crescer rápido nas próximas etapas (Financeiro, PAD, Indicadores ainda vão precisar dos seus próprios eventos) | Recomendo que a partir da Etapa 5 (Workflow/Orquestração) este catálogo vire um documento vivo, com um índice central — mesmo padrão de risco de "documentação desatualizada" já flagrado na AFD-COM-001 (§18.3) deve ser evitado aqui desde o início. |
| Eventos de Integração dependem de sistemas que ainda não existem (app do profissional, ISA) | Ficam registrados agora para já reservar o contrato (payload, entidades afetadas), mesmo sem publisher real hoje — evita redesenho quando essas integrações forem construídas. |
| Um evento mal nomeado ou duplicado (dois nomes para o mesmo fato) reproduz o problema de vocabulário paralelo já visto no AS IS | Recomendo glossário de eventos único, mantido junto do glossário de nomenclatura já proposto no ADR-TOBE-003 (§4.1 e riscos §9). |

Este catálogo fecha a Etapa 3.5. Fico no aguardo da sua validação antes de avançar para a Etapa 4 — Máquinas de Estado, agora desenhadas como consumidoras destes eventos.
