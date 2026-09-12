# TRAIN-AUD-002 — Matriz Mestra de Funcionalidades

| | |
|---|---|
| **Código / Versão / Data** | TRAIN-AUD-002 · 1.2.0 · 28/08/2026 (rev. 1.1.0 e 1.0.0 — ver *Notas de revisão* abaixo) |
| **Fonte de verdade** | TRAIN-AUD-001 (auditoria FASE 1) — status ancorado em GL-002 (21/08) e MATRIZ_GERAL (09/08) |
| **Uso** | Esta matriz é a fonte de verdade do treinamento: só entra em material didático o que está aqui. A coluna **Treinamento** liga cada funcionalidade à trilha/guia que a ensina (códigos em [CURRICULO.md](../CURRICULO.md)) |

**Legenda de Status:** ✅ IMPLEMENTADA E VALIDADA · ⚠️ IMPLEMENTADA COM RESSALVA (ressalva citada) · ◐ PARCIAL · 🔨 EM DESENVOLVIMENTO · ⛔ NÃO IMPLEMENTADA · 🏛 LEGADO · ✖ DESCONTINUADA

**Perfis:** A=admin · F=financeiro · C=coordenacao · E=enfermagem · CO=comercial · R=rh · V=visualizacao · CU=cuidador · "todos"=todo usuário autenticado com acesso à rota (ver [TRAIN-AUD-003](TRAIN-AUD-003_PERFIS_E_PERMISSOES.md)).

### Convenção obrigatória de status (vinculante para toda revisão desta matriz)

Esta matriz **consolida** fontes upstream (auditorias, matrizes de certificação, leitura
de código). Consolidar é reunir, não arredondar. Valem três regras, sem exceção:

1. **✅ exige ponto de entrada na UI, com rótulo conferido em tela.** Uma funcionalidade
 só recebe ✅ quando existe um ponto de entrada real na interface — menu, aba, botão,
 ação de linha — e o rótulo escrito aqui foi **lido na tela**. Nome de rota, de
 collection, de workflow, de hook ou de handler **não** é evidência de rótulo nem de
 existência de tela: o que o usuário lê na interface é a única fonte do texto das
 colunas "Funcionalidade" e "Tela".
2. **"Certificado no back-end" não é "disponível ao usuário".** Motor implementado,
 workflow registrado, teste de integração verde e certificação de domínio aprovada
 descrevem o back-end. Quando o motor existe e a tela que o aciona não existe, o status
 é **◐** (parte do fluxo tem tela) ou **⛔** (nenhuma tela) — **nunca ✅** — e a lacuna
 é nomeada no próprio status e registrada na §7.
3. **Ressalva declarada por fonte upstream nunca é suprimida.** Se uma fonte (`CERT-*`,
 `MATRIZ_GERAL`, `GL-*`, `TRAIN-AUD-001`) declara uma limitação, ela é transportada
 para cá com a citação da origem. É proibido converter, na consolidação, uma ressalva
 explícita da fonte em ✅ silencioso.

**Teste prático antes de escrever ✅:** "sei dizer em que tela, em que menu e em que botão
o usuário faz isto, com o rótulo exato que ele lê?" Se a resposta só se sustenta citando
um arquivo de código, o status não é ✅.

> **Nota de revisão 1.2.0 — 28/08/2026 (recontagem de cobertura tela a tela).** Uma
> recontagem feita clicando em cada tela da réplica encontrou 15 divergências entre o
> rótulo/procedimento que o material ensina e o que a interface mostra, e **um caso
> bloqueado**. As correções de rótulo foram aplicadas nas linhas das §3–§6 (o texto das
> colunas "Funcionalidade" e "Status" passa a citar o rótulo lido em tela). As que **não**
> são divergência de rótulo, e sim ausência de funcionalidade, viraram linha na §7 —
> nenhuma foi "corrigida" no material inventando um caminho:
>
> • **ACAD-CONT-006 · Eventos de vida do paciente (BLOQUEADO).** A linha declarava, com ⚠️,
> "Alta, Óbito, Suspensão, Internação, Reativação (workflows dedicados; cancelam
> atendimentos futuros)" — descrição do back-end, exatamente o que a regra 2 da convenção
> proíbe. **Nenhum dos cinco eventos tem ponto de entrada na UI.** Status corrigido para
> ⛔, com o que existe (`Inativar paciente`) descrito na própria linha.
> • **ACAD-CONT-007 · Cancelar / Encerrar atendimento.** Estava ✅ pelos workflows; não há
> botão em tela alguma. Corrigido para ⛔ (§7), com as ações de linha reais.
> • **ACAD-CONT-009 · Auditoria de usuários.** A linha prometia "trilha de ações
> administrativas"; `logAudit` nunca é chamado por `usuariosService`. Corrigido para ⚠️,
> com o alcance real (alterações de configuração) e a lacuna na §7.
> • **ACAD-CONT-008 · Despesa recorrente.** "categorias, recorrência, alerta de recorrente"
> descrevia collection e hook, não o formulário — que não expõe o campo. ⚠️ + §7.
> • **ACAD-CONT-005 · Aba `Resumo` do Workspace.** Não carrega em 4 de 4 pacientes: a linha
> do Workspace deixa de ser ✅ e o defeito entra na §7.
> • **ACAD-CONT-004 · `Novo Paciente`.** O botão abre "Novo Estudo Comercial"; o cadastro
> direto é `Cadastrar Paciente Existente`. Rótulo enganoso registrado na linha.
>
> Divergências de rótulo corrigidas sem virar lacuna: `Origem da Escala` e suas 3 opções;
> ausência de vínculo titular/substituta no `Adicionar Atendimento`; `Valor Plantão (R$) *`
> obrigatório; os 6 tipos da Central de Alertas; `Título *` e `Descrição / Detalhamento
> Clínico` na Reabilitação; janela fixa de 6 meses no Fluxo de Caixa; ordem real do wizard
> de documentos; `Tipo de Documento *` e `Data de Validade` nos Anexos; os três nomes reais
> dos Relatórios; obrigatórios de `Novo Usuário`.
>
> **Nota de revisão 1.1.0 — 28/08/2026 (aplicação retroativa da convenção acima).** As linhas
> **64** e **60** foram corrigidas por violarem, respectivamente, as regras 2 e 1.
>
> **Linha 64 — Substituição de profissional.** Estava ✅ (BUGFIX-003) porque o motor de
> cobertura (`lib/coverageEngine/ranking.js`) e o WF `SOLICITACAO_COBERTURA` estão
> certificados — mas nenhuma tela os aciona: `confirmarSubstituicao()`
> (`hooks/useAtendimentos.js:255`) não tem consumidor e o gatilho
> `!id && tipo === 'substituicao'` (`:151`) é inalcançável, porque todo ponto que abre o
> modal preenche `initialData.id`. As duas fontes upstream já diziam isso com todas as
> letras, e a ressalva foi suprimida na consolidação:
> `CERT-OPS-03B_MATRIZ_OFICIAL_CERTIFICACAO_OPERACIONAL_2026-08-07.md:219,232,242`
> ("nenhuma tela chama `confirmarSubstituicao()`… o modo assistido é funcionalmente
> inacessível para o usuário final") e
> `MATRIZ_GERAL_CERTIFICACAO_SALUTIS_CARE_OS_2026-08-07.md:141` ("UI do modo assistido de
> Substituição inexistente (back-end funcional, sem tela)"). Status corrigido para **◐**,
> com o fluxo manual — o único que existe em tela — descrito na própria linha.
>
> **Linha 60 — Reabilitação.** Nomeava a funcionalidade pela rota/collection
> ("Eventos assistenciais", de `/eventos-assistenciais`) em vez do que está na tela: o
> menu diz **Reabilitação** e as abas reais são **`Prescrições`** e **`Agenda`**. Também
> atribuía a Reabilitação os "modelos de objetivo de atendimento", que são consumidos
> **exclusivamente por `/leads`** (`LeadFormModal.jsx` → `modelos_objetivo_atendimento`);
> a menção migrou para a linha de Leads na §2.
>
> As lacunas de UI correspondentes — inclusive as do Workspace do Paciente
> ("Nova Ocorrência" e alimentação da timeline) — foram registradas na §7. Nenhuma
> capacidade de back-end foi rebaixada: o que mudou é a leitura de disponibilidade
> **ao usuário**, que é o que esta matriz autoriza a virar material didático.

---

## 1. Acesso e Shell

| Módulo | Funcionalidade | Tela | Perfil | Pré-requisito | Fluxo relacionado | Status | Treinamento |
|---|---|---|---|---|---|---|---|
| Autenticação | Login (e-mail + senha + desafio de segurança Turnstile) | `/login` | todos | Usuário criado em Configurações | Onboarding | ⚠️ sessão expirada vira "telas zeradas" sem aviso (GL002-SEC-002) | TRAIN-ONB-01 · VIDEO-ONB-001 |
| Autenticação | Logout (UserPopover → Sair) | header | todos | logado | Onboarding | ✅ | TRAIN-ONB-01 |
| Shell | Menu lateral em 6 grupos (accordion, ordem personalizável) | todas | por perfil | — | Navegação | ✅ | TRAIN-ONB-01 · VIDEO-ONB-002 |
| Shell | Busca Global (Ctrl+K) | header | todos | — | Navegação | ✅ | TRAIN-ONB-01 · VIDEO-ONB-002 |
| Shell | Smart Header (ticker de widgets + mensagens personalizadas + configuração) | header | todos | — | Navegação | ⚠️ widgets "previstos" mostram realizado-de-hoje (GL002-SH-001); widget de alertas críticos nunca exibe (GL002-SH-002) | TRAIN-ONB-01 |
| Shell | Sino de Alertas (badge) | header | todos | — | Alertas | ⚠️ badge satura em "9+" (GL002-UX-001) | TRAIN-ONB-01 |
| Shell | Ajuda contextual "?" por tela | todas | todos | — | Navegação | ✅ (23 telas cobertas) | TRAIN-ONB-01 |
| Shell | Tema claro/escuro + preferências de conforto | `/configuracoes` aba Personalizar | todos* | — | Personalização | ✅ (*aba única visível a não-admin) | TRAIN-ONB-01 |

## 2. CRM / Comercial

| Módulo | Funcionalidade | Tela | Perfil | Pré-requisito | Fluxo relacionado | Status | Treinamento |
|---|---|---|---|---|---|---|---|
| Leads | Criar/editar Lead (dados, origem, temperatura, complemento por objetivo de atendimento — combo de **modelos de objetivo de atendimento** publicados, collection `modelos_objetivo_atendimento`, consumida **exclusivamente aqui** via `LeadFormModal`; não pertence a Reabilitação) | `/leads` | A C CO (F V leitura) | — | Jornada Comercial e1 | ✅ (E2E-001; hooks de integridade) | TRAIN-COM-01 · GUIA-COM-001 · VIDEO-COM-001 |
| Leads | Kanban de pipeline (8 estágios de catálogo) + lista | `/leads` | idem | Lead criado | Jornada Comercial e1–e2 | ✅ | TRAIN-COM-01 · VIDEO-COM-002 |
| Leads | Atividades comerciais + timeline do Lead | `/leads` (drawer) | idem | Lead | Jornada Comercial e2 | ✅ (1ª atividade move p/ contato_inicial) | TRAIN-COM-01 · GUIA-COM-002 |
| Leads | Transições manuais (perdido/cancelado/reabertura) e congelamento no `ganho` | `/leads` | idem | Lead | Jornada Comercial | ⚠️ Lead `cancelado` não reabre (CRM-003, decisão de PO pendente) | TRAIN-COM-01 |
| Estudo Comercial | Criar Estudo Comercial a partir do Lead (WF CONVERSAO_LEAD_EC) | `/leads` → EC | A C CO | Lead ativo | Jornada Comercial e3 | ✅ | TRAIN-COM-02 · GUIA-COM-003 · VIDEO-COM-003 |
| Estudo Comercial | Cenários Comerciais (Base + alternativos): criar, calcular preço, duplicar, negociar, arquivar, versão nova com motivo | EC (seções de Cenário) | A C CO | EC criado | Jornada Comercial e3 | ⚠️ escolha do cliente persiste (BUGFIX-023), mas nova versão/arquivamento não herda/limpa a marca (A-02) — conferir na Proposta | TRAIN-COM-02 · GUIA-COM-004 |
| Estudo Comercial | Precificação (pricing engine; publicar exige preço calculado) | EC | A C CO | Cenário calculado | Jornada Comercial e3 | ✅ | TRAIN-COM-02 |
| Propostas | Gerar Proposta a partir do EC (WF GERAR_PROPOSTA_RASCUNHO; 1 EC = 1 proposta ativa via hook) | `/propostas` | A C CO | EC precificado | Jornada Comercial e4 | ✅ | TRAIN-COM-03 · GUIA-COM-005 · VIDEO-COM-004 |
| Propostas | Registro de envio (canal/data/quem) e negociação; versionamento (versão anterior vira `historica`) | `/propostas` | A C CO | Proposta rascunho | Jornada Comercial e4–e5 | ✅ | TRAIN-COM-03 |
| Propostas | Aceite com cenário vencedor (`decision_id` imutável; espelha projeção oficial) | `/propostas` | A C CO | Proposta comunicada | Jornada Comercial e5 | ✅ (E2.1: aceite-com-vencedor nunca versiona) | TRAIN-COM-03 · GUIA-COM-006 |
| Propostas | Conversão em Contrato rascunho (WF CONVERSAO_PROPOSTA) | `/propostas` | A C CO | Proposta aprovada | Jornada Comercial e6 | ✅ | TRAIN-COM-03 · VIDEO-COM-005 |
| Contratos | Ciclo do Contrato: rascunho → enviado → assinado → vigente; suspenso/encerrado | `/contratos` | A C CO | Contrato rascunho | Jornada Comercial e6–e7 | ⚠️ `suspenso` sem caminho formal de retorno (CRM-002, decisão de PO) | TRAIN-COM-04 · GUIA-COM-007 |
| Contratos | **Ativação do Contrato** (WF ATIVACAO_CONTRATO: cria Cliente + Paciente + PAD + Config. Faturamento + congela Lead; reconciliação por cron server-side) | `/contratos` | A C CO | Contrato assinado | Jornada Comercial e7 → Operacional e1 | ✅ (FIN-001 fechado: config/competência obrigatórias) | TRAIN-COM-04 · GUIA-COM-008 · VIDEO-COM-006 |
| Contratos | Aditivos (manual + automático quando PAD vigente de contrato Vigente é substituído) | `/contratos` | A C CO | Contrato vigente | Comercial/Assistencial | ✅ (CRM-001/G13 fechado) | TRAIN-COM-04 · GUIA-COM-009 |
| Contratos | Reajuste (WF REAJUSTE_CONTRATUAL), Renovação (WF RENOVACAO_CONTRATUAL), Cancelamento (WF CANCELAMENTO_CONTRATO) | `/contratos` | A C CO | Contrato vigente | Comercial/Financeiro | ⚠️ encerramento não grava motivo (CRM-004) | TRAIN-COM-04 |
| Contratos | Documento do contrato (geração via motor documental SDP) | `/contratos` → Documentos | A C CO | Contrato | Documentos | ✅ | TRAIN-DOC-02 |

## 3. Assistência / Operação

| Módulo | Funcionalidade | Tela | Perfil | Pré-requisito | Fluxo relacionado | Status | Treinamento |
|---|---|---|---|---|---|---|---|
| Pacientes | Lista com busca/filtros/status | `/pacientes` | A C F E CO R V | — | Operacional | ✅ | TRAIN-OPS-01 · VIDEO-OPS-001 |
| Pacientes | Cadastro/edição — **`Cadastrar Paciente Existente`** abre o modal **"Novo Paciente"** (abas `Dados`, `Escala Cliente`, `Financeiro`, `Contrato`, `Equipamentos`, `Histórico`; `Nome Completo *`; modalidade = **`Tipo de Atendimento Contratado`** e dias = **`Grade Semanal de Atendimento`**, ambos na aba `Escala Cliente`; botão `Cadastrar Paciente`). O botão **`Novo Paciente`** da mesma tela **não** abre este modal: abre **"Novo Estudo Comercial"** (`PacientesPage.jsx` → `EstudoComercialFormModal`) | `/pacientes` (modais) | A C (CO cria via conversão) | — | Operacional e1 | ⚠️ troca de responsável financeiro sem histórico (CRM-006); **rótulo enganoso**: `Novo Paciente` inicia a jornada comercial, o cadastro direto é `Cadastrar Paciente Existente` (ACAD-CONT-004) | TRAIN-OPS-01 · GUIA-OPS-001 · VIDEO-OPS-001 |
| Pacientes | **Workspace do Paciente** (7 abas: Resumo, Assistencial, Operacional, Comercial, Financeiro, Documentos, Timeline) | `/pacientes/:id` | idem (abas por perfil) | Paciente | todas | ⚠️ a aba **`Resumo`** não carrega — exibe "Erro ao carregar dados / Não foi possível carregar o resumo deste paciente" em **4 de 4** pacientes conferidos em tela (ACAD-CONT-005); Timeline nunca recebe eventos (ACAD-CONT-002) | TRAIN-OPS-02 · VIDEO-OPS-002 |
| Pacientes | Encerrar o acompanhamento do paciente. O que existe em tela é **`Inativar paciente`** (Workspace → menu **`Mais ações`**, item único → diálogo **"Inativar Paciente"** → botão **`Inativar`**): grava `status='inativo'` direto por `pacientesSvc.atualizar`, **sem workflow, sem timeline e sem cancelar atendimentos futuros** | `/pacientes/:id` | A C | Paciente | Operacional e10 | ⛔ **para os eventos de vida**: Alta, Óbito, Suspensão, Internação e Reativação **não têm ponto de entrada na UI**. O Select `Status` do paciente (`PacienteFormModal.jsx:269`) só oferece `Ativo`/`Inativo`, logo o `WFE_STATUS_MAP` (`:873`) que dispararia `ALTA_PACIENTE`/`OBITO_PACIENTE`/`SUSPENSAO_PACIENTE` é inalcançável, e `INTERNACAO_PACIENTE`/`REATIVACAO_PACIENTE` não têm sequer mapeamento (ACAD-CONT-006, §7). GL002-OPS-003 (lançamento manual pós-óbito não bloqueado no servidor) permanece registrado, mas hoje é inatingível pela UI porque não há como pôr o paciente em óbito | TRAIN-OPS-06 · GUIA-OPS-008 |
| Profissionais | Cadastro/edição de profissional — botão **`Novo Profissional`**; campos que bloqueiam o salvamento: **`Nome Completo *`**, **`Profissão *`**, **`Tipo de Contrato *`** e **`Valor Plantão (R$) *`** (`CuidadoraFormModal.jsx:473` → "Preencha todos os campos obrigatórios."); `Status *` também é marcado, mas já nasce `Ativo`. Classificação = **`Classificação na Escala`** (Diurno/Noturno/Folguista/Plantonista) | `/cuidadoras` | A C R | — | Operacional | ✅ | TRAIN-OPS-03 / TRAIN-RH-01 · GUIA-RH-001 · VIDEO-RH-001 |
| Profissionais | Documentos do profissional (via Central de Documentos → Anexos) | `/documentos-central/anexos` | A C R | Profissional | Documentos | ✅ | TRAIN-RH-02 |
| PAD | Plano Assistencial: criar, itens, ativar versão, nova versão (WF NOVA_VERSAO_PLANO), vigência | `/plano-assistencial` | A C E | Paciente (nasce na ativação do contrato) | Operacional e2 | ✅ (CERT-ASSIST-001; Aditivo automático ao substituir PAD de contrato vigente) | TRAIN-ASS-01 · GUIA-ASS-001 · VIDEO-ASS-001 |
| Reabilitação | **Prescrições + Agenda** (abas reais: `Prescrições` e `Agenda`, rota única `?aba=`; prescrição = regra recorrente de atendimento especializado — fisioterapia, nutrição, fonoaudiologia, psicologia, terapia ocupacional, supervisão de enfermagem — com frequência, profissional, valor/sessão e vigência; ação **`Novo Evento`** → modal **"Novo Evento Assistencial"**: `Paciente *`, `Tipo *`, **`Título *`**, `Contrato`, `PAD`, `Frequência (qtd)`, `Período`, `Profissional`, `Valor por sessão (R$)`, `Data Início`, `Data Fim (opcional)` e **`Descrição / Detalhamento Clínico`**) | `/eventos-assistenciais` (menu: **Reabilitação**) | A C E | Paciente | Assistencial | ◐ tela existente e funcional; não exercitada pela GL-002. O modal **tem** campo clínico livre (`Descrição / Detalhamento Clínico`), mas ele descreve a prescrição: **não há registro de evolução/intercorrência como fluxo próprio, com data do fato e dado estruturado** | TRAIN-ASS-02 · GUIA-ASS-002 |
| Escala | Visões (rótulos em tela): **`Lista`**, **`Calendário`** (centrado no paciente ☀/🌙), **`Cobertura`**, **`Por Profissional`**; 10 KPIs no topo — `Turnos previstos`, `Turnos cobertos`, `Turnos descobertos`, `Cobertura`, `Total de Atendimentos`, `Profissionais Escalados`, `Pacientes Cobertos`, `Pacientes Sem Cobertura`, `Horas Programadas`, `Plantões Programados` | `/escala` | A C | Pacientes/profissionais | Operacional e4–e6 | ✅ | TRAIN-OPS-04 · VIDEO-OPS-003 |
| Escala | **Gerar escala** — botão `Gerar Escala` → modal `Gerar Escala` com **`Paciente`** (um por vez), **`Origem da Escala`** (3 opções: **`Pelo PAD (modalidades)`** · **`Pelas Alocações (profissional × paciente)`** · **`Pela Escala Padrão do paciente`** — WFs GERACAO_ESCALA_PLANO/ALOCACOES/PADRAO), `Período`, `Data de Início`, `Data de Fim`; rodapé `Fechar` / `Gerar Escala`. Gates de validação e bloqueio de conflito | `/escala` (modal Gerar) | A C | Paciente ativo com modalidade/PAD | Operacional e4 | ✅ (OPS-001 fechado: hook + índice único) | TRAIN-OPS-04 · GUIA-OPS-003 · VIDEO-OPS-004 |
| Escala | Atendimento manual — botão **`Adicionar Atendimento`** → modal homônimo: `Data *`, `Paciente *`, blocos **`☀️ Diurno`** e **`🌙 Noturno`** (cada um com `Profissional` e `Observações` próprios), resumo Faturamento/Custo/Lucro, rodapé `Cancelar` / `Salvar Atendimento`. **Não há campo de vínculo titular/substituta**: o rótulo `Substituta` só aparece quando o mesmo modal é aberto pelo ⟳ da célula do turno (`AtendimentoFormModal.jsx:450`) | `/escala` (modal) | A C | Paciente | Operacional e5 | ⚠️ profissional `inativo` escalável (GL002-OPS-002); mesma pessoa diurno+noturno em casas diferentes aceita (GL002-OPS-001-24h) | TRAIN-OPS-04 · GUIA-OPS-004 |
| Escala | **Substituição de profissional** (ícone ⟳ na visão Lista → modal "🔄 Substituir Profissional(is)": escolha manual da substituta em lista alfabética de ativas; conflito recusado pelo hook server-side no salvamento) | `/escala` (visão Lista, modal) | A C | Atendimento existente com turno esperado | Operacional e6 | ◐ **UI parcial**: o motor de cobertura e o WF `SOLICITACAO_COBERTURA` (7 etapas, ranking em 5 dimensões, modos automático/assistido, timeline + auditoria + reflexo financeiro) estão implementados e certificados **no back-end** (BUGFIX-003), mas **nenhuma tela os aciona** — `confirmarSubstituicao()` não tem consumidor e o gatilho `!id` de `useAtendimentos.js` é inalcançável (CERT-OPS-03B §10.6/§11; MATRIZ_GERAL §141). Não há botão "Solicitar Cobertura", ranking de candidatas nem configuração de modo automático em nenhuma tela. A substituição real é um UPDATE direto: **sem timeline e sem campos de auditoria**. Treinar apenas o fluxo manual, com a checagem humana de conflito | TRAIN-OPS-05 · GUIA-OPS-005 · VIDEO-OPS-005 |
| Escala | Encerrar a vida de um atendimento. O que existe em tela na visão `Lista` são três ações de linha: ⟳ (`Substituir`/`Atribuir <turno>`), ✏️ (editar) e 🗑️ (**`Excluir atendimento`**, com o aviso "Esta ação não pode ser desfeita."), mais a ação em massa `Excluir N registros` | `/escala` | A C | Atendimento | Operacional e7 | ⛔ **não existem botões `Cancelar` nem `Encerrar` em tela alguma**: `CANCELAMENTO_ATENDIMENTO` e `ENCERRAMENTO_ATENDIMENTO` estão no `workflowRegistry.js`/`workflowDefinitions.js` e **nenhum ponto da UI os aciona** (ACAD-CONT-007, §7). O bloqueio financeiro pós-fechamento de competência (RF-003 server-side) continua ✅ e independe destes workflows | TRAIN-OPS-06 · GUIA-OPS-006 |
| Escala | Exportação Excel da escala | `/escala` | A C | dados no período | Operacional | ⚠️ exporta fora do período filtrado (OPS-006, aberto) | TRAIN-OPS-04 (nota) |
| Operação | Pendências operacionais: gerar (idempotente, dedup), listar, tratar | `/pendencias` | A C | — | Operacional e8 | ✅ (GL-002: 3× sem duplicar) | TRAIN-OPS-07 · GUIA-OPS-007 · VIDEO-OPS-006 |
| Operação | Central de Alertas — filtro **`Tipo de Alerta`** com **6 tipos**: `Pagamento Profissional` · `Recebimento Cliente` · `Adiantamento` · `Margem Baixa` · `Escala Sem Cobertura` · `Conflito de Profissional`; 7 cards de contador (os 6 acima + `Documentos dos Profissionais`) | `/alertas` | A C | — | Operacional e8 | ⚠️ GL002-ALT-001..004 (ver TRAIN-AUD-001 §7.2). Dois tipos existem no banco e **não** na tela: `documento_cuidadora` tem card mas nenhum hook o escreve (card sempre 0), e `despesa_recorrente` é escrito por `pb_hooks/alerta-despesa-recorrente.pb.js` mas não tem rótulo, filtro nem card — cairia como "Desconhecido" (`AlertasPage.jsx:302`) | TRAIN-OPS-07 · GUIA-OPS-009 |

## 4. Financeiro

| Módulo | Funcionalidade | Tela | Perfil | Pré-requisito | Fluxo relacionado | Status | Treinamento |
|---|---|---|---|---|---|---|---|
| Config. Financeira | Config. de Faturamento por contrato (base de cálculo: valor_fixo/por_plantao/por_hora…; ciclo mensal/quinzenal/…; vigência) | `/financeiro-config` | A (F leitura da tela? rota admin) | Contrato | Financeira e1 | ⚠️ `por_hora` sem `valor_hora` fatura R$ 0,00 silenciosamente (GL002-FIN-002) — checklist obrigatório | TRAIN-FIN-01 · GUIA-FIN-001 · VIDEO-FIN-001 |
| Config. Financeira | Config. de Pagamento por profissional (valor plantão/hora, vigência) | `/financeiro-config` | A | Profissional | Financeira e1 | ✅ (checks de Saúde cobrem ausência — SAU-002 corrigido 21/08) | TRAIN-FIN-01 · GUIA-FIN-001 |
| Competências | Criar Competência (tipo `faturamento`/`pagamento` + período + centro de custo opcional) | `/financeiro-config` aba Competências | A | Config. vigente | Financeira e2 | ✅ (granularidade por período/tipo; evolução por contrato/profissional é desenho alvo) | TRAIN-FIN-02 · GUIA-FIN-002 · VIDEO-FIN-002 |
| Competências | **Apurar** (tempo real sobre atendimentos do período) | `/competencias` | A F | Competência aberta | Financeira e3 | ⚠️ **GL002-FIN-001 (P0)**: contrato de valor fixo + atendimentos fora da grade contratada apura valor divergente — **conferir antes de fechar é obrigatório** | TRAIN-FIN-02 · GUIA-FIN-003 |
| Competências | **Conferência** (tela dedicada somente leitura, composição do valor) | `/conferencia-competencia` | A F C | Competência apurada | Financeira e4 | ✅ (mitigação oficial do P0) | TRAIN-FIN-02 · GUIA-FIN-003 · VIDEO-FIN-003 |
| Competências | Snapshot imutável (v1, v2…) + **Fechar** (trava valor; bloqueio server-side de edição financeira dos atendimentos — RF-003) | `/competencias` | A F | Conferida | Financeira e5 | ✅ | TRAIN-FIN-02 · GUIA-FIN-004 |
| Competências | **Gerar Financeiro** (faturamento → 1 Recebimento por cliente; pagamento → 1 Pagamento por profissional, com adiantamentos abatidos; idempotente) | `/competencias` | A F | Fechada | Financeira e6 | ⚠️ recebimento gerado sai sem `data_vencimento`/`contrato_id` (GL002-FIN-003) — conferir e completar após gerar | TRAIN-FIN-02 · GUIA-FIN-004 · VIDEO-FIN-004 |
| Competências | Reabertura excepcional auditada (motivo obrigatório) | `/competencias` | A F | Fechada | Financeira | ✅ | TRAIN-FIN-02 (avançado) |
| Recebimentos | Lista/baixa de recebimentos de clientes (pendente → parcial → recebido) | `/recebimentos` | A F C | Recebimento gerado | Financeira e7 | ✅ | TRAIN-FIN-03 · GUIA-FIN-005 · VIDEO-FIN-005 |
| Pagamentos | Lista/baixa de pagamentos a profissionais (WF REGISTRO_PAGAMENTO) | `/pagamentos` | A F C | Pagamento gerado | Financeira e7 | ✅ | TRAIN-FIN-03 · GUIA-FIN-006 |
| Adiantamentos | Adiantamentos a profissionais (lançamento, desconto em pagamento, alerta) | `/adiantamentos` | A F | Profissional | Financeira | ✅ | TRAIN-FIN-04 · GUIA-FIN-007 |
| Despesas | Despesas da empresa — tela **"Despesas Operacionais"**, botão **`Nova Despesa`** → modal com `Data *`, `Categoria *` (agrupada), `Descrição *`, `Valor (R$) *`, `Forma de Pagamento`, `Observações`; filtros `Buscar`, `Categoria`, `Competência` | `/despesas` | A F | — | Financeira | ⚠️ **o formulário não expõe `recorrente`** (`DespesaFormModal.jsx`), embora o campo exista na collection desde a migration `010_add_recorrente_despesas` e `pb_hooks/alerta-despesa-recorrente.pb.js` dependa dele — não há como marcar recorrência nem produzir o alerta pela UI (ACAD-CONT-008, §7) | TRAIN-FIN-04 · GUIA-FIN-008 |
| Fluxo de Caixa | Visão consolidada entradas × saídas (lê Competências/lançamentos) — subtítulo "Visão consolidada de entradas, saídas e saldo dos **últimos 6 meses**"; KPIs `Entradas (mês atual)`, `Saídas (mês atual)`, `Saldo (mês atual)`, `A Receber / A Pagar (geral)` | `/fluxo-caixa` | A F | dados financeiros | Financeira e8 | ✅ (TASK-FIN-026) — **sem seletor de período**: a janela é fixa em 6 meses (`FluxoCaixaPage.jsx`); a leitura por período configurável é do Histórico e dos Relatórios | TRAIN-FIN-05 · VIDEO-FIN-006 |
| Histórico | Entradas e saídas por mês; histórico por paciente/profissional; Top 5 por plantões | `/historico` | A F C | dados | Gestão | ⚠️ contagem "ativos+inativos ≠ total" sem explicar demais estados (GL002-UX-002) | TRAIN-GES-02 |

## 5. Documentos

| Módulo | Funcionalidade | Tela | Perfil | Pré-requisito | Fluxo relacionado | Status | Treinamento |
|---|---|---|---|---|---|---|---|
| Central | Painel da Central + **Wizard `Gerar Documento`** (menu: **Novo**) — 3 etapas: **`Origem`** → `Detalhes` → `Confirmação`. A etapa 1 começa por **`Origem do Documento *`** (`Contrato` · `Proposta` · `Em branco (preenchimento manual)`), depois o registro (**`Contrato *`** ou **`Proposta *`**; em branco pede **`Modelo *`**) e só então, na origem Contrato, o **`Tipo de Documento *`** | `/documentos-central` (+`?gerar=1`) | A F C R CO E | Modelo publicado + entidade | Documentos e1 | ⚠️ sem preview antes de gerar; dropdown de contrato mostra só número (GL002-UX-003) — conferir dados antes | TRAIN-DOC-01 · GUIA-DOC-001 · VIDEO-DOC-001 |
| Central | "Gerados": lista/visualização/download de documentos gerados (código TIPO-AAAA-NNNNN) | `/documentos-central/todos` | A F C R CO E | Documento gerado | Documentos e2 | ✅ (duplo clique não duplica) | TRAIN-DOC-01 · VIDEO-DOC-002 |
| Central | "Anexos" (DMS por entidade: pacientes, profissionais, contratos…) — botão **`Novo Anexo`** → `Tipo de Vínculo *`, `Registro *`, **`Tipo de Documento *`** (o "categoria" do material antigo), `Título *`, **`Data de Validade`**, `Observações`, `Arquivo (PDF, imagem ou Word — até 10MB) *`; versionamento com `Motivo da Nova Versão *` | `/documentos-central/anexos` | A C R | Entidade | Documentos e3 | ✅ — **há** campo de validade no anexo; o que não existe é alerta ou bloqueio automático por vencimento (a conferência da vigência continua humana) | TRAIN-DOC-03 · GUIA-DOC-002 |
| Modelos | **Document Studio** ("Modelos"): criar, editar, versionar, publicar, arquivar modelos SDP; preview preenchendo formulário; capacidades por perfil (`capacidadesModelos`) | `/document-studio` | A C R gestão · F CO ver versões+preview · E preview | — | Documentos e4 | ✅ (RBAC homologado e congelado — CONSOLIDATION-003) | TRAIN-DOC-02 · GUIA-DOC-003 · VIDEO-DOC-003 |
| Modelos | Biblioteca de Componentes documentais (blocos reutilizáveis) | `/biblioteca-componentes` | A C R | — | Documentos e4 | ✅ | TRAIN-DOC-02 (avançado) |
| Exportação | PDF (rasterizado) e DOCX (nativo); impressão | telas de documento | conforme tela | Documento | Documentos | ⚠️ PDF por rasterização (DOC-004); assinatura digital é bloco visual, sem validade jurídica (DOC-001) | TRAIN-DOC-01 (nota) |
| Legado | Rota `/gestao-documentos` e coleção `templates` antiga | redirect | — | — | — | 🏛 redirect mantido; coleção legada zerada (TD-003) | não treinar |
| Descontinuado | "Publicações" (`/documentos-central/publicacoes`) | redirect p/ Modelos | — | — | — | ✖ | não treinar |

## 6. Gestão / Administração

| Módulo | Funcionalidade | Tela | Perfil | Pré-requisito | Fluxo relacionado | Status | Treinamento |
|---|---|---|---|---|---|---|---|
| Dashboard | 3 visões (Executivo, Operacional, Minha Empresa Hoje) com KPIs por área, filtros de período, drill-down, exportar | `/dashboard` | todos os perfis (conteúdo por permissão) | — | Gestão | ✅ (GL-002: valores coerentes com o banco) | TRAIN-GES-01 · VIDEO-GES-001 |
| Relatórios | Tela **"Emissão de Relatórios"**: `Tipo de Relatório` com 3 opções — **`Resumo Mensal (Executivo)`** · **`Operacional por Paciente`** · **`Extrato por Profissional`** — mais `Mês de Referência` e, nos dois últimos, `Selecionar Paciente`/`Selecionar Profissional`; botão **`Gerar Documento`**; preview na própria tela + impressão/PDF/Excel | `/relatorios` | A F C | dados no mês | Gestão | ✅ | TRAIN-GES-02 · GUIA-GES-001 · VIDEO-GES-002 |
| Saúde do Sistema | 17 checks de integridade de dados + execução manual + encaminhamento | `/saude-sistema` | A | — | Governança | ⚠️ audita dados, não infraestrutura (GL002-SAU-001); subconta >500 (SAU-003/004); check de config. de pagamento corrigido em 21/08 (SAU-002) | TRAIN-ADM-03 · GUIA-ADM-003 |
| Pendências | (ver Operação §3) | `/pendencias` | A C | — | Operacional | ✅ | TRAIN-OPS-07 |
| Configurações | Usuários — botão **`Novo Usuário`** → modal com **`Nome *`**, **`CPF *`**, **`Celular *`**, **`Cargo *`**, **`E-mail *`**, **`Senha *`** (obrigatória só na criação) e `Perfil de Acesso`; botão `Criar Usuário`. Os cinco primeiros bloqueiam o salvamento (`ConfiguracoesPage.jsx:146`) | `/configuracoes?aba=usuarios` | A | — | Administração e1 | ✅ | TRAIN-ADM-01 · GUIA-ADM-001 · VIDEO-ADM-001 |
| Configurações | Sistema (dados da empresa, tema global/branding, parâmetros) | `?aba=config_sistema` | A | — | Administração | ✅ | TRAIN-ADM-02 · VIDEO-ADM-002 |
| Configurações | Perfis (permissões/módulos/comportamentos por papel) e Módulos | `?aba=config_perfis` / `config_modulos` | A | — | Administração | ✅ | TRAIN-ADM-02 |
| Configurações | Auditoria — painel **"Log de alterações"** com filtro `Filtrar por tipo` (`Sistema` · `Perfil` · `Usuário` · `Reset` · `Importação`), sobre a collection `settings_audit` | `?aba=auditoria` | A | — | Governança | ⚠️ é trilha de **alterações de configuração**, não de todas as ações administrativas: `logAudit` só é chamado por `ConfiguracoesPage.jsx` (dados da empresa, tema global, preferências de perfil, reset e importação). **Criar, editar ou excluir usuário não gera registro** — `usuariosService` nunca chama `logAudit`, e a origem `Usuário` do filtro nunca é escrita (ACAD-CONT-009, §7) | TRAIN-ADM-03 |
| Configurações | Backup / Restauração | `?aba=backup` | A | — | Governança | ✅ (BKP-000 certificado: backup+restore reais executados) | TRAIN-ADM-03 · GUIA-ADM-002 · VIDEO-ADM-003 |
| Configurações | Motor de Escalas (catálogos: turnos, tipos de atendimento, tipos/regras de escala) | `?aba=motor_escalas` | A | — | Operacional | ⚠️ variante 24x48 existe no catálogo e não gera (OPS-005, aberto) | TRAIN-ADM-02 · GUIA-ADM-004 |
| Configurações | Personalizar (conforto: claro/escuro, escala, animações) | `?aba=personalizar` | todos | — | Pessoal | ✅ | TRAIN-ONB-01 |

## 7. Fora do treinamento (não implementado / planejado / descontinuado)

| Item | Status | Motivo |
|---|---|---|
| App/módulo do perfil `cuidador` | ⛔ | planejado (perfil hoje só vê Dashboard) |
| Férias/afastamentos de profissional | ⛔ | OPS-007 — sem collection |
| Glosas de convênio | ⛔ | FIN-002 do backlog — sem fluxo |
| Assinatura eletrônica com validade jurídica | ⛔ | DOC-001 — bloco de assinatura é visual |
| Módulo Reuniões e fluxos do repositório documental | ⛔ | especificação (docs/document-platform/WORKFLOW.md) |
| Arquitetura BPS TO-BE (Serviço/Bloco/Ocorrência/Lançamento) | ⛔ | modelo alvo (ADR-TOBE), não o sistema atual |
| Mapa de Cobertura (view dedicada) | ⛔ | estrutura preparada, sem tela |
| Ranking de candidatas / modo assistido de substituição (UI) | ⛔ | motor e workflow prontos e certificados (BUGFIX-003), sem tela que os acione — `confirmarSubstituicao()` sem consumidor |
| Configuração `substituicao_automatica_habilitada` | ⛔ | lida pelo workflow, sem tela que a escreva (não semeada em `system_settings`) |
| **Eventos de vida do paciente (Alta, Óbito, Suspensão, Internação, Reativação)** — ACAD-CONT-006 | ⛔ | Os cinco workflows existem e estão testados (`workflowExecutor.eventosVida.test.js`), mas **nenhuma tela os aciona**. O Select `Status` do paciente (`PacienteFormModal.jsx:269`) só oferece `Ativo`/`Inativo`; o `WFE_STATUS_MAP` (`:873`), que só dispara para `alta`/`obito`/`suspenso`/`cancelado`, é portanto **código inalcançável**, e `INTERNACAO_PACIENTE`/`REATIVACAO_PACIENTE` não têm nem mapeamento. Fora dos testes, o único consumidor dos IDs no repositório é esse mapa morto. O que a UI oferece é **`Inativar paciente`** (Workspace → `Mais ações`), um `update` direto de `status` — sem workflow, sem timeline e **sem cancelar atendimentos futuros** |
| **Cancelar / Encerrar atendimento (acionador na UI)** — ACAD-CONT-007 | ⛔ | `CANCELAMENTO_ATENDIMENTO` e `ENCERRAMENTO_ATENDIMENTO` estão registrados em `workflowRegistry.js`/`workflowDefinitions.js` e **nenhum ponto da UI os chama**. Na visão `Lista` da Escala as ações de linha são ⟳ (substituir/atribuir), ✏️ (editar) e 🗑️ (`Excluir atendimento`, irreversível), mais `Excluir N registros` em massa. Consequência: hoje o único caminho oferecido ao usuário para tirar um atendimento da escala é justamente o que destrói o registro |
| **Auditoria de criação/alteração de usuários** — ACAD-CONT-009 | ⛔ | `settings_audit` registra apenas alterações de configuração: `logAudit` é chamado exclusivamente por `ConfiguracoesPage.jsx` (empresa, tema global, preferências por perfil, reset, importação). `usuariosService.criar/atualizar/deletar` **nunca** o chamam, e a origem `Usuário` — que existe no enum e no filtro da aba — nunca é escrita. Criar, promover ou excluir usuário não deixa rastro na aba Auditoria |
| **Marcar despesa como recorrente (campo na UI)** — ACAD-CONT-008 | ⛔ | `despesas.recorrente` existe na collection desde a migration `010_add_recorrente_despesas` e `pb_hooks/alerta-despesa-recorrente.pb.js` cria o alerta `despesa_recorrente` quando o campo é verdadeiro — mas `DespesaFormModal.jsx` **não expõe o campo**, então nada na UI consegue ligá-lo. O tipo de alerta correspondente também não tem rótulo, filtro nem card na Central de Alertas |
| **Aba `Resumo` do Workspace do Paciente** — ACAD-CONT-005 | ⚠️ defeito de produto | A aba abre e falha: "Erro ao carregar dados / Não foi possível carregar o resumo deste paciente / Tentar novamente", reproduzido em **4 de 4** pacientes da réplica. A aba existe (não é lacuna de tela), mas não entrega conteúdo — o material didático não pode apoiar nenhum procedimento nela |
| Registro de "Ocorrência" do paciente (formulário) | ⛔ | o botão "Nova Ocorrência" do Workspace navega para `/eventos-assistenciais`; não há collection nem formulário de ocorrência |
| Timeline do paciente (alimentação) | ⛔ | `timeline_events` com `entity_type='paciente'` não é escrito por nenhum ponto do sistema (ver `pages/pacienteWorkspace/timelineNav.js`) |
| Integrações ISA / WhatsApp / n8n / Evolution API | ⛔ | roadmap |
| Workflow APROVACAO_SIMULACAO | ✖ | descontinuado (ADR-009) |
| Tela "Publicações"; página antiga "Documentos RH" (`/documentos`) | ✖ | removidas (redirect/eliminada) |
| Coleções `templates`/`template_versoes` | 🏛 | legado zerado, candidato a remoção |

---

**Cobertura desta matriz:** 73 linhas mapeadas nas §1–§6 — 67 treináveis diretamente
(45 ✅ + 22 ⚠️), 2 ◐ cujo treino se restringe ao que tem tela, **2 ⛔ cuja funcionalidade
não tem ponto de entrada na UI** (Eventos de vida do paciente e Cancelar/Encerrar
atendimento — treina-se o contorno real, nunca o workflow), 2 fora de escopo ativo
(1 🏛 legado, 1 ✖ descontinuada) — mais 20 itens declarados não-implementados/com defeito
na §7. Recontagem 1.2.0 de 28/08/2026, tela a tela: 5 linhas deixaram de ser ✅ (Workspace,
Cancelar/Encerrar, Auditoria, Despesas, Eventos de vida — esta já era ⚠️) e a §7 ganhou 5
entradas. Totais anteriores: "69 treináveis / 49 ✅ + 20 ⚠️ / 15 na §7"; antes disso,
"66 / 54 / 2 / 10 + 11", que já não correspondia à tabela. Toda linha "Treinamento" existe no
[CURRICULO.md](../CURRICULO.md) e na
[Matriz Funcionalidade × Treinamento](../MATRIZ_FUNCIONALIDADES_TREINAMENTO.md).
