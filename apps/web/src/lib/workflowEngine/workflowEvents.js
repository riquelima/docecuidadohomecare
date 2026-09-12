/**
 * workflowEngine/workflowEvents.js
 * Importa de: errorCodes.js, workflowLogger.js
 *
 * Integração do WorkflowEngine com o DomainEventBus.
 * Publicadores e consumidores declarados aqui.
 * Lazy import do domainEvents para evitar circular e garantir fail-open.
 *
 * EVENT PLATFORM Fase 2 (correção de mecanismo, achados da auditoria Fase 1):
 *   1. `publicarEvento()` checava `eventBus.publicar` (método que nunca
 *      existiu — só `publish`/`dispatch`) e importava `criarEvento` de
 *      `@/lib/domainEvents` (função que também nunca existiu nesse módulo).
 *      Resultado: os 5 eventos de WF_EVENTOS nunca eram publicados de
 *      verdade. Corrigido para `eventBus.publish(evento)`, montando o
 *      evento inline no formato oficial (`{tipo, payload, timestamp}`) —
 *      mesmo padrão já usado em financialEngine/events.js para eventos que,
 *      como os de WF_EVENTOS, não têm factory dedicada em eventFactory.js
 *      (nenhum tipo novo foi criado nem registrado no catálogo central).
 *   2. Os handlers de `registrarConsumidoresWE()` liam `evento.dados`, mas o
 *      contrato oficial (eventFactory.js) usa `payload`. Corrigido para
 *      `evento.payload` em todos os 8 consumidores. Nenhuma lógica de
 *      negócio mudou — esses handlers só fazem log de rastreabilidade.
 */

import { WF_WARNING_CODES } from './errorCodes.js';
import { logAviso, logDebug } from './workflowLogger.js';

// ─── Tipos de eventos publicados pelo WE ────────────────────────────────────

export const WF_EVENTOS = Object.freeze({
  // Ciclo de vida do workflow
  WORKFLOW_INICIADO:         'WorkflowIniciado',
  WORKFLOW_ETAPA_CONCLUIDA:  'WorkflowEtapaConcluida',
  WORKFLOW_CONCLUIDO:        'WorkflowConcluido',
  WORKFLOW_CANCELADO:        'WorkflowCancelado',
  WORKFLOW_ERRO:             'WorkflowErro',
});

// ─── Eventos consumidos pelo WE ───────────────────────────────────────────────

export const WF_EVENTOS_CONSUMIDOS = Object.freeze([
  'ContratoCriado',
  'EscalaGerada',
  'CoberturaEncontrada',
  'CoberturaNaoEncontrada',
  'DocumentoGerado',
  // TASK-AUD-006: 'ConsolidacaoMensalAtualizada' removido do catálogo — o
  // fluxo legado de consolidação mensal que o publicava foi eliminado.
  'PacienteEstadoAlterado',
  'RecebimentoEfetuado',
  'PagamentoCriado',
  'PropostaConvertida',
  'PlanoAssistencialAtualizado',
  // EPIC-FIN-003 (Fase 1): catalogados para uso futuro — nenhum workflow
  // reage automaticamente a estes eventos ainda (ver registrarConsumidoresWE,
  // sem handler para nenhum deles). Ponto de integração deliberadamente
  // mínimo: só o catálogo, sem lógica automática, por instrução explícita
  // ("não alterar Workflows existentes para gerar competências automaticamente").
  'CompetenciaCriada',
  'CompetenciaAberta',
  'CompetenciaFechada',
  'CompetenciaReaberta',
  'CompetenciaCancelada',
]);

// ─── Publicar evento ──────────────────────────────────────────────────────────

/**
 * Publica um evento no DomainEventBus.
 * Fire-and-forget, nunca lança exceção.
 * Em modo simulação, apenas loga.
 */
export async function publicarEvento(tipo, dados, ctx) {
  if (ctx?.simulacao) {
    logDebug(ctx?.workflowRunId, `[SIMULAÇÃO] Evento ${tipo} NÃO publicado (simulação ativa)`, dados);
    return;
  }

  try {
    const { eventBus } = await import('@/lib/domainEvents');

    if (!eventBus || typeof eventBus.publish !== 'function') {
      logAviso(ctx?.workflowRunId, ctx?.workflowNome || '—', `Bus indisponível — evento ${tipo} não publicado`);
      return;
    }

    const evento = {
      tipo,
      payload: {
        ...dados,
        workflowRunId: ctx?.workflowRunId,
        workflowId:    ctx?.workflowId,
        usuario:       ctx?.usuario,
      },
      timestamp: new Date().toISOString(),
    };

    eventBus.publish(evento);
    logDebug(ctx?.workflowRunId, `Evento publicado: ${tipo}`);
  } catch (e) {
    logAviso(
      ctx?.workflowRunId,
      ctx?.workflowNome || '—',
      `Falha ao publicar evento ${tipo}: ${e.message}`,
      { codigo: WF_WARNING_CODES.WFW004 },
    );
    // Fire-and-forget: nunca relança
  }
}

// ─── Eventos de ciclo de vida do workflow ─────────────────────────────────────

export async function publicarWorkflowIniciado(ctx) {
  await publicarEvento(WF_EVENTOS.WORKFLOW_INICIADO, {
    workflowId:   ctx.workflowId,
    workflowNome: ctx.workflowNome,
    pacienteId:   ctx.pacienteId,
    simulacao:    ctx.simulacao,
  }, ctx);
}

export async function publicarWorkflowEtapaConcluida(ctx, etapa, duracao) {
  await publicarEvento(WF_EVENTOS.WORKFLOW_ETAPA_CONCLUIDA, {
    etapaId:   etapa.id,
    etapaNome: etapa.nome,
    motor:     etapa.motor,
    duracao,
  }, ctx);
}

export async function publicarWorkflowConcluido(ctx, duracao, resumo = {}) {
  await publicarEvento(WF_EVENTOS.WORKFLOW_CONCLUIDO, {
    workflowId:   ctx.workflowId,
    workflowNome: ctx.workflowNome,
    duracao,
    ...resumo,
  }, ctx);
}

export async function publicarWorkflowCancelado(ctx, motivo) {
  await publicarEvento(WF_EVENTOS.WORKFLOW_CANCELADO, {
    workflowId:   ctx.workflowId,
    workflowNome: ctx.workflowNome,
    motivo,
  }, ctx);
}

export async function publicarWorkflowErro(ctx, etapa, erro) {
  await publicarEvento(WF_EVENTOS.WORKFLOW_ERRO, {
    workflowId:   ctx.workflowId,
    workflowNome: ctx.workflowNome,
    etapaId:      etapa?.id,
    erro:         typeof erro === 'string' ? erro : erro?.message || String(erro),
  }, ctx);
}

// ─── Registro de consumidores ─────────────────────────────────────────────────

// FASE 2 (Event Contract Foundation, 26/08/2026): guard de idempotência —
// mesmo padrão já usado em financialEngine/events.js (_consumidoresRegistrados
// module-level, template oficial da sprint para este tipo de guard).
// Antes desta correção, registrarConsumidoresWE() não era idempotente:
// cada chamada assinava os 8 consumidores de novo no eventBus (que é um
// singleton persistente), então uma segunda chamada em runtime (ex.: um
// HMR que reexecuta o App.jsx e chama wfe.registrarConsumidores() de novo)
// duplicava todos os 8 listeners. registrarConsumidoresWE() é chamada uma
// única vez hoje em App.jsx (import('@/services/workflowService').then(wfe
// => wfe.registrarConsumidores())), mas nada impedia uma segunda chamada
// de duplicar — este guard fecha essa lacuna, sem alterar nenhum handler.
let _consumidoresRegistradosWE = false;

/**
 * Registra o WorkflowEngine como consumidor dos eventos relevantes.
 * Chamado uma vez na inicialização da aplicação.
 * Idempotente: chamadas subsequentes são ignoradas (ver nota acima).
 */
export async function registrarConsumidoresWE() {
  if (_consumidoresRegistradosWE) {
    logAviso('WE-init', 'WorkflowEngine', 'registrarConsumidoresWE já executado — ignorando chamada duplicada');
    return;
  }
  try {
    const { eventBus } = await import('@/lib/domainEvents');
    // A0.1 D-001: corrigido — eventBus expõe subscribe() não assinar()
    // O guard anterior "typeof eventBus.assinar !== 'function'" sempre retornava true
    // causando return prematuro e NENHUM consumidor sendo registrado.
    if (!eventBus || typeof eventBus.subscribe !== 'function') return;

    // EscalaGerada → pode disparar CoverageEngine para verificar cobertura
    eventBus.subscribe('EscalaGerada', async (evento) => {
      logDebug('WE-consumer', `EscalaGerada recebida — workflowRunId: ${evento.payload?.workflowRunId || 'externo'}`);
    });

    // PacienteEstadoAlterado → pode disparar workflow de estado
    eventBus.subscribe('PacienteEstadoAlterado', async (evento) => {
      logDebug('WE-consumer', `PacienteEstadoAlterado: ${evento.payload?.estado || '?'} — paciente: ${evento.payload?.pacienteId || '?'}`);
    });

    // CoberturaEncontrada → log de rastreabilidade
    eventBus.subscribe('CoberturaEncontrada', async (evento) => {
      logDebug('WE-consumer', `CoberturaEncontrada — cuidadora: ${evento.payload?.cuidadoraId || '?'}`);
    });

    // CoberturaNaoEncontrada → alerta de gap
    eventBus.subscribe('CoberturaNaoEncontrada', async (evento) => {
      logDebug('WE-consumer', `CoberturaNaoEncontrada — slot: ${evento.payload?.data || '?'} / ${evento.payload?.turno || '?'}`);
    });

    // ContratoCriado → pode disparar geração de documento automática
    eventBus.subscribe('ContratoCriado', async (evento) => {
      logDebug('WE-consumer', `ContratoCriado — paciente: ${evento.payload?.pacienteId || '?'}`);
    });

    // DocumentoGerado → rastreabilidade
    eventBus.subscribe('DocumentoGerado', async (evento) => {
      logDebug('WE-consumer', `DocumentoGerado — template: ${evento.payload?.templateId || '?'}`);
    });

    // PagamentoCriado → rastreabilidade financeira
    eventBus.subscribe('PagamentoCriado', async (evento) => {
      logDebug('WE-consumer', `PagamentoCriado — cuidadora: ${evento.payload?.cuidadoraId || '?'}`);
    });

    // RecebimentoEfetuado → rastreabilidade financeira
    eventBus.subscribe('RecebimentoEfetuado', async (evento) => {
      logDebug('WE-consumer', `RecebimentoEfetuado — paciente: ${evento.payload?.pacienteId || '?'}`);
    });

    _consumidoresRegistradosWE = true;
    logDebug('WE-init', `${WF_EVENTOS_CONSUMIDOS.length} consumidores registrados`);
  } catch (e) {
    logAviso('WE-init', 'WorkflowEngine', `Falha ao registrar consumidores: ${e.message}`);
  }
}

/** Retorna se os consumidores já foram registrados (útil para testes/status). */
export function consumidoresRegistradosWE() {
  return _consumidoresRegistradosWE;
}

/**
 * SÓ PARA TESTES — reseta o guard de idempotência. Nunca chamar em código
 * de produção (não é exportado por @/lib/domainEvents nem usado fora de
 * __tests__/workflowEvents.test.js).
 */
export function _resetConsumidoresRegistradosWE() {
  _consumidoresRegistradosWE = false;
}
