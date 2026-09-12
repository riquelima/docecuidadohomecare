/**
 * domainEvents/eventTypes.js
 *
 * Catálogo centralizado de todos os tipos de eventos de domínio do SalutisCareOS.
 * ZERO imports — leaf node da árvore de dependências.
 *
 * Convenção de nomenclatura:
 *   Entidade + Ação no passado: PacienteCriado, EscalaGerada, DocumentoAprovado
 *   Nunca use "Event" no nome — é redundante em um sistema de eventos.
 *
 * Para adicionar um novo evento:
 *   1. Adicionar a constante aqui.
 *   2. Criar a factory em eventFactory.js.
 *   3. Registrar em registry.js (publicador + consumidores).
 *   4. Implementar a publicação no motor responsável.
 *
 * Sprint M4 — Domain Event Architecture
 */

export const TIPOS_EVENTO = Object.freeze({
  // ── Paciente ────────────────────────────────────────────────────────────────
  PACIENTE_CRIADO:           'PacienteCriado',
  PACIENTE_ATUALIZADO:       'PacienteAtualizado',
  PACIENTE_ESTADO_ALTERADO:  'PacienteEstadoAlterado',

  // ── Contrato ────────────────────────────────────────────────────────────────
  CONTRATO_CRIADO:           'ContratoCriado',
  CONTRATO_ATUALIZADO:       'ContratoAtualizado',
  CONTRATO_ENCERRADO:        'ContratoEncerrado',

  // ── Escala ──────────────────────────────────────────────────────────────────
  ESCALA_GERADA:             'EscalaGerada',
  ESCALA_CANCELADA:          'EscalaCancelada',
  ESCALA_ALTERADA:           'EscalaAlterada',

  // ── Documento ───────────────────────────────────────────────────────────────
  DOCUMENTO_GERADO:          'DocumentoGerado',
  DOCUMENTO_APROVADO:        'DocumentoAprovado',
  DOCUMENTO_CANCELADO:       'DocumentoCancelado',

  // ── Atendimento ─────────────────────────────────────────────────────────────
  ATENDIMENTO_CRIADO:        'AtendimentoCriado',
  ATENDIMENTO_FINALIZADO:    'AtendimentoFinalizado',

  // ── Financeiro — Transações ──────────────────────────────────────────────────
  PAGAMENTO_CRIADO:            'PagamentoCriado',
  PAGAMENTO_EFETUADO:          'PagamentoEfetuado',
  RECEBIMENTO_CRIADO:          'RecebimentoCriado',
  RECEBIMENTO_EFETUADO:        'RecebimentoEfetuado',

  // ── Financeiro — Motor (F1: FinancialEngine) ─────────────────────────────────
  RECEITA_PREVISTA_ATUALIZADA: 'ReceitaPrevistaAtualizada',
  FLUXO_CAIXA_ATUALIZADO:      'FluxoCaixaAtualizado',
  MARGEM_ATUALIZADA:           'MargemAtualizada',
  // TASK-AUD-006: CONSOLIDACAO_MENSAL_ATUALIZADA/'ConsolidacaoMensalAtualizada'
  // eliminado — publicava o fechamento mensal legado (usePagamentos.consolidarCompetencia/
  // useRecebimentos.consolidarMes), ambos removidos. Geração financeira agora
  // só ocorre via CompetenciaGeracaoFinanceiraService (ver CompetenciaFechada
  // abaixo).

  // ── Financeiro — Competências (reservado — NÃO integrado) ────────────────────
  // Nome reservado, sem publicador nem consumidor (status: 'planejado',
  // integrado:false em registry.js). Não confundir com CompetenciaCriada/
  // CompetenciaFechada/etc. abaixo, que já são a entidade real integrada.
  COMPETENCIA_ATUALIZADA:      'CompetenciaAtualizada',

  // ── Financeiro — Competência (entidade real, EPIC-FIN-003 Fase 1) ────────────
  // Ciclo de vida da entidade Competência (ver competenciaEngine/competenciaService).
  // Fase 1: apenas identidade e máquina de estados — sem cálculo/apuração.
  COMPETENCIA_CRIADA:          'CompetenciaCriada',
  COMPETENCIA_ABERTA:          'CompetenciaAberta',
  COMPETENCIA_FECHADA:         'CompetenciaFechada',
  COMPETENCIA_REABERTA:        'CompetenciaReaberta',
  COMPETENCIA_CANCELADA:       'CompetenciaCancelada',
  // 2026-07-20 (regra de exclusão física): exclusão NÃO é uma transição da
  // máquina de estados (competenciaEngine nunca conheceu isso, e continua
  // sem conhecer) — é a remoção física do registro, só permitida quando a
  // Competência não tem nenhum vínculo financeiro. Publicado por
  // competenciaService.excluir(), mesmo padrão de auditoria fire-and-forget
  // das demais transições acima.
  COMPETENCIA_EXCLUIDA:        'CompetenciaExcluida',

  // ── Estudo Comercial (EPIC-CORE-001 — núcleo comercial único) ───────────────
  // Ver docs/crm/anexos/ESTUDO_COMERCIAL.md. Todo o fluxo comercial
  // (Lead → Estudo → Proposta → Conversão) passa a publicar a partir daqui.
  ESTUDO_COMERCIAL_CRIADO:     'EstudoComercialCriado',
  ESTUDO_ATUALIZADO:           'EstudoAtualizado',
  SIMULACAO_CRIADA:            'SimulacaoCriada',
  PLANO_ESTUDO_ALTERADO:       'PlanoEstudoAlterado',
  PRICING_CALCULADO:           'PricingCalculado',
  PROPOSTA_PUBLICADA:          'PropostaPublicada',
  WORKFLOW_CONVERSAO_INICIADO: 'WorkflowConversaoIniciado',

  // ── Leads / CRM (EPIC-CRM-001 — porta de entrada oficial da Jornada) ────────
  LEAD_CRIADO:            'LeadCriado',
  LEAD_ATUALIZADO:        'LeadAtualizado',
  LEAD_QUALIFICADO:       'LeadQualificado',
  LEAD_CONVERTIDO:        'LeadConvertido',
  RESPONSAVEL_ALTERADO:   'ResponsavelAlterado',
  FOLLOWUP_CRIADO:        'FollowupCriado',
  STATUS_LEAD_ALTERADO:   'StatusLeadAlterado',
});

/**
 * Lista todos os tipos de eventos registrados.
 * @returns {string[]}
 */
export function listarTiposEvento() {
  return Object.values(TIPOS_EVENTO);
}

/**
 * Verifica se um tipo de evento é reconhecido.
 * @param {string} tipo
 * @returns {boolean}
 */
export function isTipoConhecido(tipo) {
  return Object.values(TIPOS_EVENTO).includes(tipo);
}
