# Salutis Care OS — BPS Template & Contrato Padrão (v1.2)

Este documento formaliza o padrão que todo Business Process Specification segue a partir de agora. Substitui o contrato de 10 seções usado no BPS-001 original pelo refinamento de 14 seções abaixo — o BPS-001 já foi atualizado para este padrão (ver `BPS-001_Jornada_Comercial.md`).

**Revisão v1.2 (17/07/2026):** formaliza que `jornada_origem_id` é uma relação N:1 (uma jornada tem no máximo uma origem, mas pode originar várias filhas — o grafo entre jornadas é um DAG, não uma árvore rígida) e recomenda registrar a **Consistência Esperada** de cada evento publicado a partir do BPS-003. Nenhuma das 14 seções mudou de nome ou de posição — são refinamentos aditivos, não uma reestruturação.

---

## O contrato de 14 seções

| # | Seção | O que responde |
|---|---|---|
| 0 | **Escopo e Invariantes** | Início e fim do processo; quais entidades pode alterar; quais não pode tocar; quais invariantes (AI-01…AI-12) são especialmente relevantes aqui. |
| 1 | Objetivo | Qual problema de negócio o processo resolve. |
| 2 | Evento Inicial | Qual Fato dispara a primeira Policy do processo. |
| 3 | Policies Envolvidas | Quem reage, a quê, sob qual condição, iniciando qual Workflow. |
| 4 | Workflow | Fluxo declarativo — sequência de Tasks por Workflow, Gates aplicados. |
| 5 | Tasks | Cada Task, sua idempotency key, o que ela chama. |
| 6 | Estados Afetados | Quais máquinas de estado sofrem transição, de onde para onde. |
| 7 | Eventos Publicados | Quais Fatos novos o processo produz (Categoria + Natureza). |
| 8 | Compensações | O que desfaz o quê, em caso de falha em cada ponto. |
| 9 | **Regras de Negócio** | Regras que pertencem ao produto/negócio, não à arquitetura — isoladas explicitamente das demais seções. |
| 10 | Timeouts | Quando e como o processo expira ou escala por inação. |
| 11 | Observabilidade | Hierarquia de identificadores de rastreamento (ver abaixo). |
| 12 | **KPIs do Processo** | Métricas operacionais que este processo deveria alimentar. |
| 13 | **Checklist Arquitetural** | Verificação final, item a item, de conformidade com o Architecture Baseline v1.0. |

Seções em **negrito** são as adicionadas nesta revisão.

---

## Hierarquia de identificadores de observabilidade

Refina (não contradiz) o §10 do ADR-TOBE-004.5, que descrevia um `correlation_id` único sem distinguir os níveis abaixo dele:

```
tenant_id
 ↓
case_id (reservado — ver nota)
 ↓
jornada_id
 ↓
workflow_id
 ↓
correlation_id
 ↓
task_id
```

| Identificador | Escopo | Persistência | Quando muda |
|---|---|---|---|
| `tenant_id` | O operador de Home Care dono dos dados (multi-tenant desde já reservado, mesmo com um único tenant ativo hoje). | Permanente | Nunca, dentro de uma mesma instância do sistema. |
| `case_id` *(reservado)* | Caso de negócio completo — agrupamento de múltiplas jornadas relacionadas à mesma pessoa/situação ao longo do tempo (ex.: Jornada Comercial → Contrato Ativo → Internação → nova Jornada Assistencial). | Anos | Quando um evento de negócio inaugura um novo agrupamento maior que uma única jornada (não implementado nesta fase). |
| `jornada_id` | Uma jornada de negócio de ponta a ponta (ex.: a jornada comercial completa de um Lead). Funciona como o agrupamento de fato enquanto `case_id` não existe. | Toda a jornada | A cada novo processo de negócio iniciado. Quando uma jornada nasce como consequência de outra já concluída (ex.: Admissão nasce da Jornada Comercial), carrega uma referência de origem — ver nota abaixo. |
| `workflow_id` | Uma instância específica de Workflow — nasce quando uma Policy o inicia e persiste por toda a vida daquele Workflow, incluindo todas as suas tentativas de execução. | Toda a vida do workflow | Nunca, uma vez atribuído — mesmo que o Workflow precise de várias tentativas (retries) para concluir. |
| `correlation_id` | Uma execução (attempt) específica do Workflow. | Apenas aquela tentativa | A cada nova tentativa de execução do mesmo `workflow_id` — um timeout ou falha que gera retry produz um novo `correlation_id`, mantendo o mesmo `workflow_id`. |
| `task_id` | Execução de uma Task. | Apenas a task | A cada Task executada, dentro de uma `correlation_id`. |

Um retry fica naturalmente representado:

```text
jornada_id
 ↓
workflow_id (fixo — mesma instância do início ao fim)
 ↓
attempt 1 → correlation_id = A
 ↓ (timeout)
attempt 2 → correlation_id = B
 ↓ (falha)
attempt 3 → correlation_id = C → sucesso
```

**Nota — jornadas encadeadas, na ausência de `case_id`:** quando uma jornada nasce diretamente como consequência de outra já concluída (ex.: BPS-002 — Admissão nasce do `CONTRATO_ATIVADO` que fecha o BPS-001 — Jornada Comercial), o primeiro evento da nova jornada carrega um campo `jornada_origem_id`, apontando para o `jornada_id` que a originou. É uma ponte pragmática até `case_id` ser implementado — e cada ocorrência desse padrão é evidência a favor de priorizar essa implementação.

**Regra de cardinalidade (v1.2):** `jornada_origem_id` é sempre singular — toda jornada tem **no máximo uma** jornada de origem. Nada impede, porém, que a mesma jornada de origem seja referenciada por **múltiplas** jornadas filhas ao longo do tempo (ex.: um mesmo Contrato Ativado pode, com o tempo, originar não só a Admissão, mas futuramente também uma Reinternação, um novo ciclo de Cobertura, etc., cada um como jornada independente apontando para a mesma origem). O grafo resultante entre jornadas é, portanto, um **DAG (grafo acíclico dirigido)** — nunca uma árvore rígida (nenhuma jornada tem duas origens) e nunca um ciclo (uma jornada não pode, direta ou indiretamente, ser origem de si mesma). Exemplo:

```text
Jornada Comercial (BPS-001)
 │
 ▼ jornada_origem_id
Admissão (BPS-002)
 │
 ▼ jornada_origem_id
Geração Operacional (BPS-003)
 │
 ├──▼ jornada_origem_id──▶ Execução do Atendimento (BPS-004)
 └──▼ jornada_origem_id──▶ (futura) Reinternação
```

Isso não é implementado como estrutura própria hoje — é só a leitura correta do campo já definido, registrada para não ser reinterpretada como árvore 1:1 por engano em uma implementação futura.

**Regra de nulabilidade (v1.2, adendo):** `jornada_origem_id` é opcional por definição. Sua ausência significa que a jornada nasceu de uma rotina autônoma do sistema (um job agendado, uma reconciliação periódica), não de outra jornada de negócio — não é um campo esquecido nem um erro de preenchimento. Um BPS só atribui `jornada_origem_id` quando a jornada nasce como consequência direta de outra jornada de negócio já identificada; quando nasce de rotina, ou quando múltiplas jornadas de origem convergem para uma mesma jornada de consolidação (caso em que uma única referência singular não conseguiria representar a relação corretamente — ex.: um Lançamento Financeiro que consolida Ocorrências de várias jornadas de atendimento distintas), o campo permanece vazio por desenho, não por omissão.

## Prática recomendada — Consistência Esperada (a partir do BPS-003)

Cada linha da tabela de **§7 Eventos Publicados** deve trazer, além de Categoria e Natureza, uma terceira coluna **Consistência**, com um destes três valores:

| Valor | Significado |
|---|---|
| **Síncrona** | O efeito é aplicado dentro da mesma chamada/transação que publica o evento — quem publicou já vê o resultado imediatamente. |
| **Eventual** | O evento é publicado e uma Policy interna reage a ele de forma assíncrona, mas dentro do próprio sistema — há uma janela de atraso (tipicamente milissegundos a segundos), não uma dependência externa. |
| **Assíncrona** | O evento depende de um ator externo ou de um job agendado para ser consumido (integração futura, timeout, job diário) — a janela de atraso pode ser de minutos a dias, e o processo precisa tolerar essa espera por desenho (idempotência, sem timeout curto demais). |

Essa coluna não altera nenhuma seção do contrato de 14 seções — é uma extensão da tabela já existente em §7, adotada a partir do BPS-003 porque é onde filas, retries e eventos temporais passam a aparecer com frequência real. BPS-001 e BPS-002 não foram retroativamente alterados para incluir essa coluna, por não termos identificado necessidade prática neles até o momento.

## Regra de escopo — um BPS, um processo

> Um BPS descreve apenas um processo de negócio completo e coeso. Se o documento começar a modelar dois processos independentes, ele deve ser dividido.

## Texto padrão — máquinas de estado provisórias

Todo BPS que usa uma máquina de estados fora do núcleo Operacional (que já tem matriz formal completa no ADR-TOBE-004) deve trazer, junto da primeira menção, exatamente este aviso:

> **Máquina provisória.** Segue o padrão do ADR-TOBE-004. Será formalizada com matriz completa (guard/action) quando o domínio correspondente receber ADR próprio.

---

## Vigência

Este template é o padrão obrigatório para BPS-002 em diante. Nenhuma seção pode ser omitida; se uma seção não se aplica a um processo específico (ex.: um processo sem Timeout natural), ela permanece no documento com a anotação explícita "Não aplicável — [motivo]", nunca simplesmente removida.
