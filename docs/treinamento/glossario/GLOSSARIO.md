# GLOSSÁRIO OFICIAL — Salutis Care OS

| Código / Versão / Data | TRAIN-GLO-001 · 1.1.0 · 28/08/2026 (correção ACAD-CONT-001/002/003 — ver changelog) |
|---|---|

> Terminologia como aparece **na interface real** (menus/telas), com o termo técnico
> entre parênteses quando útil. Divergências históricas de documentação foram
> resolvidas a favor da UI (ver TRAIN-AUD-001 §8).

## Pessoas e papéis

| Termo | Definição oficial |
|---|---|
| **Paciente** | Quem recebe o cuidado domiciliar. Nasce oficialmente na **Ativação do Contrato** (ou por cadastro direto em situações administrativas). Tem status de vida: ativo, inativo, alta, óbito, suspenso, internado. |
| **Cliente** | Quem contrata e paga (família/responsável). É a âncora comercial permanente: quando o Lead vira `ganho`, o Cliente criado passa a concentrar a relação. |
| **Responsável financeiro** | Pessoa do círculo do paciente que responde pela cobrança (campo do cadastro do paciente/cliente). |
| **Profissional (Cuidadora)** | Quem executa os plantões (cuidador(a), técnico(a) de enfermagem, enfermeiro(a), fisioterapeuta, nutricionista…). No menu: **Profissionais**; no banco: coleção `cuidadoras`. |
| **Usuário / Perfil** | Conta de acesso ao sistema + papel (admin, financeiro, coordenacao, enfermagem, comercial, rh, cuidador, visualizacao). |

## Operação

| Termo | Definição oficial |
|---|---|
| **Plantão** | **Cuidadora + Data + Turno.** A unidade real de trabalho e de pagamento. Vários pacientes atendidos no mesmo dia/turno pela mesma profissional = **1** plantão. Nunca contar plantões por registros de paciente. |
| **Atendimento** | O registro operacional: **1 paciente em 1 dia**, com até dois turnos (profissional diurna e/ou noturna), classificação de cobertura e valores do dia. É a matéria-prima da escala e do financeiro. |
| **Escala** | O conjunto dos atendimentos planejados de um período (tela **Escala**, visões Lista/Calendário/Cobertura/Por Profissional). "Gerar escala" = materializar os atendimentos do período. |
| **Turno** | Diurno ☀ ou Noturno 🌙 (cargas 6/8/10/12h; 24 horas = integral). |
| **Modalidade (tipo de atendimento)** | O padrão contratado do paciente: 12 Horas Diário, 24 Horas, Segunda a Sexta, Segunda a Sábado, Finais de Semana, Dias Personalizados, Quantidade Personalizada. Dirige a geração de escala e o faturamento. |
| **Cobertura** | Classificação do atendimento: **Completa** (turnos esperados cobertos), **Parcial**, **Sem cobertura**. Na **visão Cobertura** da Escala o paciente aparece como **Coberto / Parcialmente Coberto / Sem Cobertura / Sem Configuração** — ⚠️ visão de **diagnóstico**: sem botões de ação e sem linhas clicáveis. |
| **Substituição de profissional** | Trocar quem cobre um turno: visão **Lista** da Escala → botão **⟳** da célula do turno ("Substituir diurno" / "Atribuir diurno") → modal **"🔄 Substituir Profissional(is)"** → campo **`Substituta`** (lista alfabética de todas as ativas) → **Salvar Atendimento**. ⚠️ **Não existe** botão "Solicitar Cobertura", ranking de candidatas nem modo automático/assistido em tela alguma (motor e workflow só no back-end). ⚠️ Não gera timeline nem auditoria; turno que estava vazio é gravado como `titular`, não como `substituicao`. |
| **Titular / Substituta** | Vínculo da profissional no turno: a titular é a padrão; a substituta cobre pontualmente (marcado por turno). |
| **"Ocorrência (do paciente)"** | ⚠️ **Termo sem funcionalidade correspondente.** Não existe formulário nem cadastro de ocorrência em tela alguma, e a **aba Timeline do paciente nunca recebe eventos**. O botão **Nova Ocorrência** do Workspace é **atalho de navegação** para a tela **Reabilitação** (`/eventos-assistenciais`). Para gravar um fato pontual: **Gerar Documento → "Registro de Intercorrência"** ou a observação do atendimento. |
| **Pendência (operacional)** | Item detectado pelo motor de Pendências (dados/operação a corrigir), com deduplicação — tela **Pendências**. |
| **Alerta** | Aviso gerado por automações server-side (escala sem cobertura, recebimento vencido, pagamento pendente, margem baixa, adiantamento, despesa recorrente) — tela **Alertas** e sino do topo. |
| **Eventos de vida** | Alta, Óbito, Suspensão, Internação, Reativação do paciente — sempre via ação/workflow próprio (cancelam os atendimentos futuros). |

## Comercial

| Termo | Definição oficial |
|---|---|
| **Lead** | Interessado registrado no funil (tela **Leads**, Kanban de 8 estágios). `ganho` congela o Lead. |
| **Visita Técnica** | Assistente guiado no Lead: registra a visita, conduz a avaliação técnica e gera o Resumo Executivo. |
| **Estudo Comercial (EC)** | Estudo da necessidade + números, criado a partir do Lead. Base dos cenários e da proposta. 1 EC = 1 proposta ativa. |
| **Cenário Comercial** | Variação de proposta dentro do EC (Base + alternativos), com preço calculado pelo motor de precificação. Imutável de `enviado` em diante; o escolhido pelo cliente vira o **vencedor** no aceite. |
| **Proposta** | Oferta formal versionada (V1, V2…). Aceite grava a decisão (**decision_id**) e congela o snapshot comercial. |
| **Contrato** | Formalização jurídica (rascunho → enviado → assinado → **vigente**). Mudou depois de assinado? **Aditivo**. |
| **Ativação** | Workflow que liga o comercial à operação: cria Cliente + Paciente + PAD + Configuração de Faturamento e congela o Lead. |
| **Aditivo** | Nova decisão comercial sobre contrato vigente (gerado automaticamente em rascunho quando o PAD vigente é substituído). |

## Assistencial

| Termo | Definição oficial |
|---|---|
| **PAD (Plano Assistencial)** | Plano de cuidado formal do paciente, versionado com vigência única (rascunho → vigente → substituído/encerrado). Pode gerar escala. |
| **Reabilitação** | Tela do cuidado especializado (`/eventos-assistenciais`), com duas abas: **`Prescrições`** e **`Agenda`**. Ação **"Novo Evento"** → modal **"Novo Evento Assistencial"**. |
| **Evento assistencial** | **Regra recorrente de prescrição** de cuidado especializado (supervisão de enfermagem, fisioterapia, nutrição, fonoaudiologia, psicologia, terapia ocupacional), com frequência, profissional, valor/sessão e vigência. ⚠️ **Não tem campo de evolução nem de intercorrência** — não é registro clínico do dia. |
| **Modelos de objetivo de atendimento** | Catálogo consumido **exclusivamente em `/leads`** (Comercial), no complemento do Lead por objetivo de atendimento. ⚠️ Não pertence à Reabilitação. |

## Financeiro

| Termo | Definição oficial |
|---|---|
| **Configuração Financeira** | A regra de cálculo: **Configuração de Faturamento** (por contrato: base de cálculo, ciclo, valores, vencimento, vigência) e **Configuração de Pagamento** (por profissional). Tela **Financeiro → Configuração**. |
| **Competência** | Janela de apuração de um período, de um único tipo — **faturamento** (receita) ou **pagamento** (repasse) — opcionalmente por centro de custo. Ciclo: `aberta → em apuração → fechada`. |
| **Apuração** | Cálculo, em tempo real, do valor do período a partir dos atendimentos elegíveis (atendimento sem contrato ativo ou sem config vigente é **excluído** com motivo). |
| **Conferência** | Tela somente-leitura que mostra a composição do valor apurado ANTES do fechamento — passo obrigatório na prática. |
| **Snapshot** | Fotografia imutável e versionada (v1, v2…) dos valores apurados. O fechamento usa o snapshot mais recente. |
| **Fechamento** | Trava o valor apurado; bloqueia no servidor a edição financeira dos atendimentos incluídos. Reabertura é excepcional e auditada. |
| **Gerar Financeiro** | Da competência fechada: **um Recebimento por cliente** (faturamento) ou **um Pagamento por profissional** (pagamento, já abatendo adiantamentos). Idempotente. |
| **Recebimento / Pagamento** | Lançamentos de quitação (`pendente → parcial → recebido/pago`) — independentes do status da competência. |
| **Adiantamento** | Valor antecipado à profissional, abatido na geração do pagamento do período. |
| **Competência de ajuste** | Competência vinculada à original para tratar atendimento lançado após o fechamento, sem reabrir o período. |
| **Centro de custo** | Dimensão opcional de agrupamento financeiro. |

## Documentos

| Termo | Definição oficial |
|---|---|
| **Central de Documentos** | Ecossistema documental (menu **Documentos**): **Novo** (wizard de geração), **Modelos**, **Gerados**, **Anexos**. |
| **Modelo (template SDP)** | Documento-mestre versionado no **Document Studio** (rascunho → publicado → arquivado; sem exclusão definitiva). |
| **Documento gerado** | Saída do wizard sobre um modelo + dados reais de uma entidade; código de negócio `TIPO-AAAA-NNNNN`. |
| **Anexo** | Arquivo enviado e vinculado a uma entidade (paciente, profissional, contrato…) — o DMS do sistema. |
| **Biblioteca de Componentes** | Blocos documentais reutilizáveis pelos modelos. |

## Plataforma

| Termo | Definição oficial |
|---|---|
| **Dashboard** | Painéis Executivo / Operacional / Minha Empresa Hoje. |
| **Busca Global** | Ctrl+K — busca entidades de todos os módulos. |
| **Smart Header** | Faixa do topo com widgets rotativos (coberturas, escalas, financeiros, aniversários, frases e mensagens personalizadas). |
| **Saúde do Sistema** | Auditor de integridade de **dados** (17 checks) — não monitora infraestrutura. |
| **Workflow** | Sequência automática de passos de negócio executada pelo sistema (ex.: Ativação do Contrato) — com validações, reversão em falha e trilha. |
| **Timeline** | Trilha de eventos de uma entidade (lead, atendimento, paciente…). |
| **ISA** | Assistente inteligente do ecossistema ("powered by ISA") — integrações operacionais da ISA são roadmap, não funcionalidade atual. |
