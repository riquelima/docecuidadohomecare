/**
 * coverageEngine/registry.js
 *
 * Registro declarativo de todas as regras de cobertura e eventos do CoverageEngine.
 * ZERO imports — leaf node.
 *
 * Sprint F2 — Coverage Engine
 */

/**
 * Catálogo de regras de cobertura centralizadas.
 * Referência: docs/architecture/COVERAGE_AUDIT.md (PLATFORM-CONSOLIDATION-001:
 * corrigido o caminho — pasta é `architecture`, não `arquitetura`; o
 * documento em si ainda não existe nesta cópia do repositório, ver
 * relatório final desta wave).
 */
export const COVERAGE_REGISTRY = Object.freeze({

  // ── Classificação ──────────────────────────────────────────────────────────
  CLASSIFICAR_ATENDIMENTO: {
    id:              'COV-001',
    descricao:       'Classificar status de cobertura de um atendimento (completa/parcial/sem_cobertura)',
    funcao:          'classificarAtendimento',
    arquivo:         'coverageEngine/validator.js',
    antes:           'escalaShared.classificarAtendimento (L274)',
    integrado:       true,
    sprint:          'F2',
  },

  CALCULAR_COBERTURA: {
    id:              'COV-002',
    descricao:       'Calcular cobertura por paciente num período',
    funcao:          'calcularCobertura',
    arquivo:         'coverageEngine/validator.js',
    antes:           'escalaShared.calcularCobertura (L328)',
    integrado:       true,
    sprint:          'F2',
  },

  // ── Conflitos ──────────────────────────────────────────────────────────────
  VERIFICAR_CONFLITO: {
    id:              'COV-003',
    descricao:       'Verificar conflito de cuidadora durante geração de escala',
    funcao:          'verificarConflitoMapa / construirMapaAlocadas',
    arquivo:         'coverageEngine/availability.js',
    antes:           'useGerarEscala.js (L98-233) — inline',
    integrado:       false, // integração na ETAPA 8
    sprint:          'F2',
  },

  // ── Disponibilidade ────────────────────────────────────────────────────────
  CALCULAR_INDISPONIVEIS: {
    id:              'COV-004',
    descricao:       'Calcular cuidadoras indisponíveis por sobreposição de escalas padrão',
    funcao:          'calcularIndisponivelsPorEscalas',
    arquivo:         'coverageEngine/availability.js',
    antes:           'EscalaPadraoModal.jsx (L183-213) — inline',
    integrado:       false,
    sprint:          'F2',
  },

  VERIFICAR_DISPONIBILIDADE: {
    id:              'COV-012+011',
    descricao:       'Verificar disponibilidade cadastral e dinâmica da cuidadora',
    funcao:          'verificarDisponibilidade',
    arquivo:         'coverageEngine/availability.js',
    antes:           'CuidadoraFormModal.jsx (cadastro estático) + stubs EscalaValidator',
    integrado:       true,
    sprint:          'F2',
  },

  // ── Compatibilidade ────────────────────────────────────────────────────────
  AVALIAR_COMPATIBILIDADE: {
    id:              'COV-006',
    descricao:       'Avaliar compatibilidade profissional × paciente com score',
    funcao:          'avaliarCompatibilidade',
    arquivo:         'coverageEngine/matcher.js',
    antes:           'escalaShared.acharVinculo (L49) — apenas vínculo, sem score',
    integrado:       true,
    sprint:          'F2',
  },

  // ── Ranking ────────────────────────────────────────────────────────────────
  RANKEAR_CANDIDATAS: {
    id:              'COV-RANKING',
    descricao:       'Rankear candidatas por disponibilidade, compatibilidade, carga, custo',
    funcao:          'rankearCandidatas / selecionarMelhor',
    arquivo:         'coverageEngine/ranking.js',
    antes:           'Não existia — novo',
    integrado:       true,
    sprint:          'F2',
  },

  // ── Simulação ──────────────────────────────────────────────────────────────
  SIMULAR_AUSENCIA: {
    id:              'COV-008',
    descricao:       'Simular impacto de ausência de profissional sem gravar no banco',
    funcao:          'simularAusencia',
    arquivo:         'coverageEngine/simulator.js',
    antes:           'escalaEngine/simulator.simularMudancaTipoAtendimento (parcial)',
    integrado:       true,
    sprint:          'F2',
  },

  ESTIMAR_EQUIPE: {
    id:              'COV-007',
    descricao:       'Estimar tamanho de equipe necessária para uma grade',
    funcao:          'estimarEquipePorGrade',
    arquivo:         'coverageEngine/simulator.js',
    antes:           'escalaEngine/utils.sugerirEquipePorGrade',
    integrado:       true,
    sprint:          'F2',
  },

  // ── Métricas ───────────────────────────────────────────────────────────────
  CALCULAR_METRICAS: {
    id:              'COV-009',
    descricao:       'KPIs agregados de cobertura (coberturaPct, semCobertura, slots)',
    funcao:          'calcularMetricas',
    arquivo:         'coverageEngine/validator.js',
    antes:           'EscalaPage.jsx (L508-530) — inline',
    integrado:       false,
    sprint:          'F2',
  },
});

/**
 * Eventos de domínio publicados e consumidos pelo CoverageEngine.
 */
export const COVERAGE_EVENTS_REGISTRY = Object.freeze({

  // ── Publicados ─────────────────────────────────────────────────────────────
  CoberturaSolicitada: {
    tipo:        'publicado',
    descricao:   'Solicitação de cobertura iniciada',
    publicadores: ['CoverageEngine'],
    consumidores: [], // Sprint F3: ISA (WhatsApp), Dashboard
    integrado:   true,
    sprint:      'F2',
  },
  CoberturaEncontrada: {
    tipo:        'publicado',
    descricao:   'Candidata disponível encontrada pelo motor',
    publicadores: ['CoverageEngine'],
    consumidores: [],
    integrado:   true,
    sprint:      'F2',
  },
  CoberturaNaoEncontrada: {
    tipo:        'publicado',
    descricao:   'Nenhuma candidata disponível para o slot',
    publicadores: ['CoverageEngine'],
    consumidores: [], // Sprint F3: Alertas, ISA
    integrado:   true,
    sprint:      'F2',
  },
  ProfissionalSelecionado: {
    tipo:        'publicado',
    descricao:   'Profissional rankeada como melhor opção para o plantão',
    publicadores: ['CoverageEngine'],
    consumidores: [],
    integrado:   true,
    sprint:      'F2',
  },
  CoberturaConfirmada: {
    tipo:        'publicado',
    descricao:   'Cobertura confirmada e atendimento atualizado',
    publicadores: ['CoverageEngine'],
    consumidores: [],
    integrado:   true,
    sprint:      'F2',
  },

  // ── Consumidos ─────────────────────────────────────────────────────────────
  EscalaGerada: {
    tipo:        'consumido',
    descricao:   'Invalida cache de conflitos após nova escala gerada',
    publicadores: ['EscalaEngine'],
    consumidores: ['CoverageEngine.registrarConsumidores'],
    integrado:   false, // integrado na ETAPA 8
    sprint:      'F2',
  },
  PacienteEstadoAlterado: {
    tipo:        'consumido',
    descricao:   'Recalcula disponibilidade quando estado do paciente muda',
    // C25/C26: o publicador não é mais o OSE — ver `domainEvents/registry.js`.
    publicadores: ['WorkflowExecutor (ALTA_PACIENTE, OBITO_PACIENTE, SUSPENSAO_PACIENTE, CANCELAMENTO_CONTRATO)'],
    consumidores: ['CoverageEngine.registrarConsumidores'],
    integrado:   false,
    sprint:      'F2',
  },
});
