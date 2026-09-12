/**
 * workflowEngine/workflowExplainer.js
 * Importa de: errorCodes.js, workflowLogger.js
 *
 * Explainability do WorkflowEngine — rastreabilidade passo a passo.
 * Toda decisão deve ser explicável: quem chamou, qual motor, qual resultado.
 */

import { resultadoSucesso, resultadoErro, WF_ERROR_CODES, WF_STATUS } from './errorCodes.js';
import { logDebug } from './workflowLogger.js';

// ─── Ícones de status ─────────────────────────────────────────────────────────

const ICONES = {
  [WF_STATUS.CONCLUIDO]:   '✅',
  [WF_STATUS.ERRO]:        '❌',
  [WF_STATUS.CANCELADO]:   '⚠️',
  ignorada:                '⊘',
  [WF_STATUS.EM_EXECUCAO]: '⏳',
  [WF_STATUS.SIMULADO]:    '🔬',
};

// ─── Explicar execução completa ───────────────────────────────────────────────

/**
 * Gera explicação passo a passo de um run executado.
 * @param {object} resumoRun - retorno de workflowHistory.getResumoRun()
 * @returns {resultadoSucesso} com { resumo, cadeia, passos, impacto }
 */
export function explicarRun(resumoRun) {
  if (!resumoRun) {
    return resultadoErro(WF_ERROR_CODES.WFE060, 'Resumo de run não fornecido');
  }

  const { workflowNome, status, duracao, entradas = [], simulacao } = resumoRun;

  // Cabeçalho
  const cabecalho = simulacao
    ? `🔬 [SIMULAÇÃO] ${workflowNome}`
    : `${ICONES[status] || '?'} ${workflowNome}`;

  // Cadeia de raciocínio
  const cadeia = _construirCadeia(entradas);

  // Estatísticas
  const estatisticas = {
    totalEtapas:     entradas.length,
    etapasOk:        entradas.filter(e => e.status === WF_STATUS.CONCLUIDO).length,
    etapasIgnoradas: entradas.filter(e => e.status === 'ignorada').length,
    etapasErro:      entradas.filter(e => e.status === WF_STATUS.ERRO).length,
    duracaoTotal:    duracao ? `${duracao}ms` : '—',
  };

  // Passos detalhados
  const passos = entradas.map((e, idx) => ({
    ordem:   idx + 1,
    etapaId: e.etapaId,
    nome:    e.etapaNome,
    motor:   e.motor,
    status:  e.status,
    duracao: e.duracao ? `${e.duracao}ms` : '—',
    erro:    e.erro || null,
    icone:   ICONES[e.status] || '?',
    resumo:  _resumirResultado(e),
  }));

  // Resumo textual
  const resumo = _gerarResumo(workflowNome, status, estatisticas, entradas);

  return resultadoSucesso({
    cabecalho,
    resumo,
    status,
    simulacao,
    cadeia,
    passos,
    estatisticas,
  });
}

/**
 * Gera explicação de um workflow a partir de sua definição (antes de executar).
 * Útil para exibir ao usuário o que vai acontecer.
 *
 * @param {string} workflowId
 * @param {Array} etapas - WORKFLOW_DEFINITIONS[workflowId]
 * @param {object} ctx - contexto atual
 */
export function explicarDefinicao(workflowId, workflowNome, etapas, ctx = {}) {
  if (!etapas || etapas.length === 0) {
    return resultadoErro(WF_ERROR_CODES.WFE002, `Workflow "${workflowId}" sem etapas`);
  }

  const passos = etapas.map((e, idx) => {
    // Avaliar condição com contexto atual para indicar se será ignorada
    let statusPrevisto = 'pendente';
    if (typeof e.condicao === 'function') {
      try {
        statusPrevisto = e.condicao(ctx) ? 'pendente' : 'será ignorada';
      } catch {
        statusPrevisto = 'condição indeterminada';
      }
    }

    return {
      ordem:        idx + 1,
      etapaId:      e.id,
      nome:         e.nome,
      motor:        e.motor || 'nenhum',
      opcional:     e.opcional,
      temRollback:  !!(e.rollback),
      statusPrevisto,
      descricao:    e.descricao,
      icone:        statusPrevisto === 'será ignorada' ? '⊘' : '▶',
    };
  });

  const cadeia = etapas.map(e => `↓ ${e.nome} [${e.motor || 'nenhum'}]`);

  return resultadoSucesso({
    workflowId,
    workflowNome,
    totalEtapas: etapas.length,
    passos,
    cadeia,
  });
}

/**
 * Explica uma etapa específica de um run.
 */
export function explicarEtapa(workflowRunId, etapaId, historico) {
  const entrada = historico?.find(e => e.etapaId === etapaId);
  if (!entrada) {
    return resultadoErro(WF_ERROR_CODES.WFE060, `Etapa "${etapaId}" não encontrada no histórico`);
  }

  return resultadoSucesso({
    etapaId:   entrada.etapaId,
    nome:      entrada.etapaNome,
    motor:     entrada.motor,
    status:    entrada.status,
    duracao:   entrada.duracao ? `${entrada.duracao}ms` : '—',
    timestamp: entrada.timestamp,
    resultado: entrada.resultado,
    erro:      entrada.erro,
    icone:     ICONES[entrada.status] || '?',
  });
}

// ─── Helpers privados ─────────────────────────────────────────────────────────

function _construirCadeia(entradas) {
  if (!entradas.length) return ['(nenhuma etapa executada)'];

  const linhas = [
    `▶ Início do Workflow`,
    ...entradas.map(e => {
      const icone = ICONES[e.status] || '?';
      const dur   = e.duracao ? ` (${e.duracao}ms)` : '';
      const erro  = e.erro ? ` — ⚠ ${e.erro.slice(0, 80)}` : '';
      return `${icone} ${e.etapaNome}${dur}${erro}`;
    }),
    `■ Fim`,
  ];

  return linhas;
}

function _resumirResultado(entrada) {
  if (entrada.status === 'ignorada') return 'Etapa ignorada (condição não atendida)';
  if (entrada.status === WF_STATUS.ERRO) return `Erro: ${entrada.erro || 'desconhecido'}`;
  if (entrada.resultado) {
    try {
      const r = JSON.parse(entrada.resultado);
      if (r.dados) return JSON.stringify(r.dados).slice(0, 120);
    } catch { /* */ }
    return entrada.resultado.slice(0, 120);
  }
  return 'Concluído';
}

function _gerarResumo(workflowNome, status, stats, entradas) {
  const linhas = [
    `Workflow: ${workflowNome}`,
    `Status: ${status}`,
    `Etapas: ${stats.totalEtapas} (${stats.etapasOk} ok, ${stats.etapasIgnoradas} ignoradas, ${stats.etapasErro} erros)`,
    `Duração total: ${stats.duracaoTotal}`,
  ];

  if (stats.etapasErro > 0) {
    const erros = entradas.filter(e => e.status === WF_STATUS.ERRO);
    erros.forEach(e => linhas.push(`• Erro em "${e.etapaNome}": ${e.erro || '?'}`));
  }

  return linhas.join('\n');
}
