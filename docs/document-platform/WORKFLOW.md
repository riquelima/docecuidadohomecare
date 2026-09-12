# WORKFLOW — Document Platform (Repositório de Documentos)

## Repositório Oficial de Documentos · Salutis Care OS · v1.0 · 2026-07-11

> **Princípio fundador desta mudança de estratégia:** o documento é a **saída**
> de um fluxo operacional do ERP, não o processo em si. Nenhum documento novo
> será implementado como "template independente" — cada documento existe
> porque um módulo do sistema (CRM, Financeiro, RH, Assistencial, Operacional,
> Administrativo) produz, em algum ponto do seu workflow, a necessidade de
> registrar, formalizar ou comunicar algo. Este repositório modela esse
> workflow para cada documento **antes** de qualquer novo template ser
> construído.
>
> Este documento não implementa código, não cria migrations e não altera
> templates existentes. É a especificação oficial do módulo documental,
> base para a implementação incremental dos fluxos.

---

## 1. O modelo de 20 campos

Todo documento da plataforma — existente ou futuro — é descrito pelos
mesmos 20 campos abaixo. Isso obriga a pensar em cada documento como parte
de um processo de negócio, com donos, gatilhos, dados e regras de acesso,
antes de desenhar uma única linha de layout.

| # | Campo | Pergunta que responde |
|---|---|---|
| 1 | Nome do documento | Como o documento é chamado na plataforma |
| 2 | Categoria | Biblioteca a que pertence (Comercial, Contratual, Assistencial, Financeiro, RH, Administrativo) |
| 3 | Objetivo | Por que o documento existe, que decisão ou registro ele sustenta |
| 4 | Módulo de origem | Qual módulo do ERP é dono do processo que gera o documento |
| 5 | Evento que dispara sua criação | Ação do usuário ou do sistema que inicia o documento |
| 6 | Dados necessários | Que informações precisam existir antes de gerar o documento |
| 7 | Coleções envolvidas | Coleções PocketBase (atuais ou a criar) que sustentam o documento |
| 8 | Workflow completo | Estados pelos quais o documento passa, do rascunho ao arquivamento |
| 9 | Quem pode criar | Papel/perfil autorizado a iniciar o documento |
| 10 | Quem pode editar | Papel/perfil autorizado a alterar o conteúdo antes da finalização |
| 11 | Quem pode aprovar | Papel/perfil que valida o documento antes da emissão oficial |
| 12 | Quem pode visualizar | Papéis com acesso de leitura, inclusive após arquivado |
| 13 | Quando o PDF é gerado | Gatilho exato da exportação em PDF (sob demanda vs. automático) |
| 14 | Quando o DOCX é gerado | Se aplicável, e em que momento |
| 15 | Quando é arquivado | Evento que muda o documento para estado final/imutável |
| 16 | Assinatura digital | Se exige, de quem, e em que etapa do workflow |
| 17 | Histórico/versionamento | Se cada edição gera versão rastreável e pesquisável |
| 18 | Integração futura com a ISA | Como a assistente de IA deverá interagir com esse documento |
| 19 | Integração futura com WhatsApp/e-mail | Como o documento deverá ser compartilhado automaticamente |
| 20 | Dependências de outros módulos | Que outros módulos precisam estar corretos para o documento existir |

---

## 2. Prova de conceito — Ata de Reunião → Módulo "Reuniões"

### 2.1 Diagnóstico do modelo atual

Hoje a Ata de Reunião é tratada como os demais 40 documentos do catálogo:
um registro em `templates` com conteúdo HTML e placeholders, preenchido
manualmente (ou por um formulário genérico) e exportado via
`documentEngine` → `documentExportService.js`. Não existe processo, não
existe estado "reunião em andamento", não existe pesquisa por reunião
anterior — existe apenas "gerar um documento chamado Ata".

Isso é o problema estrutural que esta mudança de estratégia corrige: a
Ata não é um documento, é o **resultado de uma reunião**. A reunião é o
processo; o PDF é uma saída opcional dela.

### 2.2 Especificação — 20 campos

| # | Campo | Especificação |
|---|---|---|
| 1 | Nome do documento | Ata de Reunião |
| 2 | Categoria | Administrativo |
| 3 | Objetivo | Registrar oficialmente pauta, decisões, pendências e próximos passos de uma reunião interna ou com stakeholders (clientes, responsáveis, parceiros) |
| 4 | Módulo de origem | Novo módulo **Reuniões** (não pertence a nenhum módulo existente — é transversal: pode originar-se de CRM, Assistencial, Administrativo ou RH) |
| 5 | Evento que dispara sua criação | Usuário agenda ou inicia uma reunião no módulo Reuniões (não a geração do PDF) |
| 6 | Dados necessários | Data/hora/local, tipo de reunião, participantes (internos e/ou externos, vinculados a `profissional_clientes`/`pacientes` quando aplicável), pauta prevista |
| 7 | Coleções envolvidas | Novas: `reunioes`, `reuniao_participantes`, `reuniao_pautas`, `reuniao_decisoes`, `reuniao_pendencias`. Existentes referenciadas: `profissional_clientes`, `pacientes`, `documentos_gerados`, `doc_historico` |
| 8 | Workflow completo | `agendada` → `em_andamento` (preenchimento ao vivo) → `encerrada` (dados travados, editáveis só com justificativa) → `pdf_gerado` (sob demanda, pode ocorrer 0 ou N vezes) → `arquivada` |
| 9 | Quem pode criar | Qualquer usuário com papel Coordenação, Administrativo ou Gestão pode agendar/iniciar uma reunião |
| 10 | Quem pode editar | Quem criou a reunião ou foi designado como "secretário(a)" da reunião, apenas enquanto `em_andamento`; após `encerrada`, edição exige motivo registrado (gera nova versão) |
| 11 | Quem pode aprovar | Não há aprovação formal de conteúdo — o encerramento da reunião pelo responsável já formaliza o registro; decisões com impacto financeiro/contratual referenciam o módulo de origem para aprovação própria |
| 12 | Quem pode visualizar | Participantes da reunião, Coordenação, Administrativo e Gestão; participantes externos veem apenas o PDF gerado, nunca o registro bruto |
| 13 | Quando o PDF é gerado | Sob demanda, a qualquer momento após `encerrada`, quantas vezes forem necessárias — nunca automaticamente |
| 14 | Quando o DOCX é gerado | Sob demanda, mesmo gatilho do PDF, apenas se o usuário solicitar formato editável |
| 15 | Quando é arquivado | Automaticamente 90 dias após `encerrada` sem novas edições, ou manualmente pelo criador/Coordenação |
| 16 | Assinatura digital | Opcional — aplicável quando a reunião envolve decisão formal com responsável legal (ex.: reunião com família/paciente definindo mudança de plano assistencial); assinatura aplicada sobre o PDF gerado, nunca sobre imagem rasterizada |
| 17 | Histórico/versionamento | Sim — toda edição pós-encerramento gera nova versão em `doc_historico`, preservando quem, quando e o que mudou; pesquisável por data, participante, palavra-chave na pauta/decisões |
| 18 | Integração futura com a ISA | ISA poderá: transcrever áudio da reunião para preencher pauta/decisões automaticamente; sugerir pendências com base no histórico; responder perguntas como "quais decisões foram tomadas na última reunião com o paciente X" |
| 19 | Integração futura com WhatsApp/e-mail | Envio automático do PDF da ata aos participantes após encerramento (mediante confirmação do responsável), e lembrete de pendências não resolvidas |
| 20 | Dependências de outros módulos | CRM/Assistencial/RH (para vincular participantes e contexto), Document Studio (para geração do PDF via `layouts_documento` já existente), módulo de Assinatura Digital (quando disponível) |

### 2.3 Módulo "Reuniões" — desenho funcional

O módulo trata a reunião como um objeto de dados vivo, não como um
documento sendo editado:

- **Antes da reunião:** agendamento com data, participantes convidados e
 pauta prevista (pode nascer de um módulo de origem — ex.: uma
 atividade comercial marca "agendar reunião com cliente").
- **Durante a reunião:** tela de preenchimento ao vivo — pauta,
 discussão, decisões e pendências são formulários estruturados (campos
 reais no banco), não um textarea único simulando um documento. Cada
 decisão e pendência é um registro individual (`reuniao_decisoes`,
 `reuniao_pendencias`), o que permite listar "todas as pendências em
 aberto de todas as reuniões" — algo impossível quando a ata é um bloco
 de HTML solto.
- **Depois da reunião:** o registro é encerrado (trava edição livre),
 fica pesquisável, e o PDF é gerado apenas quando alguém pedir —
 reaproveitando o Document Studio existente e o Theme já validado
 (`document-design-system.css` / migration 079), sem duplicar motor de
 renderização.

Este desenho é o padrão de referência aplicado a todos os documentos
abaixo: **dado estruturado primeiro, documento como projeção opcional
desse dado.**

---

## 3. Demais documentos — modelagem por biblioteca

Para os documentos abaixo, os campos 1–4 e 6–8 já podem ser modelados com
alta confiança (o processo de negócio já existe no ERP); os campos de
RBAC (9–12) refletem os perfis já em uso no sistema (Comercial,
Coordenação, Enfermagem, Financeiro, RH, Administrativo, Gestão); os
campos 16–19 são propostos como direção futura, alinhados às decisões já
congeladas em `DOCUMENT_PLATFORM_ARCHITECTURE.md`.

### 3.1 Biblioteca Comercial

#### Proposta Comercial

| # | Campo | Especificação |
|---|---|---|
| 1 | Nome | Proposta Comercial |
| 2 | Categoria | Comercial |
| 3 | Objetivo | Formalizar oferta de serviço ao cliente/família, com escopo, plano assistencial estimado e condições comerciais |
| 4 | Módulo de origem | CRM / Comercial (já existe: `propostas`, `proposta_itens`) |
| 5 | Evento que dispara | Consultor comercial avança um lead/atendimento para "elaborar proposta" |
| 6 | Dados necessários | Dados do paciente/responsável, escopo de atendimento, itens de precificação, condições de pagamento |
| 7 | Coleções envolvidas | `propostas`, `proposta_itens`, `pacientes`, `profissional_clientes`, `documentos_gerados` |
| 8 | Workflow | `rascunho` → `em_elaboracao` → `enviada` → `em_negociacao` → `aceita`/`recusada` → (se aceita) origina `contratos` |
| 9 | Quem cria | Comercial |
| 10 | Quem edita | Comercial responsável, enquanto não `enviada`; reabertura para edição pós-envio gera nova versão |
| 11 | Quem aprova | Gestão Comercial, quando a proposta foge de faixas de desconto/precificação padrão |
| 12 | Quem visualiza | Comercial, Gestão, Financeiro (leitura); cliente vê apenas o PDF |
| 13 | PDF gerado quando | No envio ao cliente (`enviada`) e a cada nova versão negociada |
| 14 | DOCX gerado quando | Sob demanda, se o Comercial precisar editar fora do sistema |
| 15 | Arquivado quando | Ao virar `aceita` (arquivada como histórico, substituída pelo Contrato) ou `recusada` |
| 16 | Assinatura digital | Não obrigatória na proposta; formalização real ocorre no Contrato |
| 17 | Histórico/versionamento | Sim, já existe (`add-workflow-versionamento-propostas`) — reaproveitar |
| 18 | Integração ISA | ISA sugere itens/precificação com base em propostas anteriores similares |
| 19 | WhatsApp/e-mail | Envio automático da proposta ao responsável após `enviada` |
| 20 | Dependências | Módulo de Precificação (`propostas_pricing_engine`), Estudo Comercial, Plano Assistencial |

*(Estudo Comercial, Simulação Financeira, Carta de Apresentação, Escopo
de Atendimento e Orçamento Simplificado seguem o mesmo módulo de origem
e o mesmo workflow-base da Proposta, variando apenas o objetivo — devem
ser modelados individualmente antes de qualquer implementação, seguindo
este mesmo padrão de 20 campos.)*

### 3.2 Biblioteca Contratual

#### Contrato (Particular/Convênio/PJ)

| # | Campo | Especificação |
|---|---|---|
| 1 | Nome | Contrato de Prestação de Serviços |
| 2 | Categoria | Contratual |
| 3 | Objetivo | Formalizar juridicamente a prestação de serviço aceita na Proposta |
| 4 | Módulo de origem | Contratual (já existe: `contratos`, `1782700016_056_contrato_ciclo_vida_completo`) |
| 5 | Evento que dispara | Proposta muda para `aceita` |
| 6 | Dados necessários | Dados jurídicos completos do contratante, escopo definitivo, valores, vigência, cláusulas |
| 7 | Coleções envolvidas | `contratos`, `propostas`, `pacientes`, `reajustes_contratos`, `config_faturamento`, `documentos_gerados`, `doc_historico` |
| 8 | Workflow | `gerado` → `em_assinatura` → `vigente` → (`aditivado` \| `reajustado` \| `suspenso`) → `encerrado`/`distratado` |
| 9 | Quem cria | Sistema (a partir da Proposta aceita), revisado pelo Contratual/Jurídico |
| 10 | Quem edita | Contratual, apenas antes de `em_assinatura` |
| 11 | Quem aprova | Gestão/Jurídico |
| 12 | Quem visualiza | Contratual, Financeiro, Gestão; cliente vê o PDF assinado |
| 13 | PDF gerado quando | Ao entrar em `em_assinatura` |
| 14 | DOCX gerado quando | Sob demanda para revisão jurídica |
| 15 | Arquivado quando | Ao ser `encerrado`/`distratado`, mantendo histórico permanente |
| 16 | Assinatura digital | Obrigatória — sobre o PDF final, nunca sobre HTML renderizado |
| 17 | Histórico/versionamento | Sim — cada aditivo/reajuste gera nova versão vinculada ao contrato original |
| 18 | Integração ISA | Consulta de cláusulas vigentes, alertas de vencimento/reajuste |
| 19 | WhatsApp/e-mail | Envio para assinatura eletrônica e notificação de vencimento próximo |
| 20 | Dependências | Proposta Comercial, Config. de Faturamento, módulo de Assinatura Digital |

#### Aditivo Contratual

Segue o mesmo módulo de origem do Contrato. Campo 5 (evento que dispara)
é a alteração de escopo/valor/vigência de um contrato `vigente`; campo 8
(workflow) é `gerado` → `em_assinatura` → `aplicado ao contrato`; campo
15 (arquivamento) ocorre junto ao contrato-pai, nunca isoladamente — um
aditivo nunca existe sem o contrato que ele altera. Os demais campos
(9–12, 16–19) são idênticos aos do Contrato.

### 3.3 Biblioteca Assistencial

#### Plano Assistencial (PAD)

| # | Campo | Especificação |
|---|---|---|
| 1 | Nome | Plano de Assistência Domiciliar (PAD) / Plano Assistencial |
| 2 | Categoria | Assistencial |
| 3 | Objetivo | Definir formalmente o plano de cuidado do paciente — procedimentos, frequência, responsáveis técnicos |
| 4 | Módulo de origem | Assistencial (já existe: `planos_assistenciais`) |
| 5 | Evento que dispara | Avaliação inicial de enfermagem concluída, ou revisão periódica do plano vigente |
| 6 | Dados necessários | Avaliação clínica, diagnósticos, metas terapêuticas, escala de cuidado, equipe responsável |
| 7 | Coleções envolvidas | `planos_assistenciais`, `pacientes`, `eventos_assistenciais`, `agenda_eventos_assistenciais`, `documentos_gerados` |
| 8 | Workflow | `em_elaboracao` → `em_validacao_tecnica` → `vigente` → `em_revisao` (periódica) → `substituido`/`encerrado` |
| 9 | Quem cria | Enfermeira responsável pela avaliação |
| 10 | Quem edita | Equipe assistencial designada, enquanto não `vigente` |
| 11 | Quem aprova | Enfermeira Coordenadora/Responsável Técnica |
| 12 | Quem visualiza | Equipe assistencial, Coordenação, família/responsável (versão simplificada) |
| 13 | PDF gerado quando | Ao tornar-se `vigente`, e a cada revisão que gere nova versão |
| 14 | DOCX gerado quando | Não aplicável (documento técnico, sempre PDF) |
| 15 | Arquivado quando | Ao ser `substituido` por novo plano ou o atendimento ser encerrado |
| 16 | Assinatura digital | Obrigatória — responsável técnico (COREN) |
| 17 | Histórico/versionamento | Sim — obrigatório para rastreabilidade clínica/auditoria |
| 18 | Integração ISA | Alertas de revisão vencida, sugestão de ajustes com base em evoluções registradas |
| 19 | WhatsApp/e-mail | Compartilhamento controlado com a família mediante autorização |
| 20 | Dependências | Avaliação Inicial de Enfermagem, Escalas (equipe designada), Contrato vigente |

#### Evolução de Enfermagem / Relatórios / Intercorrência

Compartilham o módulo de origem (Assistencial) e a mesma coleção-base
`eventos_assistenciais`. O evento que dispara é sempre um atendimento
realizado (visita, plantão, intercorrência); o documento nunca é criado
isoladamente — nasce do registro do evento em si. PDF é gerado sob
demanda (relatório mensal consolidado) ou por exigência formal
(intercorrência grave, exigindo geração imediata + notificação). Todos
exigem assinatura digital do profissional responsável e histórico
completo, por serem registro clínico.

### 3.4 Biblioteca Financeiro

#### Recibo de Pagamento / Comprovante

| # | Campo | Especificação |
|---|---|---|
| 1 | Nome | Recibo de Pagamento |
| 2 | Categoria | Financeiro |
| 3 | Objetivo | Comprovar formalmente um pagamento realizado (à cuidadora) ou recebido (do cliente) |
| 4 | Módulo de origem | Financeiro (já existe: `pagamentos_cuidadoras`, `recebimentos_clientes`, `historico_pagamentos`) |
| 5 | Evento que dispara | Pagamento/recebimento é confirmado/baixado no módulo Financeiro |
| 6 | Dados necessários | Valor, competência, favorecido/pagador, forma de pagamento, vínculo com plantão/contrato |
| 7 | Coleções envolvidas | `pagamentos_cuidadoras`, `recebimentos_clientes`, `historico_pagamentos`, `config_pagamento`, `documentos_gerados` |
| 8 | Workflow | `previsto` → `confirmado`/`baixado` → `recibo_gerado` → `arquivado` |
| 9 | Quem cria | Sistema, automaticamente na confirmação da baixa |
| 10 | Quem edita | Não editável após gerado — estorno gera novo registro, nunca edição |
| 11 | Quem aprova | Financeiro (na confirmação da baixa) |
| 12 | Quem visualiza | Financeiro, Gestão, e o favorecido/pagador (o próprio recibo) |
| 13 | PDF gerado quando | Imediatamente após a baixa ser confirmada (não precisa esperar solicitação, pois é comprovante fiscal/contábil) |
| 14 | DOCX gerado quando | Não aplicável |
| 15 | Arquivado quando | Imediatamente após geração — é documento de fato consumado, não editável |
| 16 | Assinatura digital | Não obrigatória (comprovante interno); pode adotar carimbo/hash de integridade |
| 17 | Histórico/versionamento | Não há versão — apenas trilha de auditoria (quem confirmou, quando) |
| 18 | Integração ISA | Consulta de status de pagamento/recebimento por linguagem natural |
| 19 | WhatsApp/e-mail | Envio automático do comprovante ao favorecido/pagador |
| 20 | Dependências | Escalas (para vincular plantão pago), Contratos (para condições de cobrança), Config. de Faturamento/Pagamento |

### 3.5 Biblioteca RH

#### Documentos de RH (Declaração, Termo de Sigilo, LGPD, Advertência, Avaliação)

| # | Campo | Especificação |
|---|---|---|
| 1 | Nome | Documentos de RH (família de documentos) |
| 2 | Categoria | RH |
| 3 | Objetivo | Formalizar vínculo, conduta, consentimento ou avaliação de desempenho do profissional |
| 4 | Módulo de origem | RH (hoje parcialmente coberto por `profissional_clientes`/`profissionais_upgrade` — módulo de RH dedicado ainda não existe como módulo funcional completo) |
| 5 | Evento que dispara | Admissão, ocorrência disciplinar, ciclo de avaliação periódica, ou exigência legal (LGPD na admissão) |
| 6 | Dados necessários | Dados cadastrais do profissional, motivo/contexto do documento, base legal (quando aplicável) |
| 7 | Coleções envolvidas | `profissional_clientes`, `documentos_gerados`, `doc_historico`; **coleções a criar**: `rh_ocorrencias`, `rh_avaliacoes_desempenho` |
| 8 | Workflow | Varia por tipo: Declaração/Termo/LGPD → `gerado` → `assinado` → `arquivado`; Advertência → `registrada` → `ciente_profissional` → `arquivada`; Avaliação → `em_preenchimento` → `concluida` → `arquivada` |
| 9 | Quem cria | RH/Coordenação |
| 10 | Quem edita | RH, apenas antes de `assinado`/`ciente_profissional` |
| 11 | Quem aprova | Gestão de RH (advertências e avaliações) |
| 12 | Quem visualiza | RH, Gestão, o próprio profissional (seus documentos) |
| 13 | PDF gerado quando | No momento da formalização (admissão, ocorrência, fechamento do ciclo de avaliação) |
| 14 | DOCX gerado quando | Sob demanda, para ajustes pontuais de texto |
| 15 | Arquivado quando | Após ciência/assinatura do profissional |
| 16 | Assinatura digital | Obrigatória para Termo de Sigilo, LGPD e Advertência; recomendada para Avaliação |
| 17 | Histórico/versionamento | Sim — pasta funcional do profissional deve manter histórico completo e pesquisável |
| 18 | Integração ISA | Lembretes de documentos pendentes de assinatura, busca na pasta funcional |
| 19 | WhatsApp/e-mail | Notificação ao profissional para assinatura/ciência |
| 20 | Dependências | Cadastro de Profissionais, futura Assinatura Digital |

*Nota:* diferente das demais bibliotecas, RH ainda não tem um módulo
operacional dedicado no ERP (hoje os dados de profissionais vivem em
`profissional_clientes`). Antes de implementar os documentos de RH listados
no catálogo, é necessário decidir se o módulo de RH nasce junto com essa
implementação ou se continua reaproveitando o cadastro existente — decisão
que não é tomada aqui, apenas registrada como dependência em aberto.

### 3.6 Biblioteca Administrativo

#### Declaração de Prestação de Serviços / Ofício / Comunicação ao Cliente / Registro de Ocorrência

Todos seguem o mesmo padrão: módulo de origem Administrativo, disparados
por uma solicitação pontual (não têm um "processo" contínuo como
Contrato ou Plano Assistencial). O evento que dispara é sempre uma
solicitação — do cliente, de um órgão externo, ou de uma necessidade
interna de registrar um fato. Workflow simples: `solicitado` →
`elaborado` → `emitido` → `arquivado`. PDF gerado no momento da emissão.
Não exigem assinatura digital como regra (exceção: Declaração de
Prestação de Serviços quando usada para fins fiscais/judiciais, que deve
seguir a mesma regra do Recibo — assinatura sobre o PDF final). Histórico
simples (quem emitiu, quando), sem necessidade de versionamento complexo.
Dependem do módulo que originou a solicitação (CRM para Comunicação ao
Cliente, Assistencial/Financeiro para Declarações, RH ou Administrativo
para Ofícios internos).

A **Ata de Reunião**, também desta biblioteca, já foi modelada em
detalhe na Seção 2 como o novo módulo Reuniões — é o padrão de
referência para todos os documentos administrativos que, como ela,
mereçam um processo dedicado em vez do padrão simples acima (por
exemplo, se o volume de Registros de Ocorrência justificar, no futuro,
um módulo "Ocorrências" análogo ao módulo "Reuniões").

---

## 4. Padrão de aplicação para os demais documentos do catálogo

Os documentos não detalhados individualmente neste repositório (ver lista
completa em `docs/document-platform/anexos/CATALOGO_DOCUMENTOS.md`) devem ser modelados
com os mesmos 20 campos **antes** de qualquer implementação, seguindo a
regra de decisão abaixo:

1. **O documento nasce de um processo contínuo com estado** (como
 Reunião, Contrato, Plano Assistencial)? Então merece um módulo
 funcional próprio — dados estruturados primeiro, PDF como saída sob
 demanda.
2. **O documento nasce de um evento pontual, sem processo contínuo**
 (como Ofício, Declaração, Recibo)? Então o padrão simples
 `solicitado → elaborado → emitido → arquivado` é suficiente — não
 precisa de um módulo dedicado, apenas de um formulário estruturado
 ligado ao módulo de origem correto.
3. Em nenhum caso um documento deve continuar sendo tratado como "HTML
 com placeholders preenchido manualmente" sem vínculo de dados
 estruturados — mesmo os documentos simples da regra 2 devem ter seus
 campos de origem gravados em coleções reais, nunca digitados
 diretamente no corpo do documento.

---

## 5. Compatibilidade com a arquitetura já congelada

Este repositório não reabre nenhuma das Decisões Arquiteturais Congeladas
registradas em `DOCUMENT_PLATFORM_ARCHITECTURE.md`:

- O motor de renderização (Document Studio, `documentEngine`,
 `documentExportService.js`, Theme via `pbc_doc_layouts.css_custom`)
 continua sendo o único responsável por transformar dado estruturado em
 PDF/DOCX — os novos módulos (Reuniões e demais) apenas alimentam esse
 motor com dados mais estruturados do que hoje, não substituem o
 pipeline de exportação.
- Nenhum novo protótipo de CSS, nenhum motor de PDF alternativo e nenhuma
 refatoração estrutural adicional são propostos aqui.
- A separação **estrutura em código, tema em dado** permanece: os
 módulos de processo (Reuniões, RH, etc.) definem apenas o dado; a
 aparência do documento gerado continua vindo do Theme já validado.
- O identificador de negócio `TIPO-AAAA-NNNNN` continua sendo a chave
 estável para qualquer documento gerado por esses módulos, inclusive
 para integrações futuras com ISA, WhatsApp e assinatura digital.

Este documento é, portanto, um refinamento de **como os dados chegam ao
motor documental já congelado** — não uma reabertura da arquitetura.

---

## 6. Próximos passos recomendados

1. Validar esta modelagem com o time operacional (Coordenação,
 Financeiro, RH, Assistencial) antes de qualquer implementação.
2. Priorizar a implementação do módulo **Reuniões** como prova de
 conceito real (não apenas documental), por ser o caso mais simples e
 já mapeado em detalhe.
3. Após validação do módulo Reuniões, aplicar o mesmo padrão ao próximo
 documento de maior prioridade do catálogo (Proposta Comercial,
 conforme a seção "Próxima Sprint" de `CATALOGO_DOCUMENTOS.md`).
4. Tratar a criação de coleções novas (`reunioes`,
 `reuniao_participantes`, `reuniao_pautas`, `reuniao_decisoes`,
 `reuniao_pendencias`, e futuramente `rh_ocorrencias`,
 `rh_avaliacoes_desempenho`) como migrations incrementais normais,
 seguindo o padrão já estabelecido no projeto — apenas após aprovação
 explícita de cada módulo, um de cada vez.

---

*Repositório de Documentos modelado em 2026-07-11. Este documento é a
especificação oficial do módulo documental do Salutis Care OS e a base
para a implementação incremental dos fluxos documentais descritos.*
