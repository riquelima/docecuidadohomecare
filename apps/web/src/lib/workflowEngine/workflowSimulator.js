/**
 * workflowEngine/workflowSimulator.js
 * Importa de: errorCodes.js, workflowLogger.js, workflowDefinitions.js, workflowContext.js
 *
 * Simulação completa de um workflow:
 * - Sem escrita no banco
 * - Sem publicação de eventos reais
 * - Retorna impacto financeiro, operacional, etapas, tempos estimados
 */

import { resultadoSucesso, resultadoErro, WF_ERROR_CODES, WF_STATUS } from './errorCodes.js';
import { logSimulacao, logDebug } from './workflowLogger.js';
import { getEtapas } from './workflowDefinitions.js';
import { atualizarContexto } from './workflowContext.js';

// ─── Tempos estimados por motor (ms) ─────────────────────────────────────────

const TEMPO_ESTIMADO_POR_MOTOR = {
  EscalaEngine:    120,
  CoverageEngine:  80,
  FinancialEngine: 60,
  DocumentEngine:  150,
  OSE:             40,
  BRE:             30,
  DomainEventBus:  10,
  nenhum:          50,
};

// ─── Simulador principal ──────────────────────────────────────────────────────

/**
 * Simula a execução de um workflow completo.
 * Não grava no banco, não publica eventos reais.
 *
 * @param {string} workflowId
 * @param {object} ctx - Contexto com simulacao: true
 * @param {object} [opcoes]
 * @param {object} [opcoes.handlers] - Handlers reais do executor (para dry-run)
 * @returns {resultadoSucesso} com { etapas, impactoFinanceiro, impactoOperacional, ... }
 */
export async function simularWorkflow(workflowId, ctx, opcoes = {}) {
  const etapas = getEtapas(workflowId);
  if (!etapas || etapas.length === 0) {
    return resultadoErro(WF_ERROR_CODES.WFE002, `Workflow "${workflowId}" sem etapas para simular`);
  }

  // Garantir que o contexto está em modo simulação
  let ctxSim = atualizarContexto(ctx, { simulacao: true });

  const resultado = {
    workflowId,
    simulacao:          true,
    totalEtapas:        etapas.length,
    etapas:             [],
    duracaoEstimadaMs:  0,
    impactoFinanceiro:  _estimarImpactoFinanceiro(workflowId, ctx),
    impactoOperacional: _estimarImpactoOperacional(workflowId, ctx),
    errosEsperados:     [],
    avisos:             [],
  };

  for (const etapa of etapas) {
    const tempoEstimado = TEMPO_ESTIMADO_POR_MOTOR[etapa.motor || 'nenhum'] || 50;
    let statusSim = WF_STATUS.CONCLUIDO;
    let erroDef   = null;
    let ignorada  = false;

    // Avaliar condição
    if (typeof etapa.condicao === 'function') {
      try {
        const atende = etapa.condicao(ctxSim);
        if (!atende) {
          ignorada  = true;
          statusSim = 'ignorada';
        }
      } catch (e) {
        ignorada  = true;
        statusSim = 'ignorada';
        resultado.avisos.push(`Condição da etapa "${etapa.id}" lançou erro na simulação: ${e.message}`);
      }
    }

    // Se tiver handler real, tentar executá-lo em modo dry-run
    if (!ignorada && opcoes.handlers && typeof opcoes.handlers[etapa.handler] === 'function') {
      try {
        const res = await opcoes.handlers[etapa.handler](ctxSim);
        if (res && !res.ok) {
          if (etapa.opcional) {
            statusSim = 'ignorada';
            resultado.avisos.push(`Etapa opcional "${etapa.nome}" falhou na simulação: ${res.erro}`);
          } else {
            statusSim = WF_STATUS.ERRO;
            erroDef   = res.erro;
            resultado.errosEsperados.push({ etapaId: etapa.id, erro: res.erro });
          }
        }
        if (res?.dados) ctxSim = atualizarContexto(ctxSim, res.dados);
      } catch (e) {
        statusSim = WF_STATUS.ERRO;
        erroDef   = e.message;
        resultado.errosEsperados.push({ etapaId: etapa.id, erro: e.message });
      }
    }

    resultado.etapas.push({
      ordem:          resultado.etapas.length + 1,
      etapaId:        etapa.id,
      nome:           etapa.nome,
      motor:          etapa.motor || 'nenhum',
      opcional:       etapa.opcional,
      temRollback:    !!(etapa.rollback),
      statusSimulado: statusSim,
      tempoEstimado,
      erro:           erroDef,
      descricao:      etapa.descricao,
    });

    resultado.duracaoEstimadaMs += ignorada ? 0 : tempoEstimado;

    // Se etapa não-opcional falhou, interromper simulação
    if (statusSim === WF_STATUS.ERRO && !etapa.opcional) {
      resultado.interrompidaEm = etapa.id;
      break;
    }
  }

  logSimulacao(ctx.workflowRunId, workflowId, {
    total: resultado.totalEtapas,
    erros: resultado.errosEsperados.length,
    duracaoEstimadaMs: resultado.duracaoEstimadaMs,
  });

  return resultadoSucesso(resultado);
}

// ─── Estimativas de impacto ───────────────────────────────────────────────────

function _estimarImpactoFinanceiro(workflowId, ctx) {
  const impacto = { tipo: 'nenhum', descricao: null, valor: null };

  switch (workflowId) {
    case 'IMPLANTACAO_PACIENTE':
      impacto.tipo     = 'custo_recorrente';
      impacto.descricao = 'Novo custo operacional mensal baseado no valor_diario do paciente';
      impacto.valor    = ctx.pacienteData?.valor_diario
        ? `R$ ${parseFloat(ctx.pacienteData.valor_diario) * 30} estimado/mês`
        : 'Valor a calcular';
      break;

    case 'REGISTRO_PAGAMENTO':
      impacto.tipo     = 'saida';
      impacto.descricao = 'Pagamento a cuidadora';
      impacto.valor    = ctx.valor ? `R$ ${ctx.valor}` : 'Valor informado';
      break;

    case 'ALTA_PACIENTE':
    case 'OBITO_PACIENTE':
    case 'CANCELAMENTO_CONTRATO':
      impacto.tipo     = 'encerramento';
      impacto.descricao = 'Encerramento de receita recorrente do paciente';
      break;

    case 'REAJUSTE_CONTRATUAL':
      impacto.tipo     = 'reajuste';
      impacto.descricao = 'Alteração de valor_diario';
      impacto.valor    = ctx.novoValor ? `Novo valor: R$ ${ctx.novoValor}` : 'Valor a informar';
      break;

    default:
      impacto.descricao = 'Sem impacto financeiro direto';
  }

  return impacto;
}

function _estimarImpactoOperacional(workflowId, ctx) {
  const impacto = { tipo: 'nenhum', descricao: null, slots: null };

  switch (workflowId) {
    case 'IMPLANTACAO_PACIENTE':
      impacto.tipo     = 'novo_paciente';
      impacto.descricao = 'Novo paciente com escala padrão + atendimentos gerados';
      impacto.slots    = ctx.gerarConfig?.periodo ? `${ctx.gerarConfig.periodo} dias de escala` : 'Período a configurar';
      break;

    case 'GERACAO_ESCALA_PADRAO':
    case 'GERACAO_ESCALA_ALOCACOES':
    case 'GERACAO_ESCALA_PLANO':
      impacto.tipo     = 'geracao_escala';
      impacto.descricao = 'Novos atendimentos criados no período';
      if (ctx.startDate && ctx.endDate) {
        impacto.slots = `De ${ctx.startDate} a ${ctx.endDate}`;
      }
      break;

    case 'SOLICITACAO_COBERTURA':
      impacto.tipo     = 'cobertura';
      impacto.descricao = 'Slot descoberto pode ser preenchido por cuidadora disponível';
      impacto.slots    = `${ctx.data || '?'} / ${ctx.turno || '?'}`;
      break;

    case 'ALTA_PACIENTE':
    case 'OBITO_PACIENTE':
    case 'CANCELAMENTO_CONTRATO':
      impacto.tipo     = 'encerramento';
      impacto.descricao = 'Todos os atendimentos futuros serão cancelados';
      break;

    case 'SUSPENSAO_PACIENTE':
    case 'INTERNACAO_PACIENTE':
      impacto.tipo     = 'suspensao_temporaria';
      impacto.descricao = 'Atendimentos do período serão suspensos';
      impacto.slots    = ctx.dataInicio && ctx.dataFim
        ? `De ${ctx.dataInicio} a ${ctx.dataFim}`
        : 'Período a definir';
      break;

    default:
      impacto.descricao = 'Sem impacto operacional direto';
  }

  return impacto;
}
