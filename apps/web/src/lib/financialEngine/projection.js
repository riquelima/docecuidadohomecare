/**
 * financialEngine/projection.js
 * Projeções e simulações financeiras — resultado apenas em memória, sem gravação no banco.
 *
 * Imports: errorCodes, logger, calculator.
 */

import { toNum, resultadoSucesso, resultadoErro, criarObservacao, CODIGOS_FE } from './errorCodes.js';
import { logSimulacao, logErro } from './logger.js';
import {
  calcReceitaBruta,
  calcCustoTotalAtendimentos,
  calcMargemBruta,
  calcLucroLiquido,
  calcEBITDA,
  calcValorReceber,
  calcCustoCuidadora,
} from './calculator.js';
import { validarParamsSimulacao } from './validator.js';

// ─── Simulação: reajuste de contrato ─────────────────────────────────────────

/**
 * Simula o impacto de um reajuste de contrato de paciente.
 * @param {{ nome?, tipo_cobranca, valor_contrato_mensal?, valor_diario?, ...}} paciente
 * @param {number} percentual — percentual de reajuste (ex: 10 para 10%)
 * @param {Array} atendimentosReferencia — atendimentos do mês de referência
 */
export const simularReajusteContrato = (paciente, percentual, atendimentosReferencia = []) => {
  const inicio = performance.now();
  try {
    const { valido, erros } = validarParamsSimulacao('reajuste', { percentual });
    if (!valido) return resultadoErro('simularReajuste', CODIGOS_FE.FE020, erros.join('; '));

    const fator = 1 + toNum(percentual) / 100;
    const pacienteReajustado = {
      ...paciente,
      valor_contrato_mensal:   (toNum(paciente.valor_contrato_mensal) * fator),
      valor_diario:            (toNum(paciente.valor_diario) * fator),
      valor_plantao_diurno:    (toNum(paciente.valor_plantao_diurno) * fator),
      valor_plantao_noturno:   (toNum(paciente.valor_plantao_noturno) * fator),
      valor_quinzenal:         (toNum(paciente.valor_quinzenal) * fator),
      valor_semanal:           (toNum(paciente.valor_semanal) * fator),
      valor_hora:              (toNum(paciente.valor_hora) * fator),
    };

    const diasMes = 30;
    const { valorReceber: valorAtual }     = calcValorReceber(paciente, atendimentosReferencia, diasMes);
    const { valorReceber: valorReajustado } = calcValorReceber(pacienteReajustado, atendimentosReferencia, diasMes);
    const impactoMensal = valorReajustado - valorAtual;

    const tempo = Math.round(performance.now() - inicio);
    logSimulacao({ cenario: 'reajuste_contrato', resultado: `+${percentual}%`, tempo, params: { paciente: paciente.nome || paciente.id, percentual } });

    return resultadoSucesso('simularReajuste', valorReajustado, {
      paciente:             paciente.nome || paciente.id,
      percentual,
      valorAtual,
      valorReajustado,
      impactoMensal,
      impactoAnual:         impactoMensal * 12,
      observacao:           `Reajuste de ${percentual}% gera acréscimo de R$ ${impactoMensal.toFixed(2)}/mês`,
    });
  } catch (err) {
    logErro('simularReajuste', err);
    return resultadoErro('simularReajuste', CODIGOS_FE.FEW001, err.message);
  }
};

// ─── Simulação: novo paciente ─────────────────────────────────────────────────

/**
 * Simula o impacto financeiro da admissão de um novo paciente.
 * @param {{ tipo_cobranca, valor_contrato_mensal?, valor_diario?, ... }} configPaciente
 * @param {number} diasMes
 * @param {number} custoMedioCuidadora — custo diário estimado da cuidadora
 */
export const simularNovoPaciente = (configPaciente, diasMes = 30, custoMedioCuidadora = 0) => {
  const inicio = performance.now();
  try {
    // Simula 30 atendimentos fictícios para a projeção
    const atendsFicticios = Array.from({ length: diasMes }, (_, i) => ({
      faturamento:       toNum(configPaciente.valor_diario || configPaciente.valor_contrato_mensal / diasMes),
      custo_total:       toNum(custoMedioCuidadora),
      cuidadora_diurno_id: 'simulado',
    }));

    const receita   = calcReceitaBruta(atendsFicticios);
    const custo     = calcCustoTotalAtendimentos(atendsFicticios);
    const margem    = calcMargemBruta(receita, custo);

    const { valorReceber } = calcValorReceber(configPaciente, atendsFicticios, diasMes);

    const tempo = Math.round(performance.now() - inicio);
    logSimulacao({ cenario: 'novo_paciente', resultado: `receita=${valorReceber}`, tempo, params: { diasMes, custoMedioCuidadora } });

    return resultadoSucesso('simularNovoPaciente', valorReceber, {
      receitaProjetada:       valorReceber,
      custoProjetado:         custo,
      margemProjetada:        margem.valor,
      margemPercentProjetada: margem.percentual,
      impactoAnual:           valorReceber * 12,
    });
  } catch (err) {
    logErro('simularNovoPaciente', err);
    return resultadoErro('simularNovoPaciente', CODIGOS_FE.FEW001, err.message);
  }
};

// ─── Simulação: encerramento de contrato ─────────────────────────────────────

/**
 * Simula o impacto do encerramento de um contrato (perda de receita).
 * @param {{ nome?, tipo_cobranca, valor_contrato_mensal?, valor_diario?, ... }} paciente
 * @param {Array} atendimentosReferencia
 */
export const simularEncerramento = (paciente, atendimentosReferencia = []) => {
  const inicio = performance.now();
  try {
    const diasMes = 30;
    const { valorReceber } = calcValorReceber(paciente, atendimentosReferencia, diasMes);
    const custoMes = calcCustoTotalAtendimentos(atendimentosReferencia);

    const tempo = Math.round(performance.now() - inicio);
    logSimulacao({ cenario: 'encerramento', resultado: `-${valorReceber}`, tempo, params: { paciente: paciente.nome || paciente.id } });

    return resultadoSucesso('simularEncerramento', -valorReceber, {
      paciente:         paciente.nome || paciente.id,
      perdaReceita:     valorReceber,
      economiasCusto:   custoMes,
      impactoLiquidoMes: custoMes - valorReceber,
      impactoLiquidoAnual: (custoMes - valorReceber) * 12,
      observacao:       `Perda de R$ ${valorReceber.toFixed(2)}/mês de receita com economia de R$ ${custoMes.toFixed(2)}/mês em custo`,
    });
  } catch (err) {
    logErro('simularEncerramento', err);
    return resultadoErro('simularEncerramento', CODIGOS_FE.FEW001, err.message);
  }
};

// ─── Simulação: alteração de escala ──────────────────────────────────────────

/**
 * Simula impacto de alterar a quantidade de plantões mensais de um paciente.
 * @param {{ nome?, tipo_cobranca, valor_diario?, valor_plantao_diurno? }} paciente
 * @param {number} plantoesMes — número de plantões atual
 * @param {number} novosPlantoesM — novo número de plantões
 */
export const simularAlteracaoEscala = (paciente, plantoesMes, novosPlantoesM) => {
  const inicio = performance.now();
  try {
    const valorUnitario =
      toNum(paciente.valor_plantao_diurno || paciente.valor_diario);

    const receitaAtual  = plantoesMes  * valorUnitario;
    const receitaNova   = novosPlantoesM * valorUnitario;
    const delta         = receitaNova - receitaAtual;

    const tempo = Math.round(performance.now() - inicio);
    logSimulacao({ cenario: 'alteracao_escala', resultado: `delta=${delta}`, tempo,
      params: { plantoesMes, novosPlantoesM } });

    return resultadoSucesso('simularAlteracaoEscala', receitaNova, {
      paciente:        paciente.nome || paciente.id,
      plantoesMes,
      novosPlantoesM,
      receitaAtual,
      receitaNova,
      impactoDelta:    delta,
      impactoAnual:    delta * 12,
    });
  } catch (err) {
    logErro('simularAlteracaoEscala', err);
    return resultadoErro('simularAlteracaoEscala', CODIGOS_FE.FEW001, err.message);
  }
};

// ─── Simulação: alteração de custo da cuidadora ───────────────────────────────

/**
 * Simula impacto de reajuste de custo de uma cuidadora.
 * @param {{ nome?, valor_plantao?, valor_diario?, percentual_encargos? }} cuidadora
 * @param {number} novoValorBase — novo valor_plantao ou valor_diario
 * @param {number} plantoesMes
 */
export const simularAlteracaoCusto = (cuidadora, novoValorBase, plantoesMes) => {
  const inicio = performance.now();
  try {
    const custoAtualUnitario = calcCustoCuidadora(cuidadora);
    const cuidadoraAtualizada = { ...cuidadora, valor_plantao: novoValorBase, valor_diario: novoValorBase };
    const custoNovoUnitario  = calcCustoCuidadora(cuidadoraAtualizada);

    const custoMesAtual = custoAtualUnitario * toNum(plantoesMes);
    const custoMesNovo  = custoNovoUnitario  * toNum(plantoesMes);
    const delta         = custoMesNovo - custoMesAtual;

    const tempo = Math.round(performance.now() - inicio);
    logSimulacao({ cenario: 'alteracao_custo', resultado: `delta=${delta}`, tempo,
      params: { cuidadora: cuidadora.nome, novoValorBase, plantoesMes } });

    return resultadoSucesso('simularAlteracaoCusto', custoMesNovo, {
      cuidadora:          cuidadora.nome || cuidadora.id,
      valorBaseAtual:     (cuidadora.valor_plantao ?? cuidadora.valor_diario),
      novoValorBase,
      custoMesAtual,
      custoMesNovo,
      impactoDelta:       delta,
      impactoAnual:       delta * 12,
    });
  } catch (err) {
    logErro('simularAlteracaoCusto', err);
    return resultadoErro('simularAlteracaoCusto', CODIGOS_FE.FEW001, err.message);
  }
};

// ─── Dispatcher ──────────────────────────────────────────────────────────────

/**
 * API unificada de simulação.
 * @param {'reajuste'|'novo_paciente'|'encerramento'|'alteracao_escala'|'alteracao_custo'} cenario
 * @param {Record<string, *>} params
 */
export const simular = (cenario, params = {}) => {
  const { valido, erros } = validarParamsSimulacao(cenario, params);
  if (!valido) return resultadoErro('simular', CODIGOS_FE.FE020, erros.join('; '));

  switch (cenario) {
    case 'reajuste':
      return simularReajusteContrato(params.paciente, params.percentual, params.atendimentos);
    case 'novo_paciente':
      return simularNovoPaciente(params.config, params.diasMes, params.custoMedioCuidadora);
    case 'encerramento':
      return simularEncerramento(params.paciente, params.atendimentos);
    case 'alteracao_escala':
      return simularAlteracaoEscala(params.paciente, params.plantoesMes, params.novosPlantoesM);
    case 'alteracao_custo':
      return simularAlteracaoCusto(params.cuidadora, params.novoValorBase, params.plantoesMes);
    default:
      return resultadoErro('simular', CODIGOS_FE.FE020, `Cenário "${cenario}" não implementado`);
  }
};
