/**
 * workflowEngine/workflowDefinitions.js
 * Importa de: workflowRegistry.js, workflowLogger.js, errorCodes.js
 *
 * Definições declarativas de cada workflow: etapas, motores, ordem, rollback.
 * O executor lê estas definições — não há lógica de negócio aqui.
 *
 * Estrutura de uma etapa:
 * {
 *   id:          string          — identificador único da etapa
 *   nome:        string          — nome legível
 *   motor:       string|null     — motor responsável (para rastreabilidade)
 *   handler:     string          — nome do método no executor
 *   opcional:    boolean         — se true, falha não cancela o workflow
 *   condicao:    function|null   — (ctx) => boolean — ignorar etapa se false
 *   rollback:    string|null     — nome do handler de compensação
 *   descricao:   string          — para explainability
 * }
 */

import { WORKFLOW_IDS } from './workflowRegistry.js';

// ─── WF-001: Implantação de Novo Paciente ─────────────────────────────────────

const IMPLANTACAO_PACIENTE = [
  {
    id:        'validar_dados_paciente',
    nome:      'Validar Dados do Paciente',
    motor:     'BRE',
    handler:   'validarDadosPaciente',
    opcional:  false,
    condicao:  null,
    rollback:  null,
    descricao: 'Valida nome, tipo_atendimento, valor_diario e campos obrigatórios do paciente.',
  },
  {
    id:        'criar_paciente',
    nome:      'Criar Paciente',
    motor:     null,
    handler:   'criarPaciente',
    opcional:  false,
    condicao:  null,
    rollback:  'rollbackCriarPaciente',
    descricao: 'Persiste o paciente no PocketBase.',
  },
  {
    id:        'salvar_modalidade',
    nome:      'Salvar Modalidade de Atendimento',
    motor:     'BRE',
    handler:   'salvarModalidade',
    opcional:  false,
    condicao:  null,
    rollback:  null,
    descricao: 'Atualiza tipo_atendimento e diasSemana no registro do paciente.',
  },
  {
    id:        'salvar_escala_padrao',
    nome:      'Salvar Escala Padrão',
    motor:     'EscalaEngine',
    handler:   'salvarEscalaPadrao',
    opcional:  false,
    condicao:  (ctx) => !!(ctx.escalaData?.diurno_modo !== 'nenhum' || ctx.escalaData?.noturno_modo !== 'nenhum'),
    rollback:  'rollbackSalvarEscalaPadrao',
    descricao: 'Cria o registro de escala_padrao com modos diurno/noturno e cuidadoras.',
  },
  {
    id:        'gerar_escala_inicial',
    nome:      'Gerar Escala Inicial',
    motor:     'EscalaEngine',
    handler:   'gerarEscalaInicial',
    opcional:  true,
    condicao:  (ctx) => !!(ctx.gerarConfig?.dataInicio && ctx.gerarConfig?.periodo),
    rollback:  null,
    descricao: 'Gera os primeiros atendimentos conforme período configurado.',
  },
  {
    id:        'calcular_projecao',
    nome:      'Calcular Projeção Financeira',
    motor:     'FinancialEngine',
    handler:   'calcularProjecaoImplantacao',
    opcional:  true,
    condicao:  null,
    rollback:  null,
    descricao: 'Calcula projeção de custo e receita para o período inicial.',
  },
  {
    id:        'publicar_eventos',
    nome:      'Publicar Eventos de Conclusão',
    motor:     'DomainEventBus',
    handler:   'publicarEventosImplantacao',
    opcional:  true,
    condicao:  null,
    rollback:  null,
    descricao: 'Publica PacienteCriado, EscalaGerada, WorkflowConcluido.',
  },
];

// ─── WF-002: Conversão de Proposta ───────────────────────────────────────────

const CONVERSAO_PROPOSTA = [
  {
    id:        'validar_proposta',
    nome:      'Validar Proposta',
    motor:     'BRE',
    handler:   'validarProposta',
    opcional:  false,
    condicao:  null,
    rollback:  null,
    descricao: 'Valida que a proposta tem itens e não foi convertida anteriormente.',
  },
  // Funil progressivo (2026-07-16) — Gate 2 (Proposta → Contrato): cada etapa
  // valida só o que é da SUA responsabilidade. O Gate 1 (contato do Lead) já
  // foi checado lá atrás, em GERAR_PROPOSTA_RASCUNHO — não repetir aqui.
  // Aqui a etapa cobra o que falta para FORMALIZAR um contrato: modalidade
  // (tipo_atendimento) e valor — os mesmos dados que `criarContratoRascunhoWF`
  // (via `espelharPropostaNoContrato`) hoje aceita como null/vazio sem
  // reclamar, deixando a Proposta virar Contrato incompleto silenciosamente.
  {
    id:        'validar_dados_contratuais',
    nome:      'Validar Dados Contratuais',
    motor:     'ComercialEngine',
    handler:   'validarDadosContratuaisWF',
    opcional:  false,
    condicao:  null,
    rollback:  null,
    descricao: 'Exige modalidade (tipo_atendimento) e valor mensal definidos na Proposta antes de formalizar o Contrato.',
  },
  // ── ADR-D032: Aceite → Contrato(Rascunho) 100% preenchido ─────────────────
  {
    id:        'criar_contrato_rascunho',
    nome:      'Criar Contrato (Rascunho)',
    motor:     'ComercialEngine',
    handler:   'criarContratoRascunhoWF',
    opcional:  false,
    condicao:  null,
    rollback:  'rollbackCriarContratoRascunho',
    descricao: 'Cria Contrato com status Rascunho, 100% preenchido do Lead/EC/Proposta (ADR-D032).',
  },
  {
    id:        'marcar_proposta_convertida',
    nome:      'Marcar Proposta como Convertida',
    motor:     null,
    handler:   'marcarPropostaConvertida',
    opcional:  false,
    condicao:  null,
    rollback:  null,
    descricao: 'Atualiza status da proposta para "convertida".',
  },
  // DEC-006/ADR-D034 (2026-07-07): a etapa "Avançar Lead para Ganho" foi
  // REMOVIDA daqui — o Lead não pode congelar ainda no aceite da Proposta
  // (Contrato só Rascunho). O congelamento agora só ocorre em
  // ATIVACAO_CONTRATO (WF-021), quando o Contrato de fato vira Vigente. Ver
  // `congelarLeadWF`/etapa `congelar_lead` em workflowDefinitions.js.
  {
    id:        'publicar_eventos',
    nome:      'Publicar Eventos',
    motor:     'DomainEventBus',
    handler:   'publicarEventosConversao',
    opcional:  true,
    condicao:  null,
    rollback:  null,
    descricao: 'Publica PropostaConvertida, ContratoRascunhoCriado.',
  },
];

// ─── WF-003/004/005: Geração de Escala ───────────────────────────────────────

const GERACAO_ESCALA_BASE = [
  {
    id:        'validar_parametros',
    nome:      'Validar Parâmetros de Geração',
    motor:     'EscalaEngine',
    handler:   'validarParametrosGeracao',
    opcional:  false,
    condicao:  null,
    rollback:  null,
    descricao: 'Valida pacienteId, startDate, endDate e modo de geração.',
  },
  {
    id:        'carregar_dados',
    nome:      'Carregar Dados Necessários',
    motor:     null,
    handler:   'carregarDadosGeracao',
    opcional:  false,
    condicao:  null,
    rollback:  null,
    descricao: 'Busca paciente, cuidadoras, vínculos e atendimentos existentes.',
  },
  {
    id:        'verificar_periodo_gerado',
    nome:      'Verificar Período Já Gerado',
    motor:     'EscalaEngine',
    handler:   'verificarPeriodoGerado',
    opcional:  false,
    condicao:  null,
    rollback:  null,
    descricao: 'Detecta e previne duplicação de atendimentos no período.',
  },
  {
    id:        'construir_mapa_alocadas',
    nome:      'Construir Mapa de Alocadas',
    motor:     'CoverageEngine',
    handler:   'construirMapaAlocadasParaGeracao',
    opcional:  false,
    condicao:  null,
    rollback:  null,
    descricao: 'Constrói mapa de cuidadoras já alocadas para detecção de conflito.',
  },
  {
    id:        'gerar_atendimentos',
    nome:      'Gerar Atendimentos',
    motor:     'EscalaEngine',
    handler:   'gerarAtendimentos',
    opcional:  false,
    condicao:  null,
    rollback:  null,
    descricao: 'Itera pelos dias do período e cria atendimentos sem conflito.',
  },
  {
    id:        'publicar_eventos',
    nome:      'Publicar EscalaGerada',
    motor:     'DomainEventBus',
    handler:   'publicarEventosGeracao',
    opcional:  true,
    condicao:  null,
    rollback:  null,
    descricao: 'Publica EscalaGerada com totais gerados/ignorados.',
  },
];

// ─── WF-006: Solicitação de Cobertura ─────────────────────────────────────────
//
// BUGFIX-003 (07/08/2026) — Substituições Operacionais. Até esta correção,
// este workflow encontrava/rankeava candidatas e publicava um evento, mas
// NUNCA persistia a substituição (comprovado por execução real no
// CERT-OPS-03C: `ok:true`, evento publicado, zero atendimentos gravados).
// Decisão de produto (documento BUGFIX-003): dois modos —
//   MODO AUTOMÁTICO — 1 candidata elegível OU config da empresa habilita
//     auto-seleção → o sistema escolhe a melhor rankeada e persiste sozinho.
//   MODO ASSISTIDO — múltiplas candidatas E config não habilita automático
//     → o workflow para após rankear, devolve o ranking para quem chamou e
//     só persiste numa SEGUNDA chamada, com `ctx.candidataEscolhidaId`
//     preenchido (etapas de busca/ranking são puladas nessa segunda
//     chamada — a candidata já foi escolhida).
// As etapas novas (`decidir_modo_substituicao`, `persistir_substituicao`,
// `registrar_timeline_substituicao`) reaproveitam CoverageEngine/
// FinancialEngine/timelineService já existentes — nenhum motor novo.
const SOLICITACAO_COBERTURA = [
  {
    id:        'validar_slot',
    nome:      'Validar Slot Descoberto',
    motor:     'CoverageEngine',
    handler:   'validarSlotCobertura',
    opcional:  false,
    condicao:  null,
    rollback:  null,
    descricao: 'Confirma que o slot (paciente/data/turno) está descoberto.',
  },
  {
    id:        'buscar_disponiveis',
    nome:      'Buscar Profissionais Disponíveis',
    motor:     'CoverageEngine',
    handler:   'buscarDisponiveisCobertura',
    opcional:  false,
    // BUGFIX-003: pulado na chamada de confirmação (modo assistido) — a
    // candidata já foi escolhida pelo usuário, não precisa buscar de novo.
    condicao:  (ctx) => !ctx.candidataEscolhidaId,
    rollback:  null,
    descricao: 'Filtra cuidadoras por disponibilidade, compatibilidade e sem conflito.',
  },
  {
    id:        'rankear_candidatas',
    nome:      'Rankear Candidatas',
    motor:     'CoverageEngine',
    handler:   'rankearCandidatasCobertura',
    opcional:  false,
    condicao:  (ctx) => !ctx.candidataEscolhidaId && ctx._disponiveis?.length > 0,
    rollback:  null,
    descricao: 'Calcula score composto para cada candidata (5 dimensões).',
  },
  {
    id:        'decidir_modo_substituicao',
    nome:      'Decidir Modo (Automático/Assistido)',
    motor:     'CoverageEngine',
    handler:   'decidirModoSubstituicao',
    opcional:  false,
    condicao:  (ctx) => !ctx.candidataEscolhidaId,
    rollback:  null,
    descricao: 'BUGFIX-003: define modo automático/assistido/sem_candidatas conforme nº de candidatas e configuração da empresa.',
  },
  {
    id:        'persistir_substituicao',
    nome:      'Persistir Substituição',
    motor:     'CoverageEngine',
    handler:   'persistirSubstituicao',
    opcional:  false,
    condicao:  (ctx) => !!ctx.candidataEscolhidaId || ctx._modoSubstituicao === 'automatico',
    rollback:  'rollbackPersistirSubstituicao',
    descricao: 'BUGFIX-003: grava (create/update) o atendimento com a cuidadora substituta + campos de auditoria + reflexo financeiro.',
  },
  {
    id:        'registrar_timeline_substituicao',
    nome:      'Registrar Timeline da Substituição',
    motor:     'Timeline',
    handler:   'registrarTimelineSubstituicao',
    opcional:  true,
    condicao:  (ctx) => !!ctx._atendimentoPersistido,
    rollback:  null,
    descricao: 'BUGFIX-003: registra o evento em timeline_events (entity_type=atendimento).',
  },
  {
    id:        'publicar_resultado',
    nome:      'Publicar Resultado de Cobertura',
    motor:     'DomainEventBus',
    handler:   'publicarResultadoCobertura',
    opcional:  true,
    condicao:  null,
    rollback:  null,
    descricao: 'Publica CoberturaEncontrada, CoberturaNaoEncontrada, SubstituicaoPersistida ou SubstituicaoAguardandoConfirmacao.',
  },
];

// ─── ADR-LIFECYCLE-001 (ETAPA 9): Cancelamento de Atendimento (Avulso) ────────
// Porta oficial única para cancelar 1 atendimento. Antes desta sprint só
// existia exclusão física (atendimentosService.deletar), sem workflow, sem
// timeline, sem auditoria, sem evento — achado CERT-X01 §4. Reaproveita
// OperationalStateEngine.alterarEstadoAtendimento (já valida, grava e
// publica o evento internamente — por isso não há etapa separada de
// "publicar eventos" aqui, diferente dos workflows de paciente).
const CANCELAMENTO_ATENDIMENTO = [
  {
    id:        'cancelar_atendimento',
    nome:      'Cancelar Atendimento',
    motor:     'OSE',
    handler:   'cancelarAtendimentoAvulso',
    opcional:  false,
    condicao:  null,
    rollback:  'rollbackCancelarAtendimentoAvulso',
    descricao: 'Transiciona o atendimento para "cancelado" via OperationalStateEngine.alterarEstadoAtendimento — valida, grava e publica EscalaCancelada.',
  },
  {
    id:        'registrar_timeline',
    nome:      'Registrar Timeline do Cancelamento',
    motor:     'Timeline',
    handler:   'registrarTimelineCancelamentoAtendimento',
    opcional:  true,
    condicao:  null,
    rollback:  null,
    descricao: 'Registra o evento em timeline_events (entity_type=atendimento) — mesma infraestrutura do BUGFIX-003.',
  },
];

// ─── ADR-LIFECYCLE-001 (ETAPA 10): Encerramento de Atendimento (Manual) ───────
// Porta oficial única para finalizar 1 atendimento. Decisão de PO: sempre
// manual, nunca automático; não dispara faturamento imediato (Competência
// continua fonte única de apuração financeira, sem mudança nesta sprint).
// Estado terminal — alterarEstadoAtendimento bloqueia reabertura.
const ENCERRAMENTO_ATENDIMENTO = [
  {
    id:        'encerrar_atendimento',
    nome:      'Encerrar Atendimento',
    motor:     'OSE',
    handler:   'encerrarAtendimentoManual',
    opcional:  false,
    condicao:  null,
    rollback:  'rollbackEncerrarAtendimentoManual',
    descricao: 'Transiciona o atendimento para "finalizado" via OperationalStateEngine.alterarEstadoAtendimento — valida (bloqueia reabertura), grava e publica AtendimentoFinalizado.',
  },
  {
    id:        'registrar_timeline',
    nome:      'Registrar Timeline do Encerramento',
    motor:     'Timeline',
    handler:   'registrarTimelineEncerramentoAtendimento',
    opcional:  true,
    condicao:  null,
    rollback:  null,
    descricao: 'Registra o evento em timeline_events (entity_type=atendimento) — mesma infraestrutura do BUGFIX-003.',
  },
];

// ─── WF-007: Alta do Paciente ─────────────────────────────────────────────────

const ALTA_PACIENTE = [
  {
    id:        'validar_transicao',
    nome:      'Validar Transição de Estado',
    motor:     'OSE',
    handler:   'validarTransicaoAlta',
    opcional:  false,
    condicao:  null,
    rollback:  null,
    descricao: 'Valida que a transição ativo → alta é permitida pelo OSE.',
  },
  {
    id:        'atualizar_estado_paciente',
    nome:      'Atualizar Estado do Paciente',
    motor:     'OSE',
    handler:   'atualizarEstadoPacienteAlta',
    opcional:  false,
    condicao:  null,
    rollback:  'rollbackEstadoPaciente',
    descricao: 'Muda status do paciente para "alta" com data e motivo.',
  },
  {
    id:        'cancelar_atendimentos_futuros',
    nome:      'Cancelar Atendimentos Futuros',
    motor:     'EscalaEngine',
    handler:   'cancelarAtendimentosFuturos',
    opcional:  false,
    condicao:  null,
    // GO-LIVE-BLOCKER-OPS-002 (BUG-008): antes `rollback: null`, mesmo com a
    // função `rollbackCancelarAtendimentos` já existindo e sendo usada por
    // CANCELAMENTO_CONTRATO — falha em cancelar atendimentos futuros nunca
    // desfazia a Alta já registrada. Agora que a etapa retorna
    // `resultadoErro` em caso de falha (WFE054), o rollback reverte também
    // `atualizar_estado_paciente` (via `rollbackEstadoPaciente`, LIFO).
    rollback:  'rollbackCancelarAtendimentos',
    descricao: 'Cancela todos os atendimentos com data >= hoje do paciente.',
  },
  {
    id:        'encerrar_contrato',
    nome:      'Encerrar Contrato',
    motor:     'OSE',
    handler:   'encerrarContrato',
    opcional:  true,
    condicao:  (ctx) => !!(ctx.contrato?.id),
    rollback:  null,
    descricao: 'Atualiza status do contrato vigente para "encerrado".',
  },
  {
    id:        'consolidar_financeiro',
    nome:      'Consolidar Pendências Financeiras',
    motor:     'FinancialEngine',
    handler:   'consolidarFinanceiroAlta',
    opcional:  true,
    condicao:  null,
    rollback:  null,
    descricao: 'Verifica e registra saldos pendentes de pagamento e recebimento.',
  },
  {
    id:        'publicar_eventos',
    nome:      'Publicar Eventos de Alta',
    motor:     'DomainEventBus',
    handler:   'publicarEventosAlta',
    opcional:  true,
    condicao:  null,
    rollback:  null,
    descricao: 'Publica PacienteEstadoAlterado(alta), EscalaCancelada.',
  },
];

// ─── WF-008: Óbito do Paciente ────────────────────────────────────────────────

const OBITO_PACIENTE = [
  {
    id:        'validar_transicao',
    nome:      'Validar Transição para Óbito',
    motor:     'OSE',
    handler:   'validarTransicaoObito',
    opcional:  false,
    condicao:  null,
    rollback:  null,
    descricao: 'Valida que a transição para "obito" é permitida.',
  },
  {
    id:        'atualizar_estado_paciente',
    nome:      'Registrar Óbito',
    motor:     'OSE',
    handler:   'atualizarEstadoPacienteObito',
    opcional:  false,
    condicao:  null,
    rollback:  null,
    descricao: 'Define status = "obito" com data e CID (opcional).',
  },
  {
    id:        'cancelar_todos_atendimentos',
    nome:      'Cancelar Todos os Atendimentos Futuros',
    motor:     'EscalaEngine',
    handler:   'cancelarAtendimentosFuturos',
    opcional:  false,
    condicao:  null,
    // GO-LIVE-BLOCKER-OPS-002 (BUG-008): mesma correção aplicada a
    // ALTA_PACIENTE — ver comentário lá.
    rollback:  'rollbackCancelarAtendimentos',
    descricao: 'Cancela todos os atendimentos com data >= hoje definitivamente.',
  },
  {
    id:        'encerrar_contrato',
    nome:      'Encerrar Contrato Definitivamente',
    motor:     'OSE',
    handler:   'encerrarContratoDefinitivo',
    opcional:  true,
    condicao:  (ctx) => !!(ctx.contrato?.id),
    rollback:  null,
    descricao: 'Encerra o contrato com marcação de causa = óbito.',
  },
  {
    id:        'acertos_financeiros',
    nome:      'Registrar Acertos Financeiros',
    motor:     'FinancialEngine',
    handler:   'registrarAcertosFinanceirosObito',
    opcional:  true,
    condicao:  null,
    rollback:  null,
    descricao: 'Calcula e registra saldos pendentes no encerramento.',
  },
  {
    id:        'publicar_eventos',
    nome:      'Publicar Eventos de Óbito',
    motor:     'DomainEventBus',
    handler:   'publicarEventosObito',
    opcional:  true,
    condicao:  null,
    rollback:  null,
    descricao: 'Publica PacienteEstadoAlterado(obito), EscalaCancelada.',
  },
];

// ─── WF-009: Suspensão Temporária ─────────────────────────────────────────────

const SUSPENSAO_PACIENTE = [
  {
    id:        'validar_transicao',
    nome:      'Validar Transição para Suspenso',
    motor:     'OSE',
    handler:   'validarTransicaoSuspensao',
    opcional:  false,
    condicao:  null,
    rollback:  null,
    descricao: 'Valida que ativo → suspenso é permitido e que existe motivo.',
  },
  {
    id:        'atualizar_estado',
    nome:      'Registrar Suspensão',
    motor:     'OSE',
    handler:   'atualizarEstadoSuspensao',
    opcional:  false,
    condicao:  null,
    rollback:  'rollbackEstadoPaciente',
    descricao: 'Define status = "suspenso" com data início, data fim prevista e motivo.',
  },
  {
    id:        'suspender_atendimentos',
    nome:      'Suspender Atendimentos do Período',
    motor:     'EscalaEngine',
    handler:   'suspenderAtendimentosPeriodo',
    opcional:  false,
    condicao:  null,
    // ADR-LIFECYCLE-001: rollback real — antes inexistente porque a etapa
    // forward era um no-op silencioso (campo status inexistente).
    rollback:  'rollbackSuspenderAtendimentosPeriodo',
    descricao: 'Marca como "cancelado" (estado reversível) os atendimentos no período de suspensão — ADR-LIFECYCLE-001.',
  },
  {
    id:        'publicar_eventos',
    nome:      'Publicar Eventos de Suspensão',
    motor:     'DomainEventBus',
    handler:   'publicarEventosSuspensao',
    opcional:  true,
    condicao:  null,
    rollback:  null,
    descricao: 'Publica PacienteEstadoAlterado(suspenso).',
  },
];

// ─── WF-010: Registro de Pagamento ────────────────────────────────────────────

const REGISTRO_PAGAMENTO = [
  {
    id:        'validar_pagamento',
    nome:      'Validar Dados do Pagamento',
    motor:     'FinancialEngine',
    handler:   'validarDadosPagamento',
    opcional:  false,
    condicao:  null,
    rollback:  null,
    descricao: 'Valida valor, cuidadora, período e detecta possível duplicata.',
  },
  {
    id:        'criar_historico',
    nome:      'Criar Histórico de Pagamento',
    motor:     'FinancialEngine',
    handler:   'criarHistoricoPagamento',
    opcional:  false,
    condicao:  null,
    rollback:  'rollbackHistoricoPagamento',
    descricao: 'Persiste o registro em historico_pagamentos.',
  },
  {
    id:        'recalcular_consolidado',
    nome:      'Recalcular Consolidado de Pagamentos',
    motor:     'FinancialEngine',
    handler:   'recalcularConsolidadoPagamento',
    opcional:  false,
    condicao:  null,
    rollback:  null,
    descricao: 'Atualiza total_pago e status em pagamentos_cuidadoras.',
  },
  {
    id:        'publicar_eventos',
    nome:      'Publicar PagamentoCriado',
    motor:     'DomainEventBus',
    handler:   'publicarEventosPagamento',
    opcional:  true,
    condicao:  null,
    rollback:  null,
    descricao: 'Publica PagamentoCriado via DomainEventBus.',
  },
];

// TASK-AUD-006: WF-011 (Consolidação de Recebimentos) eliminado — geração de
// recebimentos_clientes fora do pipeline de Competência não é mais permitida.
// Handlers correspondentes (buscarPacientesAtivos, buscarAtendimentosMes,
// calcularValoresRecebimento, upsertRecebimentos, publicarEventosConsolidacao)
// removidos de workflowExecutor.js.

// ─── WF-012: Reajuste Contratual ──────────────────────────────────────────────

const REAJUSTE_CONTRATUAL = [
  {
    id:        'validar_reajuste',
    nome:      'Validar Dados do Reajuste',
    motor:     'BRE',
    handler:   'validarReajuste',
    opcional:  false,
    condicao:  null,
    rollback:  null,
    descricao: 'Valida data, percentual e compatibilidade com contrato vigente.',
  },
  {
    id:        'salvar_reajuste',
    nome:      'Salvar Reajuste',
    motor:     null,
    handler:   'salvarReajuste',
    opcional:  false,
    condicao:  null,
    rollback:  'rollbackSalvarReajuste',
    descricao: 'Persiste em reajustes_contratos.',
  },
  {
    id:        'atualizar_valor_paciente',
    nome:      'Atualizar Valor do Paciente',
    motor:     null,
    handler:   'atualizarValorDiarioPaciente',
    opcional:  false,
    condicao:  null,
    rollback:  'rollbackValorPaciente',
    descricao: 'Aplica o novo valor_diario no registro do paciente.',
  },
  {
    id:        'publicar_eventos',
    nome:      'Publicar ReajusteAplicado',
    motor:     'DomainEventBus',
    handler:   'publicarEventosReajuste',
    opcional:  true,
    condicao:  null,
    rollback:  null,
    descricao: 'Publica ReajusteContratualAplicado.',
  },
];

// ─── WF-013: Geração de Contrato/Documento ────────────────────────────────────
//
// SDP CUTOVER FINAL (2026-07-22) — GERACAO_CONTRATO removido. Existia só
// para orquestrar 4 passos em torno de `DocumentEngine.generate()`
// (validar → gerar → arquivar versão anterior → publicar evento) — toda essa
// responsabilidade (validação, geração, evento de domínio) já é absorvida
// internamente por `gerarDocumentoViaSdp()`, e o arquivamento da versão
// anterior já migrou para `document-workflow` na Etapa 3.3. Único chamador
// era `useContratoDocumentos.gerarContrato`/`criarNovaVersao`, agora
// migrados para chamar `gerarDocumentoViaSdp()` diretamente (sem
// intermediário de workflow) — ver GerarContratoModal.jsx. Handlers
// `validarParametrosDocumento`/`gerarDocumento`/`arquivarVersaoAnterior`/
// `publicarEventosDocumento` removidos de workflowExecutor.js.

// ─── WF-014: Nova Versão de Plano Assistencial ────────────────────────────────

const NOVA_VERSAO_PLANO = [
  {
    id:        'buscar_plano_vigente',
    nome:      'Buscar Plano Vigente',
    motor:     null,
    handler:   'buscarPlanoVigente',
    opcional:  false,
    condicao:  null,
    rollback:  null,
    descricao: 'Recupera o plano_assistencial com status "vigente".',
  },
  {
    // GO-LIVE-BLOCKER-CRM-001 (achado crítico): esta etapa foi MOVIDA para
    // cá — antes rodava por último. Motivo: `idx_pa_contrato_vigente_unique`
    // (migration 180) só permite UMA linha 'vigente' por contrato a
    // qualquer momento; a antiga precisa ser rebaixada para 'substituido'
    // ANTES de 'criar_nova_versao' inserir a nova como 'vigente', nunca
    // depois — caso contrário a própria inserção da nova versão violaria o
    // índice único mesmo sem nenhuma concorrência real (ver comentário
    // completo no handler, workflowExecutor.js). Ganhou `rollback` próprio
    // pelo mesmo motivo: agora pode haver etapas depois dela que falhem.
    id:        'substituir_versao_anterior',
    nome:      'Substituir Versão Anterior',
    motor:     'OSE',
    handler:   'substituirVersaoAnteriorPlano',
    opcional:  false,
    condicao:  null,
    rollback:  'rollbackSubstituirVersaoAnteriorPlano',
    descricao: 'Atualiza status do plano anterior para "substituido" — ANTES de criar a nova versão (invariante do índice único).',
  },
  {
    id:        'criar_nova_versao',
    nome:      'Criar Nova Versão',
    motor:     null,
    handler:   'criarNovaVersaoPlano',
    opcional:  false,
    condicao:  null,
    rollback:  'rollbackNovaVersaoPlano',
    descricao: 'Cria novo plano com versao+1, copiando itens do plano base.',
  },
  {
    // GO-LIVE-BLOCKER-CRM-001 (CRM-001/G13): não opcional — se falhar, o
    // executor reverte também 'criar_nova_versao' e 'substituir_versao_anterior'
    // (rollback em cascata, LIFO), garantindo que a troca de plano nunca
    // fique sem o Aditivo formal correspondente quando o Contrato já é
    // Vigente. Vira no-op (sucesso, sem criar nada) quando o Contrato ainda
    // não é Vigente.
    id:        'criar_aditivo_automatico',
    nome:      'Criar Aditivo Automático (mudança de escopo)',
    motor:     null,
    handler:   'criarAditivoAutomaticoMudancaEscopo',
    opcional:  false,
    condicao:  null,
    rollback:  'rollbackAditivoAutomaticoMudancaEscopo',
    descricao: 'CRM-001/G13: gera Aditivo em rascunho vinculado à nova versão, quando o Contrato já é Vigente.',
  },
  {
    id:        'publicar_eventos',
    nome:      'Publicar PlanoAssistencialAtualizado',
    motor:     'DomainEventBus',
    handler:   'publicarEventosPlano',
    opcional:  true,
    condicao:  null,
    rollback:  null,
    descricao: 'Publica PlanoAssistencialAtualizado.',
  },
];

// ─── WF-015: Cancelamento de Contrato ────────────────────────────────────────

const CANCELAMENTO_CONTRATO = [
  {
    id:        'validar_cancelamento',
    nome:      'Validar Condições de Cancelamento',
    motor:     'BRE',
    handler:   'validarCancelamentoContrato',
    opcional:  false,
    condicao:  null,
    rollback:  null,
    descricao: 'Valida regras de rescisão e pendências financeiras.',
  },
  {
    id:        'calcular_acertos',
    nome:      'Calcular Acertos Financeiros',
    motor:     'FinancialEngine',
    handler:   'calcularAcertosCancelamento',
    opcional:  false,
    condicao:  null,
    rollback:  null,
    descricao: 'Calcula multas, saldos e acertos do cancelamento.',
  },
  {
    id:        'cancelar_atendimentos',
    nome:      'Cancelar Atendimentos Futuros',
    motor:     'EscalaEngine',
    handler:   'cancelarAtendimentosFuturos',
    opcional:  false,
    condicao:  null,
    // BUGFIX-002 (P0-4): rollback real — reativa os atendimentos futuros
    // cancelados por esta etapa caso uma etapa posterior do workflow falhe.
    rollback:  'rollbackCancelarAtendimentos',
    descricao: 'Cancela todos os atendimentos futuros do paciente.',
  },
  {
    id:        'encerrar_contrato',
    nome:      'Encerrar Contrato',
    motor:     'OSE',
    handler:   'encerrarContratoCancelamento',
    opcional:  false,
    condicao:  null,
    // BUGFIX-002 (P0-4): rollback real — restaura status/data_fim anteriores
    // do contrato caso uma etapa posterior (arquivar documentos, publicar
    // eventos) falhe de forma não recuperável.
    rollback:  'rollbackEncerrarContratoCancelamento',
    descricao: 'Atualiza status do contrato para "cancelado" com data de encerramento.',
  },
  {
    id:        'arquivar_documentos',
    nome:      'Arquivar Documentos',
    motor:     'DocumentEngine',
    handler:   'arquivarDocumentosCancelamento',
    opcional:  true,
    condicao:  null,
    rollback:  null,
    descricao: 'Arquiva documentos vigentes do paciente.',
  },
  {
    id:        'publicar_eventos',
    nome:      'Publicar ContratoCancelado',
    motor:     'DomainEventBus',
    handler:   'publicarEventosCancelamento',
    opcional:  true,
    condicao:  null,
    rollback:  null,
    descricao: 'Publica ContratoCancelado, EscalaCancelada.',
  },
];

// ─── A0.1: WF-016 — Internação Hospitalar ────────────────────────────────────

const INTERNACAO_PACIENTE = [
  {
    id:        'validar_internacao',
    nome:      'Validar Dados de Internação',
    motor:     'OSE',
    handler:   'validarTransicaoInternacao',
    opcional:  false,
    condicao:  null,
    rollback:  null,
    descricao: 'Valida pacienteId e dataInternacao obrigatórios.',
  },
  {
    id:        'atualizar_estado',
    nome:      'Registrar Internação',
    motor:     'OSE',
    handler:   'atualizarEstadoInternacao',
    opcional:  false,
    condicao:  null,
    rollback:  'rollbackEstadoPaciente',
    descricao: 'Define status = "internado" com data internação e data retorno prevista.',
  },
  {
    id:        'suspender_atendimentos',
    nome:      'Suspender Atendimentos do Período',
    motor:     'EscalaEngine',
    handler:   'suspenderAtendimentosPeriodo',
    opcional:  false,
    condicao:  null,
    // ADR-LIFECYCLE-001: rollback real — mesma correção aplicada em SUSPENSAO_PACIENTE.
    rollback:  'rollbackSuspenderAtendimentosPeriodo',
    descricao: 'Marca como "cancelado" (estado reversível) os atendimentos no período de internação — ADR-LIFECYCLE-001.',
  },
  {
    id:        'publicar_eventos',
    nome:      'Publicar Eventos de Internação',
    motor:     'DomainEventBus',
    handler:   'publicarEventosInternacao',
    opcional:  true,
    condicao:  null,
    rollback:  null,
    descricao: 'Publica PacienteEstadoAlterado(internado).',
  },
];

// ─── A0.1: WF-017 — Reativação do Paciente ───────────────────────────────────

const REATIVACAO_PACIENTE = [
  {
    id:        'atualizar_estado',
    nome:      'Reativar Paciente',
    motor:     'OSE',
    handler:   'atualizarEstadoReativacao',
    opcional:  false,
    condicao:  null,
    rollback:  'rollbackEstadoPaciente',
    descricao: 'Define status = "ativo" e limpa campos de suspensão/internação.',
  },
  {
    id:        'reativar_atendimentos',
    nome:      'Reativar Atendimentos Futuros',
    motor:     'EscalaEngine',
    handler:   'reativarAtendimentos',
    opcional:  true,
    condicao:  null,
    rollback:  null,
    descricao: 'Reativa atendimentos futuros cancelados, voltando para estado "previsto" — ADR-LIFECYCLE-001.',
  },
  {
    id:        'publicar_eventos',
    nome:      'Publicar Eventos de Reativação',
    motor:     'DomainEventBus',
    handler:   'publicarEventosReativacao',
    opcional:  true,
    condicao:  null,
    rollback:  null,
    descricao: 'Publica PacienteEstadoAlterado(ativo).',
  },
];

// ─── A0.1: WF-018 — Renovação Contratual ─────────────────────────────────────

const RENOVACAO_CONTRATUAL = [
  {
    id:        'validar_reajuste',
    nome:      'Validar Dados do Reajuste',
    motor:     'BRE',
    handler:   'validarReajuste',
    opcional:  false,
    condicao:  (ctx) => !!(ctx.percentual),
    rollback:  null,
    descricao: 'Valida percentual e compatibilidade com contrato vigente (quando há reajuste).',
  },
  {
    id:        'renovar_contrato',
    nome:      'Renovar Contrato',
    motor:     'OSE',
    handler:   'renovarContrato',
    opcional:  false,
    condicao:  null,
    rollback:  null,
    descricao: 'Atualiza data_fim do contrato para nova data e mantém status ativo.',
  },
  {
    id:        'salvar_reajuste',
    nome:      'Salvar Reajuste',
    motor:     null,
    handler:   'salvarReajuste',
    opcional:  true,
    condicao:  (ctx) => !!(ctx.percentual),
    rollback:  'rollbackSalvarReajuste',
    descricao: 'Persiste em reajustes_contratos (somente se houver reajuste de valor).',
  },
  {
    id:        'atualizar_valor_paciente',
    nome:      'Atualizar Valor do Paciente',
    motor:     null,
    handler:   'atualizarValorDiarioPaciente',
    opcional:  true,
    condicao:  (ctx) => !!(ctx.percentual),
    rollback:  'rollbackValorPaciente',
    descricao: 'Aplica o novo valor_diario (somente se houver reajuste).',
  },
  {
    // BUGFIX-002 (P0-7): faltava esta etapa — `criarNovaVersaoPlano` exige
    // `ctx._planoVigente` (só preenchido por `buscarPlanoVigente`), mas
    // nenhuma etapa de RENOVACAO_CONTRATUAL chamava esse handler. A etapa
    // "nova_versao_plano" abaixo sempre falhava silenciosamente com WFE042
    // ("Plano vigente não disponível no contexto"), mesmo com `contratoId`
    // presente — a condição só checava `ctx.contratoId`, nunca se o plano
    // vigente de fato tinha sido carregado.
    id:        'buscar_plano_vigente',
    nome:      'Buscar Plano Assistencial Vigente',
    motor:     'OSE',
    handler:   'buscarPlanoVigente',
    opcional:  true,
    condicao:  (ctx) => !!(ctx.contratoId),
    rollback:  null,
    descricao: 'Carrega o plano_assistencial vigente do contrato para servir de base à nova versão.',
  },
  {
    id:        'nova_versao_plano',
    nome:      'Criar Nova Versão do Plano Assistencial',
    motor:     null,
    handler:   'criarNovaVersaoPlano',
    opcional:  true,
    // BUGFIX-002 (P0-7): condição alinhada ao pré-requisito real do handler
    // (`ctx._planoVigente`, preenchido pela nova etapa "buscar_plano_vigente"
    // acima) em vez de `ctx.contratoId`, que não garantia que o plano
    // vigente tivesse sido carregado.
    condicao:  (ctx) => !!(ctx._planoVigente),
    rollback:  'rollbackNovaVersaoPlano',
    descricao: 'Cria novo plano_assistencial vinculado ao contrato renovado.',
  },
  {
    id:        'substituir_plano_anterior',
    nome:      'Substituir Plano Anterior',
    motor:     'OSE',
    handler:   'substituirVersaoAnteriorPlano',
    opcional:  true,
    condicao:  (ctx) => !!(ctx._novaVersao),
    rollback:  null,
    descricao: 'Marca plano anterior como "substituido".',
  },
  {
    id:        'publicar_eventos',
    nome:      'Publicar Eventos de Renovação',
    motor:     'DomainEventBus',
    handler:   'publicarEventosRenovacao',
    opcional:  true,
    condicao:  null,
    rollback:  null,
    descricao: 'Publica ContratoRenovado + ReajusteContratualAplicado (se aplicável).',
  },
];

// ─── WF-019: Conversão de Lead em Estudo Comercial (EPIC-CRM-002) ────────────

const CONVERSAO_LEAD_EC = [
  {
    id:        'validar_lead',
    nome:      'Validar Lead',
    motor:     'LeadEngine',
    handler:   'validarLeadParaConversao',
    opcional:  false,
    condicao:  null,
    rollback:  null,
    descricao: 'Valida que o Lead pode ser convertido (não congelado, não já convertido).',
  },
  {
    id:        'criar_estudo_comercial',
    nome:      'Criar Estudo Comercial',
    motor:     'EstudoComercialEngine',
    handler:   'criarEstudoComercialDeLeadWF',
    opcional:  false,
    condicao:  null,
    rollback:  'rollbackCriarEstudoComercial',
    descricao: 'Cria o EC com dados de contato copiados do Lead (sem redigitação).',
  },
  {
    id:        'marcar_lead_convertido',
    nome:      'Marcar Lead como Convertido',
    motor:     'LeadEngine',
    handler:   'marcarLeadConvertidoWF',
    opcional:  false,
    condicao:  null,
    rollback:  null,
    descricao: 'Atualiza lead.estudo_comercial_id e muda status → estudo_comercial.',
  },
  {
    id:        'registrar_timeline',
    nome:      'Registrar na Timeline Universal',
    motor:     'TimelineEngine',
    handler:   'registrarTimelineConversaoLeadEC',
    opcional:  true,
    condicao:  null,
    rollback:  null,
    descricao: 'Registra evento lead_convertido na timeline universal.',
  },
];

// ─── WF: Gerar Proposta Rascunho a partir do Estudo Comercial (TASK-HML-006) ──
// Separado de CONVERSAO_LEAD_EC: antes rodava automático dentro da conversão
// do Lead, sem que o operador informasse valor_plantao/tipo_precificacao —
// por isso Pricing/Proposta nunca se completavam (etapas condicionais sempre
// falsas). Agora é uma ação explícita do operador na tela do Estudo Comercial,
// disparada já com o valor informado — por isso as 3 primeiras etapas deixam
// de ser opcionais/condicionais: se falharem, o erro é real e deve aparecer.
const GERAR_PROPOSTA_RASCUNHO = [
  // Funil progressivo (2026-07-16) — Gate 1 (Lead → Proposta): antes essa
  // exigência (CL002, clienteEngine) só era descoberta na Ativação do
  // Contrato, muitas etapas depois. Cada Gate agora valida só o que é da sua
  // responsabilidade — aqui, o mínimo para existir uma Proposta: um jeito de
  // contatar o Lead. Dados comerciais/contratuais ficam para o Gate 2
  // (CONVERSAO_PROPOSTA / validar_dados_contratuais).
  {
    id:        'validar_contato_lead',
    nome:      'Validar Contato do Lead',
    motor:     'LeadEngine',
    handler:   'validarContatoLeadWF',
    opcional:  false,
    condicao:  null,
    rollback:  null,
    descricao: 'Exige ao menos um canal de contato (telefone, WhatsApp ou e-mail) no Lead antes de gerar a Proposta.',
  },
  {
    id:        'criar_simulacao_inicial',
    nome:      'Criar Simulação',
    motor:     'SimulacaoEngine',
    handler:   'criarSimulacaoInicialWF',
    opcional:  false,
    condicao:  null,
    rollback:  'rollbackCriarSimulacaoInicial',
    descricao: 'Cria simulação com o valor de plantão e tipo de precificação informados pelo operador.',
  },
  {
    id:        'calcular_pricing',
    nome:      'Calcular Pricing',
    motor:     'PricingEngine',
    handler:   'calcularPricingSimulacaoWF',
    opcional:  false,
    condicao:  null,
    rollback:  null,
    descricao: 'Calcula o pricing da simulação recém-criada. Erro aqui interrompe o workflow (não é silencioso).',
  },
  {
    id:        'criar_proposta_rascunho',
    nome:      'Criar Proposta Rascunho',
    motor:     null,
    handler:   'criarPropostaRascunhoWF',
    opcional:  false,
    condicao:  null,
    rollback:  'rollbackCriarPropostaRascunho',
    descricao: 'Cria a Proposta em Rascunho a partir do pricing calculado.',
  },
  // PROGRAMA DE IMPLEMENTAÇÃO ADR-CRM-004 (Fase 3, 2026-08-16): a etapa
  // 'avancar_lead_proposta' (handler `avancarLeadPropostaRascunhoWF`) foi
  // REMOVIDA daqui — ela gravava `leads.status = 'proposta_rascunho'`, um
  // estado que pertence à Proposta (workflow que a criou), não ao Lead.
  // O Lead permanece no estado que já tinha (tipicamente 'estudo_comercial')
  // até uma ação de negócio real do Pipeline Comercial o avançar (mesmo
  // princípio já aplicado por DEC-006/ADR-D034 à etapa 'avancar_lead_ganho'
  // removida de CONVERSAO_PROPOSTA). A existência da Proposta em rascunho
  // já é visível via a própria PropostasPage/Timeline — não precisa ser
  // espelhada como estado do Lead. Ver ADR-CRM-004-Separacao-Pipeline-
  // Comercial-e-Workflow-Operacional.md §9 e CHANGELOG_INTERNO.md.
  {
    id:        'gerar_documento_proposta',
    nome:      'Gerar Documento da Proposta',
    motor:     'SDP',
    handler:   'gerarDocumentoPropostaWF',
    opcional:  true,
    condicao:  (ctx) => !!ctx._propostaId,
    rollback:  null,
    descricao: 'Gera automaticamente o documento (preview/PDF) da Proposta Comercial via SDP (Salutis Document Platform — Template Registry + Render Engine), usando o template oficial "Proposta Comercial" (codigo SDP publicado). Não-fatal — falha aqui não reverte a Proposta, apenas fica visível no histórico do workflow.',
  },
];

// ─── WF-020: Aprovação de Simulação e Geração de Proposta (EPIC-CRM-002) ─────
//
// ⚠️ DEPRECATED (2026-07-13, ADR-009 — Consolidação do Módulo Comercial).
// Workflow completo porém sem NENHUM gatilho (zero chamadores/eventos/testes
// — mapeamento na ADR). Mantido no código até o pós-Go-Live por diretriz de
// governança; FORA DO FLUXO ATIVO: a entrada dele em WORKFLOW_DEFINITIONS
// (mapa abaixo) foi retirada, então wfe.executar() devolve WFE001 ("não
// encontrado") — impossível utilizar por engano. NÃO reative nem construa
// sobre ele: o caminho oficial único de Proposta a partir do funil é
// GERAR_PROPOSTA_RASCUNHO; a evolução multi-cenários (PoC C2) o estende.
// Remoção física planejada para o pós-Go-Live (Etapa 12 — Consolidação).
// eslint-disable-next-line no-unused-vars -- preservado deliberadamente (ADR-009)
const APROVACAO_SIMULACAO = [
  {
    id:        'aprovar_simulacao',
    nome:      'Aprovar Cenário',
    motor:     'SimulacaoEngine',
    handler:   'aprovarSimulacaoWF',
    opcional:  false,
    condicao:  null,
    rollback:  null,
    descricao: 'Valida e muda status da simulação para aprovado.',
  },
  {
    id:        'criar_proposta',
    nome:      'Criar Proposta com Snapshot Comercial',
    motor:     null,
    handler:   'criarPropostaDeSimulacaoWF',
    opcional:  false,
    condicao:  null,
    rollback:  'rollbackCriarProposta',
    descricao: 'Cria a Proposta automaticamente com Snapshot do cenário aprovado.',
  },
  {
    id:        'atualizar_estudo',
    nome:      'Atualizar Estudo Comercial',
    motor:     'EstudoComercialEngine',
    handler:   'atualizarECPublicadoWF',
    opcional:  false,
    condicao:  null,
    rollback:  null,
    descricao: 'Muda EC para status publicado + cenario_escolhido_index.',
  },
  {
    id:        'avancar_lead',
    nome:      'Avançar Lead no Pipeline',
    motor:     'LeadEngine',
    handler:   'avancarLeadPropostaEnviadaWF',
    opcional:  true,
    condicao:  (ctx) => !!(ctx.leadId),
    rollback:  null,
    descricao: 'Move Lead para proposta_enviada (transição automática).',
  },
  {
    id:        'registrar_timeline',
    nome:      'Registrar na Timeline Universal',
    motor:     'TimelineEngine',
    handler:   'registrarTimelineAprovacaoSimulacao',
    opcional:  true,
    condicao:  null,
    rollback:  null,
    descricao: 'Registra evento proposta_gerada na timeline universal.',
  },
];

// ─── WF-021: Ativação do Contrato → Cliente + Paciente + Plano (ADR-D031) ────

const ATIVACAO_CONTRATO = [
  {
    id:        'ativar_contrato',
    nome:      'Ativar Contrato (Vigente)',
    motor:     null,
    handler:   'ativarContratoWF',
    opcional:  false,
    condicao:  null,
    // BUG-COM-013 (Fase Final de Homologação, 2026-07-21): esta era a única
    // etapa não-opcional do workflow sem rollback — como ela grava
    // status:'vigente' direto no banco, uma falha em etapa posterior
    // (ex.: Criar Cliente) deixava o Contrato preso em "Vigente" para
    // sempre, sem Cliente/Paciente/Plano. Ver `rollbackAtivarContrato`.
    rollback:  'rollbackAtivarContrato',
    descricao: 'Muda status do Contrato para vigente.',
  },
  {
    id:        'criar_cliente',
    nome:      'Criar Cliente',
    motor:     'ClienteEngine',
    handler:   'criarClienteDeAtivacaoWF',
    opcional:  false,
    condicao:  null,
    rollback:  'rollbackCriarCliente',
    descricao: 'Cria Cliente a partir dos dados do Lead/EC (ADR-D031).',
  },
  {
    id:        'criar_paciente',
    nome:      'Criar Paciente',
    motor:     null,
    handler:   'criarPacienteDeAtivacaoWF',
    opcional:  false,
    condicao:  null,
    rollback:  'rollbackCriarPaciente',
    descricao: 'Cria Paciente com dados do EC (nome, endereço, clínico).',
  },
  {
    id:        'criar_config_faturamento',
    nome:      'Criar Config Faturamento',
    motor:     'ComercialEngine',
    handler:   'criarConfigFaturamentoWF',
    // GO-LIVE-BLOCKER-FIN-001 (BUG-012): era `opcional:true` com
    // `rollback:null` — qualquer falha virava aviso silencioso, nunca
    // abortava o workflow, e o Contrato virava Vigente sem NENHUMA
    // configuração de faturamento (dashboard financeiro zerado em silêncio).
    // Passa a ser obrigatória, com rollback dedicado — mesmo padrão já usado
    // por `criar_cliente`/`criar_paciente`/`criar_plano_assistencial` neste
    // mesmo workflow. Handler é idempotente (não duplica config ativa já
    // existente) e trata colisão de concorrência via índice único
    // (migration 181) como sucesso, não como erro.
    opcional:  false,
    condicao:  null,
    rollback:  'rollbackCriarConfigFaturamentoWF',
    descricao: 'Cria config_faturamento vinculada ao Contrato — obrigatória: sem ela, o Contrato nunca entraria no pipeline de faturamento.',
  },
  {
    id:        'criar_competencia_inicial',
    nome:      'Preparar Competência Inicial',
    motor:     'FinancialEngine',
    handler:   'criarCompetenciaInicialWF',
    // GO-LIVE-BLOCKER-FIN-001 (BUG-012): mesma correção da etapa acima.
    opcional:  false,
    condicao:  null,
    rollback:  'rollbackCriarCompetenciaInicialWF',
    descricao: 'EPIC-OPS-001: prepara a competência de faturamento do mês vigente vinculada ao Contrato, para a Implantação Automática do Paciente. Obrigatória desde GO-LIVE-BLOCKER-FIN-001 — falha aqui não pode deixar o Contrato Vigente sem competência de faturamento.',
  },
  {
    id:        'criar_plano_assistencial',
    nome:      'Criar Plano Assistencial',
    motor:     null,
    handler:   'criarPlanoDeAtivacaoWF',
    opcional:  false,
    condicao:  null,
    rollback:  'rollbackCriarPlano',
    descricao: 'Cria Plano Assistencial a partir do EC.plano_assistencial_estudo, copiando a Configuração Assistencial da Avaliação Técnica (EPIC-OPS-001) — sem redigitação.',
  },
  {
    id:        'atualizar_vinculos',
    nome:      'Atualizar Vínculos (cliente_id)',
    motor:     null,
    handler:   'atualizarVinculosAtivacaoWF',
    opcional:  true,
    condicao:  null,
    rollback:  null,
    descricao: 'Preenche cliente_id no Contrato, EC, Proposta, Lead e Paciente.',
  },
  {
    id:        'gerar_documento_contrato',
    nome:      'Gerar Documento do Contrato',
    motor:     'SDP',
    handler:   'gerarDocumentoContratoWF',
    opcional:  true,
    condicao:  (ctx) => !!(ctx.contratoId && ctx.pacienteId),
    rollback:  null,
    descricao: 'Gera automaticamente o documento (preview/PDF) do Contrato via SDP (Salutis Document Platform — Template Registry + Render Engine), usando o template oficial "Contrato Particular de Prestação de Serviços" (codigo SDP "contrato-particular-servicos", publicado). Não-fatal — falha aqui não reverte a ativação, apenas fica visível no histórico do workflow.',
  },
  // DEC-006/ADR-D034: o congelamento do Lead ("ganho") sai daqui pra
  // CONVERSAO_PROPOSTA (Contrato ainda Rascunho, cedo demais) e passa a
  // ocorrer só aqui, quando o Contrato de fato vira Vigente.
  {
    id:        'congelar_lead',
    nome:      'Congelar Lead (Ganho)',
    motor:     'LeadEngine',
    handler:   'congelarLeadWF',
    opcional:  true,
    condicao:  (ctx) => !!(ctx.lead?.id || ctx.leadId),
    rollback:  null,
    descricao: 'Move Lead para "ganho" (somente-leitura) — só no Contrato Vigente (DEC-006/ADR-D034).',
  },
  {
    id:        'publicar_eventos',
    nome:      'Publicar Eventos',
    motor:     'DomainEventBus',
    handler:   'publicarEventosAtivacao',
    opcional:  true,
    condicao:  null,
    rollback:  null,
    descricao: 'Publica ContratoAtivado, ClienteCriado, PacienteCriado, PlanoAssistencialCriado.',
  },
];

// ─── Mapa centralizado ────────────────────────────────────────────────────────

export const WORKFLOW_DEFINITIONS = Object.freeze({
  [WORKFLOW_IDS.IMPLANTACAO_PACIENTE]:      IMPLANTACAO_PACIENTE,
  [WORKFLOW_IDS.CONVERSAO_PROPOSTA]:        CONVERSAO_PROPOSTA,
  [WORKFLOW_IDS.GERACAO_ESCALA_PADRAO]:     GERACAO_ESCALA_BASE,
  [WORKFLOW_IDS.GERACAO_ESCALA_ALOCACOES]:  GERACAO_ESCALA_BASE,
  [WORKFLOW_IDS.GERACAO_ESCALA_PLANO]:      GERACAO_ESCALA_BASE,
  [WORKFLOW_IDS.SOLICITACAO_COBERTURA]:     SOLICITACAO_COBERTURA,
  // ADR-LIFECYCLE-001 (ETAPA 9/10)
  [WORKFLOW_IDS.CANCELAMENTO_ATENDIMENTO]:  CANCELAMENTO_ATENDIMENTO,
  [WORKFLOW_IDS.ENCERRAMENTO_ATENDIMENTO]:  ENCERRAMENTO_ATENDIMENTO,
  [WORKFLOW_IDS.ALTA_PACIENTE]:             ALTA_PACIENTE,
  [WORKFLOW_IDS.OBITO_PACIENTE]:            OBITO_PACIENTE,
  [WORKFLOW_IDS.SUSPENSAO_PACIENTE]:        SUSPENSAO_PACIENTE,
  [WORKFLOW_IDS.REGISTRO_PAGAMENTO]:        REGISTRO_PAGAMENTO,
  [WORKFLOW_IDS.REAJUSTE_CONTRATUAL]:       REAJUSTE_CONTRATUAL,
  // SDP CUTOVER FINAL (2026-07-22) — GERACAO_CONTRATO removido daqui também.
  [WORKFLOW_IDS.NOVA_VERSAO_PLANO]:         NOVA_VERSAO_PLANO,
  [WORKFLOW_IDS.CANCELAMENTO_CONTRATO]:     CANCELAMENTO_CONTRATO,
  // A0.1: workflows implementados (antes registrados mas sem etapas)
  [WORKFLOW_IDS.INTERNACAO_PACIENTE]:       INTERNACAO_PACIENTE,
  [WORKFLOW_IDS.REATIVACAO_PACIENTE]:       REATIVACAO_PACIENTE,
  [WORKFLOW_IDS.RENOVACAO_CONTRATUAL]:      RENOVACAO_CONTRATUAL,
  // EPIC-CRM-002: Jornada Comercial
  [WORKFLOW_IDS.CONVERSAO_LEAD_EC]:         CONVERSAO_LEAD_EC,
  [WORKFLOW_IDS.GERAR_PROPOSTA_RASCUNHO]:   GERAR_PROPOSTA_RASCUNHO,
  // [WORKFLOW_IDS.APROVACAO_SIMULACAO] — DEPRECATED (ADR-009, 2026-07-13):
  // deliberadamente FORA deste mapa para que executar() devolva WFE001.
  // A definição APROVACAO_SIMULACAO permanece acima, preservada até o
  // pós-Go-Live. Não reincluir sem revisão formal da ADR-009.
  [WORKFLOW_IDS.ATIVACAO_CONTRATO]:         ATIVACAO_CONTRATO,
});

/**
 * Retorna as etapas de um workflow por ID.
 * @returns {Array|null}
 */
export function getEtapas(workflowId) {
  return WORKFLOW_DEFINITIONS[workflowId] || null;
}

/**
 * Retorna uma etapa específica de um workflow.
 */
export function getEtapa(workflowId, etapaId) {
  const etapas = getEtapas(workflowId);
  return etapas ? etapas.find(e => e.id === etapaId) || null : null;
}
