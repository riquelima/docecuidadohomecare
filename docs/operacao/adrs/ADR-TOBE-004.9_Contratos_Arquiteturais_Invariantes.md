# ADR-TOBE-004.9 — Contratos Arquiteturais (Architecture Invariants)

| | |
|---|---|
| **Status** | Proposto — último ADR antes do Architecture Freeze |
| **Fase** | AFD-COM-002 (TO BE) |
| **Etapa** | 4.9 de 8 (transversal — consolida as Etapas 1 a 4.5) |
| **Data** | 17/07/2026 |
| **Consolida** | ADR-TOBE-003, ADR-TOBE-003.5, ADR-TOBE-004, ADR-TOBE-004.5 |
| **Habilita** | Salutis Care OS — Architecture Baseline v1.0 |

---

## 1. Propósito

Os ADRs anteriores estabeleceram princípios em contexto — cada um resolvendo o problema da sua própria etapa. Este documento não cria nenhuma decisão nova: reúne as que já foram tomadas e as eleva a **invariantes** — regras que nenhuma etapa futura (Etapa 5 em diante, e qualquer funcionalidade construída depois) pode violar sem antes passar por um ADR próprio. É o contrato que impede a "erosão silenciosa" que normalmente acontece dois ou três anos depois de uma boa arquitetura ser desenhada, quando quem a decidiu já não está mais revisando cada mudança.

Dez das doze invariantes abaixo foram registradas por você; eu adicionei duas (AI-11 e AI-12) que já estavam decididas em ADRs anteriores, mas nunca tinham sido elevadas ao mesmo status formal das demais — deixá-las de fora da lista final seria inconsistente com o resto do trabalho, então as trago aqui explicitamente, sinalizadas como acréscimo.

---

## 2. As Invariantes

### AI-01 — Single Source of Truth

> Cada conceito do domínio possui exatamente uma fonte oficial. Todo outro lugar onde o dado aparece é cópia, snapshot ou relação — nunca uma segunda fonte.

Exemplos já fixados: Pessoa → identidade; Ocorrência → verdade operacional; Lançamento Financeiro → verdade financeira; Evento → causa; Estado → consequência materializada.

**Origem:** Etapa 1 (Modelo de Domínio); reforçada em cada entidade nova desde então. **O que esta invariante evita:** o padrão já documentado no AS IS de `propostas.status` × `propostas.status_comercial` — dois campos "oficiais" do mesmo conceito, nunca sincronizados de forma confiável (AFD-COM-001, §18.1).

### AI-02 — Monotonicidade

> Estados nunca retrocedem. Correções são eventos novos. Nunca overwrite.

**Origem:** ADR-TOBE-003, §2.1.

### AI-03 — Imutabilidade Estrutural

> Blocos não são editados. São versionados. Ocorrências não são reescritas.

**Origem:** ADR-TOBE-003, §4.2 (Bloco Operacional) e §4.7 (Ocorrência).

### AI-04 — Operação precede Financeiro

> Financeiro apenas observa. Nunca produz fatos operacionais.

**Origem:** ADR-TOBE-003, §2.2 e §4.10.

### AI-05 — Evento precede Estado

> Estado nunca muda sozinho. Sempre existe um Evento anterior.

**Origem:** ADR-TOBE-003.5, §1 (regra de governança) e §5 do ADR-TOBE-004.5 (Policies reagem a Fatos, nunca a Comandos).

### AI-06 — Workflow não contém regra de negócio

> Workflow apenas coordena, observa, orquestra. Nunca calcula. Nunca valida domínio.

**Origem:** ADR-TOBE-004.5, §11 (tabela errado/certo).

### AI-07 — Engines são determinísticos

> Recurrence Engine, Workflow Engine e Pricing Engine devem produzir sempre o mesmo resultado para a mesma entrada.

**Origem:** implícita desde a Etapa 3 ("engines puros, zero I/O") — nunca antes formalizada como invariante obrigatória e testável. Passa a ser exigível a partir deste ADR.

### AI-08 — Policies são independentes

> Uma Policy nunca conhece outra. Todas observam os mesmos Eventos. Isso evita efeito cascata.

**Origem:** ADR-TOBE-004.5, §2 e §6 (demonstração de múltiplas Policies reagindo ao mesmo Fato).

### AI-09 — Tasks são idempotentes

> Executar duas vezes = mesmo resultado.

**Origem:** ADR-TOBE-004.5, §8.

### AI-10 — Dependências unidirecionais

> Domínio → Eventos → Policies → Workflows → Tasks. Nunca o contrário.

**Origem:** ADR-TOBE-004.5, §4 (contratos de dependência, permitido/proibido).

### AI-11 — Propriedade única da máquina de estados *(acréscimo)*

> Cada entidade com máquina de estados tem exatamente um módulo dono. Somente ele aplica transições sobre ela.

**Origem:** ADR-TOBE-003.5, §5.5. **Por que elevar a invariante:** AI-02 e AI-05, sozinhas, garantem *como* um estado muda (nunca regride, sempre por evento) mas não garantem *quem* tem autoridade para aplicá-lo — sem AI-11, dois módulos poderiam, cada um corretamente seguindo AI-02/AI-05, competir para processar o mesmo evento de formas conflitantes.

### AI-12 — Fronteira Declarativo/Operacional *(acréscimo)*

> Nenhum consumidor operacional lê Bloco Operacional, Regra de Geração, Vínculo entre Blocos ou Situação Operacional diretamente. Todos leem exclusivamente Ocorrência.

**Origem:** ADR-TOBE-003, §2 — este foi, cronologicamente, o **primeiro** princípio formal de todo o núcleo operacional. Ficou registrado como princípio de abertura de um ADR específico, mas nunca elevado à lista final de invariantes — o que criaria uma inconsistência se esta lista final o deixasse de fora justamente por ter sido o primeiro a ser decidido.

---

## 3. Princípio do Compromisso Operacional (corolário nomeado — não é uma 13ª invariante)

> **Uma Ocorrência em `confirmada` — ou em qualquer estado posterior no seu ciclo de vida — representa um compromisso operacional já assumido entre a organização, o profissional alocado e o paciente. A partir desse ponto, ela deixa de ser apenas um dado que o sistema controla e passa a ser um compromisso que o sistema precisa preservar.** Consequências diretas: nunca é removida ou alterada automaticamente por um processo de geração/regeneração; nunca desaparece silenciosamente quando uma configuração declarativa muda; qualquer divergência entre ela e uma configuração mais recente exige decisão explícita de um coordenador — nunca resolução automática.

**Origem:** identificado formalmente durante a modelagem do BPS-003 (Geração Operacional, §4.1-b), ao decidir o comportamento de regeneração para Ocorrências já `confirmada`.

**Por que é um corolário e não uma 13ª invariante:** não introduz nenhuma regra nova sobre o sistema — é a interseção explícita de duas invariantes já existentes, nomeada porque o nome ajuda a comunicar a decisão a quem for construir os próximos processos:
- **AI-02 (Monotonicidade):** o sistema nunca regride nem desfaz silenciosamente um estado já alcançado.
- **AI-03 (Imutabilidade Estrutural):** nenhuma entidade do núcleo operacional é reescrita por um processo automatizado.

O Princípio do Compromisso Operacional é essas duas invariantes aplicadas especificamente ao instante em que uma Ocorrência ganha um compromisso de terceiros (a Alocação Operacional que a leva a `confirmada`). Fica registrado aqui — e não só no BPS-003 — porque deve orientar qualquer processo futuro que toque Ocorrências `confirmada`: BPS-004 (Execução do Atendimento), BPS-005 (Cobertura), e qualquer processo além dos 8 já listados no índice de BPS.

---

## 4. Princípio da Intervenção Operacional (corolário nomeado — não é uma 13ª invariante)

> **Nem todo evento operacional produz automaticamente uma ação subsequente. Quando o evento admitir múltiplas interpretações de negócio — isto é, quando decidir "o que fazer a seguir" exigir julgamento sobre intenção, causa ou padrão, e não apenas verificação de uma condição objetiva —, o sistema deve apenas sinalizar o evento e aguardar decisão humana, nunca presumir a interpretação mais provável.**

**Origem:** identificado formalmente durante a modelagem do BPS-005 (Cobertura/Substituição, §3), ao decidir o comportamento correto para `OCORRENCIA_NAO_REALIZADA`. Uma Ocorrência não realizada é, por si só, ambígua: pode ser um evento isolado (trânsito, imprevisto pontual) ou o primeiro sinal de um padrão (o profissional vai abandonar a escala). O sistema não tem, e não deveria fingir que tem, informação suficiente para decidir automaticamente qual das duas é verdade — presumir a segunda abriria Necessidades Operacionais desnecessárias para Ocorrências futuras; presumir a primeira poderia deixar um padrão real sem resposta. A decisão correta, nos dois casos, é sinalizar e deixar a leitura de contexto para um coordenador.

**Por que é um corolário e não uma 13ª invariante:** não restringe nenhum comportamento novo do sistema — é uma leitura mais explícita de AI-06 (Workflow/Policy não contém regra de negócio) aplicada a um tipo específico de decisão: aquela que depende de julgamento sobre intenção ou causa, não de uma regra objetiva codificável. Fica registrado aqui, e não só no BPS-005, porque complementa diretamente o Princípio do Compromisso Operacional (§3): aquele protege o que já foi decidido; este orienta o que fazer diante do que ainda não se sabe — juntos, os dois formam o mesmo equilíbrio entre automação e julgamento humano que sustenta a Business Process Layer inteira.

---

## 5. Princípio da Irreversibilidade Financeira (corolário nomeado — não é uma 13ª invariante)

> **Após a liquidação financeira (Lançamento Financeiro em `aprovado` ou `glosado`), qualquer correção deve ocorrer por eventos compensatórios — estorno, ajuste, crédito ou débito complementar —, nunca pela alteração retroativa do lançamento já liquidado.**

**Origem:** identificado formalmente durante a modelagem do BPS-007 (Pagamento), ao definir como uma correção pós-liquidação deveria ser tratada.

**Por que é um corolário e não uma 13ª invariante:** é a mesma leitura já aplicada ao Princípio do Compromisso Operacional (§3), agora um nível acima — sobre o núcleo Financeiro em vez do Operacional:
- **AI-02 (Monotonicidade):** um Lançamento Financeiro `aprovado`/`glosado` é terminal (ADR-TOBE-004 §7.2, linha "qualquer evento → Não"); nenhuma transição de volta existe, nem deveria.
- **AI-03 (Imutabilidade Estrutural):** o Lançamento já liquidado nunca é reescrito — uma correção nasce como um **novo** Lançamento Financeiro (compensatório, referenciando o original), nunca como um `UPDATE` sobre o existente. O mesmo padrão já usado para Bloco Operacional (nova versão) e Alocação Operacional (nova Alocação, substituída preservada).

Fica registrado aqui — e não só no BPS-007 — porque o domínio financeiro costuma sofrer pressão real por "só ajustar o valor" ou "corrigir o lançamento", justamente onde a tentação de violar Monotonicidade/Imutabilidade é mais forte. Nomear o princípio explicitamente dá a quem for implementar ou revisar código financeiro um critério objetivo para recusar esse tipo de pedido sem precisar reconstruir o raciocínio de AI-02/AI-03 toda vez.

---

## 6. Nota à parte — Nomenclatura (convenção, não invariante)

A diretriz de nomenclatura (entidades de domínio em português, componentes técnicos em inglês quando idiomático — ADR-TOBE-003, §4.1) permanece registrada, mas deliberadamente **fora** da lista de invariantes: sua violação gera inconsistência de leitura, não quebra estrutural do sistema. Ainda assim, ela é testável (ver Architecture Fitness Tests, AT-044/AT-045) e deve ser tratada com o mesmo rigor de revisão — só não com o mesmo peso de "isto quebra a arquitetura" que as doze invariantes acima carregam.

---

## 7. O que muda a partir de agora

Nenhuma. Esse é o ponto. As doze invariantes acima já eram, cada uma, uma decisão em vigor desde o ADR onde foram tomadas — este documento não introduz restrição nova ao que já foi desenhado. O que muda é o processo: a partir deste ADR, qualquer funcionalidade futura (Etapa 5 em diante) que precise violar uma destas doze regras deixa de ser uma decisão de implementação e passa a exigir um ADR próprio, avaliado com o mesmo rigor desta sequência — nunca um ajuste silencioso feito "só desta vez". O mesmo vale para o Princípio do Compromisso Operacional (§3), o Princípio da Intervenção Operacional (§4) e o Princípio da Irreversibilidade Financeira (§5): são leituras mais explícitas de regras já vigentes, não novas restrições a serem questionadas isoladamente.
