/**
 * workflowEngine/workflowValidator.js
 * Importa de: errorCodes.js, workflowLogger.js, workflowRegistry.js
 *
 * Valida pré-condições de cada workflow antes da execução.
 * Nunca contém regras de negócio — delega ao BRE quando necessário.
 */

import { resultadoSucesso, resultadoErro, WF_ERROR_CODES } from './errorCodes.js';
import { logAviso } from './workflowLogger.js';
import { workflowExiste, getWorkflowInfo } from './workflowRegistry.js';
import { validarContexto } from './workflowContext.js';

// ─── Validação de workflow + contexto ─────────────────────────────────────────

/**
 * Valida workflow ID + contexto antes de iniciar execução.
 */
export function validarPreExecucao(workflowId, ctx) {
  if (!workflowId) {
    return resultadoErro(WF_ERROR_CODES.WFE001, 'workflowId não informado');
  }

  if (!workflowExiste(workflowId)) {
    return resultadoErro(
      WF_ERROR_CODES.WFE001,
      `Workflow "${workflowId}" não encontrado no registry`,
      { workflowId },
    );
  }

  const ctxValidacao = validarContexto(ctx);
  if (!ctxValidacao.ok) return ctxValidacao;

  return resultadoSucesso({ workflowId, valido: true });
}

/**
 * Valida uma etapa antes de executá-la.
 */
export function validarEtapa(etapa, ctx) {
  if (!etapa || typeof etapa !== 'object') {
    return resultadoErro(WF_ERROR_CODES.WFE003, 'Etapa inválida ou nula');
  }

  if (!etapa.handler) {
    return resultadoErro(
      WF_ERROR_CODES.WFE003,
      `Etapa "${etapa.id}" sem handler definido`,
      { etapaId: etapa.id },
    );
  }

  // Avaliar condição declarativa
  if (typeof etapa.condicao === 'function') {
    try {
      const atende = etapa.condicao(ctx);
      if (!atende) {
        return resultadoErro(
          WF_ERROR_CODES.WFE011,
          `Condição da etapa "${etapa.id}" não atendida`,
          { etapaId: etapa.id, ignorar: true },
        );
      }
    } catch (e) {
      logAviso(ctx.workflowRunId, ctx.workflowNome, `Erro ao avaliar condição da etapa "${etapa.id}": ${e.message}`);
      // Condição que lança erro → trata como não atendida
      return resultadoErro(
        WF_ERROR_CODES.WFE011,
        `Erro na condição da etapa "${etapa.id}": ${e.message}`,
        { etapaId: etapa.id, ignorar: true },
      );
    }
  }

  return resultadoSucesso({ etapaId: etapa.id, valido: true });
}

/**
 * Verifica se um workflow suporta simulação.
 */
export function podeSimular(workflowId) {
  const info = getWorkflowInfo(workflowId);
  if (!info) return resultadoErro(WF_ERROR_CODES.WFE001, `Workflow "${workflowId}" não encontrado`);
  if (!info.temSimulacao) {
    return resultadoErro(
      WF_ERROR_CODES.WFE061,
      `Workflow "${workflowId}" não suporta simulação`,
    );
  }
  return resultadoSucesso({ workflowId, podeSimular: true });
}

/**
 * Verifica se um workflow tem rollback declarado.
 */
export function temRollback(workflowId) {
  const info = getWorkflowInfo(workflowId);
  return !!(info?.temRollback);
}
