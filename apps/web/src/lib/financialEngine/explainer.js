/**
 * financialEngine/explainer.js
 * Explainability do FinancialEngine.
 * Toda decisão financeira deve poder ser rastreada em cadeia de passos.
 *
 * Imports: errorCodes, logger, calculator.
 */

import { CODIGOS_FE, resultadoSucesso, resultadoErro, toNum } from './errorCodes.js';
import { logExplicacao, logErro } from './logger.js';
import { calcValorReceber, calcCustoCuidadora, calcMargemBruta, calcLucroLiquido, calcKPIsPeriodo } from './calculator.js';

// ─── Cadeia explicativa para receita prevista de um paciente ─────────────────

/**
 * Explica o cálculo de receita prevista para um paciente no mês.
 *
 * Exemplo de cadeia:
 *   Receita prevista
 *     ↓ Competência Junho
 *     ↓ Contrato X
 *     ↓ 31 atendimentos
 *     ↓ Valor diário R$100
 *     ↓ Resultado: R$3.100
 *
 * @param {{ id, nome, tipo_cobranca, valor_diario?, ... }} paciente
 * @param {Array} atendimentos
 * @param {string} competencia — 'MM/YYYY'
 * @param {number} diasMes
 */
export const explicarReceitaPrevista = (paciente, atendimentos = [], competencia = '—', diasMes = 30) => {
  try {
    const { valorReceber, descricao, realizados, observacoes } = calcValorReceber(paciente, atendimentos, diasMes);
    const tc = paciente?.tipo_cobranca || paciente?.forma_cobranca || 'desconhecido';

    const cadeia = [
      { passo: 1, label: 'Receita Prevista', descricao: 'Cálculo do valor a receber pelo atendimento' },
      { passo: 2, label: `Competência ${competencia}`, descricao: `Mês de referência: ${competencia}` },
      { passo: 3, label: `Paciente: ${paciente.nome || paciente.id}`, descricao: `ID: ${paciente.id}` },
      { passo: 4, label: `${atendimentos.length} atendimento(s) no mês`, descricao: `${realizados} com cobertura de cuidadora` },
      { passo: 5, label: `Tipo de cobrança: ${tc}`, descricao },
      { passo: 6, label: `Resultado`, descricao: `R$ ${toNum(valorReceber).toFixed(2)}`, valor: valorReceber },
    ];

    logExplicacao({ operacao: 'explicarReceitaPrevista', cadeia, resultado: valorReceber });

    return resultadoSucesso('explicarReceitaPrevista', valorReceber, {
      competencia,
      paciente:     paciente.nome || paciente.id,
      tipoCobranca: tc,
      atendimentos: atendimentos.length,
      realizados,
      descricao,
      cadeia,
    }, observacoes);

  } catch (err) {
    logErro('explicarReceitaPrevista', err);
    return resultadoErro('explicarReceitaPrevista', CODIGOS_FE.FE031, err.message);
  }
};

// ─── Cadeia explicativa para custo de cuidadora ──────────────────────────────

/**
 * Explica o custo de uma cuidadora por plantão.
 * @param {{ nome, valor_plantao?, valor_diario?, percentual_encargos? }} cuidadora
 * @param {number} plantoesMes
 */
export const explicarCustoCuidadora = (cuidadora, plantoesMes = 1) => {
  try {
    const base     = toNum(cuidadora?.valor_plantao ?? cuidadora?.valor_diario);
    const encargos = toNum(cuidadora?.percentual_encargos);
    const unitario = calcCustoCuidadora(cuidadora);
    const total    = unitario * toNum(plantoesMes);

    const cadeia = [
      { passo: 1, label: 'Custo de Cuidadora', descricao: 'Cálculo do custo total incluindo encargos' },
      { passo: 2, label: `Cuidadora: ${cuidadora.nome || cuidadora.id}`, descricao: `ID: ${cuidadora.id}` },
      { passo: 3, label: `Valor base por plantão`, descricao: `R$ ${base.toFixed(2)} (valor_plantao ou valor_diario)` },
      { passo: 4, label: `Encargos: ${encargos}%`, descricao: `Fator: × ${(1 + encargos / 100).toFixed(4)}` },
      { passo: 5, label: `Custo unitário`, descricao: `R$ ${unitario.toFixed(2)}/plantão` },
      { passo: 6, label: `${plantoesMes} plantão(ões)`, descricao: `${plantoesMes} × R$ ${unitario.toFixed(2)}` },
      { passo: 7, label: 'Resultado', descricao: `R$ ${total.toFixed(2)}`, valor: total },
    ];

    logExplicacao({ operacao: 'explicarCustoCuidadora', cadeia, resultado: total });

    return resultadoSucesso('explicarCustoCuidadora', total, {
      cuidadora:    cuidadora.nome || cuidadora.id,
      valorBase:    base,
      encargos,
      custoUnitario: unitario,
      plantoesMes,
      cadeia,
    });

  } catch (err) {
    logErro('explicarCustoCuidadora', err);
    return resultadoErro('explicarCustoCuidadora', CODIGOS_FE.FE031, err.message);
  }
};

// ─── Cadeia explicativa para margem ──────────────────────────────────────────

/**
 * Explica o cálculo de margem bruta do período.
 * @param {Array} atendimentos
 * @param {number} despesasTotal
 * @param {string} competencia
 */
export const explicarMargem = (atendimentos = [], despesasTotal = 0, competencia = '—') => {
  try {
    const kpis = calcKPIsPeriodo(atendimentos, despesasTotal);

    const cadeia = [
      { passo: 1, label: 'Margem Bruta', descricao: 'Diferença entre receita bruta e custo direto das cuidadoras' },
      { passo: 2, label: `Competência ${competencia}`, descricao: `Referência: ${competencia}` },
      { passo: 3, label: `${atendimentos.length} atendimento(s)`, descricao: 'Base de cálculo' },
      { passo: 4, label: `Receita Bruta`, descricao: `R$ ${kpis.receitaBruta.toFixed(2)} (Σ atendimento.faturamento)` },
      { passo: 5, label: `Custo Total`, descricao: `R$ ${kpis.custoTotal.toFixed(2)} (Σ atendimento.custo_total)` },
      { passo: 6, label: `Margem Bruta = Receita - Custo`, descricao: `R$ ${kpis.receitaBruta.toFixed(2)} - R$ ${kpis.custoTotal.toFixed(2)}` },
      { passo: 7, label: `Resultado`, descricao: `R$ ${kpis.margemBruta.toFixed(2)} (${kpis.margemBrutaPercent.toFixed(1)}%)`, valor: kpis.margemBruta },
    ];

    if (despesasTotal > 0) {
      cadeia.push(
        { passo: 8, label: `Despesas Operacionais`, descricao: `R$ ${toNum(despesasTotal).toFixed(2)}` },
        { passo: 9, label: `Lucro Líquido = Margem - Despesas`, descricao: `R$ ${kpis.lucroLiquido.toFixed(2)} (${kpis.lucroLiquidoPercent.toFixed(1)}%)`, valor: kpis.lucroLiquido },
      );
    }

    logExplicacao({ operacao: 'explicarMargem', cadeia, resultado: kpis.margemBruta });

    return resultadoSucesso('explicarMargem', kpis.margemBruta, {
      competencia,
      atendimentos:       atendimentos.length,
      receitaBruta:       kpis.receitaBruta,
      custoTotal:         kpis.custoTotal,
      margemBruta:        kpis.margemBruta,
      margemBrutaPercent: kpis.margemBrutaPercent,
      despesasTotal,
      lucroLiquido:       kpis.lucroLiquido,
      lucroLiquidoPercent: kpis.lucroLiquidoPercent,
      cadeia,
    }, kpis.observacoes);

  } catch (err) {
    logErro('explicarMargem', err);
    return resultadoErro('explicarMargem', CODIGOS_FE.FE031, err.message);
  }
};

// ─── Cadeia explicativa para fluxo de caixa ──────────────────────────────────

/**
 * Explica a composição do fluxo de caixa de um mês.
 * @param {{ entradas, entradasPrevisto, saidasPagamentos, saidasAdiantamentos, saidasDespesas, saidas, saldo }} fluxoMes
 * @param {string} competencia
 */
export const explicarFluxoCaixa = (fluxoMes, competencia = '—') => {
  try {
    const cadeia = [
      { passo: 1, label: 'Fluxo de Caixa', descricao: `Composição do fluxo do mês ${competencia}` },
      { passo: 2, label: `Entradas Realizadas`, descricao: `R$ ${toNum(fluxoMes.entradas).toFixed(2)} (total_recebido de clientes)` },
      { passo: 3, label: `Entradas Previstas`, descricao: `R$ ${toNum(fluxoMes.entradasPrevisto).toFixed(2)} (valor_receber de clientes)` },
      { passo: 4, label: `Saídas: Pagamentos`, descricao: `R$ ${toNum(fluxoMes.saidasPagamentos).toFixed(2)} (cuidadoras)` },
      { passo: 5, label: `Saídas: Adiantamentos`, descricao: `R$ ${toNum(fluxoMes.saidasAdiantamentos).toFixed(2)}` },
      { passo: 6, label: `Saídas: Despesas`, descricao: `R$ ${toNum(fluxoMes.saidasDespesas).toFixed(2)} (operacionais)` },
      { passo: 7, label: `Total Saídas`, descricao: `R$ ${toNum(fluxoMes.saidas).toFixed(2)}` },
      { passo: 8, label: `Saldo = Entradas - Saídas`, descricao: `R$ ${toNum(fluxoMes.entradas).toFixed(2)} - R$ ${toNum(fluxoMes.saidas).toFixed(2)}`, valor: fluxoMes.saldo },
    ];

    logExplicacao({ operacao: 'explicarFluxoCaixa', cadeia, resultado: fluxoMes.saldo });

    return resultadoSucesso('explicarFluxoCaixa', fluxoMes.saldo, {
      competencia,
      ...fluxoMes,
      cadeia,
    });

  } catch (err) {
    logErro('explicarFluxoCaixa', err);
    return resultadoErro('explicarFluxoCaixa', CODIGOS_FE.FE031, err.message);
  }
};

// ─── Dispatcher ──────────────────────────────────────────────────────────────

/**
 * API unificada de explicação.
 * @param {'receita_prevista'|'custo_cuidadora'|'margem'|'fluxo_caixa'} operacao
 * @param {Record<string, *>} contexto
 */
export const explicar = (operacao, contexto = {}) => {
  switch (operacao) {
    case 'receita_prevista':
      return explicarReceitaPrevista(contexto.paciente, contexto.atendimentos, contexto.competencia, contexto.diasMes);
    case 'custo_cuidadora':
      return explicarCustoCuidadora(contexto.cuidadora, contexto.plantoesMes);
    case 'margem':
      return explicarMargem(contexto.atendimentos, contexto.despesasTotal, contexto.competencia);
    case 'fluxo_caixa':
      return explicarFluxoCaixa(contexto.fluxoMes, contexto.competencia);
    default:
      return resultadoErro('explicar', CODIGOS_FE.FE031, `Operação "${operacao}" não tem explicação disponível`);
  }
};
