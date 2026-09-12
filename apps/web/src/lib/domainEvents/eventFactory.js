/**
 * domainEvents/eventFactory.js
 *
 * Fábricas de eventos de domínio com estrutura padronizada.
 * Único import: eventTypes.js (também leaf node).
 *
 * ESTRUTURA PADRÃO de todos os eventos:
 * {
 *   id:        string  — identificador único do evento (uuid ou timestamp+random)
 *   tipo:      string  — um dos TIPOS_EVENTO
 *   timestamp: string  — ISO 8601 (UTC)
 *   origem:    string  — nome do motor/componente que publicou
 *   entidade:  object  — { tipo: 'paciente'|'contrato'|..., id: string }
 *   payload:   object  — dados específicos do evento
 *   versao:    number  — versão do contrato do evento (default: 1)
 *   metadata:  object  — { correlationId, causedBy, ... } para rastreabilidade
 * }
 *
 * IMUTABILIDADE: todos os eventos são Object.freeze() — nunca mutáveis após criação.
 *
 * Sprint M4 — Domain Event Architecture
 */

import { TIPOS_EVENTO } from './eventTypes';

// ── Gerador de ID ─────────────────────────────────────────────────────────────

function _generateId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  // Fallback para ambientes sem crypto.randomUUID (SSR, testes)
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

// ── Fábrica base ──────────────────────────────────────────────────────────────

/**
 * Cria um evento de domínio com estrutura padronizada e imutável.
 *
 * @param {string} tipo    — TIPOS_EVENTO.*
 * @param {string} origem  — nome do motor publicador
 * @param {{ tipo: string, id: string }} entidade
 * @param {object} payload — dados do evento
 * @param {object} [metadata]
 * @returns {Readonly<DomainEvent>}
 */
function _criarEvento(tipo, origem, entidade, payload, metadata = {}) {
  return Object.freeze({
    id:        _generateId(),
    tipo,
    timestamp: new Date().toISOString(),
    origem,
    entidade:  Object.freeze({ tipo: entidade.tipo, id: entidade.id }),
    payload:   Object.freeze({ ...payload }),
    versao:    1,
    metadata:  Object.freeze({
      correlationId: null,
      causedBy:      null,
      ...metadata,
    }),
  });
}

// ── Fábricas públicas — Paciente ──────────────────────────────────────────────

/**
 * Paciente cadastrado no sistema.
 * @param {{ pacienteId: string, nome: string, [operadorId]: string }} dados
 */
export const pacienteCriado = (dados) =>
  _criarEvento(
    TIPOS_EVENTO.PACIENTE_CRIADO,
    'PacienteFormModal',
    { tipo: 'paciente', id: dados.pacienteId },
    dados
  );

/**
 * Dados do paciente atualizados.
 * @param {{ pacienteId: string, camposAlterados: string[], [operadorId]: string }} dados
 */
export const pacienteAtualizado = (dados) =>
  _criarEvento(
    TIPOS_EVENTO.PACIENTE_ATUALIZADO,
    'PacienteFormModal',
    { tipo: 'paciente', id: dados.pacienteId },
    dados
  );

/**
 * Estado operacional do paciente alterado.
 * @param {{ pacienteId: string, estadoAnterior: string, estadoNovo: string, motivo?: string, operadorId?: string }} dados
 */
export const pacienteEstadoAlterado = (dados) =>
  _criarEvento(
    TIPOS_EVENTO.PACIENTE_ESTADO_ALTERADO,
    'OperationalStateEngine',
    { tipo: 'paciente', id: dados.pacienteId },
    dados
  );

// ── Fábricas públicas — Contrato ──────────────────────────────────────────────

/**
 * Contrato criado para um paciente.
 * @param {{ contratoId: string, pacienteId: string, [operadorId]: string }} dados
 */
export const contratoCriado = (dados) =>
  _criarEvento(
    TIPOS_EVENTO.CONTRATO_CRIADO,
    'ContratoFormModal',
    { tipo: 'contrato', id: dados.contratoId },
    dados
  );

/**
 * Contrato atualizado.
 * @param {{ contratoId: string, pacienteId: string, [operadorId]: string }} dados
 */
export const contratoAtualizado = (dados) =>
  _criarEvento(
    TIPOS_EVENTO.CONTRATO_ATUALIZADO,
    'ContratoFormModal',
    { tipo: 'contrato', id: dados.contratoId },
    dados
  );

/**
 * Contrato encerrado.
 * @param {{ contratoId: string, pacienteId: string, motivo?: string, [operadorId]: string }} dados
 */
export const contratoEncerrado = (dados) =>
  _criarEvento(
    TIPOS_EVENTO.CONTRATO_ENCERRADO,
    'OperationalStateEngine',
    { tipo: 'contrato', id: dados.contratoId },
    dados
  );

// ── Fábricas públicas — Escala ────────────────────────────────────────────────

/**
 * Atendimentos gerados para um paciente no período.
 * @param {{ pacienteId: string, periodo: { inicio: string, fim: string }, gerados: number, pulados: number, origem: string }} dados
 */
export const escalaGerada = (dados) =>
  _criarEvento(
    TIPOS_EVENTO.ESCALA_GERADA,
    'EscalaEngine',
    { tipo: 'paciente', id: dados.pacienteId },
    dados
  );

/**
 * Escala/atendimentos cancelados em bloco.
 * @param {{ pacienteId: string, periodo: { inicio: string, fim: string }, cancelados: number, [operadorId]: string }} dados
 */
export const escalaCancelada = (dados) =>
  _criarEvento(
    TIPOS_EVENTO.ESCALA_CANCELADA,
    'EscalaEngine',
    { tipo: 'paciente', id: dados.pacienteId },
    dados
  );

/**
 * Escala Padrão do paciente foi alterada.
 * @param {{ pacienteId: string, modoAnterior: string, modoNovo: string, [operadorId]: string }} dados
 */
export const escalaAlterada = (dados) =>
  _criarEvento(
    TIPOS_EVENTO.ESCALA_ALTERADA,
    'EscalaEngine',
    { tipo: 'paciente', id: dados.pacienteId },
    dados
  );

// ── Fábricas públicas — Documento ─────────────────────────────────────────────

/**
 * Documento gerado com sucesso.
 * @param {{ documentoId: string, pacienteId?: string, contratoId?: string, templateId: string, titulo: string, versaoTemplate: number }} dados
 */
export const documentoGerado = (dados) =>
  _criarEvento(
    TIPOS_EVENTO.DOCUMENTO_GERADO,
    'DocumentEngine',
    { tipo: 'documento', id: dados.documentoId },
    dados
  );

/**
 * Documento aprovado no workflow.
 * @param {{ documentoId: string, pacienteId?: string, [operadorId]: string }} dados
 */
export const documentoAprovado = (dados) =>
  _criarEvento(
    TIPOS_EVENTO.DOCUMENTO_APROVADO,
    'DocumentEngine',
    { tipo: 'documento', id: dados.documentoId },
    dados
  );

/**
 * Documento cancelado no workflow.
 * @param {{ documentoId: string, motivo?: string, [operadorId]: string }} dados
 */
export const documentoCancelado = (dados) =>
  _criarEvento(
    TIPOS_EVENTO.DOCUMENTO_CANCELADO,
    'DocumentEngine',
    { tipo: 'documento', id: dados.documentoId },
    dados
  );

// ── Fábricas públicas — Atendimento ───────────────────────────────────────────

/**
 * Atendimento criado (unitário).
 * @param {{ atendimentoId: string, pacienteId: string, data: string, turno: string }} dados
 */
export const atendimentoCriado = (dados) =>
  _criarEvento(
    TIPOS_EVENTO.ATENDIMENTO_CRIADO,
    'EscalaEngine',
    { tipo: 'atendimento', id: dados.atendimentoId },
    dados
  );

/**
 * Atendimento finalizado.
 * @param {{ atendimentoId: string, pacienteId: string, data: string, [operadorId]: string }} dados
 */
export const atendimentoFinalizado = (dados) =>
  _criarEvento(
    TIPOS_EVENTO.ATENDIMENTO_FINALIZADO,
    'EscalaEngine',
    { tipo: 'atendimento', id: dados.atendimentoId },
    dados
  );

// ── Fábricas públicas — Financeiro ────────────────────────────────────────────

/**
 * Registro de pagamento para cuidadora criado.
 * @param {{ pagamentoId: string, cuidadoraId: string, valor: number, mes: string }} dados
 */
export const pagamentoCriado = (dados) =>
  _criarEvento(
    TIPOS_EVENTO.PAGAMENTO_CRIADO,
    'MotorFinanceiro',
    { tipo: 'pagamento', id: dados.pagamentoId },
    dados
  );

/**
 * Pagamento para cuidadora efetivado.
 * @param {{ pagamentoId: string, cuidadoraId: string, valorPago: number, dataEfetivacao: string }} dados
 */
export const pagamentoEfetuado = (dados) =>
  _criarEvento(
    TIPOS_EVENTO.PAGAMENTO_EFETUADO,
    'MotorFinanceiro',
    { tipo: 'pagamento', id: dados.pagamentoId },
    dados
  );

/**
 * Recebimento de cliente criado.
 * @param {{ recebimentoId: string, pacienteId: string, valor: number, mes: string }} dados
 */
export const recebimentoCriado = (dados) =>
  _criarEvento(
    TIPOS_EVENTO.RECEBIMENTO_CRIADO,
    'MotorFinanceiro',
    { tipo: 'recebimento', id: dados.recebimentoId },
    dados
  );

/**
 * Recebimento de cliente efetivado.
 * @param {{ recebimentoId: string, pacienteId: string, valorRecebido: number, dataEfetivacao: string }} dados
 */
export const recebimentoEfetuado = (dados) =>
  _criarEvento(
    TIPOS_EVENTO.RECEBIMENTO_EFETUADO,
    'MotorFinanceiro',
    { tipo: 'recebimento', id: dados.recebimentoId },
    dados
  );

// ── Fábricas públicas — Competência (EPIC-FIN-003 Fase 1) ────────────────────

/**
 * Competência criada (estado inicial: aberta).
 * @param {{ competenciaId: string, tipo: string, dataInicio: string, dataFim: string, [operadorId]: string }} dados
 */
export const competenciaCriada = (dados) =>
  _criarEvento(
    TIPOS_EVENTO.COMPETENCIA_CRIADA,
    'CompetenciaService',
    { tipo: 'competencia', id: dados.competenciaId },
    dados
  );

/**
 * Competência movida para em_apuracao (ação abrir()).
 * @param {{ competenciaId: string, estadoAnterior: string, [operadorId]: string }} dados
 */
export const competenciaAberta = (dados) =>
  _criarEvento(
    TIPOS_EVENTO.COMPETENCIA_ABERTA,
    'CompetenciaService',
    { tipo: 'competencia', id: dados.competenciaId },
    dados
  );

/**
 * Competência fechada.
 * @param {{ competenciaId: string, estadoAnterior: string, [operadorId]: string }} dados
 */
export const competenciaFechada = (dados) =>
  _criarEvento(
    TIPOS_EVENTO.COMPETENCIA_FECHADA,
    'CompetenciaService',
    { tipo: 'competencia', id: dados.competenciaId },
    dados
  );

/**
 * Competência reaberta excepcionalmente (sempre com motivo).
 * @param {{ competenciaId: string, motivo: string, [operadorId]: string }} dados
 */
export const competenciaReaberta = (dados) =>
  _criarEvento(
    TIPOS_EVENTO.COMPETENCIA_REABERTA,
    'CompetenciaService',
    { tipo: 'competencia', id: dados.competenciaId },
    dados
  );

/**
 * Competência cancelada (sempre com motivo).
 * @param {{ competenciaId: string, estadoAnterior: string, motivo: string, [operadorId]: string }} dados
 */
export const competenciaCancelada = (dados) =>
  _criarEvento(
    TIPOS_EVENTO.COMPETENCIA_CANCELADA,
    'CompetenciaService',
    { tipo: 'competencia', id: dados.competenciaId },
    dados
  );

/**
 * Competência excluída fisicamente (regra de exclusão, 2026-07-20) — só
 * ocorre quando a Competência não tinha nenhum vínculo financeiro
 * (recebimentos, pagamentos ou Snapshot já gerado); não é uma transição de
 * estado, por isso não tem `estadoNovo`.
 * @param {{ competenciaId: string, estadoAnterior: string, tipo: string, [operadorId]: string }} dados
 */
export const competenciaExcluida = (dados) =>
  _criarEvento(
    TIPOS_EVENTO.COMPETENCIA_EXCLUIDA,
    'CompetenciaService',
    { tipo: 'competencia', id: dados.competenciaId },
    dados
  );

// ── Fábricas públicas — Estudo Comercial (EPIC-CORE-001) ──────────────────────

/**
 * Estudo Comercial criado — abre uma nova jornada comercial (versão 1).
 * @param {{ estudoId: string, numeroEstudo: string, origem?: string, [operadorId]: string }} dados
 */
export const estudoComercialCriado = (dados) =>
  _criarEvento(
    TIPOS_EVENTO.ESTUDO_COMERCIAL_CRIADO,
    'EstudoComercialService',
    { tipo: 'estudo_comercial', id: dados.estudoId },
    dados
  );

/**
 * Estudo Comercial atualizado (nova versão ou edição da versão vigente).
 * @param {{ estudoId: string, numeroEstudo: string, versao: number, [operadorId]: string }} dados
 */
export const estudoAtualizado = (dados) =>
  _criarEvento(
    TIPOS_EVENTO.ESTUDO_ATUALIZADO,
    'EstudoComercialService',
    { tipo: 'estudo_comercial', id: dados.estudoId },
    dados
  );

/**
 * Simulação/cenário adicionado a um Estudo Comercial.
 * @param {{ estudoId: string, cenarioIndex: number, [operadorId]: string }} dados
 */
export const simulacaoCriada = (dados) =>
  _criarEvento(
    TIPOS_EVENTO.SIMULACAO_CRIADA,
    'EstudoComercialService',
    { tipo: 'estudo_comercial', id: dados.estudoId },
    dados
  );

/**
 * Plano Assistencial (estudo/hipótese) do Estudo Comercial foi alterado.
 * @param {{ estudoId: string, [operadorId]: string }} dados
 */
export const planoEstudoAlterado = (dados) =>
  _criarEvento(
    TIPOS_EVENTO.PLANO_ESTUDO_ALTERADO,
    'EstudoComercialService',
    { tipo: 'estudo_comercial', id: dados.estudoId },
    dados
  );

/**
 * Pricing Engine calculado e persistido no Estudo Comercial — único ponto
 * oficial de cálculo do fluxo comercial (ver estudoComercialEngine).
 * @param {{ estudoId: string, valorMensal: number, tipoAtendimento: string, [operadorId]: string }} dados
 */
export const pricingCalculado = (dados) =>
  _criarEvento(
    TIPOS_EVENTO.PRICING_CALCULADO,
    'EstudoComercialEngine',
    { tipo: 'estudo_comercial', id: dados.estudoId },
    dados
  );

/**
 * Proposta publicada a partir de uma versão do Estudo Comercial — a Proposta
 * referencia a versão, nunca recalcula.
 * @param {{ estudoId: string, propostaId: string, estudoVersao: number, [operadorId]: string }} dados
 */
export const propostaPublicada = (dados) =>
  _criarEvento(
    TIPOS_EVENTO.PROPOSTA_PUBLICADA,
    'EstudoComercialService',
    { tipo: 'proposta', id: dados.propostaId },
    dados
  );

/**
 * Workflow oficial de conversão (CONVERSAO_PROPOSTA) foi iniciado — porta
 * única de criação de Paciente/Contrato/Plano a partir de uma Proposta.
 * @param {{ propostaId: string, [operadorId]: string }} dados
 */
export const workflowConversaoIniciado = (dados) =>
  _criarEvento(
    TIPOS_EVENTO.WORKFLOW_CONVERSAO_INICIADO,
    'WorkflowExecutor',
    { tipo: 'proposta', id: dados.propostaId },
    dados
  );

// ── Fábricas públicas — Leads / CRM (EPIC-CRM-001) ────────────────────────────

/**
 * Lead criado — abre uma nova jornada comercial pela porta oficial.
 * @param {{ leadId: string, codigo: string, origem?: string, [operadorId]: string }} dados
 */
export const leadCriado = (dados) =>
  _criarEvento(
    TIPOS_EVENTO.LEAD_CRIADO,
    'LeadService',
    { tipo: 'lead', id: dados.leadId },
    dados
  );

/**
 * Lead atualizado (campos gerais — não status/responsável, que têm eventos próprios).
 * @param {{ leadId: string, camposAlterados: string[], [operadorId]: string }} dados
 */
export const leadAtualizado = (dados) =>
  _criarEvento(
    TIPOS_EVENTO.LEAD_ATUALIZADO,
    'LeadService',
    { tipo: 'lead', id: dados.leadId },
    dados
  );

/**
 * Lead qualificado — próximo passo natural é a conversão em Estudo Comercial
 * (ação explícita, ver `leadService.converterParaEstudoComercial`).
 * @param {{ leadId: string, codigo: string, [operadorId]: string }} dados
 */
export const leadQualificado = (dados) =>
  _criarEvento(
    TIPOS_EVENTO.LEAD_QUALIFICADO,
    'LeadService',
    { tipo: 'lead', id: dados.leadId },
    dados
  );

/**
 * Lead convertido em Estudo Comercial — nunca em Paciente/Contrato/Proposta.
 * @param {{ leadId: string, estudoComercialId: string, [operadorId]: string }} dados
 */
export const leadConvertido = (dados) =>
  _criarEvento(
    TIPOS_EVENTO.LEAD_CONVERTIDO,
    'LeadService',
    { tipo: 'lead', id: dados.leadId },
    dados
  );

/**
 * Responsável pelo Lead alterado — sempre com histórico (nunca perde a alteração anterior).
 * @param {{ leadId: string, responsavelAnterior?: string, responsavelNovo: string, [operadorId]: string }} dados
 */
export const responsavelAlterado = (dados) =>
  _criarEvento(
    TIPOS_EVENTO.RESPONSAVEL_ALTERADO,
    'LeadService',
    { tipo: 'lead', id: dados.leadId },
    dados
  );

/**
 * Novo follow-up registrado para um Lead.
 * @param {{ leadId: string, followupId: string, tipo?: string, [operadorId]: string }} dados
 */
export const followupCriado = (dados) =>
  _criarEvento(
    TIPOS_EVENTO.FOLLOWUP_CRIADO,
    'LeadService',
    { tipo: 'lead', id: dados.leadId },
    dados
  );

/**
 * Status do Lead alterado no Pipeline Oficial.
 * @param {{ leadId: string, statusAnterior?: string, statusNovo: string, [operadorId]: string }} dados
 */
export const statusLeadAlterado = (dados) =>
  _criarEvento(
    TIPOS_EVENTO.STATUS_LEAD_ALTERADO,
    'LeadService',
    { tipo: 'lead', id: dados.leadId },
    dados
  );
