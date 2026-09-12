/**
 * workflowEngine/workflowRegistry.js
 * LEAF NODE — zero imports de outros módulos do workflowEngine
 *
 * Catálogo declarativo de todos os workflows do sistema.
 * Nenhum workflow pode ser hardcoded — toda orquestração começa aqui.
 */

// ─── Identificadores de workflow ──────────────────────────────────────────────

export const WORKFLOW_IDS = Object.freeze({
  // Operacional
  IMPLANTACAO_PACIENTE:         'IMPLANTACAO_PACIENTE',
  CONVERSAO_PROPOSTA:           'CONVERSAO_PROPOSTA',
  GERACAO_ESCALA_PADRAO:        'GERACAO_ESCALA_PADRAO',
  GERACAO_ESCALA_ALOCACOES:     'GERACAO_ESCALA_ALOCACOES',
  GERACAO_ESCALA_PLANO:         'GERACAO_ESCALA_PLANO',
  SOLICITACAO_COBERTURA:        'SOLICITACAO_COBERTURA',
  // ADR-LIFECYCLE-001 (ETAPA 9/10) — operações unitárias oficiais de ciclo
  // de vida do atendimento (antes: apenas exclusão física, sem workflow).
  CANCELAMENTO_ATENDIMENTO:     'CANCELAMENTO_ATENDIMENTO',
  ENCERRAMENTO_ATENDIMENTO:     'ENCERRAMENTO_ATENDIMENTO',

  // Eventos de vida do paciente
  ALTA_PACIENTE:                'ALTA_PACIENTE',
  OBITO_PACIENTE:               'OBITO_PACIENTE',
  SUSPENSAO_PACIENTE:           'SUSPENSAO_PACIENTE',
  INTERNACAO_PACIENTE:          'INTERNACAO_PACIENTE',
  REATIVACAO_PACIENTE:          'REATIVACAO_PACIENTE',

  // Financeiro
  // TASK-AUD-006: CONSOLIDACAO_RECEBIMENTOS (geração legada de recebimentos_clientes
  // fora do pipeline de Competência) eliminado definitivamente.
  REGISTRO_PAGAMENTO:           'REGISTRO_PAGAMENTO',
  REAJUSTE_CONTRATUAL:          'REAJUSTE_CONTRATUAL',

  // CRM / Jornada Comercial (EPIC-CRM-002)
  CONVERSAO_LEAD_EC:            'CONVERSAO_LEAD_EC',
  // TASK-HML-006: separado de CONVERSAO_LEAD_EC — ação manual do operador na
  // tela do Estudo Comercial (antes rodava automático e sem input de valor,
  // por isso Pricing/Proposta nunca se completavam — ver changelog HML-006).
  GERAR_PROPOSTA_RASCUNHO:      'GERAR_PROPOSTA_RASCUNHO',
  // ⚠️ DEPRECATED (ADR-009, 2026-07-13) — fora do fluxo ativo: sem entrada em
  // WORKFLOW_DEFINITIONS, executar() devolve WFE001. Preservado até o pós-Go-Live.
  APROVACAO_SIMULACAO:          'APROVACAO_SIMULACAO',
  ATIVACAO_CONTRATO:            'ATIVACAO_CONTRATO',

  // Contratual / Documental
  // SDP CUTOVER FINAL (2026-07-22) — GERACAO_CONTRATO removido (ver
  // workflowDefinitions.js para a justificativa completa).
  NOVA_VERSAO_PLANO:            'NOVA_VERSAO_PLANO',
  CANCELAMENTO_CONTRATO:        'CANCELAMENTO_CONTRATO',
  RENOVACAO_CONTRATUAL:         'RENOVACAO_CONTRATUAL',
});

// ─── Catálogo de workflows ────────────────────────────────────────────────────

export const WORKFLOW_REGISTRY = Object.freeze({

  [WORKFLOW_IDS.IMPLANTACAO_PACIENTE]: {
    id:          WORKFLOW_IDS.IMPLANTACAO_PACIENTE,
    nome:        'Implantação de Novo Paciente',
    descricao:   'Cadastra paciente, configura modalidade, escala padrão e gera primeiros atendimentos.',
    categoria:   'operacional',
    versao:      '1.0.0',
    motores:     ['EscalaEngine', 'CoverageEngine', 'FinancialEngine', 'BRE'],
    temRollback: true,
    temSimulacao: true,
    eventoInicial: 'implantacao.solicitada',
    eventosPublicados: [
      'workflow.iniciado',
      'paciente.criado',
      'escala_padrao.configurada',
      'escala.gerada',
      'workflow.concluido',
    ],
  },

  [WORKFLOW_IDS.CONVERSAO_PROPOSTA]: {
    id:          WORKFLOW_IDS.CONVERSAO_PROPOSTA,
    nome:        'Aceite de Proposta → Contrato Rascunho',
    descricao:   'Aceite da proposta: cria Contrato (Rascunho) 100% preenchido e congela o Lead. ADR-D032.',
    categoria:   'comercial',
    versao:      '3.0.0',
    motores:     ['BRE', 'ComercialEngine', 'LeadEngine'],
    temRollback: true,
    temSimulacao: true,
    eventoInicial: 'proposta.aprovada',
    eventosPublicados: [
      'workflow.iniciado',
      'proposta.convertida',
      'contrato.rascunho_criado',
      'lead.status_alterado',
      'workflow.concluido',
    ],
  },

  [WORKFLOW_IDS.GERACAO_ESCALA_PADRAO]: {
    id:          WORKFLOW_IDS.GERACAO_ESCALA_PADRAO,
    nome:        'Geração de Escala (Escala Padrão)',
    descricao:   'Gera atendimentos para um paciente com base na escala padrão configurada.',
    categoria:   'operacional',
    versao:      '1.0.0',
    motores:     ['EscalaEngine', 'CoverageEngine'],
    temRollback: false,
    temSimulacao: true,
    eventoInicial: 'escala.geracao_solicitada',
    eventosPublicados: ['workflow.iniciado', 'escala.gerada', 'workflow.concluido'],
  },

  [WORKFLOW_IDS.GERACAO_ESCALA_ALOCACOES]: {
    id:          WORKFLOW_IDS.GERACAO_ESCALA_ALOCACOES,
    nome:        'Geração de Escala (Por Alocações)',
    descricao:   'Gera atendimentos baseado nos vínculos profissional-paciente ativos.',
    categoria:   'operacional',
    versao:      '1.0.0',
    motores:     ['EscalaEngine', 'CoverageEngine'],
    temRollback: false,
    temSimulacao: true,
    eventoInicial: 'escala.geracao_por_alocacoes_solicitada',
    eventosPublicados: ['workflow.iniciado', 'escala.gerada', 'workflow.concluido'],
  },

  [WORKFLOW_IDS.GERACAO_ESCALA_PLANO]: {
    id:          WORKFLOW_IDS.GERACAO_ESCALA_PLANO,
    nome:        'Geração de Escala (Plano Assistencial)',
    descricao:   'Gera atendimentos conforme slots definidos no Plano Assistencial vigente.',
    categoria:   'operacional',
    versao:      '1.0.0',
    motores:     ['EscalaEngine', 'CoverageEngine'],
    temRollback: false,
    temSimulacao: true,
    eventoInicial: 'escala.geracao_por_plano_solicitada',
    eventosPublicados: ['workflow.iniciado', 'escala.gerada', 'workflow.concluido'],
  },

  [WORKFLOW_IDS.SOLICITACAO_COBERTURA]: {
    id:          WORKFLOW_IDS.SOLICITACAO_COBERTURA,
    nome:        'Solicitação de Cobertura',
    descricao:   'Detecta slot descoberto, rankeia candidatas e registra cobertura.',
    categoria:   'operacional',
    versao:      '1.0.0',
    motores:     ['CoverageEngine'],
    temRollback: false,
    temSimulacao: true,
    eventoInicial: 'cobertura.solicitada',
    eventosPublicados: [
      'workflow.iniciado',
      'cobertura.solicitada',
      'cobertura.encontrada',
      'cobertura.nao_encontrada',
      'profissional.selecionado',
      'workflow.concluido',
    ],
  },

  // ADR-LIFECYCLE-001 (ETAPA 9): cancelamento oficial de 1 atendimento —
  // antes desta sprint só existia exclusão física (sem workflow, sem
  // timeline, sem auditoria, sem evento — achado CERT-X01 §4).
  [WORKFLOW_IDS.CANCELAMENTO_ATENDIMENTO]: {
    id:          WORKFLOW_IDS.CANCELAMENTO_ATENDIMENTO,
    nome:        'Cancelamento de Atendimento (Avulso)',
    descricao:   'Cancela um único atendimento (não em lote) via OperationalStateEngine — reversível.',
    categoria:   'operacional',
    versao:      '1.0.0',
    motores:     ['OSE', 'CoverageEngine'],
    temRollback: true,
    temSimulacao: true,
    eventoInicial: 'atendimento.cancelamento_solicitado',
    eventosPublicados: [
      'workflow.iniciado',
      'escala.cancelada',
      'workflow.concluido',
    ],
  },

  // ADR-LIFECYCLE-001 (ETAPA 10): encerramento manual oficial de 1
  // atendimento — decisão de PO: sempre manual, nunca automático; não
  // dispara faturamento imediato (Competência continua fonte única).
  [WORKFLOW_IDS.ENCERRAMENTO_ATENDIMENTO]: {
    id:          WORKFLOW_IDS.ENCERRAMENTO_ATENDIMENTO,
    nome:        'Encerramento de Atendimento (Manual)',
    descricao:   'Finaliza um atendimento manualmente via OperationalStateEngine — estado terminal, sem reabertura.',
    categoria:   'operacional',
    versao:      '1.0.0',
    motores:     ['OSE'],
    temRollback: true,
    temSimulacao: true,
    eventoInicial: 'atendimento.encerramento_solicitado',
    eventosPublicados: [
      'workflow.iniciado',
      'atendimento.finalizado',
      'workflow.concluido',
    ],
  },

  [WORKFLOW_IDS.ALTA_PACIENTE]: {
    id:          WORKFLOW_IDS.ALTA_PACIENTE,
    nome:        'Alta do Paciente',
    descricao:   'Registra alta, cancela atendimentos futuros e encerra contrato.',
    categoria:   'operacional',
    versao:      '1.0.0',
    motores:     ['OSE', 'EscalaEngine', 'DocumentEngine', 'FinancialEngine'],
    temRollback: true,
    temSimulacao: true,
    eventoInicial: 'paciente.alta_solicitada',
    eventosPublicados: [
      'workflow.iniciado',
      'paciente.estado_alterado',
      'escala.cancelada',
      'contrato.cancelado',
      'workflow.concluido',
    ],
  },

  [WORKFLOW_IDS.OBITO_PACIENTE]: {
    id:          WORKFLOW_IDS.OBITO_PACIENTE,
    nome:        'Óbito do Paciente',
    descricao:   'Registra óbito, encerra todos os processos operacionais definitivamente.',
    categoria:   'operacional',
    versao:      '1.0.0',
    motores:     ['OSE', 'EscalaEngine', 'DocumentEngine', 'FinancialEngine'],
    temRollback: false,
    temSimulacao: false,
    eventoInicial: 'paciente.obito_registrado',
    eventosPublicados: [
      'workflow.iniciado',
      'paciente.estado_alterado',
      'escala.cancelada',
      'contrato.cancelado',
      'workflow.concluido',
    ],
  },

  [WORKFLOW_IDS.SUSPENSAO_PACIENTE]: {
    id:          WORKFLOW_IDS.SUSPENSAO_PACIENTE,
    nome:        'Suspensão Temporária do Paciente',
    descricao:   'Suspende atendimentos e cobrança temporariamente sem encerrar contrato.',
    categoria:   'operacional',
    versao:      '1.0.0',
    motores:     ['OSE', 'EscalaEngine', 'FinancialEngine'],
    temRollback: true,
    temSimulacao: true,
    eventoInicial: 'paciente.suspensao_solicitada',
    eventosPublicados: [
      'workflow.iniciado',
      'paciente.estado_alterado',
      'workflow.concluido',
    ],
  },

  [WORKFLOW_IDS.INTERNACAO_PACIENTE]: {
    id:          WORKFLOW_IDS.INTERNACAO_PACIENTE,
    nome:        'Internação Hospitalar',
    descricao:   'Registra internação, libera cuidadoras temporariamente.',
    categoria:   'operacional',
    versao:      '1.0.0',
    motores:     ['OSE', 'EscalaEngine', 'CoverageEngine', 'FinancialEngine'],
    temRollback: true,
    temSimulacao: true,
    eventoInicial: 'paciente.internacao_registrada',
    eventosPublicados: [
      'workflow.iniciado',
      'paciente.estado_alterado',
      'workflow.concluido',
    ],
  },

  [WORKFLOW_IDS.REATIVACAO_PACIENTE]: {
    id:          WORKFLOW_IDS.REATIVACAO_PACIENTE,
    nome:        'Reativação do Paciente',
    descricao:   'Reativa paciente suspenso ou internado, restaurando o fluxo operacional.',
    categoria:   'operacional',
    versao:      '1.0.0',
    motores:     ['OSE', 'EscalaEngine', 'CoverageEngine'],
    temRollback: false,
    temSimulacao: true,
    eventoInicial: 'paciente.reativacao_solicitada',
    eventosPublicados: [
      'workflow.iniciado',
      'paciente.estado_alterado',
      'escala.gerada',
      'workflow.concluido',
    ],
  },

  [WORKFLOW_IDS.REGISTRO_PAGAMENTO]: {
    id:          WORKFLOW_IDS.REGISTRO_PAGAMENTO,
    nome:        'Registro de Pagamento',
    descricao:   'Registra pagamento a cuidadora, recalcula saldo e publica evento.',
    categoria:   'financeiro',
    versao:      '1.0.0',
    motores:     ['FinancialEngine'],
    temRollback: true,
    temSimulacao: true,
    eventoInicial: 'pagamento.solicitado',
    eventosPublicados: ['workflow.iniciado', 'pagamento.criado', 'workflow.concluido'],
  },

  [WORKFLOW_IDS.REAJUSTE_CONTRATUAL]: {
    id:          WORKFLOW_IDS.REAJUSTE_CONTRATUAL,
    nome:        'Reajuste Contratual',
    descricao:   'Registra reajuste de valor e atualiza paciente e contrato.',
    categoria:   'financeiro',
    versao:      '1.0.0',
    motores:     ['BRE', 'FinancialEngine'],
    temRollback: true,
    temSimulacao: true,
    eventoInicial: 'reajuste.solicitado',
    eventosPublicados: [
      'workflow.iniciado',
      'reajuste.aplicado',
      'workflow.concluido',
    ],
  },

  [WORKFLOW_IDS.NOVA_VERSAO_PLANO]: {
    id:          WORKFLOW_IDS.NOVA_VERSAO_PLANO,
    nome:        'Nova Versão de Plano Assistencial',
    descricao:   'Cria nova versão do PA preservando histórico, substitui versão anterior.',
    categoria:   'operacional',
    versao:      '1.0.0',
    motores:     ['OSE'],
    temRollback: true,
    temSimulacao: true,
    eventoInicial: 'plano_assistencial.nova_versao_solicitada',
    eventosPublicados: [
      'workflow.iniciado',
      'plano_assistencial.atualizado',
      'workflow.concluido',
    ],
  },

  [WORKFLOW_IDS.CANCELAMENTO_CONTRATO]: {
    id:          WORKFLOW_IDS.CANCELAMENTO_CONTRATO,
    nome:        'Cancelamento de Contrato',
    descricao:   'Encerra contrato com cálculo de multas, cancelamento de escala e arquivamento de documentos.',
    categoria:   'contratual',
    versao:      '1.0.0',
    motores:     ['BRE', 'OSE', 'FinancialEngine', 'EscalaEngine', 'DocumentEngine'],
    temRollback: true,
    temSimulacao: true,
    eventoInicial: 'contrato.cancelamento_solicitado',
    eventosPublicados: [
      'workflow.iniciado',
      'contrato.cancelado',
      'escala.cancelada',
      'workflow.concluido',
    ],
  },

  [WORKFLOW_IDS.RENOVACAO_CONTRATUAL]: {
    id:          WORKFLOW_IDS.RENOVACAO_CONTRATUAL,
    nome:        'Renovação Contratual',
    descricao:   'Renova contrato com novo período, reajuste e nova versão de PA.',
    categoria:   'contratual',
    versao:      '1.0.0',
    motores:     ['BRE', 'OSE', 'FinancialEngine', 'DocumentEngine'],
    temRollback: true,
    temSimulacao: true,
    eventoInicial: 'contrato.renovacao_solicitada',
    eventosPublicados: [
      'workflow.iniciado',
      'contrato.renovado',
      'plano_assistencial.atualizado',
      'reajuste.aplicado',
      'workflow.concluido',
    ],
  },

  // ── CRM / Jornada Comercial (EPIC-CRM-002) ─────────────────────────────────

  [WORKFLOW_IDS.CONVERSAO_LEAD_EC]: {
    id:          WORKFLOW_IDS.CONVERSAO_LEAD_EC,
    nome:        'Conversão de Lead em Estudo Comercial',
    descricao:   'Valida Lead, cria Estudo Comercial e marca Lead como convertido. Termina aqui — a criação de Simulação/Proposta é uma ação manual separada (ver GERAR_PROPOSTA_RASCUNHO, TASK-HML-006).',
    categoria:   'crm',
    versao:      '1.1.0',
    motores:     ['LeadEngine', 'EstudoComercialEngine'],
    temRollback: true,
    temSimulacao: false,
    eventoInicial: 'lead.conversao_solicitada',
    eventosPublicados: [
      'workflow.iniciado',
      'estudo_comercial.criado',
      'lead.convertido',
      'lead.status_alterado',
      'workflow.concluido',
    ],
  },

  [WORKFLOW_IDS.GERAR_PROPOSTA_RASCUNHO]: {
    id:          WORKFLOW_IDS.GERAR_PROPOSTA_RASCUNHO,
    nome:        'Gerar Proposta Rascunho a partir do Estudo Comercial',
    // Descrição corrigida — Programa de Implementação ADR-CRM-004 (2026-08-16):
    // este workflow não avança mais o Lead no Kanban (step removido; ver
    // workflowDefinitions.js/workflowExecutor.js). A Proposta Rascunho
    // criada é visível na própria PropostasPage.
    descricao:   'Ação manual do operador: cria Simulação com o valor informado, calcula Pricing e gera a Proposta Rascunho.',
    categoria:   'crm',
    versao:      '1.0.0',
    motores:     ['SimulacaoEngine', 'PricingEngine'],
    temRollback: true,
    temSimulacao: false,
    eventoInicial: 'estudo_comercial.gerar_proposta_solicitado',
    eventosPublicados: [
      'workflow.iniciado',
      'simulacao.criada',
      'pricing.calculado',
      'proposta.criada',
      'lead.status_alterado',
      'workflow.concluido',
    ],
  },

  // ⚠️ DEPRECATED (ADR-009, 2026-07-13 — Consolidação do Módulo Comercial):
  // preservado no registro apenas para documentação/telas administrativas;
  // FORA do fluxo ativo (sem entrada em WORKFLOW_DEFINITIONS → executar()
  // devolve WFE001). Não construir nada novo sobre este workflow. Remoção
  // física planejada para o pós-Go-Live.
  [WORKFLOW_IDS.APROVACAO_SIMULACAO]: {
    id:          WORKFLOW_IDS.APROVACAO_SIMULACAO,
    nome:        'Aprovação de Simulação e Geração de Proposta',
    descricao:   '[DEPRECATED — ADR-009] Aprova cenário, cria Proposta com Snapshot Comercial, atualiza EC e avança Lead no pipeline. Substituído pelo caminho oficial GERAR_PROPOSTA_RASCUNHO.',
    categoria:   'crm',
    versao:      '1.0.0',
    deprecated:  true,
    motores:     ['SimulacaoEngine', 'EstudoComercialEngine'],
    temRollback: true,
    temSimulacao: false,
    eventoInicial: 'simulacao.aprovacao_solicitada',
    eventosPublicados: [
      'workflow.iniciado',
      'simulacao.aprovada',
      'proposta.gerada',
      'estudo_comercial.publicado',
      'lead.status_alterado',
      'workflow.concluido',
    ],
  },

  [WORKFLOW_IDS.ATIVACAO_CONTRATO]: {
    id:          WORKFLOW_IDS.ATIVACAO_CONTRATO,
    nome:        'Ativação do Contrato (Vigente → Cliente + Paciente + Plano)',
    descricao:   'Contrato muda para Vigente: cria Cliente, Paciente e Plano Assistencial automaticamente. ADR-D031.',
    categoria:   'comercial',
    versao:      '1.0.0',
    motores:     ['ClienteEngine', 'ComercialEngine'],
    temRollback: true,
    temSimulacao: false,
    eventoInicial: 'contrato.ativado',
    eventosPublicados: [
      'workflow.iniciado',
      'contrato.ativado',
      'cliente.criado',
      'paciente.criado',
      'plano_assistencial.criado',
      'workflow.concluido',
    ],
  },
});

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Retorna a entrada do registry para um workflowId.
 * @returns {object|null}
 */
export function getWorkflowInfo(workflowId) {
  return WORKFLOW_REGISTRY[workflowId] || null;
}

/**
 * Lista todos os workflows de uma categoria.
 */
export function getWorkflowsPorCategoria(categoria) {
  return Object.values(WORKFLOW_REGISTRY).filter(w => w.categoria === categoria);
}

/**
 * Verifica se um workflow existe no registry.
 */
export function workflowExiste(workflowId) {
  return workflowId in WORKFLOW_REGISTRY;
}
