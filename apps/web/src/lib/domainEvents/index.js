/**
 * domainEvents/index.js
 *
 * Ponto de entrada público do módulo DomainEvents.
 *
 * EXPORTAÇÕES:
 *   eventBus      — singleton do DomainEventBus (use este em todos os motores)
 *   TIPOS_EVENTO  — catálogo de tipos de evento
 *   factories     — funções de criação de eventos
 *   EVENT_REGISTRY — mapa declarativo de eventos
 *   helpers       — listarEventosIntegrados, resumoRegistry, etc.
 *
 * USO CORRETO:
 *   import { eventBus, escalaGerada } from '@/lib/domainEvents';
 *   eventBus.publish(escalaGerada({ pacienteId, gerados, periodo }));
 *
 * IMPORTANTE — fire-and-forget:
 *   NÃO faça await eventBus.publish(...)
 *   O método publish() nunca precisa ser aguardado — é por design.
 *
 * Sprint M4 — Domain Event Architecture
 */

import DomainEventBus from './bus';
import { canonicalEnvelopeMiddleware } from './canonicalEnvelope';

// ── Singleton ─────────────────────────────────────────────────────────────────

/**
 * Instância global única do barramento de eventos.
 * Compartilhada entre todos os motores da aplicação.
 *
 * Em SSR ou ambientes com múltiplos módulos (hot-reload), a instância
 * pode ser recriada — use eventBus.clear() para limpar subscribers órfãos.
 */
export const eventBus = new DomainEventBus();

// ── Fase 2 — Event Contract Foundation (Night Shift, 26/08/2026) ──────────────
//
// Middleware aditivo que enriquece todo evento publicado com o envelope
// canônico (type/version/aggregate/aggregateId/occurredAt/actorId/
// correlationId/source), SEM remover/renomear nenhum campo existente
// (tipo/payload/timestamp/id/origem/entidade/versao/metadata continuam
// 100% como antes — ver canonicalEnvelope.js para o mapeamento completo
// e a regra de compatibilidade). Opção A (aprovada): fundação de
// contrato, não correção de bug de domínio — nenhum comportamento
// funcional de nenhum motor foi alterado por este registro.
eventBus.use(canonicalEnvelopeMiddleware);

// ── Tipos de evento ───────────────────────────────────────────────────────────

export { TIPOS_EVENTO, listarTiposEvento, isTipoConhecido } from './eventTypes';

// ── Factories ─────────────────────────────────────────────────────────────────

export {
  // Paciente
  pacienteCriado,
  pacienteAtualizado,
  pacienteEstadoAlterado,

  // Contrato
  contratoCriado,
  contratoAtualizado,
  contratoEncerrado,

  // Escala
  escalaGerada,
  escalaCancelada,
  escalaAlterada,

  // Documento
  documentoGerado,
  documentoAprovado,
  documentoCancelado,

  // Atendimento
  atendimentoCriado,
  atendimentoFinalizado,

  // Financeiro
  pagamentoCriado,
  pagamentoEfetuado,
  recebimentoCriado,
  recebimentoEfetuado,

  // Competência (EPIC-FIN-003 Fase 1)
  competenciaCriada,
  competenciaAberta,
  competenciaFechada,
  competenciaReaberta,
  competenciaCancelada,

  // Estudo Comercial (EPIC-CORE-001)
  estudoComercialCriado,
  estudoAtualizado,
  simulacaoCriada,
  planoEstudoAlterado,
  pricingCalculado,
  propostaPublicada,
  workflowConversaoIniciado,

  // Leads / CRM (EPIC-CRM-001)
  leadCriado,
  leadAtualizado,
  leadQualificado,
  leadConvertido,
  responsavelAlterado,
  followupCriado,
  statusLeadAlterado,
} from './eventFactory';

// ── Registry ──────────────────────────────────────────────────────────────────

export {
  EVENT_REGISTRY,
  listarEventosIntegrados,
  listarEventosPendentes,
  listarPublicadores,
  listarConsumidores,
  resumoRegistry,
} from './registry';

// ── Re-export da classe (para testes / instâncias adicionais) ─────────────────

export { default as DomainEventBus } from './bus';
