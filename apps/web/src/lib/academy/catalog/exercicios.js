/**
 * exercicios.js — Catálogo de exercícios práticos da Academia.
 * ============================================================================
 * ACADEMIA-001. Conteúdo derivado integralmente dos materiais auditados
 * (`docs/treinamento/exercicios/EX-*.md`, versão 1.0.0 de 21/08/2026), que por
 * sua vez saíram da auditoria TRAIN-AUD-001/002 — nenhuma tarefa e nenhum
 * critério aqui foi inventado: `tarefas` e `criterios` são transcrição literal
 * do documento de origem, com normalização apenas de pontuação e marcadores.
 *
 * EXCEÇÃO DECLARADA (28/08/2026): EX-OPS-01, EX-OPS-03 e EX-ASS-02 DIVERGEM do
 * documento de origem porque a reprodução em tela mostrou que parte das tarefas e
 * dos critérios era insatisfazível — o produto nunca teve o fluxo descrito
 * (ACAD-CONT-001: não há "Solicitar Cobertura" nem ranking de candidatas;
 * ACAD-CONT-002: não há formulário de ocorrência e a Timeline do paciente não
 * recebe eventos; ACAD-CONT-003: a aba é `Prescrições`, e o que ela guarda é
 * regra recorrente). Um critério que ninguém consegue cumprir não reprova o
 * aluno: reprova o material. Cada divergência está comentada no exercício.
 *
 * SEGUNDA RODADA DA MESMA EXCEÇÃO (28/08/2026, recontagem tela a tela): também
 * DIVERGEM EX-OPS-01, EX-OPS-02, EX-OPS-04, EX-ASS-02, EX-FIN-04, EX-DOC-01,
 * EX-RH-02, EX-GES-02, EX-ADM-01 e EX-ADM-03. As lacunas de produto envolvidas
 * estão registradas na §7 de TRAIN-AUD-002:
 *   · ACAD-CONT-004 — `Novo Paciente` abre "Novo Estudo Comercial"; o cadastro
 *     direto é `Cadastrar Paciente Existente`.
 *   · `PRE-002` — a aba `Resumo` do Workspace não carregava: FALSO POSITIVO de
 *     réplica desatualizada, fechado em 28/08/2026 (o produto real já estava
 *     corrigido desde 25/08). Não confundir com `ACAD-CONT-005`, que é outro
 *     achado (`financeiro.despesas` sem questão).
 *   · ACAD-CONT-006 — os cinco eventos de vida do paciente não têm ponto de
 *     entrada na UI: só existe `Inativar paciente`, que não cancela nada.
 *   · ACAD-CONT-007 — não existem botões `Cancelar`/`Encerrar` de atendimento.
 *   · ACAD-CONT-008 — o formulário de Despesas não expõe `recorrente`.
 *   · ACAD-CONT-009 — a Auditoria não registra criação/alteração de usuários.
 *   · ACAD-CONT-014 — o modal de prescrição TEM `Descrição / Detalhamento
 *     Clínico`: a negação anterior era leitura de schema, não de tela.
 *   · ACAD-CONT-015 — o Fluxo de Caixa não tem seletor de período.
 *   · ACAD-CONT-016/017/018/019 — rótulos reais do wizard de documentos, dos
 *     anexos, dos relatórios e do cadastro de usuários.
 *
 * Convenção de IDs (estáveis, nunca renomeados):
 *   EX-COM-01 → `ex.com.01`   ·   `codigo` = o código do material auditado.
 * Os cursos referenciam estes IDs em `exerciciosObrigatorios` e em
 * `aula.exercicioId`; renomear um ID aqui quebra o vínculo com a certificação.
 *
 * AMBIENTE: todos os exercícios são executados em homologação, com dados
 * fictícios. Onde o cabeçalho do documento de origem declara o ambiente, ele é
 * preservado em `prerequisitos` — nunca produção, nunca dado real de paciente.
 */

import { exercicio } from './schema.js';

// ── Onboarding (EX-ONB) ─────────────────────────────────────────────────────

const exOnb01 = exercicio({
  id: 'ex.onb.01',
  codigo: 'EX-ONB-01',
  titulo: 'Primeiro acesso e reconhecimento',
  objetivo: 'Entrar no sistema e localizar as áreas principais sem ajuda.',
  prerequisitos: ['Ambiente de homologação', 'Usuário de homologação criado pelo instrutor'],
  features: ['acesso.login', 'shell.navegacao', 'shell.smart_header', 'shell.busca_global'],
  tarefas: [
    'Fazer login; identificar no topo: Smart Header, busca, sino, seu perfil.',
    'Expandir os 6 grupos do menu e citar 1 finalidade de cada.',
    'Abrir a ajuda "?" da tela Escala e localizar a seção "erros comuns".',
    'Sair do sistema e entrar novamente (simulando o reflexo de sessão expirada).',
  ],
  criterios: [
    'Login/logout sem apoio.',
    '6 grupos explicados em uma frase cada.',
    'Ajuda contextual localizada.',
  ],
});

const exOnb02 = exercicio({
  id: 'ex.onb.02',
  codigo: 'EX-ONB-02',
  titulo: 'Busca e preferências',
  objetivo: 'Dominar o Ctrl+K e as preferências pessoais.',
  prerequisitos: ['Ambiente de homologação', 'EX-ONB-01 concluído'],
  features: ['shell.busca_global', 'admin.configuracoes'],
  tarefas: [
    'Via Ctrl+K, localizar: 1 paciente, 1 profissional e 1 lead indicados pelo instrutor (cronometrar — meta < 60s no total).',
    'Alternar tema claro/escuro em Configurações → Personalizar e retornar ao original.',
    'Explicar (oralmente) por que a busca é a checagem anti-duplicidade.',
  ],
  criterios: [
    '3 registros localizados no tempo.',
    'Tema alternado.',
    'Justificativa correta da checagem.',
  ],
});

// ── Comercial (EX-COM) ──────────────────────────────────────────────────────

const exCom01 = exercicio({
  id: 'ex.com.01',
  codigo: 'EX-COM-01',
  titulo: 'Lead completo',
  objetivo: 'Registrar e qualificar uma oportunidade sem duplicidade.',
  prerequisitos: ['Ambiente de homologação', 'Trilha ONB concluída'],
  features: ['crm.leads', 'shell.busca_global'],
  // ACAD-CONT-021 (28/08/2026): a tarefa "criar o Lead com origem e temperatura"
  // não dizia onde eles ficam. `+ Novo Lead` é um assistente de 4 etapas e os dois
  // campos vivem na ÚLTIMA (Comercial); como o wizard salva de qualquer etapa, o
  // aluno que parasse na primeira cumpriria "criar o Lead" e falharia no critério.
  tarefas: [
    'Ctrl+K para verificar duplicidade do nome dado pelo instrutor.',
    'Criar o Lead percorrendo as 4 etapas do assistente (Pessoas · Local · Avaliação · Comercial) e preenchendo Origem e Temperatura na Etapa 4, antes de clicar em Cadastrar Lead.',
    'Registrar 2 follow-ups com combinados objetivos.',
    'Verificar no Kanban o avanço automático para Contato Inicial.',
    'Localizar o Lead pela busca.',
  ],
  criterios: [
    'Lead único.',
    'Origem/temperatura preenchidas — conferidas na Etapa 4 do assistente ou no cartão do Kanban.',
    'Funil avançou pelo follow-up (não por arrasto).',
    'Timeline legível.',
  ],
});

const exCom02 = exercicio({
  id: 'ex.com.02',
  codigo: 'EX-COM-02',
  titulo: 'Estudo Comercial e cenários',
  objetivo: 'Transformar a necessidade em opções calculadas.',
  prerequisitos: ['Ambiente de homologação', 'EX-COM-01 concluído'],
  features: ['crm.estudo_comercial', 'crm.propostas'],
  tarefas: [
    'Criar Estudo Comercial a partir do Lead.',
    'Na proposta, criar 1 cenário alternativo além do Base.',
    'Calcular a precificação dos dois.',
    'Registrar desconto no alternativo (seção Negociação).',
    'Marcar o escolhido pelo cliente.',
    'Conferir visualmente a marca do escolhido (ressalva A-02).',
  ],
  criterios: [
    '2 cenários calculados.',
    'Base preservado.',
    'Escolha marcada e conferida.',
    'Candidato explica por que cenário enviado não se edita (duplicar/versionar).',
  ],
});

const exCom03 = exercicio({
  id: 'ex.com.03',
  codigo: 'EX-COM-03',
  titulo: 'Proposta: gerar, enviar, aceitar, converter',
  objetivo: 'Executar o ciclo formal da proposta com rastreabilidade.',
  prerequisitos: ['Ambiente de homologação', 'EX-COM-02 concluído'],
  features: ['crm.propostas', 'crm.contratos'],
  tarefas: [
    'Gerar Proposta Rascunho (valor do plantão + modalidade indicados pelo instrutor).',
    'Conferir o valor total calculado (dias × valor).',
    'Registrar envio (canal/data).',
    'Simular ajuste de condição → verificar V2 e V1 histórica.',
    'Registrar aceite com cenário vencedor.',
    'Converter em contrato.',
  ],
  criterios: [
    'PR gerada com valor correto.',
    'Envio auditável.',
    'Versionamento ocorrido.',
    'Aceite com vencedor.',
    'Contrato rascunho criado e 100% preenchido.',
  ],
});

const exCom04 = exercicio({
  id: 'ex.com.04',
  codigo: 'EX-COM-04',
  titulo: 'Contrato e Ativação',
  objetivo: 'Formalizar e ativar com as conferências pós-ativação.',
  prerequisitos: ['Ambiente de homologação', 'EX-COM-03 concluído'],
  features: ['crm.contratos', 'crm.ativacao', 'operacao.pacientes', 'assistencial.pad', 'financeiro.configuracao', 'crm.leads'],
  tarefas: [
    'Registrar envio e assinatura do contrato.',
    'Ativar.',
    'Conferir: paciente criado (modalidade/dias), PAD inicial, config de faturamento em Financeiro → Configuração.',
    'Verificar o Lead congelado em Ganho.',
  ],
  criterios: [
    'Contrato Vigente.',
    'As 3 conferências feitas e anotadas.',
    'Candidato explica por que não se cadastra paciente antes de ativar.',
  ],
});

// ── Operação (EX-OPS) ───────────────────────────────────────────────────────

const exOps01 = exercicio({
  id: 'ex.ops.01',
  codigo: 'EX-OPS-01',
  titulo: 'Paciente e Workspace',
  objetivo: 'Cadastrar corretamente um paciente e ler seu Workspace.',
  prerequisitos: ['Ambiente de homologação', 'Trilha ONB concluída'],
  features: ['operacao.pacientes', 'operacao.workspace_paciente', 'shell.busca_global'],
  // ACAD-CONT-002 (28/08/2026): a tarefa 4 ("Registrar uma Ocorrência de teste")
  // e o critério 3 ("Ocorrência registrada na Timeline") eram insatisfazíveis —
  // não existe formulário de ocorrência e a Timeline do paciente nunca recebe
  // eventos. Passam a exercitar a constatação da limitação e o caminho que grava.
  tarefas: [
    'Criar paciente pelo botão Cadastrar Paciente Existente — NÃO pelo Novo Paciente, que abre o modal "Novo Estudo Comercial" —, preenchendo Nome Completo * e, na aba Escala Cliente, o Tipo de Atendimento Contratado e a Grade Semanal de Atendimento conforme o briefing do instrutor.',
    'Antes disso, clicar em Novo Paciente só para ver o que ele abre, ler o aviso do modal ("o cadastro de Paciente só é criado depois do fluxo oficial…") e fechá-lo sem salvar.',
    'Salvar em Cadastrar Paciente e localizar o registro pela busca.',
    'Abrir o Workspace e apontar: KPIs do cabeçalho, painel de alertas do paciente, as 7 abas. Constatar que a aba Resumo não carrega (erro ao buscar os dados) e dizer onde estão, mesmo assim, as informações do dia.',
    'Clicar em Nova Ocorrência e constatar que o botão apenas navega para a tela de Reabilitação — não abre formulário de ocorrência. Voltar ao Workspace e abrir a aba Timeline, que está vazia.',
    'Indicar onde um fato pontual do paciente fica registrado hoje: Gerar Documento com o modelo "Registro de Intercorrência", ou as observações do atendimento na Escala.',
  ],
  criterios: [
    'Paciente criado pelo botão certo, e candidato explica a diferença entre Novo Paciente (Estudo Comercial) e Cadastrar Paciente Existente.',
    'Cadastro completo e localizável, com modalidade e grade semanal preenchidas na aba Escala Cliente.',
    'Leitura correta do Workspace, incluindo a constatação de que a aba Resumo não carrega e de que isso não impede o uso da tela.',
    'Candidato demonstra que Nova Ocorrência é atalho de navegação e que a Timeline do paciente não recebe eventos.',
    'Candidato indica um caminho de rastro que existe de fato (documento gerado ou observação do atendimento).',
  ],
});

const exOps02 = exercicio({
  id: 'ex.ops.02',
  codigo: 'EX-OPS-02',
  titulo: 'Gerar escala e editar',
  objetivo: 'Materializar o período e editar com as 3 checagens humanas.',
  prerequisitos: ['Ambiente de homologação', 'EX-OPS-01 concluído (paciente com modalidade)'],
  features: ['operacao.escala', 'operacao.cobertura'],
  tarefas: [
    'Gerar Escala do próximo período para o paciente, escolhendo em Origem da Escala a opção Pela Escala Padrão do paciente — e dizer, antes de gerar, o que as outras duas opções fariam de diferente (Pelo PAD (modalidades) gera turnos SEM profissional; Pelas Alocações usa a equipe já alocada).',
    'Verificar na visão Cobertura.',
    'Adicionar 1 atendimento manual em outro dia pelo botão Adicionar Atendimento, executando em voz alta as 3 checagens (profissional ativa? paciente ativo? sem 24h em duas casas?).',
    'Constatar que o modal Adicionar Atendimento não tem campo de vínculo titular/substituta, e que as Observações são por turno (uma no bloco ☀️ Diurno, outra no 🌙 Noturno).',
    'Tentar alocar a mesma profissional em conflito e observar a recusa do sistema.',
    'Alternar as 4 visões explicando o uso de cada.',
  ],
  criterios: [
    'Período gerado sem duplicação, com a Origem da Escala escolhida conscientemente e as três opções explicadas.',
    'Conflito recusado e compreendido.',
    '3 checagens verbalizadas.',
    'Candidato constata a ausência do vínculo titular/substituta no lançamento manual.',
    'Visões explicadas.',
  ],
});

// ACAD-CONT-001 (28/08/2026): exercício reescrito. As tarefas 2 a 5 e os critérios
// 2 e 3 do material de origem eram insatisfazíveis — não existe botão "Solicitar
// Cobertura", nem ranking de candidatas, nem evento de timeline gerado pela
// substituição. O cenário do instrutor (remover a titular) deixa o turno VAZIO, e
// nesse caso o sistema grava o vínculo como `titular`, não como `substituicao`:
// o exercício agora faz o aluno conferir isso e nomear a limitação.
const exOps03 = exercicio({
  id: 'ex.ops.03',
  codigo: 'EX-OPS-03',
  titulo: 'Substituição em plantão descoberto',
  objetivo: 'Registrar a substituição no atendimento e reconhecer o rastro que o sistema não deixa.',
  prerequisitos: ['Ambiente de homologação', 'EX-OPS-02 concluído', 'Instrutor remove a titular de um plantão (o turno fica vazio)'],
  features: ['operacao.cobertura', 'operacao.escala'],
  tarefas: [
    'Localizar o paciente descoberto na visão Cobertura, usando os contadores Coberto / Parcialmente Coberto / Sem Cobertura / Sem Configuração como filtro; constatar que a visão não tem botão de ação e que as linhas não são clicáveis.',
    'Trocar para a visão Lista, localizar a data e o turno e abrir o botão de ícone (⟳) da célula — conferir o tooltip: com o turno vazio ele diz "Atribuir diurno", e não "Substituir diurno".',
    'No modal "🔄 Substituir Profissional(is)", escolher a pessoa no campo Substituta e, ANTES de escolher, verbalizar as checagens que a lista não faz: a profissional está ativa? já está escalada neste dia? faz este turno? (a lista é alfabética e traz todas as ativas).',
    'Salvar Atendimento; depois reabrir o registro e conferir com que vínculo o turno ficou gravado.',
    'Explicar ao instrutor o que ficou de fora do registro: nenhum evento de timeline e nenhuma auditoria (workflow_id, origem_execucao, executado_por e executado_em vazios) — e dizer onde a justificativa da troca deve ser escrita.',
  ],
  criterios: [
    'Paciente descoberto achado sem ajuda, pela visão Cobertura.',
    'Substituição salva no atendimento, pela visão Lista (a visão Cobertura não resolve nada).',
    'Candidato constata que o turno ficou gravado como titular e reconhece que o sistema não registra sequer que houve substituição.',
    'Candidato explica a ausência de timeline e de auditoria e indica onde deixar a justificativa (observações do atendimento ou documento do caso).',
  ],
});

// DIVERGE DO DOCUMENTO DE ORIGEM — ACAD-CONT-006 e ACAD-CONT-007 (28/08/2026).
// As quatro primeiras tarefas do EX-OPS-04 auditado eram insatisfazíveis: pediam
// "cancelar pelo botão próprio" (não existe botão Cancelar nem Encerrar em tela
// alguma) e "executar Suspensão / Reativar" (nenhum dos cinco eventos de vida tem
// ponto de entrada na UI — o Select `Status` só oferece Ativo/Inativo e o menu
// "Mais ações" do Workspace tem um item único, `Inativar paciente`). O exercício
// passa a treinar o encerramento real e, sobretudo, a consequência que o produto
// deixa para a coordenação: inativar NÃO cancela os atendimentos futuros.
const exOps04 = exercicio({
  id: 'ex.ops.04',
  codigo: 'EX-OPS-04',
  titulo: 'Encerrar o acompanhamento e limpar a escala à mão',
  objetivo: 'Executar o encerramento pelo único caminho que existe em tela e constatar, no próprio sistema, tudo o que ele deixa em aberto.',
  prerequisitos: ['Ambiente de homologação', 'EX-OPS-02 concluído (paciente de teste com escala futura gerada)'],
  features: ['operacao.eventos_vida', 'operacao.escala', 'operacao.workspace_paciente'],
  tarefas: [
    'Antes de qualquer ação, abrir a Escala filtrada pelo paciente de teste e ANOTAR quantos atendimentos futuros ele tem.',
    'No cadastro do paciente, abrir o Select Status e constatar em voz alta que ele oferece apenas Ativo e Inativo — não há Alta, Óbito, Suspensão, Internação nem Reativação.',
    'Abrir o Workspace do paciente, clicar em ⋮ (Mais ações) e constatar que o menu tem um item único: Inativar paciente. Executá-lo e confirmar no diálogo "Inativar Paciente".',
    'Voltar à Escala com o mesmo filtro e comparar com o número anotado no passo 1: os atendimentos futuros continuam lá. Dizer ao instrutor quantos sobraram e o que isso significa para a cobertura e para a apuração do período.',
    'Tratar manualmente um desses atendimentos: escrever o motivo nas Observações do turno (✏️), salvar e só então excluí-lo pelo 🗑️, lendo em voz alta o aviso "Esta ação não pode ser desfeita.".',
    'Procurar, e não encontrar, os botões Cancelar e Encerrar — na linha, no modal do atendimento e no menu do Workspace. Explicar que os workflows existem no sistema e não têm acionador em tela (ACAD-CONT-007).',
    'Reativar o paciente pelo caminho real: reabrir o cadastro e voltar o Status para Ativo. Constatar que nada disso ficou registrado — nem o encerramento, nem o motivo, nem a reativação.',
    'Explicar por que NÃO criar atendimento manual para paciente encerrado, e por que a ressalva GL002-OPS-003 hoje depende inteiramente da conferência humana do Status.',
  ],
  criterios: [
    'Contagem de atendimentos futuros feita ANTES e DEPOIS, com os dois números ditos ao instrutor.',
    'Candidato constata que Inativar paciente não cancela nada e nomeia a consequência para a coordenação (equipe presa na escala e plantões entrando na apuração de um caso encerrado).',
    'Motivo registrado nas Observações antes da exclusão — nunca exclusão direta.',
    'Candidato afirma corretamente que Alta, Óbito, Suspensão, Internação, Reativação, Cancelar e Encerrar não existem em tela para nenhum perfil, e que isso é lacuna de produto (TRAIN-AUD-002 §7), não falta de permissão.',
    'Explicação correta da ressalva GL002-OPS-003.',
  ],
});

const exOps05 = exercicio({
  id: 'ex.ops.05',
  codigo: 'EX-OPS-05',
  titulo: 'Pendências e Alertas',
  objetivo: 'Rodar a rotina de vigilância com expectativas corretas.',
  prerequisitos: ['Ambiente de homologação', 'Trilha OPS concluída'],
  features: ['operacao.pendencias', 'operacao.alertas', 'operacao.cobertura'],
  tarefas: [
    'Gerar Pendências 2× e constatar a ausência de duplicatas.',
    'Tratar 1 pendência indicada.',
    'Na Central de Alertas, filtrar por tipo e explicar as 3 limitações ativas (não auto-resolve; descoberto isolado não alerta; contadores >500).',
    'Dizer qual é a fonte da verdade de cobertura.',
  ],
  criterios: [
    'Idempotência constatada.',
    'Pendência tratada.',
    'Limitações explicadas.',
    'Resposta "visão Cobertura" correta.',
  ],
});

// ── Assistencial (EX-ASS) ───────────────────────────────────────────────────

const exAss01 = exercicio({
  id: 'ex.ass.01',
  codigo: 'EX-ASS-01',
  titulo: 'PAD: nova versão vigente',
  objetivo: 'Revisar um plano assistencial pelo mecanismo de versões.',
  prerequisitos: ['Trilha ONB concluída', 'Paciente com PAD (pós-ativação)'],
  features: ['assistencial.pad', 'crm.contratos'],
  tarefas: [
    'Abrir o PAD do paciente indicado.',
    'Criar nova versão com a mudança clínica descrita pelo instrutor (itens/frequência).',
    'Ativar a versão.',
    'Confirmar a anterior como substituída.',
    'Verificar se o contrato era Vigente e, nesse caso, localizar o aditivo em rascunho criado automaticamente e comunicar (simulado) o comercial.',
  ],
  criterios: [
    'Versão nova vigente sem edição por cima.',
    'Histórico preservado.',
    'Aditivo localizado e encaminhado.',
    'Candidato explica por que paciente ativo não pode ficar sem PAD vigente.',
  ],
});

// ACAD-CONT-003 (28/08/2026): as tarefas 1 e 2 apontavam para a aba errada — a aba
// é `Prescrições`, e o que se cadastra nela é uma regra recorrente, não uma
// evolução. ACAD-CONT-002: a tarefa 3 pedia registrar uma Ocorrência no Workspace,
// que não existe como formulário em tela alguma.
const exAss02 = exercicio({
  id: 'ex.ass.02',
  codigo: 'EX-ASS-02',
  titulo: 'Prescrição de reabilitação e agenda',
  objetivo: 'Cadastrar a regra recorrente no lugar certo e saber onde fica o fato pontual.',
  prerequisitos: ['EX-ASS-01 concluído'],
  features: ['assistencial.reabilitacao', 'operacao.workspace_paciente', 'documentos.gerar'],
  tarefas: [
    'Na aba Prescrições, cadastrar 1 prescrição pelo botão Novo Evento: Paciente *, Tipo *, Título *, frequência, profissional, valor por sessão e vigência.',
    'Preencher o campo Descrição / Detalhamento Clínico com o objetivo terapêutico da prescrição (não com um episódio) e salvar em Criar evento.',
    'Conferir o status da prescrição salva (ativo, suspenso, concluído ou cancelado) e explicar por que o campo clínico do modal NÃO serve como evolução: ele descreve a regra, não tem data do fato e é sobrescrito na próxima edição.',
    'Abrir a aba Agenda e listar o período (selecionando paciente e período no filtro, que a tela exige antes de listar).',
    'Descrever um fato pontual do caso dado pelo instrutor e indicar onde ele fica registrado hoje: Gerar Documento com o modelo "Registro de Intercorrência", ou as observações do atendimento na Escala.',
    'Explicar a fronteira: regra recorrente (aba Prescrições) contra fato pontual (que nenhuma tela guarda como ocorrência).',
  ],
  criterios: [
    'Prescrição cadastrada na aba Prescrições, com a regra completa e com Título * específico (não genérico).',
    'Descrição / Detalhamento Clínico preenchida com o objetivo da regra, e não com um episódio.',
    'Agenda listada depois do filtro preenchido.',
    'Texto profissional.',
    'Candidato distingue "existe campo de texto clínico" de "existe registro de evolução" — e não afirma que o modal não tem campo clínico.',
    'Fronteira explicada, com o caminho correto do fato pontual — sem citar formulário de ocorrência.',
  ],
});

// ── Financeiro (EX-FIN) ─────────────────────────────────────────────────────

const exFin01 = exercicio({
  id: 'ex.fin.01',
  codigo: 'EX-FIN-01',
  titulo: 'Checklist de configuração',
  objetivo: 'Garantir regras completas antes de qualquer apuração.',
  prerequisitos: ['Ambiente de homologação', 'Trilha ONB concluída', 'Contrato ativado disponível'],
  features: ['financeiro.configuracao'],
  tarefas: [
    'Abrir a config de faturamento do contrato indicado e percorrer o checklist (base completa, ciclo, vencimento, vigência, ativo).',
    'Identificar o erro plantado pelo instrutor (ex.: base por_hora sem valor_hora) e corrigi-lo.',
    'Conferir a config de pagamento de 2 profissionais.',
  ],
  criterios: [
    'Erro encontrado e corrigido.',
    'Candidato explica a consequência do campo faltante (R$ 0,00 silencioso — GL002-FIN-002).',
  ],
});

const exFin02 = exercicio({
  id: 'ex.fin.02',
  codigo: 'EX-FIN-02',
  titulo: 'Ciclo completo da competência',
  objetivo: 'Executar criar → apurar → conferir → fechar → gerar, com as conferências obrigatórias.',
  prerequisitos: ['Ambiente de homologação', 'EX-FIN-01 concluído', 'Atendimentos no período'],
  features: ['financeiro.competencias', 'financeiro.conferencia', 'financeiro.recebimentos', 'financeiro.pagamentos'],
  tarefas: [
    'Criar competências de Faturamento E Pagamento do período (conferindo as datas no calendário).',
    'Iniciar Apuração nas duas.',
    'Gerar Snapshot.',
    'Na Conferência: anotar pacientes/profissionais/receita e listar as exclusões com motivo; comparar total × contratado.',
    'Fechar.',
    'Gerar Financeiro.',
    'Completar a data de vencimento dos recebimentos gerados.',
    'Tentar Gerar Financeiro de novo e explicar o resultado (idempotência).',
  ],
  criterios: [
    'Par de competências correto.',
    'Conferência documentada.',
    'Vencimentos completados.',
    'Explicação correta de exclusões e idempotência.',
    'Reprova automática: fechar sem passar pela Conferência.',
  ],
});

const exFin03 = exercicio({
  id: 'ex.fin.03',
  codigo: 'EX-FIN-03',
  titulo: 'Quitação',
  objetivo: 'Registrar baixas com rastro.',
  prerequisitos: ['Ambiente de homologação', 'EX-FIN-02 concluído'],
  features: ['financeiro.recebimentos', 'financeiro.pagamentos', 'documentos.gerar'],
  tarefas: [
    'Baixa parcial em 1 recebimento (50%).',
    'Completar a baixa.',
    'Registrar o pagamento de 1 profissional conferindo o valor gerado.',
    'Emitir o recibo pela Central de Documentos.',
  ],
  criterios: [
    'Status evoluiu pendente → parcial → recebido.',
    'Pagamento pago.',
    'Recibo gerado e arquivado.',
  ],
});

// DIVERGE DO DOCUMENTO DE ORIGEM — ACAD-CONT-008 e ACAD-CONT-015 (28/08/2026).
// A tarefa 3 do EX-FIN-04 auditado ("lançar 1 despesa recorrente e localizar o
// alerta correspondente") é insatisfazível: `DespesaFormModal` não expõe o campo
// `recorrente`, então não há como marcar a recorrência nem produzir o alerta —
// que, aliás, não teria rótulo, filtro nem card na Central. A tarefa 4 falava em
// "Fluxo de Caixa do período": a tela não tem seletor de período, é fixa em 6 meses.
const exFin04 = exercicio({
  id: 'ex.fin.04',
  codigo: 'EX-FIN-04',
  titulo: 'Adiantamento e despesa',
  objetivo: 'Operar adiantamentos e despesas com efeito correto, e reconhecer o que o controle de despesas fixas exige por fora do sistema.',
  prerequisitos: ['Ambiente de homologação', 'EX-FIN-02 concluído (período seguinte aberto)'],
  features: ['financeiro.adiantamentos', 'financeiro.despesas', 'financeiro.pagamentos', 'financeiro.fluxo_caixa'],
  tarefas: [
    'Lançar adiantamento para 1 profissional.',
    'No ciclo do período, verificar o abatimento na geração do pagamento.',
    'Lançar 1 despesa pelo botão Nova Despesa, preenchendo os quatro obrigatórios (Data *, Categoria *, Descrição *, Valor (R$) *) e localizá-la na lista pelo filtro Competência.',
    'Percorrer os seis campos do modal e constatar que NÃO existe marcação de recorrência; explicar ao instrutor a consequência (despesa fixa não se repete, não lembra e não alerta) e descrever o controle externo que a supre.',
    'Abrir a Central de Alertas e confirmar que "despesa recorrente" não está entre os seis tipos do filtro Tipo de Alerta.',
    'Ler o Fluxo de Caixa e apontar entradas × saídas, dizendo o recorte de cada número: os três primeiros KPIs são do mês atual, A Receber / A Pagar é geral, e a série é fixa nos últimos 6 meses (não há seletor de período).',
  ],
  criterios: [
    'Abatimento comprovado.',
    'Despesa lançada com categoria correta e localizada pelo filtro de competência.',
    'Candidato constata a ausência do campo de recorrência e descreve o controle externo — sem afirmar que o sistema alerta despesas fixas.',
    'Leitura de caixa correta, com os recortes dos KPIs corretamente distinguidos e sem usar o ticker do topo.',
  ],
});

// ── Documentos (EX-DOC) ─────────────────────────────────────────────────────

const exDoc01 = exercicio({
  id: 'ex.doc.01',
  codigo: 'EX-DOC-01',
  titulo: 'Gerar e arquivar',
  objetivo: 'Gerar um documento oficial com conferência e localizá-lo depois.',
  prerequisitos: ['Trilha ONB concluída', 'Modelo publicado', 'Entidade com dados'],
  features: ['documentos.gerar', 'documentos.gerados'],
  tarefas: [
    'Documentos → Novo; na etapa Origem, escolher primeiro a Origem do Documento * (Contrato, Proposta ou Em branco) — é ela que faz os campos seguintes aparecerem.',
    'Selecionar o registro (Contrato * ou Proposta *) conferindo em voz alta (não há preview; o seletor de contrato mostra só o número).',
    'Na origem Contrato, escolher por último o Tipo de Documento * e avançar por Detalhes até Confirmação.',
    'Gerar; anotar o código TIPO-AAAA-NNNNN.',
    'Localizar em Gerados por busca/filtro.',
    'Exportar (DOCX) e explicar a diferença DOCX nativo × PDF rasterizado e o status da assinatura (visual).',
  ],
  criterios: [
    'Wizard percorrido na ordem real (origem → registro → tipo), sem procurar o modelo antes da origem.',
    'Documento correto na primeira geração.',
    'Código anotado.',
    'Localização rápida.',
    'Explicações corretas das ressalvas.',
  ],
});

const exDoc02 = exercicio({
  id: 'ex.doc.02',
  codigo: 'EX-DOC-02',
  titulo: 'Manter modelos (perfis com gestão)',
  objetivo: 'Operar o ciclo do modelo com governança.',
  prerequisitos: ['Perfil admin/coordenacao/rh', 'EX-DOC-01 concluído'],
  features: ['documentos.modelos', 'documentos.gerar'],
  tarefas: [
    'Duplicar/criar um modelo de teste no Studio.',
    'Editar conteúdo e salvar gerando versão.',
    'Publicar.',
    'Confirmar que aparece no wizard.',
    'Arquivar ao final.',
    'Abrir a Biblioteca de Componentes e identificar 1 bloco usado por modelos.',
  ],
  criterios: [
    'Ciclo rascunho → publicado → arquivado completo.',
    'Versão registrada.',
    'Candidato explica por que não existe exclusão definitiva e o risco de edição simultânea (DOC-002).',
  ],
});

// ── RH (EX-RH) ──────────────────────────────────────────────────────────────

const exRh01 = exercicio({
  id: 'ex.rh.01',
  codigo: 'EX-RH-01',
  titulo: 'Profissional completo',
  objetivo: 'Cadastrar um profissional operável e pagável.',
  prerequisitos: ['Trilha ONB concluída'],
  features: ['operacao.profissionais', 'shell.busca_global', 'financeiro.configuracao'],
  tarefas: [
    'Ctrl+K para checar duplicidade.',
    'Cadastrar com profissão, classificação, tipo de contrato e contato.',
    'Localizar pela busca.',
    'Acionar (simulado) o financeiro para a config de pagamento e explicar o que acontece sem ela.',
    'Simular desligamento: inativar (não excluir) e listar quem precisa ser avisado (coordenação — escala futura).',
  ],
  criterios: [
    'Cadastro único e completo.',
    'Consequência da falta de config explicada.',
    'Desligamento pelo caminho correto com comunicação.',
  ],
});

const exRh02 = exercicio({
  id: 'ex.rh.02',
  codigo: 'EX-RH-02',
  titulo: 'Dossiê documental',
  objetivo: 'Montar o dossiê digital do profissional.',
  prerequisitos: ['EX-RH-01 concluído'],
  features: ['documentos.anexos', 'documentos.gerar', 'documentos.gerados', 'operacao.profissionais'],
  tarefas: [
    'Anexar 2 arquivos fictícios (ex.: "RG.pdf", "Certificado.pdf") com Tipo de Vínculo * = Profissionais, o Registro * da pessoa e o Tipo de Documento * correto em cada um.',
    'Em um deles, preencher a Data de Validade e explicar o que o sistema faz com ela quando a data passar (nada: não alerta, não bloqueia — a conferência é do RH).',
    'Gerar 1 documento de RH a partir de modelo publicado pelo wizard (escolhendo a origem primeiro e conferindo o registro antes).',
    'Localizar tudo depois (Anexos + Gerados).',
    'Explicar por que nada disso pode morar em pasta pessoal (LGPD).',
  ],
  criterios: [
    'Anexos no vínculo e no Tipo de Documento certos.',
    'Data de Validade preenchida, com a expectativa correta sobre ela (registro, não vigilância).',
    'Documento gerado e conferido.',
    'Justificativa LGPD correta.',
  ],
});

// ── Gestão (EX-GES) ─────────────────────────────────────────────────────────

const exGes01 = exercicio({
  id: 'ex.ges.01',
  codigo: 'EX-GES-01',
  titulo: 'Leitura executiva diária',
  objetivo: 'Extrair a leitura de 5 minutos do Dashboard.',
  prerequisitos: ['Trilha ONB concluída'],
  features: ['gestao.dashboard', 'shell.smart_header'],
  tarefas: [
    'No Dashboard Executivo, anotar: margem do período, competências em apuração, contratos ativos, propostas abertas e taxa de conversão.',
    'Alternar para Operacional e Minha Empresa Hoje e citar 1 informação exclusiva de cada.',
    'Usar 1 cartão para navegar ao módulo de origem.',
    'Responder: onde NÃO buscar número de previsão de caixa (e por quê).',
  ],
  criterios: [
    '5 números corretos.',
    'Navegação por drill-down.',
    'Resposta "ticker do topo/widgets previstos" com a justificativa da ressalva.',
  ],
});

const exGes02 = exercicio({
  id: 'ex.ges.02',
  codigo: 'EX-GES-02',
  titulo: 'Relatórios e Histórico',
  objetivo: 'Emitir os 3 relatórios e ler o Histórico corretamente.',
  prerequisitos: ['EX-GES-01 concluído', 'Mês com dados'],
  features: ['gestao.relatorios', 'gestao.historico'],
  tarefas: [
    'Em Tipo de Relatório, emitir o Resumo Mensal (Executivo) do mês indicado (preview conferido).',
    'Emitir o Operacional por Paciente e o Extrato por Profissional, preenchendo Selecionar Paciente / Selecionar Profissional com as pessoas indicadas.',
    'Exportar 1 deles.',
    'No Histórico, localizar o Top 5 por plantões e explicar a regra de contagem.',
    'Explicar a ressalva "ativos+inativos ≠ total".',
  ],
  criterios: [
    'Os 3 relatórios emitidos, nomeados pelos rótulos reais da tela (Resumo Mensal (Executivo), Operacional por Paciente, Extrato por Profissional).',
    'Exportação aberta e conferida.',
    'Regra Cuidadora+Data+Turno explicada.',
    'Ressalva compreendida.',
  ],
});

// ── Administração (EX-ADM) ──────────────────────────────────────────────────

const exAdm01 = exercicio({
  id: 'ex.adm.01',
  codigo: 'EX-ADM-01',
  titulo: 'Usuários',
  objetivo: 'Conceder acesso pelo menor privilégio e revogar corretamente.',
  prerequisitos: ['Ambiente de homologação (nunca produção)'],
  features: ['admin.usuarios', 'acesso.login', 'shell.navegacao'],
  tarefas: [
    'Reunir, ANTES de abrir o formulário, os dados que ele exige: nome, CPF, celular, cargo e e-mail.',
    'Criar 1 usuário de teste em Configurações → Usuários → Novo Usuário, preenchendo Nome *, CPF *, Celular *, Cargo *, E-mail * e Senha *, com o Perfil de Acesso adequado ao cargo descrito pelo instrutor (justificar a escolha).',
    'Antes de concluir, deixar um dos cinco campos em branco e tentar salvar: constatar a recusa ("Nome completo, CPF, Cargo, Celular e E-mail são obrigatórios.") e que nada foi gravado.',
    'Fazer login com ele em janela anônima e constatar o menu reduzido.',
    'Desativar o usuário (não excluir) e justificar.',
  ],
  criterios: [
    'Dados obrigatórios reunidos antes de abrir o formulário — sem sair no meio do preenchimento para buscá-los.',
    'Perfil correto com justificativa.',
    'Recusa do formulário provocada e compreendida.',
    'Constatação prática do RBAC.',
    'Desativação pelo caminho certo.',
  ],
});

const exAdm02 = exercicio({
  id: 'ex.adm.02',
  codigo: 'EX-ADM-02',
  titulo: 'Sistema e Motor de Escalas',
  objetivo: 'Conhecer os parâmetros estruturais sem quebrar a operação.',
  prerequisitos: ['Ambiente de homologação (nunca produção)'],
  features: ['admin.configuracoes', 'admin.usuarios', 'operacao.escala'],
  tarefas: [
    'Na aba Sistema, localizar o Tema Global e explicar a diferença para o "Personalizar" individual.',
    'Na aba Perfis, localizar onde se ajustam permissões.',
    'Na aba Motor de Escalas, listar os 4 catálogos e apontar a variante que NÃO deve ser usada (24x48) com o motivo.',
    'Descrever o protocolo para alterar um catálogo (comunicar + treinar).',
  ],
  criterios: [
    'Diferenças e catálogos explicados.',
    'Ressalva 24x48 correta.',
    'Protocolo de mudança descrito.',
  ],
});

const exAdm03 = exercicio({
  id: 'ex.adm.03',
  codigo: 'EX-ADM-03',
  titulo: 'Backup, Auditoria e Saúde',
  objetivo: 'Executar a rotina de governança técnica.',
  prerequisitos: ['Ambiente de homologação (nunca produção)'],
  features: ['admin.backup_auditoria', 'admin.saude_sistema'],
  tarefas: [
    'Gerar 1 backup pela aba Backup/Restauração.',
    'Na Auditoria, filtrar por Usuário e constatar que a lista volta VAZIA — o usuário criado no EX-ADM-01 não deixou rastro. Explicar por quê (ACAD-CONT-009: o serviço de usuários nunca registra auditoria).',
    'Ainda na Auditoria, produzir um registro que ela de fato guarda: alterar um parâmetro em Configurações → Sistema (por exemplo, o tema global), voltar à aba e localizar a linha nova em "Log de alterações", com valor anterior e valor novo.',
    'Rodar a Saúde do Sistema, escolher 2 achados e encaminhá-los (simulado) às áreas.',
    'Responder: a Saúde monitora o servidor? Qual o limite de contagem conhecido? A Auditoria responde "quem promoveu este usuário a admin"?',
  ],
  criterios: [
    'Backup gerado.',
    'Candidato constata a lista vazia no filtro Usuário e explica corretamente que a gestão de usuários não é auditada — sem tratar isso como erro de operação ou de permissão.',
    'Trilha localizada para uma alteração de CONFIGURAÇÃO, com valor anterior e valor novo lidos na tela.',
    'Achados encaminhados com área certa.',
    'Respostas corretas (não monitora infraestrutura; subconta acima de 500; a Auditoria NÃO responde quem promoveu um usuário — esse registro tem de existir fora do sistema).',
  ],
});

export const EXERCICIOS = Object.freeze([
  exOnb01, exOnb02,
  exCom01, exCom02, exCom03, exCom04,
  exOps01, exOps02, exOps03, exOps04, exOps05,
  exAss01, exAss02,
  exFin01, exFin02, exFin03, exFin04,
  exDoc01, exDoc02,
  exRh01, exRh02,
  exGes01, exGes02,
  exAdm01, exAdm02, exAdm03,
]);

export const EXERCICIOS_POR_ID = Object.freeze(
  Object.fromEntries(EXERCICIOS.map(e => [e.id, e]))
);

export default EXERCICIOS;
