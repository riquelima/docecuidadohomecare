# JORNADA COMERCIAL FIM A FIM — Do Lead à Operação

| | |
|---|---|
| **Código / Versão / Data** | TRAIN-JOR-COM · 1.0.0 · 21/08/2026 |
| **Perfis** | comercial (executa) · coordenacao (supervisiona) · admin |
| **Trilha** | TRAIN-COM (módulos 01–04) · Simulação [SIM-A](../simulacoes/SIM-A_novo_cliente.md) |
| **Validação** | Máquinas de estado verificadas no código (leadEngine, simulacaoEngine, propostaVersioningEngine, contratosShared, workflowDefinitions) e fluxo executado na réplica funcional em 21/08/2026 |

```
Lead → Qualificação → Estudo Comercial (Cenários) → Proposta → Negociação
 → Aceite → Conversão → Contrato → Ativação → Operação
```

> **Ideia central que o aluno precisa entender antes dos cliques:** cada etapa
> **congela** o resultado da anterior. O Cenário aprovado é copiado para a Proposta
> (snapshot), a Proposta aprovada é espelhada no Contrato, e a Ativação cria os
> registros operacionais. Corrigir algo depois nunca é "voltar e editar" — é criar
> **nova versão** (Proposta), **Aditivo** (Contrato) ou **nova Competência**
> (Financeiro). O sistema protege o histórico; quem tenta burlar isso perde
> rastreabilidade, não ganha tempo.

---

## Etapa 1 — Criar o Lead

| Item | Conteúdo |
|---|---|
| **Objetivo** | Registrar o primeiro contato de uma família interessada, sem perder nenhuma oportunidade |
| **Responsável** | Comercial (coordenacao/admin também podem) |
| **Tela** | Menu **Comercial → Leads** (`/leads`) → botão **Novo Lead** |
| **Dados necessários** | Nome de referência (família/contato), telefone, origem (indicação, site…), temperatura, observações da necessidade; opcional: objetivo de atendimento (modelo) |
| **Ação** | Preencher o formulário e salvar |
| **Resultado** | Lead criado no estágio **Novo Lead** (1ª coluna do Kanban); timeline iniciada |
| **Próximo passo** | Registrar a primeira atividade de contato |
| **Documentos gerados** | Nenhum nesta etapa |
| **Impactos em outros módulos** | Dashboard (funil de leads, contagem por estágio) |
| **Erros comuns** | Criar Lead duplicado para contato que já é cliente (verificar com a Busca Global antes); deixar origem/temperatura vazios (empobrece o funil) |
| **Validações do sistema** | Campos obrigatórios do formulário; complemento comercial validado por hook server-side |

## Etapa 2 — Qualificação (atividades e avanço no funil)

| Item | Conteúdo |
|---|---|
| **Objetivo** | Entender a necessidade (quem é o paciente, modalidade desejada, urgência) e decidir se avança |
| **Responsável** | Comercial |
| **Tela** | `/leads` → abrir o Lead (drawer) → **Atividades** |
| **Ação** | Registrar cada ligação/visita/mensagem como atividade. A **1ª atividade** move o Lead automaticamente para **Contato Inicial** — o Kanban reflete o domínio, não o contrário |
| **Resultado** | Lead qualificado, com histórico de atividades na timeline |
| **Próximo passo** | Criar o Estudo Comercial |
| **Erros comuns** | Arrastar cartão no Kanban achando que isso "executa" algo — transições de negócio são disparadas por ações (atividade, criação de EC, aceite), não pelo arrasto; tentar mover um Lead **ganho** (é somente leitura — congelado) |
| **Validações** | Lead congelado não aceita atividade nem transição; `perdido` pode reabrir para negociação; `cancelado` é definitivo (decisão de PO pendente para reabertura — não prometa ao cliente) |

## Etapa 3 — Estudo Comercial e Cenários

| Item | Conteúdo |
|---|---|
| **Objetivo** | Transformar a necessidade em números: modalidade, frequência, custos e preço |
| **Responsável** | Comercial |
| **Tela** | Lead → **Criar Estudo Comercial** (workflow CONVERSAO_LEAD_EC); Lead avança para **Estudo Comercial** |
| **Dados necessários** | Dados do paciente previsto, modalidade (diurno/noturno/24h, dias da semana), parâmetros de custo |
| **Ação** | (1) Criar o EC; (2) montar os **Cenários Comerciais** — o **Base** nasce primeiro e nunca some; alternativos podem ser criados/duplicados; (3) **calcular** o preço de cada cenário (motor de precificação); (4) registrar negociação/envio dos cenários ao cliente |
| **Resultado** | EC com um ou mais cenários **calculados**; um deles poderá ser marcado como **escolhido pelo cliente** |
| **Próximo passo** | Gerar a Proposta |
| **Documentos gerados** | (Opcional) Estudo/simulação para o cliente via Central de Documentos |
| **Impactos** | O cenário vencedor será **copiado** para a Proposta (snapshot) e definirá valores do Contrato e a configuração de faturamento na Ativação |
| **Erros comuns** | Editar cenário já **enviado/selecionado/aprovado** (imutável — o sistema exige duplicar/nova versão); excluir o Base (bloqueado); esquecer de calcular o preço antes de publicar (bloqueio EC005) |
| **Validações** | Invariantes garantidos: Base único, vencedor único, favorito único (favorito é só visual, nunca decide); versão nova exige motivo |
| **⚠️ Ressalva ativa** | Ao criar **nova versão** de um cenário ou arquivar, a marca "escolhido pelo cliente" **não é herdada/limpa automaticamente** (achado A-02, aberto). **Procedimento oficial:** antes de gerar a Proposta, conferir visualmente qual cenário está marcado como escolhido |

## Etapa 4 — Proposta

| Item | Conteúdo |
|---|---|
| **Objetivo** | Formalizar a oferta enviada à família |
| **Responsável** | Comercial |
| **Tela** | EC → **Gerar Proposta** (workflow GERAR_PROPOSTA_RASCUNHO) → menu **Comercial → Propostas** (`/propostas`) |
| **Regra estrutural** | **1 Estudo Comercial = 1 Proposta ativa** — bloqueado no servidor (hook). Nova tentativa com proposta ativa existente é recusada |
| **Ação** | Revisar a proposta em **rascunho** → registrar **envio** (canal, data, quem enviou) → Lead avança para **Proposta Enviada** |
| **Resultado** | Proposta `enviada`, com registro de comunicação auditável |
| **Próximo passo** | Negociação |
| **Documentos gerados** | Documento da proposta (motor documental) para envio ao cliente |
| **Erros comuns** | Alterar condição comercial de proposta já comunicada **editando por cima** — o sistema versiona (a anterior vira `historica`); tentar escolher manualmente status internos (`historica`, `processando_versionamento` — nunca selecionáveis) |
| **Validações** | Edição é decidida pelo **status persistido**; terminais (`rejeitada`, `expirada`, `convertida`) nunca editam |

## Etapa 5 — Negociação e Aceite

| Item | Conteúdo |
|---|---|
| **Objetivo** | Registrar a decisão do cliente com rastreabilidade total |
| **Responsável** | Comercial |
| **Tela** | `/propostas` → proposta em `em_negociacao` |
| **Ação** | Ajustes → **nova versão** (a comunicada anterior vira histórica). Cliente decidiu → **Aceite**: registrar forma/data/quem e **qual cenário venceu** |
| **Resultado** | Proposta **aprovada** com `decision_id` **imutável** gravado; cenário vencedor marcado `aprovado` (demais são arquivados); snapshot comercial congelado na proposta |
| **Próximo passo** | Conversão em contrato |
| **Erros comuns** | "Aceite com vencedor" tentando versionar junto — o sistema **não versiona no aceite** (o cliente escolheu uma opção já comunicada, versão nova aqui seria adulteração); tentar trocar o `decision_id` depois (nunca muda — mudança de escopo futuro = **Aditivo**, que é uma nova decisão) |
| **Validações** | Aceite exige vencedor definido; espelhamento da projeção oficial + regeneração de itens automáticos |

## Etapa 6 — Conversão em Contrato

| Item | Conteúdo |
|---|---|
| **Objetivo** | Nascer o contrato jurídico a partir da proposta aprovada |
| **Responsável** | Comercial |
| **Tela** | `/propostas` → **Converter** (workflow CONVERSAO_PROPOSTA) → menu **Comercial → Contratos** (`/contratos`) |
| **Ação** | Converter; conferir o contrato **rascunho** criado 100% preenchido a partir de Lead/EC/Proposta (ADR-D032) |
| **Resultado** | Proposta `convertida` (terminal); Contrato `rascunho` |
| **Próximo passo** | Formalização: enviar → assinar |
| **Documentos gerados** | Contrato de Prestação de Serviços (gerar pela Central de Documentos/aba Documentos do contrato) |
| **Erros comuns** | Converter antes do aceite formal (bloqueado: exige `aprovada` + validação de modalidade e valor mensal definidos); descartar contrato assinado (rascunho é descartável; assinado não) |
| **Validações** | Workflow valida dados contratuais (modalidade, valor mensal) antes de criar |

## Etapa 7 — Assinatura e **Ativação** (ponte para a Operação)

| Item | Conteúdo |
|---|---|
| **Objetivo** | Colocar o contrato em vigor e preparar a operação sem recadastro manual |
| **Responsável** | Comercial registra assinatura; Ativação: comercial/coordenacao |
| **Tela** | `/contratos` → registrar envio e assinatura (canal/forma/quem) → **Ativar** |
| **O que a Ativação faz (workflow ATIVACAO_CONTRATO)** | Cria/ativa o **Cliente** (pagador), o **Paciente**, o **PAD inicial** e a **Configuração de Faturamento** — tudo numa transação com etapas obrigatórias (FIN-001 fechado: se algo falhar, o workflow reverte e avisa; existe reconciliação automática server-side a cada 2 min) — e **congela o Lead em `ganho`** com `cliente_id` preenchido |
| **Resultado** | Contrato **vigente**; operação pronta para planejamento (PAD/Escala); financeiro pronto para competências |
| **Próximo passo** | [Jornada Operacional](operacional-fim-a-fim.md) etapa 2 (conferir cadastro do paciente e PAD) |
| **Erros comuns** | Cadastrar paciente manualmente ANTES de ativar (duplicidade — a ativação já cria); esquecer de conferir a Configuração de Faturamento criada (valores/ciclo) — ela dirige TODO o faturamento |
| **Validações** | Vigente/encerrado não editam; alteração pós-assinatura = **Aditivo**; suspensão existe, mas **sem caminho formal de retorno** (CRM-002 — evitar suspender sem orientação da gestão) |

## Pós-jornada — mudanças ao longo do contrato

- **Mudança de escopo/plano do paciente** (contrato vigente): substituir o PAD gera
 **Aditivo em rascunho automaticamente** (G13 fechado) — formalizar o aditivo com o
 cliente.
- **Reajuste** (REAJUSTE_CONTRATUAL) e **Renovação** (RENOVACAO_CONTRATUAL):
 workflows próprios em `/contratos`; a Competência corrente é fechada
 antecipadamente na vigência da mudança e uma nova nasce sob a nova regra.
- **Cancelamento** (CANCELAMENTO_CONTRATO): encerra; ⚠️ o sistema hoje não grava o
 **motivo** do encerramento (CRM-004) — registrar motivo em observações.

## O que NÃO fazer (resumo da jornada)

1. **Não** editar cenário enviado/aprovado — duplicar/nova versão.
2. **Não** "corrigir" proposta comunicada por cima — nova versão.
3. **Não** tentar mudar `decision_id`/vencedor após o aceite — Aditivo.
4. **Não** cadastrar paciente/cliente manualmente para contrato que será ativado.
5. **Não** prometer reabertura de Lead cancelado.
6. **Não** pular a conferência do cenário escolhido antes de gerar a Proposta (A-02).
