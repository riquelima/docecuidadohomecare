/**
 * domainEvents/registry.js
 *
 * Registro declarativo de todos os eventos de domínio do SalutisCareOS.
 * ZERO imports — leaf node da árvore de dependências.
 *
 * O Registry é a fonte de verdade sobre:
 *   - Quem publica cada evento (publicadores)
 *   - Quem consome cada evento (consumidores)
 *   - Status de integração (integrado: true/false)
 *   - Sprint em que foi implementado
 *
 * Como usar:
 *   import { EVENT_REGISTRY, listarEventosIntegrados } from '@/lib/domainEvents';
 *
 * Sprint M4 — Domain Event Architecture
 */

export const EVENT_REGISTRY = Object.freeze({

  // ── Paciente ──────────────────────────────────────────────────────────────

  PacienteCriado: {
    descricao:    'Novo paciente cadastrado no sistema.',
    publicadores: ['PacienteFormModal'],
    consumidores: [], // Sprint M5: Dashboard, Alertas, ISA
    status:       'definido',
    integrado:    false,
    sprint:       'M5',
  },

  PacienteAtualizado: {
    descricao:    'Dados do paciente foram atualizados.',
    publicadores: ['PacienteFormModal'],
    consumidores: [], // Sprint M5: Dashboard, Cache
    status:       'definido',
    integrado:    false,
    sprint:       'M5',
  },

  PacienteEstadoAlterado: {
    // C25/C26: `descricao` e `publicadores` estavam falsos. O OSE deixou de
    // publicar este evento quando `alterarEstadoPaciente` foi aposentada; e o
    // estado que muda é `pacientes.status`, não `estado_operacional`.
    descricao:    'Status do paciente foi alterado (ex.: ativo → alta).',
    publicadores: ['WorkflowExecutor (ALTA_PACIENTE, OBITO_PACIENTE, SUSPENSAO_PACIENTE, CANCELAMENTO_CONTRATO)'],
    consumidores: [], // Sprint M5: Dashboard, Alertas, ISA, WhatsApp
    status:       'integrado',
    integrado:    true,
    sprint:       'M4',
  },

  // ── Contrato ──────────────────────────────────────────────────────────────

  ContratoCriado: {
    descricao:    'Novo contrato criado para um paciente.',
    publicadores: ['ContratoFormModal'],
    consumidores: [], // Sprint M5: Financeiro, Dashboard
    status:       'definido',
    integrado:    false,
    sprint:       'M5',
  },

  ContratoAtualizado: {
    descricao:    'Contrato atualizado.',
    publicadores: ['ContratoFormModal'],
    consumidores: [],
    status:       'definido',
    integrado:    false,
    sprint:       'M5',
  },

  ContratoEncerrado: {
    descricao:    'Contrato encerrado — atendimento finalizado.',
    publicadores: ['OperationalStateEngine'],
    consumidores: [], // Sprint M5: Financeiro (bloquear novas cobranças), Dashboard
    status:       'definido',
    integrado:    false,
    sprint:       'M5',
  },

  // ── Escala ────────────────────────────────────────────────────────────────

  EscalaGerada: {
    descricao:    'Atendimentos gerados para um paciente em um período.',
    publicadores: ['EscalaEngine (useGerarEscala)'],
    consumidores: [], // Sprint M5: Financeiro (criar/atualizar cobranças), Dashboard, Alertas
    status:       'integrado',
    integrado:    true,
    sprint:       'M4',
  },

  EscalaCancelada: {
    descricao:    'Atendimentos cancelados em bloco (Alta/Óbito/Cancelamento de Contrato) ou avulso (1 atendimento).',
    publicadores: ['WorkflowExecutor (ALTA_PACIENTE, OBITO_PACIENTE, CANCELAMENTO_CONTRATO, cancelamento avulso)'],
    consumidores: [], // Futuro: Financeiro (estornar cobranças), Dashboard
    status:       'integrado',
    integrado:    true,
    sprint:       'ADR-LIFECYCLE-001',
  },

  EscalaAlterada: {
    descricao:    'Escala Padrão do paciente foi modificada.',
    publicadores: ['EscalaEngine (EscalaPadraoModal)'],
    consumidores: [], // Sprint M5: Dashboard, Alertas
    status:       'definido',
    integrado:    false,
    sprint:       'M5',
  },

  // ── Documento ─────────────────────────────────────────────────────────────

  DocumentoGerado: {
    descricao:    'Documento gerado a partir de um template.',
    publicadores: ['DocumentEngine'],
    consumidores: [], // Sprint M5: Dashboard, Alertas (pendência de assinatura)
    status:       'integrado',
    integrado:    true,
    sprint:       'M4',
  },

  DocumentoAprovado: {
    descricao:    'Documento aprovado no workflow documental.',
    publicadores: ['DocumentEngine (workflow)'],
    consumidores: [], // Sprint M5: ISA, Alertas, Dashboard
    status:       'definido',
    integrado:    false,
    sprint:       'M5',
  },

  DocumentoCancelado: {
    descricao:    'Documento cancelado antes da assinatura.',
    publicadores: ['DocumentEngine (workflow)'],
    consumidores: [],
    status:       'definido',
    integrado:    false,
    sprint:       'M5',
  },

  // ── Atendimento ───────────────────────────────────────────────────────────

  AtendimentoCriado: {
    descricao:    'Atendimento individual criado (1 por registro, além do EscalaGerada agregado).',
    publicadores: ['WorkflowExecutor (gerarAtendimentos / GERACAO_ESCALA_*)'],
    consumidores: [], // Futuro: Financeiro (calcular custo), Smart Header
    status:       'integrado',
    integrado:    true,
    sprint:       'ADR-LIFECYCLE-001',
  },

  AtendimentoFinalizado: {
    descricao:    'Atendimento marcado como finalizado (encerramento manual — OperationalStateEngine.alterarEstadoAtendimento).',
    publicadores: ['OperationalStateEngine'],
    consumidores: [], // Futuro: Financeiro (gerar cobrança), Dashboard
    status:       'integrado',
    integrado:    true,
    sprint:       'ADR-LIFECYCLE-001',
  },

  // ── Financeiro ────────────────────────────────────────────────────────────

  PagamentoCriado: {
    descricao:    'Registro de pagamento para cuidadora criado.',
    publicadores: ['MotorFinanceiro'],
    consumidores: [], // Sprint M5: Dashboard, Alertas
    status:       'definido',
    integrado:    false,
    sprint:       'M5',
  },

  PagamentoEfetuado: {
    descricao:    'Pagamento para cuidadora confirmado como efetuado.',
    publicadores: ['MotorFinanceiro'],
    consumidores: [], // Sprint M5: Dashboard, Cuidadora (WhatsApp ISA)
    status:       'definido',
    integrado:    false,
    sprint:       'M5',
  },

  RecebimentoCriado: {
    descricao:    'Registro de recebimento de cliente criado.',
    publicadores: ['MotorFinanceiro'],
    consumidores: [], // Sprint M5: Dashboard
    status:       'definido',
    integrado:    false,
    sprint:       'M5',
  },

  RecebimentoEfetuado: {
    descricao:    'Recebimento de cliente confirmado como efetuado.',
    publicadores: ['FinancialEngine'],
    consumidores: ['FinancialEngine.registrarConsumidores'],
    status:       'integrado',
    integrado:    true,
    sprint:       'F1',
  },

  // ── Financeiro — Motor (F1: FinancialEngine) ────────────────────────────────

  ReceitaPrevistaAtualizada: {
    descricao:    'Receita prevista de uma competência foi recalculada pelo FinancialEngine.',
    publicadores: ['FinancialEngine', 'usePagamentos'],
    consumidores: [], // Sprint F2: Dashboard live, Alertas financeiros
    status:       'integrado',
    integrado:    true,
    sprint:       'F1',
  },

  FluxoCaixaAtualizado: {
    descricao:    'Fluxo de caixa de uma competência foi atualizado (recebimento ou pagamento efetuado).',
    publicadores: ['FinancialEngine', 'useRecebimentos', 'usePagamentos'],
    consumidores: [], // Sprint F2: Dashboard live
    status:       'integrado',
    integrado:    true,
    sprint:       'F1',
  },

  MargemAtualizada: {
    descricao:    'Margem do período foi recalculada pelo FinancialEngine.',
    publicadores: ['FinancialEngine'],
    consumidores: [], // Sprint F2: Dashboard live, Alertas de margem crítica
    status:       'integrado',
    integrado:    true,
    sprint:       'F1',
  },

  // TASK-AUD-006: 'ConsolidacaoMensalAtualizada' eliminado junto com o fluxo
  // legado de consolidação mensal (usePagamentos.consolidarCompetencia,
  // useRecebimentos.consolidarMes) — sem publicador remanescente.

  // EPIC-FIN-002 (Fase 4): nome reservado para a futura entidade real
  // Competência (EPIC-FIN-001). Ainda não publicado nem consumido por
  // nenhum motor.
  CompetenciaAtualizada: {
    descricao:    'RESERVADO para a futura entidade Competência (EPIC-FIN-001). Não integrado.',
    publicadores: [],
    consumidores: [],
    status:       'planejado',
    integrado:    false,
    sprint:       'EPIC-FIN-002 (preparação) / futuro',
  },

  // ── Competência — entidade real (EPIC-FIN-003 Fase 1) ────────────────────────
  // Fase 1: apenas ciclo de vida (identidade + estados). Sem apuração,
  // cálculo ou snapshot — ver competenciaEngine/competenciaService.

  CompetenciaCriada: {
    descricao:    'Competência criada (estado inicial: aberta).',
    publicadores: ['CompetenciaService'],
    consumidores: [], // Fase 2+: WorkflowEngine poderá reagir no futuro
    status:       'integrado',
    integrado:    true,
    sprint:       'EPIC-FIN-003',
  },

  CompetenciaAberta: {
    descricao:    'Competência movida para em_apuracao (ação abrir()).',
    publicadores: ['CompetenciaService'],
    consumidores: [],
    status:       'integrado',
    integrado:    true,
    sprint:       'EPIC-FIN-003',
  },

  CompetenciaFechada: {
    descricao:    'Competência fechada.',
    publicadores: ['CompetenciaService'],
    consumidores: [],
    status:       'integrado',
    integrado:    true,
    sprint:       'EPIC-FIN-003',
  },

  CompetenciaReaberta: {
    descricao:    'Competência reaberta excepcionalmente (sempre com motivo).',
    publicadores: ['CompetenciaService'],
    consumidores: [],
    status:       'integrado',
    integrado:    true,
    sprint:       'EPIC-FIN-003',
  },

  CompetenciaCancelada: {
    descricao:    'Competência cancelada (sempre com motivo).',
    publicadores: ['CompetenciaService'],
    consumidores: [],
    status:       'integrado',
    integrado:    true,
    sprint:       'EPIC-FIN-003',
  },

  CompetenciaExcluida: {
    descricao:    'Competência excluída fisicamente (só quando sem nenhum vínculo financeiro).',
    publicadores: ['CompetenciaService'],
    consumidores: [],
    status:       'integrado',
    integrado:    true,
    sprint:       'TASK-COMP-EXCLUSAO-2026-07',
  },

  // ── Estudo Comercial (EPIC-CORE-001 — núcleo comercial único) ────────────────
  // Ver docs/crm/anexos/ESTUDO_COMERCIAL.md. Publicadores reais desta
  // primeira versão (estudoComercialService/estudoComercialEngine/
  // workflowExecutor) — nenhum evento aqui é "reservado" sem publicador,
  // ao contrário da divergência já documentada para eventos legados (ver
  // ROADMAP_CRM.md EPIC-ARCH-003).

  EstudoComercialCriado: {
    descricao:    'Estudo Comercial criado (versão 1) — abre uma nova jornada comercial.',
    publicadores: ['EstudoComercialService'],
    consumidores: [], // Futuro: Dashboard Comercial, WhatsApp, ISA
    status:       'integrado',
    integrado:    true,
    sprint:       'EPIC-CORE-001',
  },

  EstudoAtualizado: {
    descricao:    'Estudo Comercial atualizado (nova versão ou edição da versão vigente).',
    publicadores: ['EstudoComercialService'],
    consumidores: [],
    status:       'integrado',
    integrado:    true,
    sprint:       'EPIC-CORE-001',
  },

  SimulacaoCriada: {
    descricao:    'Simulação/cenário adicionado a um Estudo Comercial.',
    publicadores: ['EstudoComercialService'],
    consumidores: [],
    status:       'integrado',
    integrado:    true,
    sprint:       'EPIC-CORE-001',
  },

  PlanoEstudoAlterado: {
    descricao:    'Plano Assistencial (estudo/hipótese) do Estudo Comercial foi alterado.',
    publicadores: ['EstudoComercialService'],
    consumidores: [],
    status:       'integrado',
    integrado:    true,
    sprint:       'EPIC-CORE-001',
  },

  PricingCalculado: {
    descricao:    'Pricing Engine calculado e persistido no Estudo Comercial (único ponto oficial de cálculo).',
    publicadores: ['EstudoComercialEngine (via EstudoComercialService)'],
    consumidores: [], // Futuro: Dashboard Comercial
    status:       'integrado',
    integrado:    true,
    sprint:       'EPIC-CORE-001',
  },

  PropostaPublicada: {
    descricao:    'Proposta publicada a partir de uma versão do Estudo Comercial — referencia, nunca recalcula.',
    publicadores: ['EstudoComercialService'],
    consumidores: [],
    status:       'integrado',
    integrado:    true,
    sprint:       'EPIC-CORE-001',
  },

  WorkflowConversaoIniciado: {
    descricao:    'Workflow CONVERSAO_PROPOSTA iniciado — porta única de criação de Paciente/Contrato/Plano.',
    publicadores: ['WorkflowExecutor'],
    consumidores: [],
    status:       'integrado',
    integrado:    true,
    sprint:       'EPIC-CORE-001',
  },

  // ── Leads / CRM (EPIC-CRM-001 — porta de entrada oficial da Jornada) ────────

  LeadCriado: {
    descricao:    'Novo Lead criado — abre uma nova jornada comercial.',
    publicadores: ['LeadService'],
    consumidores: [], // Futuro: Dashboard (leads por origem/responsável), WhatsApp, ISA
    status:       'integrado',
    integrado:    true,
    sprint:       'EPIC-CRM-001',
  },

  LeadAtualizado: {
    descricao:    'Dados gerais do Lead atualizados (não status/responsável).',
    publicadores: ['LeadService'],
    consumidores: [],
    status:       'integrado',
    integrado:    true,
    sprint:       'EPIC-CRM-001',
  },

  LeadQualificado: {
    descricao:    'Lead qualificado — próximo passo é a conversão explícita em Estudo Comercial.',
    publicadores: ['LeadService'],
    consumidores: [], // Documentado (não implementado): "criar tarefa comercial" — ver AUTOMATION_BLUEPRINT.md
    status:       'integrado',
    integrado:    true,
    sprint:       'EPIC-CRM-001',
  },

  LeadConvertido: {
    descricao:    'Lead convertido em Estudo Comercial (nunca em Paciente/Contrato/Proposta).',
    publicadores: ['LeadService'],
    consumidores: [],
    status:       'integrado',
    integrado:    true,
    sprint:       'EPIC-CRM-001',
  },

  ResponsavelAlterado: {
    descricao:    'Responsável pelo Lead alterado — histórico sempre preservado na timeline.',
    publicadores: ['LeadService'],
    consumidores: [],
    status:       'integrado',
    integrado:    true,
    sprint:       'EPIC-CRM-001',
  },

  FollowupCriado: {
    descricao:    'Novo follow-up registrado para um Lead.',
    publicadores: ['LeadService'],
    consumidores: [],
    status:       'integrado',
    integrado:    true,
    sprint:       'EPIC-CRM-001',
  },

  StatusLeadAlterado: {
    descricao:    'Status do Lead alterado no Pipeline Oficial.',
    publicadores: ['LeadService'],
    consumidores: [], // Futuro: "LeadPerdido → Encerrar Follow-ups" — ver AUTOMATION_BLUEPRINT.md
    status:       'integrado',
    integrado:    true,
    sprint:       'EPIC-CRM-001',
  },
});

// ── Helpers de consulta ───────────────────────────────────────────────────────

/**
 * Lista todos os eventos já integrados (publicação implementada).
 * @returns {{ tipo: string, ...info }[]}
 */
export function listarEventosIntegrados() {
  return Object.entries(EVENT_REGISTRY)
    .filter(([, v]) => v.integrado)
    .map(([tipo, v]) => ({ tipo, ...v }));
}

/**
 * Lista todos os eventos definidos mas ainda não integrados.
 * @returns {{ tipo: string, ...info }[]}
 */
export function listarEventosPendentes() {
  return Object.entries(EVENT_REGISTRY)
    .filter(([, v]) => !v.integrado)
    .map(([tipo, v]) => ({ tipo, ...v }));
}

/**
 * Retorna os publicadores de um evento.
 * @param {string} tipo — nome do evento
 * @returns {string[]}
 */
export function listarPublicadores(tipo) {
  return EVENT_REGISTRY[tipo]?.publicadores ?? [];
}

/**
 * Retorna os consumidores de um evento.
 * @param {string} tipo — nome do evento
 * @returns {string[]}
 */
export function listarConsumidores(tipo) {
  return EVENT_REGISTRY[tipo]?.consumidores ?? [];
}

/**
 * Retorna o resumo completo do registry (para UI de diagnóstico / admin).
 * @returns {{ integrados: number, pendentes: number, total: number }}
 */
export function resumoRegistry() {
  const total      = Object.keys(EVENT_REGISTRY).length;
  const integrados = Object.values(EVENT_REGISTRY).filter(v => v.integrado).length;
  return { total, integrados, pendentes: total - integrados };
}
