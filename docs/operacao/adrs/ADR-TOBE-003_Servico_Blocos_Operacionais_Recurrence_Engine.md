# ADR-TOBE-003 — Serviço, Blocos Operacionais e Recurrence Engine (Núcleo Operacional)

| | |
|---|---|
| **Status** | **Aprovado**, com adendo (§2.1 Monotonicidade Operacional, §2.2 Direção Única Operação→Financeiro) |
| **Fase** | AFD-COM-002 (Arquitetura Funcional do Fluxo Comercial — TO BE) |
| **Etapa** | 3 de 8 — Serviço / Blocos Operacionais |
| **Data** | 17/07/2026 |
| **Depende de** | AFD-COM-001 (AS IS), Etapa 1 (Modelo de Domínio), Etapa 2 (Fluxo Comercial) |
| **Bloqueia** | Etapa 4 (Máquina de Estados), Etapa 5 (Workflow Engine) |

> Nota de escopo: este documento consolida decisões de arquitetura. Não contém código, schema físico (isso é Etapa 6) nem plano de migração (Etapa 8).

---

## 1. Contexto

A Etapa 1 definiu o Bloco Operacional como a unidade atômica e universal de configuração de cuidado, e a Etapa 2 fechou o fluxo comercial que produz o Contrato e o Serviço. Esta etapa responde à pergunta central do projeto: como o mesmo modelo de dados sustenta qualquer combinação de escala, profissional e regra operacional — hoje e no futuro — sem jamais exigir alteração estrutural (migration, novo enum, novo tipo fixo).

A resposta chegou em duas partes na rodada anterior: (1) o Bloco Operacional deve ser puramente declarativo (Princípio 5), e (2) um interpretador dedicado — o Recurrence Engine — traduz essa declaração em fatos concretos. Este ADR formaliza esse desenho, incorpora os ajustes conceituais aprovados e resolve as lacunas de nomenclatura e de modelo identificadas na revisão.

---

## 2. Princípio Arquitetural — Ocorrência como Fronteira Declarativo/Operacional

> **Toda entidade à esquerda da Ocorrência descreve intenção/configuração (modelo declarativo). Toda entidade à direita da Ocorrência representa execução ou consumo (modelo operacional). A Ocorrência é a fronteira entre esses dois mundos e constitui a única fonte de verdade operacional.**

**Contexto da decisão.** Sem essa fronteira explícita, é natural que módulos futuros (Escala, Financeiro, Indicadores, Check-in) comecem a ler Bloco Operacional diretamente "porque é mais rápido" — replicando exatamente o problema que a AFD-COM-001 documentou no núcleo Comercial (RN-02, "Lead nunca calcula preço nem cria Paciente/Contrato/Proposta/EC diretamente").

**Decisão.** Nenhum consumidor operacional (Escala, Check-in, Financeiro, Indicadores, e qualquer integração futura) pode ler Bloco Operacional, Janela, Regra de Geração, Vínculo entre Blocos ou Situação Operacional diretamente. Todos leem exclusivamente Ocorrência (e, quando precisam de quem está responsável, Alocação Operacional).

**Consequências.**
- Positivo: o lado declarativo pode evoluir livremente (novos tipos de Regra, novos Vínculos) sem jamais quebrar um consumidor — o "contrato" entre os dois mundos é sempre a mesma Ocorrência.
- Positivo: dá um único ponto de auditoria e de performance a otimizar — quem falar de "quantos plantões em aberto" está sempre falando de Ocorrência, nunca de uma leitura ad-hoc de Bloco.
- Negativo/custo: qualquer informação declarativa que um consumidor precise (ex.: "qual a prioridade deste Bloco") tem que ser copiada para a Ocorrência no momento da geração — isso é aceitável e intencional (é o mesmo princípio de Snapshot Comercial já usado no núcleo Comercial: a Ocorrência carrega uma fotografia do que era necessário, não uma referência viva ao Bloco).

Este princípio se torna a regra de aceitação de qualquer novo módulo operacional a partir de agora.

### 2.1 Princípio da Monotonicidade Operacional (adendo aprovado)

> **Uma entidade do núcleo operacional nunca regride de estado. O tempo, para uma Ocorrência, uma Alocação Operacional ou uma Necessidade Operacional, só corre para a frente. Correção de um fato já registrado nunca é feita por regressão de estado — sempre por evento compensatório, cancelamento, nova Ocorrência ou nova versão.**

Concretamente: `concluida → em_execucao` e `em_execucao → prevista` são transições que **não existem** em nenhuma máquina de estados deste núcleo, sob nenhuma circunstância — nem para "corrigir um erro de operador". Se um check-in foi registrado por engano, a correção é um evento compensatório (`CHECK_IN_REVERTIDO`, por exemplo) que leva a Ocorrência a `cancelada` e, se necessário, uma nova Ocorrência é gerada — nunca um `UPDATE` que force o status de volta a `confirmada`.

**Por que isso é uma regra e não apenas boa prática:** é o mesmo princípio usado em sistemas distribuídos para evitar reprocessamento inconsistente — qualquer consumidor assíncrono (BI, notificação, integração externa) pode assumir com segurança que, uma vez visto um estado mais avançado, nunca precisará "desfazer" sua leitura anterior. Isso simplifica drasticamente auditoria, sincronização e qualquer integração que consuma eventos deste núcleo fora de ordem ou com atraso.

Esta regra generaliza e formaliza a imutabilidade estrutural já definida para a Ocorrência (§4.7) — lá a regra cobria os *atributos* (data, horário, Bloco de origem); aqui ela cobre o *status*.

### 2.2 Princípio da Direção Única Operação → Financeiro (adendo aprovado)

> **A Operação gera fatos. O Financeiro consome fatos. A Operação nunca consulta o Financeiro para decidir se pode agir.**

Isso complementa a regra de "Financeiro consumidor" já registrada em §4.10, tornando-a uma restrição de fluxo, não só de escrita: nenhum estágio do Generation Pipeline, nenhuma transição de Ocorrência e nenhuma Alocação Operacional pode ter como pré-condição uma consulta ao estado de um Lançamento Financeiro (ex.: "só gera a Ocorrência se a fatura anterior estiver paga" é uma regra **proibida** neste desenho).

**Por que isso importa mais do que parece:** permitir essa consulta na direção inversa criaria uma dependência circular entre os dois núcleos — a Operação passaria a depender do Financeiro para existir, e o Financeiro já depende da Operação para ter o que consumir. Regra de negócio que hoje pareça exigir isso (ex.: "suspender atendimento por inadimplência") deve ser modelada como o Financeiro *publicando um evento* que a Operação está livre para reagir a ele criando uma Situação Operacional de suspensão — a causalidade continua sendo Operação reage a fato, nunca Operação pergunta e espera resposta síncrona do Financeiro.

---

## 3. Diagrama Conceitual Atualizado

```mermaid
flowchart TB
 subgraph DECL["MUNDO DECLARATIVO — intenção e configuração"]
 PES[Pessoa] --> CTR[Contrato] --> SRV[Serviço] --> BLC[Bloco Operacional]
 BLC --> JAN[Janela de Atendimento]
 BLC --> REG[Regra de Geração]
 BLC --> VIN[Vínculo entre Blocos]
 SIT[Situação Operacional] -. afeta vigência.-> BLC
 end

 subgraph PIPE_BOX["FRONTEIRA"]
 PIPE[["Generation Pipeline"]]
 end

 subgraph OPER["MUNDO OPERACIONAL — execução e consumo"]
 OCO[("Ocorrência")]
 NEC[Necessidade Operacional]
 ALO[Alocação Operacional]
 ESC[Escala / Kanban]
 CHK[Check-in / Check-out]
 FIN[Lançamento Financeiro]
 IND[Indicadores]

 OCO -. gap detectado.-> NEC
 NEC -- resolve --> ALO
 OCO --> ALO
 OCO --> ESC
 OCO --> CHK
 ALO --> FIN
 OCO --> FIN
 OCO --> IND
 ALO --> IND
 end

 BLC --> PIPE
 JAN --> PIPE
 REG --> PIPE
 VIN --> PIPE
 SIT --> PIPE
 PIPE ==> OCO
```

A linha pontilhada de Situação Operacional para Bloco Operacional é deliberada: ela não edita o Bloco, apenas altera o que o Pipeline enxerga como vigente no momento da geração.

---

## 4. Modelo de Entidades Refinado

### 4.1 Diretriz de nomenclatura (nova, resolve os pontos 3 e 7 do pedido)

Antes de nomear cada entidade, fixo uma diretriz única, para não decidir caso a caso:

> **Entidades de domínio (o que a operação de Home Care realmente é) recebem nome em português — a língua real de quem opera o sistema. Componentes técnicos de infraestrutura (motores, pipelines, mecanismos de processamento) podem manter nome em inglês quando esse é o termo já consagrado em engenharia.**

Por isso: `Ocorrência`, `Alocação Operacional`, `Situação Operacional`, `Bloco Operacional`, `Vínculo entre Blocos` e `Necessidade Operacional` ficam em português. `Recurrence Engine` e `Generation Pipeline` ficam em inglês, no mesmo espírito em que o AS IS já nomeia `Workflow Engine` e `Pricing Engine`. Essa diretriz resolve de forma consistente as duas propostas de renomeação (Situação Operacional → Mutation; Alocação → Assignment) sem precisar julgar cada uma isoladamente — ver justificativa detalhada em 4.6 e 4.8.

### 4.2 Bloco Operacional

Responsabilidade: descrever declarativamente uma necessidade de cuidado. Nunca sabe como vira agenda.

Campos: `categoria_profissional_id`, `especialidade` (opcional), `cobertura` (conjunto livre de dias), `quantidade_profissionais`, `padrao_recorrencia`, `vigencia_inicio`, `vigencia_fim` (nulo = indeterminado), `prioridade`, `observacoes`, `template_operacional_origem_id` (opcional, só histórico de preenchimento inicial), `versao`, `bloco_anterior_id` (self-reference, preenchido quando esta versão substitui uma anterior).

Regra: toda edição gera nova versão — nunca sobrescreve (mesmo padrão de Cenário/Estudo Comercial já validado no núcleo Comercial).

### 4.3 Janela de Atendimento

Responsabilidade: um período de horário dentro de um dia da semana, associado a um Bloco.

Campos: `bloco_operacional_id`, `dia_semana` (ou "todos"), `hora_inicio`, `hora_fim`.

Resolve, por composição (N linhas), qualquer combinação de horário quebrado, dois períodos no mesmo dia, ou perfis diurno/noturno — sem exigir campo estrutural novo.

### 4.4 Regra de Geração (ajuste obrigatório: `prioridade` e `ordem_execucao`)

Responsabilidade: condição declarativa e composável que qualifica quando uma Ocorrência nasce.

Campos: `bloco_operacional_id`, `tipo` (catálogo: `dias_uteis_apenas`, `feriados_apenas`, `calendario_municipal`, `requer_autorizacao`, `alternancia_profissionais`, `condicional_localizacao`, extensível), `parametros` (JSON específico do tipo), `comportamento_se_nao_atendida` (catálogo: `pular` | `gerar_pendente` | `gerar_com_alerta`), **`prioridade`** (inteiro — desempate), **`ordem_execucao`** (inteiro — ordem de avaliação).

**Como o Recurrence Engine avalia múltiplas regras com precedência diferente:**

1. As regras de um Bloco são ordenadas por `ordem_execucao` crescente antes da avaliação — isso define a sequência, não a importância.
2. Cada regra é avaliada nessa sequência. Se o `comportamento_se_nao_atendida` de uma regra é `pular`, a avaliação das regras seguintes daquela data é interrompida (curto-circuito) — não adianta continuar avaliando um dia que já foi descartado.
3. Se duas ou mais regras avaliam a **mesma data** com comportamentos diferentes e nenhuma delas é `pular` (ex.: uma diz `gerar_com_alerta`, outra diz `gerar_pendente`), a `prioridade` mais alta decide qual comportamento final prevalece.
4. Em caso de empate total (`ordem_execucao` e `prioridade` iguais), o desempate final é a ordem de criação da regra (`created`), garantindo resultado determinístico sempre — nunca depende da ordem de leitura do banco.

Essa é uma decisão nova, motivada diretamente pelo seu apontamento: sem uma regra de desempate explícita, duas Regras de Geração conflitantes produziriam resultado não determinístico entre execuções do Pipeline, o que é inaceitável para algo que gera Ocorrências faturáveis.

### 4.5 Vínculo entre Blocos (ajuste obrigatório: tipo `mutuamente_exclusivo`)

Responsabilidade: relação declarativa entre dois Blocos.

Campos: `bloco_origem_id`, `bloco_destino_id`, `tipo` (catálogo: `exige_coexistencia`, `habilita_supervisiona`, **`mutuamente_exclusivo`**), `comportamento_se_violado` (catálogo: `bloqueia` | `gera_pendente_conflito` | `apenas_alerta` — mesmo vocabulário de comportamento já usado nas Regras de Geração, por consistência).

**Como `mutuamente_exclusivo` é validado — nos dois momentos, por desenho:**

| Momento | O que é checado | Por quê não basta checar só um dos dois |
|---|---|---|
| **Ativação do Serviço/Bloco** (validação estrutural) | Se dois Blocos com Vínculo `mutuamente_exclusivo` têm vigência sobreposta no momento da ativação, a ativação é bloqueada. | Impede o erro óbvio: cadastrar Internação Hospitalar e Atendimento Domiciliar como dois Blocos ativos e sobrepostos desde o início. |
| **Generation Pipeline, estágio "Validação de vínculos"** (a cada geração) | Antes de materializar cada Ocorrência, o Pipeline reconfirma que nenhum Vínculo `mutuamente_exclusivo` está violado **considerando as Situações Operacionais vigentes naquele instante**. | Uma Situação Operacional pode alterar vigências **depois** da ativação (ex.: uma Situação de ampliação estende um Bloco para um período que agora colide com outro). A checagem de ativação, sozinha, não veria esse conflito nascer mais tarde. |

Quando a checagem do Pipeline encontra uma violação, o comportamento segue o `comportamento_se_violado` do Vínculo — por padrão recomendo `gera_pendente_conflito`, que materializa a Ocorrência com status de pendência em vez de simplesmente silenciar o conflito, preservando visibilidade para um coordenador resolver.

### 4.6 Situação Operacional (avaliação de nomenclatura — mantida)

Você pediu para eu avaliar `Operational Mutation` como alternativa. Considerei três opções antes de decidir:

| Nome avaliado | Por que foi descartado / mantido |
|---|---|
| `Operational Mutation` (Mutação Operacional) | **Descartado.** Em engenharia, "mutation" carrega conotação forte de alteração *in-place* (mutação de estado, GraphQL mutation, mutabilidade de objeto). Isso entra em contradição direta com o próprio princípio que esta entidade deveria comunicar: ela nunca sobrescreve nada, é sempre um registro adjacente com vigência própria. Usar esse nome arrisca um desenvolvedor futuro assumir semântica de sobrescrita justamente na entidade cujo propósito é evitar sobrescrita. |
| `Intercorrência Operacional` | **Descartado.** Termo mais preciso e com boa ressonância clínica, mas semanticamente estreito: "intercorrência" sugere algo adverso/negativo. Não descreve bem uma `ampliação` (aumento deliberado de cobertura, evento positivo) ou uma `substituição` planejada (ex.: troca programada de terapia). |
| `Situação Operacional` (atual) | **Mantido.** É o termo mais neutro dos três — comporta tanto eventos adversos (suspensão por internação) quanto eventos neutros/positivos (ampliação, substituição planejada) sob o mesmo guarda-chuva, sem insinuar nada sobre a direção da mudança nem sobre como ela é implementada. |

**Decisão:** mantenho `Situação Operacional`, e formalizo como regra explícita (não apenas convenção): *uma Situação Operacional nunca edita um Bloco Operacional — é sempre um registro adjacente, com vigência própria, referenciando o Bloco que afeta.*

Campos: `bloco_afetado_id`, `tipo` (catálogo: `suspensao`, `substituicao`, `reducao`, `ampliacao`, `afastamento`, extensível), `vigencia_inicio`, `vigencia_fim` (nulo = indeterminado até novo registro encerrar), `bloco_substituto_id` (nulo, exceto quando `tipo=substituicao`), `motivo`, `origem_evento_id` (opcional — referência a um fato externo, ex.: um futuro "Evento Clínico" de Internação Hospitalar).

### 4.7 Ocorrência (ajuste obrigatório: imutabilidade formal)

> **Regra arquitetural formal:** uma Ocorrência nunca tem seus atributos estruturais (data, horário, Bloco de origem, origem) alterados retroativamente. Qualquer correção gera cancelamento, uma nova Ocorrência, ou um evento complementar — nunca um UPDATE sobre o fato original.

Campos: `bloco_operacional_id`, `data`, `hora_inicio`, `hora_fim`, `status` (ver seção 6), `origem_geracao` (referência ao Bloco/Situação que a produziu, para rastreabilidade), `necessidade_operacional_id` (nulo — preenchido só se nasceu de um processo de preenchimento de gap, ver 4.9).

Por que isso precisa ser regra e não só boa prática: Ocorrência é o dado que alimenta faturamento e auditoria. Se ela pudesse ser editada retroativamente, qualquer glosa ou disputa contratual perderia a prova do que de fato foi programado/executado — o mesmo raciocínio que já sustenta o Snapshot Comercial imutável da Proposta (ADR-D021 no AS IS).

### 4.8 Alocação Operacional (evolução do agregado — antes "Alocação")

Você propôs avaliar se ela deveria virar um agregado mais rico chamado `Assignment`. Concordo que a responsabilidade precisa crescer — um simples vínculo N:1 Profissional↔Ocorrência não suporta aceite, substituição rastreável ou prioridade entre candidatos. Onde discordo é só no nome: pela diretriz de nomenclatura da seção 4.1, mantenho o termo em português — **Alocação Operacional** — em vez de `Assignment`. A razão prática, não só estilística: a AFD-COM-001 já registrou como achado (§18.1) que vocabulários mistos/paralelos no mesmo domínio (ex.: `status` vs `status_comercial`) foram fonte real de confusão no AS IS; introduzir inglês e português concorrendo para o mesmo conceito de negócio reproduziria esse mesmo risco no núcleo mais crítico do TO BE.

Campos do agregado expandido: `profissional_id`, `ocorrencia_id`, `funcao_exercida` (pode divergir da categoria do Bloco em flexibilizações pontuais), `origem_alocacao` (catálogo: `automatica_pipeline`, `manual_coordenador`, `autoatendimento_profissional`, `cobertura_emergencial`), `alocacao_substituida_id` (self-reference, preenchida quando esta Alocação substitui outra — a substituída não é apagada, só transita de status), `status` (`proposta → aceita/recusada → confirmada → concluida`, mais `substituida` como estado terminal alternativo), `prioridade` (para desempate entre candidatos concorrentes), `observacoes`.

Nota deliberada: não incluí um campo `auditoria` na entidade — auditoria é responsabilidade do Evento de Domínio transversal, já definido na Etapa 1. Duplicar um mecanismo de log dentro da própria Alocação reproduziria exatamente o problema de "dois lugares para a mesma verdade" que este projeto inteiro está tentando eliminar.

**Invariante:** em um dado instante, uma Ocorrência tem no máximo uma Alocação Operacional em status `confirmada`. Alocações substituídas permanecem no histórico, nunca são removidas.

### 4.9 Necessidade Operacional (ponto 9 — análise do gap)

**Existe um gap real, mas não do tamanho que a pergunta original sugere.** Uma Ocorrência sem Alocação confirmada já é, por definição, uma vaga em aberto — isso pode ser obtido por uma consulta simples (`Ocorrências onde alocações_confirmadas < quantidade_exigida do Bloco`), sem exigir uma entidade nova. Criar uma entidade que armazenasse esse "está em aberto" como um fato próprio duplicaria a verdade que já vive em Ocorrência + Alocação — exatamente o padrão de vocabulário paralelo que a AFD-COM-001 documentou como problema recorrente no AS IS (`propostas.status` × `propostas.status_comercial`, nunca sincronizados de forma confiável).

**Onde a entidade se justifica de fato:** no roadmap já declarado para o Salutis Care OS existe uma coordenadora virtual capaz de "localizar cuidadoras" e "realizar coberturas" — isso é um **processo** (publicar a vaga, convidar candidatos, registrar aceites concorrentes, fechar quando preenchida), não um simples contador. Um processo com estado próprio não pode viver como projeção calculada — projeções não guardam "convite enviado a 3 candidatos, 1 já aceitou".

**Decisão:** criar `Necessidade Operacional`, mas com responsabilidade estreita — ela não é a fonte da verdade sobre "existe vaga", é a orquestradora do **processo de preenchimento** de uma vaga já detectada.

- **Responsabilidades:** representar um gap sendo ativamente trabalhado (uma ou mais Ocorrências futuras do mesmo Bloco sem Alocação); coordenar divulgação/convite a candidatos; registrar aceites concorrentes; produzir a(s) Alocação(ões) Operacional(is) resultante(s) quando resolvida.
- **Ciclo de vida:** `aberta → em_divulgacao → em_negociacao → preenchida` (ou `expirada` / `cancelada` como estados terminais alternativos).
- **Relacionamento com Ocorrência:** 1 Necessidade Operacional pode cobrir 1..N Ocorrências (ex.: uma vaga recorrente para "as próximas 8 terças-feiras" do mesmo Bloco).
- **Relacionamento com Alocação Operacional:** ao ser preenchida, gera 1..N Alocações (uma por Ocorrência coberta) com `origem_alocacao = automatica_pipeline` ou conforme o canal de preenchimento, e se fecha.
- **Regra de reconciliação (evita duplicidade de fonte):** se todas as Ocorrências que uma Necessidade Operacional cobre já tiverem Alocação confirmada por qualquer via — inclusive uma alocação manual feita por um coordenador fora do fluxo de divulgação — um reconciliador (rodando após cada mudança de Alocação, no mesmo espírito dos `rollback`/`recovery` já usados no Workflow Engine do AS IS) fecha automaticamente a Necessidade como `preenchida`. A Necessidade nunca é a fonte da verdade sobre se a vaga está aberta; ela apenas reage a essa verdade.
- **Impacto na Escala:** a tela de Escala/Kanban passa a exibir tanto Ocorrências já alocadas quanto Necessidades Operacionais em aberto, permitindo ao coordenador agir diretamente sobre o gap sem precisar primeiro localizar manualmente quais Ocorrências estão descobertas.

### 4.10 Lançamento Financeiro

> **Regra arquitetural formal: o Financeiro é consumidor da operação. Nunca produz ou altera fatos operacionais.**

Campos: `ocorrencias_ids` (N referências), `status` próprio (`pendente → faturado → aprovado/glosado`), `valor`, `centro_custo_id`, `responsabilidade_financeira_id`.

**Como isso preserva o desacoplamento:** Lançamento Financeiro só lê Ocorrência e Alocação por relação — nunca escreve de volta nelas. Uma glosa (rejeição de cobrança) é um fato do **Lançamento Financeiro**, não da Ocorrência: a Ocorrência continua registrando fielmente "isto foi programado/executado assim", independentemente de o Financeiro depois decidir não pagar por ela. Isso é a mesma "Regra de Ouro" que já rege o núcleo Comercial (Serviço nunca calcula preço; quem calcula é o Pricing Engine) — aqui, o Financeiro nunca decide o que aconteceu operacionalmente, só decide o que fazer financeiramente com o que já aconteceu.

---

## 5. Generation Pipeline

Estrutura em 8 estágios, cada um com responsabilidade única e podendo falhar/pausar isoladamente — o mesmo racional de resiliência que já existe no Workflow Engine do AS IS (rollback LIFO por etapa, recuperação explícita via diálogo dedicado), agora aplicado à geração operacional.

```mermaid
flowchart LR
 E1[1. Carregamento do Bloco] --> E2[2. Validação estrutural]
 E2 --> E3[3. Validação de vínculos]
 E3 --> E4[4. Aplicação de Situações vigentes]
 E4 --> E5[5. Avaliação das Regras de Geração]
 E5 --> E6[6. Expansão temporal]
 E6 --> E7[7. Materialização das Ocorrências]
 E7 --> E8[8. Persistência]
```

| Estágio | Responsabilidade | Observação |
|---|---|---|
| **1. Carregamento do Bloco** | Ler o Bloco Operacional na versão vigente, com suas Janelas associadas. | Só leitura — nenhuma decisão ainda. |
| **2. Validação estrutural** | Confirmar que o Bloco está internamente consistente (vigência válida, quantidade > 0, categoria existente no catálogo). | Falha aqui interrompe toda a geração daquele Bloco — não faz sentido prosseguir com dado inválido. |
| **3. Validação de vínculos** | Checar `exige_coexistencia`, `habilita_supervisiona` e `mutuamente_exclusivo` contra o estado atual de outros Blocos do mesmo Serviço/Contrato. | É aqui que a checagem dinâmica de `mutuamente_exclusivo` (seção 4.5) acontece a cada geração, não só na ativação. |
| **4. Aplicação de Situações Operacionais vigentes** | Resolver, para o horizonte de geração, quais dias estão sob suspensão, substituição, redução ou ampliação. | Produz um "calendário efetivo" temporário do Bloco — não altera o Bloco. |
| **5. Avaliação das Regras de Geração** | Aplicar, em `ordem_execucao`, cada Regra sobre o calendário efetivo, decidindo pular/gerar-pendente/gerar-com-alerta por data (seção 4.4). | Estágio mais extensível — novo tipo de regra = novo handler aqui, sem tocar nos demais estágios. |
| **6. Expansão temporal** | A partir da recorrência + Janelas + calendário efetivo já filtrado, calcular as datas/horários concretos dentro do horizonte rolante (ex.: 60–90 dias). | Puramente combinatório, sem I/O. |
| **7. Materialização das Ocorrências** | Montar os objetos de Ocorrência (ainda em memória) com todos os atributos resolvidos — status inicial incluído (`prevista`, `pendente_supervisao` ou `pendente_autorizacao`, conforme os estágios anteriores). | Ainda não grava nada. |
| **8. Persistência** | Gravar as novas Ocorrências, idempotente (não duplica uma Ocorrência já existente para a mesma data/Bloco) e publicar o Evento de Domínio correspondente. | Única etapa com escrita — mantém o restante do pipeline puro e testável. |

**Benefícios da arquitetura em pipeline** (a favor de um único método monolítico "gerarOcorrencias()"):

- Cada estágio é testável isoladamente, com entrada e saída conhecidas — muito mais fácil escrever teste automatizado por regra de negócio do que para uma função gigante.
- Novo requisito futuro (ex.: "8.5 verificação de disponibilidade orçamentária antes de persistir") entra como novo estágio, sem reescrever os sete anteriores.
- Cada estágio pode ser observado/logado individualmente — quando uma geração produzir um resultado inesperado, dá para saber exatamente em qual estágio a decisão foi tomada, em vez de depurar uma função de centenas de linhas (o mesmo problema que a AFD-COM-001 já registrou como risco em `workflowExecutor.js`, um arquivo monolítico de 2.691 linhas).
- Abre caminho natural para paralelização futura (estágios 1–7 puros podem rodar para múltiplos Blocos em paralelo; só o estágio 8 precisa de coordenação de escrita).

---

## 6. Estados da Ocorrência

```mermaid
stateDiagram-v2
 [*] --> prevista
 prevista --> pendente_supervisao: vínculo habilita_supervisiona não satisfeito
 prevista --> pendente_autorizacao: regra requer_autorizacao pendente
 prevista --> confirmada: Alocação Operacional confirmada
 pendente_supervisao --> confirmada: vínculo satisfeito + Alocação confirmada
 pendente_autorizacao --> confirmada: autorização registrada
 confirmada --> em_execucao: check-in
 em_execucao --> concluida: check-out
 em_execucao --> nao_realizada: check-out não ocorreu
 confirmada --> cancelada: cancelamento antes da execução
 prevista --> cancelada: Bloco suspenso/substituído antes da execução
 concluida --> [*]
 nao_realizada --> [*]
 cancelada --> [*]
```

Nenhuma dessas transições reescreve os atributos estruturais definidos na seção 4.7 — todas mudam apenas o `status`.

---

## 7. Relação Bloco → Pipeline → Ocorrência → Assignment(Alocação) → Financeiro

```mermaid
flowchart LR
 BLC[Bloco Operacional\nrascunho declarativo] --> PIPE[[Generation Pipeline\n8 estágios]]
 PIPE --> OCO1[Ocorrência\nprevista]
 OCO1 -->|sem cobertura suficiente| NEC[Necessidade Operacional\naberta]
 NEC -->|preenchida| ALO[Alocação Operacional\nconfirmada]
 OCO1 -->|Alocação direta| ALO
 ALO --> OCO2[Ocorrência\nconfirmada → em_execucao → concluída]
 OCO2 --> FIN[Lançamento Financeiro\npendente → faturado → aprovado/glosado]
 OCO2 --> IND[Indicadores]
 ALO --> IND
```

Esta é a trilha completa que qualquer atendimento percorre, independentemente de qual combinação de escala/profissional/regra o originou — a mesma trilha vale para um Bloco 24x7 ou para um Bloco de fisioterapia duas vezes por semana.

---

## 8. Justificativas Arquiteturais Consolidadas

- **Ocorrência como fronteira (§2):** isola o custo de mudança do lado declarativo (que vai crescer bastante nas próximas etapas) do lado operacional (que precisa de estabilidade para Escala/Financeiro/Indicadores funcionarem sem retrabalho a cada novo tipo de regra).
- **`mutuamente_exclusivo` validado duas vezes (§4.5):** vigências podem mudar depois da ativação via Situação Operacional — validar só na ativação deixaria uma janela de inconsistência silenciosa.
- **Situação Operacional mantém o nome (§4.6):** evita a ambiguidade semântica de "mutation" (sugere sobrescrita) e a estreiteza de "intercorrência" (sugere só eventos adversos).
- **Regras de Geração ganham `prioridade`/`ordem_execucao` (§4.4):** sem desempate explícito, o resultado da geração deixaria de ser determinístico — inaceitável para um dado que sustenta faturamento.
- **Generation Pipeline em 8 estágios (§5):** troca uma função monolítica por unidades testáveis e observáveis isoladamente, evitando reproduzir o padrão de risco já documentado no `workflowExecutor.js` do AS IS.
- **Imutabilidade formal da Ocorrência (§4.7):** sem ela, qualquer correção apagaria a prova do que foi de fato programado/executado, enfraquecendo auditoria e defesa em disputas de faturamento.
- **Alocação Operacional como agregado rico, nome mantido em português (§4.8):** a riqueza (aceite, substituição rastreável, prioridade) é necessária para o roadmap de app do profissional; o nome em português evita reproduzir o padrão de vocabulário misto já identificado como problema no AS IS.
- **Necessidade Operacional como processo, não como armazenamento do gap (§4.9):** preserva Single Source of Truth (o gap em si sempre vem de Ocorrência + Alocação); a entidade nova existe só para sustentar o processo de preenchimento que o roadmap de IA operacional já promete.
- **Financeiro como consumidor puro (§4.10):** replica a "Regra de Ouro" que já protege o núcleo Comercial, agora estendida ao núcleo Operacional — nenhum módulo a jusante pode reescrever um fato operacional.

---

## 9. Riscos, Trade-offs e Impactos Futuros

| Risco / trade-off | Observação |
|---|---|
| Volume de Ocorrências materializadas em escala (milhares de pacientes × múltiplos Blocos × horizonte de 60–90 dias) | Exige particionamento/índices adequados desde o desenho do schema (Etapa 6) e geração incremental (só o delta, nunca regeneração completa a cada mudança). |
| Necessidade Operacional pode dessincronizar do estado real se o reconciliador falhar silenciosamente | Precisa de uma rotina de reconciliação periódica (não só reativa a eventos) como rede de segurança — mesmo racional do `RN-24` do AS IS ("rollback nunca é garantia atômica, é mitigação"). |
| Validação de `mutuamente_exclusivo` a cada geração pode ficar cara em alto volume se implementada de forma ingênua (O(n²) entre Blocos) | Etapa 6 precisa prever índice/pré-cálculo dedicado para esse tipo de checagem, não uma varredura completa a cada execução do Pipeline. |
| Alocação Operacional rica (aceite/confirmação) antecipa campos para uma funcionalidade (app do profissional) que ainda não existe | A entidade precisa suportar esses campos "vazios"/não usados hoje sem forçar preenchimento prematuro — evitar que a ausência do app vire justificativa para pular a modelagem correta agora. |
| Regras de Geração com `prioridade` e `ordem_execucao` têm duas dimensões de precedência | Risco de configuração confusa para quem cadastra as regras; a Etapa 6/7 deveria prever uma visualização clara ("nesta ordem, com este resultado") para quem configura, não só para quem lê o banco. |
| Diretriz de nomenclatura PT/EN (§4.1) | Precisa de um glossário formal mantido junto da documentação, para não se perder à medida que novas entidades entrarem nas próximas etapas. |

---

## 10. Decisões em Aberto para a Etapa 4

- A máquina de estados completa do próprio **Serviço** (Preparação → Ativo → Suspenso → Encerrado, mencionada na Etapa 2) ainda não foi detalhada formalmente.
- O ciclo de vida de **Necessidade Operacional** (§4.9) precisa virar uma máquina de estados formal na Etapa 4, já que agora é uma entidade com estado próprio, não apenas uma projeção.
- A máquina de estados de **Bloco Operacional** (rascunho/ativo/encerrado/substituído, versionamento) também precisa ser formalizada.

Este documento fecha a consolidação da Etapa 3. Aguardo sua validação antes de avançar para a Etapa 4 — Máquina de Estados.
