# ADR-TOBE-004.5 — Contratos de Orquestração (Evento, Policy, Workflow, Task)

| | |
|---|---|
| **Status** | Proposto |
| **Fase** | AFD-COM-002 (TO BE) |
| **Etapa** | 4.5 de 8 (intermediária, inserida entre a Etapa 4 e a Etapa 5) |
| **Data** | 17/07/2026 |
| **Depende de** | ADR-TOBE-003 (Núcleo Operacional), ADR-TOBE-003.5 (Catálogo de Eventos), ADR-TOBE-004 (Máquinas de Estado) |
| **Bloqueia** | Etapa 5 (Orquestração e Workflows, implementação) |

> Restrição de escopo, herdada literalmente do pedido que originou este documento: esta camada **não implementa regra de negócio**. Ela coordena a execução dos Domain Services/Engines/Validators já definidos nas etapas anteriores — nunca decide o que é correto, apenas quando e em que ordem chamar quem já sabe decidir.

---

## 1. Contexto

A Etapa 3 definiu o que o sistema é (Bloco, Ocorrência, Alocação). A Etapa 4 definiu como cada entidade evolui no tempo (máquinas de estado). Falta o elo que ainda não existe: como o sistema *reage* a um acontecimento sem que dois módulos fiquem sabendo demais um do outro. Esse elo é a camada de Orquestração, e ela só existe de forma segura se quatro conceitos ficarem claramente distintos — hoje, sem essa distinção, é natural que um desenvolvedor futuro resolva "só colocar a regra ali mesmo, no workflow, já que é mais rápido" — exatamente o risco que motivou este ADR.

---

## 2. Os Quatro Conceitos

| Conceito | Responsabilidade | Nunca faz | Ciclo de vida |
|---|---|---|---|
| **Evento de Domínio** | Registrar que algo aconteceu (Fato) ou foi solicitado (Comando) — já definido no ADR-TOBE-003.5. | Não decide nada, não chama nada diretamente — é publicado e esquecido pelo publicador. | Imutável desde a publicação; não tem estado próprio, só existe. |
| **Policy** | Decidir **se** e **quais** Workflows devem iniciar em reação a um Evento, a partir de uma condição declarativa. | Nunca executa lógica de negócio, nunca grava dado, nunca chama um serviço além de "iniciar Workflow X". | `registrada` (configuração) → `ativa` / `inativa` — não tem instância em tempo de execução, só existe como regra. |
| **Workflow** | Orquestrar uma sequência (ou composição) de Tasks para realizar um processo de múltiplos passos, uma vez iniciado por uma Policy. | Nunca contém regra de negócio, nunca acessa banco diretamente, nunca decide "quanto" ou "se pode" — só decide "agora chamo qual Task". | `iniciado → em_execucao → concluido / falhou / compensado / expirado` (instância, uma por execução). |
| **Task** | Unidade atômica de execução de um efeito (chamar um Domain Service, ou um adaptador de integração externa). | Nunca decide regra de negócio (delega ao Domain Service/Engine que chama), nunca chama outra Task diretamente. | `pendente → em_execucao → concluida / falhou → compensada` (instância, uma por execução, sempre idempotente — §8). |

---

## 3. Diagrama Conceitual

```mermaid
flowchart TB
 UI[UI] --> AS1[Application Service]
 AS1 --> DS[Domain Service / Engine / Validator]
 DS --> EVT(("Evento de Domínio\npublicado no Barramento"))

 EVT -.inscrição.-> POL1[Policy A]
 EVT -.inscrição.-> POL2[Policy B]
 EVT -.inscrição.-> POL3[Policy C]

 POL1 -->|condição satisfeita| WF1[[Workflow A]]
 POL2 -->|condição satisfeita| WF2[[Workflow B]]
 POL3 -.condição NÃO satisfeita.-> X[não inicia nada]

 WF1 --> T1[Task A1] --> T2[Task A2]
 WF2 --> T3[Task B1]

 T2 --> AS2[Application Service]
 T3 --> IA[Integration Adapter\nWhatsApp / Email / Pagamento]

 AS2 --> DS2[Domain Service]
 DS2 -.pode publicar novo Fato.-> EVT
```

O laço de volta de `AS2 → DS2 → Evento` é deliberado: uma Task que produz um novo fato relevante publica um novo Evento — nunca invoca outro Workflow diretamente. É assim que processos encadeados (ex.: "concluir atendimento" → "faturar" → "notificar financeiro de pendência") continuam desacoplados etapa a etapa.

---

## 4. Contratos de Dependência — quem pode chamar quem

### 4.1 Permitido

| De | Para | Forma |
|---|---|---|
| UI | Application Service | chamada direta |
| Application Service | Domain Service / Engine / Validator | chamada direta |
| Domain Service | Barramento de Eventos | publica (não sabe quem vai ler) |
| Barramento de Eventos | Policy | entrega por inscrição (pub/sub) |
| Policy | Workflow Engine | comando direto ("inicie este Workflow com este contexto") |
| Workflow Engine | Task | invocação orquestrada (ordem definida pelo Workflow) |
| Task | Application Service | chamada direta (para efeitos internos) |
| Task | Integration Adapter | chamada direta (para efeitos externos: WhatsApp, e-mail, pagamento) |
| Application Service (chamado por uma Task) | Domain Service | chamada direta — fecha o ciclo, e pode publicar novo Evento |

### 4.2 Proibido (contratos que impedem deriva arquitetural)

| De | Para | Por quê é proibido |
|---|---|---|
| UI | Domain Service (ex.: "Financeiro") | pula a Application Service — quebra o único ponto de entrada validável/auditável. |
| Domain Service (ex.: "Financeiro") | Entidade de outro núcleo (ex.: "Ocorrência") | dependência circular entre núcleos — já proibido pelo Princípio da Direção Única (§2.2, ADR-TOBE-003); aqui vira contrato de camada, não só de dado. |
| Workflow | Banco de dados | toda escrita passa por Application Service/Domain Service — Workflow não sabe o que é uma tabela. |
| Policy | Banco de dados ou Domain Service diretamente | Policy só tem autoridade para uma coisa: iniciar (ou não) um Workflow. |
| Evento | Task (diretamente, sem Policy nem Workflow) | é o caso explícito "Evento → executa tudo direto" — proibido porque mistura decisão (Policy) com execução (Task) e elimina a possibilidade de múltiplas reações independentes ao mesmo Evento. |
| Workflow | outro Workflow (chamada direta) | encadeamento entre processos deve sempre passar de novo por Evento → Policy — nunca invocação direta. Evita workflows gigantes escondendo orquestração dentro de orquestração. |
| Task | outra Task (chamada direta) | a sequência pertence ao Workflow; uma Task que chama outra Task esconde orquestração dentro de uma unidade que deveria ser atômica. |

---

## 5. Regra: Policies reagem a Fatos, nunca a Comandos

Esta regra não estava explícita até agora e fecha uma lacuna real: um Comando (`CHECK_IN_REGISTRADO`, por exemplo) ainda pode ser **rejeitado** pela máquina de estados dona da entidade (guard não satisfeito). Se uma Policy reagisse diretamente ao Comando, ela poderia iniciar um Workflow para uma mudança que nunca chegou a acontecer.

> **Contrato:** uma Policy só pode se inscrever em Eventos de Natureza **Fato** ou **Fato Externo** (ADR-TOBE-003.5, §2) — nunca diretamente em um **Comando**. O dono da máquina de estados (ADR-TOBE-003.5, §5.5) é quem publica o Fato correspondente, e só depois disso as Policies reagem.

Isso exige formalizar um Fato para cada transição de Ocorrência que hoje só tinha o Comando de entrada registrado — regra geral, generalizável a qualquer entidade dona de máquina de estados:

> **Regra geral:** todo dono de máquina de estados publica um Evento de Domínio (Fato), nomeado `<ENTIDADE>_<ESTADO_ALCANÇADO>`, para cada transição efetivamente aplicada. É esse Fato — não o Comando de entrada — que as Policies consomem.

Exemplo para Ocorrência (adendo ao catálogo, ver §12):

| Comando de entrada | Fato publicado pelo dono (Motor Operacional) |
|---|---|
| `CHECK_IN_REGISTRADO` (aceito) | `OCORRENCIA_INICIADA` |
| `CHECK_OUT_REGISTRADO` (aceito) | `OCORRENCIA_CONCLUIDA` |
| `ALOCACAO_CONFIRMADA` (aceito) | `OCORRENCIA_CONFIRMADA` |
| `JANELA_DE_EXECUCAO_EXPIROU_SEM_CHECKIN` (gatilho aplicado) | `OCORRENCIA_NAO_REALIZADA` |
| `CANCELAMENTO_SOLICITADO` (aceito) | `OCORRENCIA_CANCELADA` |

---

## 5.1 Padrão de Referência — Comando aceito por um dono, Fato aciona outro dono via Policy *(adendo, originado no BPS-004)*

A regra do §5 ("Policies reagem a Fatos, nunca a Comandos") tem uma consequência concreta que vale registrar como padrão citável, porque é fácil de escrever errado na prática: quando um Comando afeta a máquina de estados de uma entidade, e esse efeito precisa **também** alcançar uma entidade de outro módulo, o caminho correto nunca é o segundo módulo assinar o Comando original — é sempre reagir ao Fato que o primeiro dono publica ao aceitá-lo.

```text
CHECK_OUT_REGISTRADO (Comando)
 │
 ▼ aplicado pelo dono da máquina de Ocorrência (Motor Operacional)
Ocorrência: em_execucao → concluida
 │
 ▼ dono publica o Fato resultante
OCORRENCIA_CONCLUIDA (Fato)
 │
 ▼ inscrição
Policy: "Concluir Alocação ao Concluir Ocorrência"
 │
 ▼ inicia
Workflow → Task → Domain Service (Escalas): Alocação Operacional confirmada → concluida
```

**Por que isso não é opcional:** se a Alocação Operacional (dono: Escalas) reagisse diretamente ao Comando `CHECK_OUT_REGISTRADO` — em vez de ao Fato `OCORRENCIA_CONCLUIDA` —, dois problemas apareceriam ao mesmo tempo: (1) Escalas precisaria saber que esse Comando existe e o que ele significa para a Ocorrência, quebrando AI-11 (só o dono aplica transição sobre sua própria máquina, e só o dono decide quando um Comando foi de fato aceito); (2) se o Comando fosse rejeitado pela máquina de Ocorrência (guard não satisfeito), a Alocação teria reagido a algo que nunca aconteceu — exatamente o risco que o §5 já descreve para Policies em geral.

**Nota de reconciliação:** a matriz de Alocação Operacional do ADR-TOBE-004 §3.2 lista `CHECK_OUT_REGISTRADO (na Ocorrência)` como evento de entrada da transição `confirmada → concluida`. Isso descreve corretamente *que* transição é válida; a coluna foi mantida como está por fidelidade ao texto já aprovado, mas a leitura correta, à luz deste padrão, é "a transição ocorre em reação ao Fato `OCORRENCIA_CONCLUIDA`, publicado pelo Motor Operacional ao aceitar aquele Comando" — não uma inscrição direta de Escalas no Comando bruto. Ver correção formal aplicada em ADR-TOBE-004 §3.2.

Este é o padrão de referência para qualquer revisão futura de ADR que envolva duas máquinas de estado reagindo, em cascata, ao mesmo evento de origem: **o Comando é sempre consumido uma única vez, pelo dono da entidade a que se dirige; qualquer outro efeito nasce do Fato resultante, nunca do Comando original.**

> **Regra normativa (generalização do padrão, adendo aprovado):** este padrão se aplica a qualquer interação entre agregados distintos — não fica restrito ao caso Alocação/Ocorrência que o originou. Um agregado pode consumir seus próprios Comandos internamente; é assim que sua própria máquina de estados evolui. Mas qualquer efeito que precise ser observado por um agregado diferente daquele que recebeu o Comando deve ser publicado como Fato antes de acionar qualquer Policy. Nenhum agregado se inscreve no Comando de outro agregado, sob nenhuma circunstância.

---

## 6. Demonstração — um Fato, múltiplas Policies independentes, múltiplos Workflows

Tomando `OCORRENCIA_CONCLUIDA` (§5) como o Fato disparador:

```mermaid
flowchart TB
 F(("OCORRENCIA_CONCLUIDA"))

 F --> P1{Policy: Fechar Ciclo Financeiro\ncondição: consolidação ainda não existe para este ciclo}
 F --> P2{Policy: Atualizar Indicadores\ncondição: sempre}
 F --> P3{Policy: Notificar Responsável\ncondição: paciente tem contato WhatsApp habilitado}

 P1 -->|satisfeita| W1[[Workflow: Consolidar Faturamento]]
 P2 -->|satisfeita| W2[[Workflow: Atualizar Indicadores]]
 P3 -->|satisfeita| W3[[Workflow: Notificar Responsável]]

 W1 --> T1a["Task: VerificarConsolidacaoPendente\n(idempotente por ocorrencia_id)"]
 T1a --> T1b["Task: CriarLancamentoFinanceiro\n(idempotente por ocorrencia_id)"]
 T1b --> T1c["Task: NotificarFinanceiro\n(idempotente por lancamento_id)"]

 W2 --> T2a["Task: RecalcularIndicadoresPaciente\n(idempotente por paciente_id+data)"]
 T2a --> T2b["Task: AtualizarProjecaoDashboard\n(idempotente, sobrescreve projeção)"]

 W3 --> T3a["Task: MontarResumoAtendimento\n(idempotente, sem efeito externo)"]
 T3a --> T3b["Task: EnviarWhatsApp\n(idempotente por ocorrencia_id+canal)"]
```

As três Policies avaliam o mesmo Fato de forma completamente independente — nenhuma sabe da existência das outras, nenhuma espera a outra terminar, e a falha de uma (ex.: `EnviarWhatsApp` falha por indisponibilidade do canal) não tem qualquer efeito sobre as demais. Nenhuma delas contém a regra "como calcular o valor do lançamento" ou "qual o texto do resumo" — isso mora nos Domain Services que as Tasks chamam.

---

## 7. Workflows são declarativos

Mesmo tratamento já dado ao Bloco Operacional (interpretado pelo Recurrence Engine): um Workflow não contém código, é uma definição de dados interpretada por um **Workflow Engine**.

Estrutura declarativa de um Workflow:

- `nome`, `versao`
- `tasks`: lista ordenada (ou com dependências parciais, quando duas Tasks podem rodar em paralelo), cada uma com:
 - `nome_da_task` (referencia uma Task registrada — ver §8)
 - `guard` (condição opcional para pular a Task sem falhar o Workflow)
 - `timeout`
 - `retry_policy` (`max_tentativas`, `backoff`)
 - `task_compensadora` (opcional — para desfazer o efeito em caso de falha de uma Task posterior no mesmo Workflow, mesmo padrão LIFO já usado no Workflow Engine do AS IS)

Um novo processo de negócio (ex.: "ao concluir atendimento, também gerar um relatório de intercorrências para o convênio") entra como uma nova definição de Workflow + a Policy que o inicia — nunca como código novo em um handler.

---

## 8. Tasks e Idempotência

> **Princípio:** toda Task, antes de executar, responde "este evento/contexto já foi processado?" — e só executa se a resposta for não.

Mecanismo: um **Registro de Execução** (Execution Ledger) guarda, por `idempotency_key`, o resultado de cada tentativa de Task já concluída. A `idempotency_key` é derivada do contexto de negócio, não de um número de tentativa (ex.: `CriarLancamentoFinanceiro` usa `ocorrencia_id` como chave — não importa quantas vezes o Workflow for reprocessado, o Lançamento só é criado uma vez).

Isso é obrigatório, sem exceção, para:

- Integrações (webhooks de convênio, pagamento — que legitimamente podem reentregar o mesmo evento);
- Filas (a garantia usual de fila distribuída é *at-least-once*, nunca *exactly-once* de graça);
- WhatsApp/E-mail (retry de rede pode duplicar o envio se não houver chave);
- Check-in/Check-out (um duplo toque no botão, ou um retry do app, não pode gerar duas Ocorrências `em_execucao`).

---

## 9. Falhas, Timeouts e Compensações

- **Falha de uma Task:** aplica `retry_policy` (tentativas com backoff). Esgotadas as tentativas, a Task vai para `falhou`; o Workflow decide, pela presença ou não de `task_compensadora`, se desfaz o que já foi feito (executando as compensadoras das Tasks já concluídas, em ordem reversa) ou se apenas para e fica visível para intervenção manual — mesmo padrão do `PropostaWorkflowRecoveryDialog` já usado no AS IS.
- **Timeout de Task/Workflow:** ao expirar, publica um **Evento Temporal** (mesma categoria já definida no ADR-TOBE-003.5) — nunca falha silenciosamente. Dois exemplos, um já existente e um novo:
 - Já coberto pelo catálogo: `JANELA_DE_EXECUCAO_EXPIROU_SEM_CHECKIN` (30 min sem check-in) → publica o Fato → uma Policy nova (`Policy: Abrir Cobertura por Ausência`) inicia o Workflow que cria a Necessidade Operacional correspondente.
 - Novo, adendo ao catálogo: `AUTORIZACAO_EXTERNA_EXPIROU` (48h sem resposta do convênio) → Temporal/Gatilho → Policy decide se reenvia a solicitação ou cancela a Ocorrência `pendente_autorizacao`.
- **Compensação:** cada Task com efeito relevante (grava dado, envia mensagem, gera cobrança) declara sua compensadora sempre que o efeito for reversível (`CriarLancamentoFinanceiro` compensa com `CancelarLancamentoFinanceiro`); efeitos irreversíveis (`EnviarWhatsApp` já entregue) não têm compensadora — a Task correspondente precisa ser desenhada para tolerar isso (ex.: enviar mensagem de correção em vez de tentar "desenviar").

---

## 10. Observabilidade

Toda a cadeia carrega um `correlation_id` único, originado no Evento que a disparou: `evento_id → policy_id avaliada (+resultado) → workflow_instance_id → task_id (+tentativas)`. Isso permite reconstruir, para qualquer efeito observado no sistema (uma mensagem de WhatsApp enviada, um Lançamento Financeiro criado), a cadeia causal completa até o Evento de Domínio original — sem precisar adivinhar em qual handler "isso deve ter acontecido". Esta trilha é o que efetivamente sustenta auditoria e troubleshooting nesta camada; o Evento de Domínio já era o registro de causa (ADR-TOBE-003.5, §1), o `correlation_id` só estende essa causalidade através de Policy → Workflow → Task.

---

## 11. O risco identificado — regra explícita contra vazamento de regra de negócio

> **Contrato final desta camada: Workflow e Policy apenas observam, decidem quando/quem chamar, e orquestram. Nunca conhecem regra de negócio. Quem conhece regra de negócio continua sendo Domain Service, Engine ou Validator — exatamente os mesmos já definidos nas etapas anteriores.**

Exemplo do que não pode acontecer (antipadrão) e do que deve acontecer no lugar:

| ❌ Errado (regra de negócio dentro do Workflow) | ✅ Correto (Workflow só orquestra) |
|---|---|
| A Task `CriarLancamentoFinanceiro` calcula o valor a cobrar somando duração × valor/hora dentro do próprio código da Task. | A Task `CriarLancamentoFinanceiro` chama `financeiroService.gerarLancamento(ocorrencia_id)` — é o Domain Service quem sabe calcular, a Task só invoca. |
| A Policy verifica "se o paciente está em plano X, não gerar cobrança" dentro da própria condição da Policy. | A condição da Policy é só `Fato = OCORRENCIA_CONCLUIDA` (sempre inicia o Workflow); é o Domain Service, dentro do Workflow, quem decide — usando sua própria regra já validada — se há algo a cobrar. |
| O Workflow decide, com um `if`, se deve enviar WhatsApp em português ou espanhol conforme o cadastro do paciente. | O Workflow só chama a Task `EnviarWhatsApp`; a Task delega a um serviço de mensageria que já resolve idioma/template — a Task não sabe que "idioma" existe como conceito. |

Esta tabela deve ser o critério objetivo de revisão de código para qualquer Workflow/Policy nova a partir da Etapa 5: se o revisor encontrar um cálculo, uma comparação de regra de negócio ou uma decisão específica de domínio dentro de uma Policy ou de uma Task, é sinal de que a lógica está na camada errada.

---

## 12. Adendo ao Catálogo de Eventos — Fatos de transição de Ocorrência

Formalizando §5 como adendo ao ADR-TOBE-003.5:

| Evento novo | Categoria | Natureza | Publicado por | Consequência de |
|---|---|---|---|---|
| `OCORRENCIA_CONFIRMADA` | Domínio | Fato | Motor Operacional | `ALOCACAO_CONFIRMADA` aceito pela máquina de Ocorrência |
| `OCORRENCIA_INICIADA` | Domínio | Fato | Motor Operacional | `CHECK_IN_REGISTRADO` aceito |
| `OCORRENCIA_CONCLUIDA` | Domínio | Fato | Motor Operacional | `CHECK_OUT_REGISTRADO` aceito |
| `OCORRENCIA_NAO_REALIZADA` | Domínio | Fato | Motor Operacional | `JANELA_DE_EXECUCAO_EXPIROU_SEM_CHECKIN` aplicado |
| `OCORRENCIA_CANCELADA` | Domínio | Fato | Motor Operacional | `CANCELAMENTO_SOLICITADO` ou suspensão aplicados |
| `AUTORIZACAO_EXTERNA_EXPIROU` | Temporal | Gatilho | Job agendado | vigência de 48h (parametrizável) sem `AUTORIZACAO_EXTERNA_RECEBIDA` |

A mesma regra geral (§5) se aplica, sem necessidade de enumerar aqui, às demais entidades donas de máquina de estados (Alocação Operacional, Necessidade Operacional, Situação Operacional, Bloco Operacional, Lançamento Financeiro) — cada uma publica seu próprio Fato por transição, seguindo o padrão `<ENTIDADE>_<ESTADO_ALCANÇADO>`, quando a Etapa 5 precisar de uma Policy específica sobre ela.

---

## 13. Fecho

Com Evento, Policy, Workflow e Task formalmente distintos, seus contratos de dependência explícitos (inclusive os proibidos), a idempotência e o tratamento de falha/timeout/compensação definidos, e uma barreira objetiva contra vazamento de regra de negócio, a camada de Orquestração está pronta para ser efetivamente povoada de Policies e Workflows reais na Etapa 5 — que passa a ser, em grande parte, aplicação direta deste contrato aos processos já identificados nas etapas anteriores (fechamento de faturamento, cobertura de ausência, notificações, expiração de autorização), não desenho de arquitetura nova.
