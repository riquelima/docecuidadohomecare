/**
 * financialEngine/index.js
 * Singleton do FinancialEngine — ponto de entrada único.
 *
 * Dependências internas (em ordem topológica):
 *   errorCodes (leaf) ← logger (leaf)
 *     ← calculator ← validator
 *       ← projection ← explainer ← events ← resolver
 *         ← index (este arquivo)
 *
 * NOTA (FASE 3 — CACHE FOUNDATION, Night Shift, 26/08/2026): `events.js`
 * ganhou uma dependência DINÂMICA (import() lazy, dentro de função, nunca
 * estática no topo do módulo) de `resolver.js`, só para chamar
 * `invalidarCacheFE()` ao consumir PagamentoEfetuado/RecebimentoEfetuado/
 * EscalaGerada. Não inverte a ordem topológica acima em termos de grafo
 * ESM estático (resolver.js continua livre para depender de events.js sem
 * risco de ciclo) — ver comentário de `_invalidarCacheFinanceiro` em
 * events.js para o detalhe completo.
 *
 * NUNCA importar EscalaEngine, BRE ou OSE aqui — motores são independentes.
 */

import { resultadoSucesso, resultadoErro, CODIGOS_FE, toNum } from './errorCodes.js';
import { logInfo, logErro } from './logger.js';
import {
  calcReceitaBruta,
  calcCustoTotalAtendimentos,
  calcMargemBruta,
  calcLucroLiquido,
  calcEBITDA,
  calcKPIsPeriodo,
  calcValorReceber,
  calcCustoCuidadora,
  calcSaldoPagar,
  calcStatusPagamento,
  calcularNovoSaldoPagamento,
  calcAReceberAdiantamento,
  calcSalarioPorShifts,
  calcImpostosEstimados,
  calcFluxoCaixaMes,
  calcFluxoCaixaAcumulado,
  calcSaldosAberto,
  calcMargemPorPaciente,
  calcMargemPorCuidadora,
  calcIndicadoresReceita,
  calcMargemMensalPercent,
} from './calculator.js';
import { simular } from './projection.js';
import { explicar } from './explainer.js';
import {
  publicarReceitaPrevistaAtualizada,
  publicarFluxoCaixaAtualizado,
  publicarMargemAtualizada,
  registrarConsumidores as _registrarConsumidores,
  consumidoresRegistrados,
} from './events.js';
import {
  resolverAtendimentosMes,
  resolverAtendimentosMesExpandido,
  resolverRecebimentosMes,
  resolverPagamentosMes,
  resolverAdiantamentosPeriodo,
  resolverDespesasPeriodo,
  resolverSaldosAberto,
  resolverAliquotaImposto,
  invalidarCacheFE,
  statusResolver,
  filtroMes,
} from './resolver.js';
import { format, subMonths, startOfMonth, endOfMonth } from 'date-fns';
import { ptBR } from 'date-fns/locale';

// ─── Classe FinancialEngine ───────────────────────────────────────────────────

class FinancialEngine {
  constructor() {
    this._inicializado = false;
    logInfo('FinancialEngine instanciado');
  }

  // ─── INICIALIZAÇÃO ───────────────────────────────────────────────────────

  /**
   * Registra consumidores de Domain Events no DomainEventBus.
   * A0.1: exposto como registrarConsumidores() para uniformidade com ce/wfe.
   * Idempotente: chamadas duplicadas são ignoradas pelo guard em events.js.
   * @param {Object} [handlers] — callbacks opcionais; padrão = handlers de logging
   */
  async registrarConsumidores(handlers = {}) {
    await _registrarConsumidores(handlers);
  }

  // ─── API: RECEITA ────────────────────────────────────────────────────────

  /**
   * Calcula receita bruta de um conjunto de atendimentos.
   * @param {Array} atendimentos
   */
  calcularReceita(atendimentos = []) {
    const inicio = performance.now();
    try {
      const receitaBruta = calcReceitaBruta(atendimentos);
      const custoTotal   = calcCustoTotalAtendimentos(atendimentos);
      const margem       = calcMargemBruta(receitaBruta, custoTotal);
      const tempo        = Math.round(performance.now() - inicio);

      return resultadoSucesso('calcularReceita', receitaBruta, {
        receitaBruta,
        custoTotal,
        margemBruta:        margem.valor,
        margemBrutaPercent: margem.percentual,
        numAtendimentos:    atendimentos.length,
        tempo,
      });
    } catch (err) {
      logErro('calcularReceita', err);
      return resultadoErro('calcularReceita', CODIGOS_FE.FEW001, err.message);
    }
  }

  /**
   * Calcula valor a receber de um paciente no mês.
   * @param {Object} paciente
   * @param {Array} atendimentos — atendimentos do paciente no período
   * @param {number} diasMes
   */
  calcularReceitaPaciente(paciente, atendimentos = [], diasMes = 30) {
    const inicio = performance.now();
    try {
      const { valorReceber, descricao, realizados, observacoes } =
        calcValorReceber(paciente, atendimentos, diasMes);
      const tempo = Math.round(performance.now() - inicio);

      return resultadoSucesso('calcularReceitaPaciente', valorReceber, {
        paciente: paciente.nome || paciente.id,
        tipoCobranca: paciente.tipo_cobranca || paciente.forma_cobranca,
        valorReceber,
        descricao,
        realizados,
        diasMes,
        tempo,
      }, observacoes);
    } catch (err) {
      logErro('calcularReceitaPaciente', err);
      return resultadoErro('calcularReceitaPaciente', CODIGOS_FE.FEW001, err.message);
    }
  }

  // ─── API: PAGAMENTO ──────────────────────────────────────────────────────

  /**
   * Calcula custo e saldo de pagamento de uma cuidadora.
   * @param {Object} cuidadora
   * @param {number} totalAdiantado
   * @param {number} totalPago
   */
  calcularPagamento(cuidadora, totalAdiantado = 0, totalPago = 0) {
    const inicio = performance.now();
    try {
      const custoUnitario = calcCustoCuidadora(cuidadora);
      const tempo         = Math.round(performance.now() - inicio);

      return resultadoSucesso('calcularPagamento', custoUnitario, {
        cuidadora:    cuidadora.nome || cuidadora.id,
        custoUnitario,
        totalAdiantado: toNum(totalAdiantado),
        totalPago:      toNum(totalPago),
        saldoPagar:     calcSaldoPagar(custoUnitario, totalAdiantado, totalPago),
        status:         calcStatusPagamento(calcSaldoPagar(custoUnitario, totalAdiantado, totalPago), totalPago),
        tempo,
      });
    } catch (err) {
      logErro('calcularPagamento', err);
      return resultadoErro('calcularPagamento', CODIGOS_FE.FEW001, err.message);
    }
  }

  /**
   * Recalcula saldo e status de um registro de pagamento existente.
   * @param {number} totalAtendimentos
   * @param {number} totalAdiantado
   * @param {number} totalPago
   */
  calcularSaldoPagamento(totalAtendimentos, totalAdiantado = 0, totalPago = 0) {
    const saldo  = calcSaldoPagar(totalAtendimentos, totalAdiantado, totalPago);
    const status = calcStatusPagamento(saldo, totalPago);
    return resultadoSucesso('calcularSaldoPagamento', saldo, { saldo, status, totalAtendimentos, totalAdiantado, totalPago });
  }

  // ─── API: COMPETÊNCIA ────────────────────────────────────────────────────

  /**
   * Calcula KPIs de uma competência (mês).
   * Requer dados já carregados (atendimentos, despesas).
   * @param {Array} atendimentos
   * @param {number} despesasTotal
   * @param {number|null} aliquotaImposto
   */
  calcularCompetencia(atendimentos = [], despesasTotal = 0, aliquotaImposto = null) {
    const inicio = performance.now();
    try {
      const kpis = calcKPIsPeriodo(atendimentos, despesasTotal, aliquotaImposto);
      const tempo = Math.round(performance.now() - inicio);
      return resultadoSucesso('calcularCompetencia', kpis.margemBruta, { ...kpis, tempo });
    } catch (err) {
      logErro('calcularCompetencia', err);
      return resultadoErro('calcularCompetencia', CODIGOS_FE.FEW001, err.message);
    }
  }

  // ─── API: FLUXO DE CAIXA ─────────────────────────────────────────────────

  /**
   * Calcula fluxo de caixa para um período.
   * TASK-FIN-026: os 4 arrays chegam sempre já pré-filtrados pelo período
   * pelo chamador (real, via `data_criacao`/`data` — nunca mais o campo
   * legado `mes`). `mesKey`/`mesLabel` são só chave/rótulo de agrupamento.
   * @param {Array} recebimentos — já filtrados pelo período
   * @param {Array} pagamentos — já filtrados pelo período
   * @param {Array} adiantamentos — já filtrados pelo período
   * @param {Array} despesas — já filtradas pelo período
   * @param {string} mesKey — chave de agrupamento para exibição
   * @param {string} mesLabel — label de exibição
   */
  calcularFluxoCaixa(recebimentos, pagamentos, adiantamentos, despesas, mesKey, mesLabel) {
    const inicio = performance.now();
    try {
      const resultado = calcFluxoCaixaMes(recebimentos, pagamentos, adiantamentos, despesas, mesKey, mesLabel);
      const tempo     = Math.round(performance.now() - inicio);
      return resultadoSucesso('calcularFluxoCaixa', resultado.saldo, { ...resultado, tempo });
    } catch (err) {
      logErro('calcularFluxoCaixa', err);
      return resultadoErro('calcularFluxoCaixa', CODIGOS_FE.FEW001, err.message);
    }
  }

  /**
   * Calcula série de fluxo com acumulado.
   * @param {Array<{saldo: number}>} serie
   */
  calcularFluxoAcumulado(serie) {
    return calcFluxoCaixaAcumulado(serie);
  }

  // ─── API: MARGEM ─────────────────────────────────────────────────────────

  /**
   * Calcula margem bruta.
   * @param {number} receitaBruta
   * @param {number} custoTotal
   */
  calcularMargem(receitaBruta, custoTotal) {
    const { valor, percentual } = calcMargemBruta(receitaBruta, custoTotal);
    return resultadoSucesso('calcularMargem', valor, { valor, percentual, receitaBruta, custoTotal });
  }

  /**
   * Margem por paciente.
   */
  calcularMargemPaciente(faturamento, custo) {
    const r = calcMargemPorPaciente(faturamento, custo);
    return resultadoSucesso('calcularMargemPaciente', r.margem, r);
  }

  /**
   * Margem por cuidadora.
   */
  calcularMargemCuidadora(faturamentoGerado, custo) {
    const r = calcMargemPorCuidadora(faturamentoGerado, custo);
    return resultadoSucesso('calcularMargemCuidadora', r.margem, r);
  }

  // ─── API: LUCRO ──────────────────────────────────────────────────────────

  /**
   * Calcula lucro líquido.
   * @param {number} margemBruta
   * @param {number} despesasTotal
   * @param {number} receitaBruta — para percentual
   */
  calcularLucro(margemBruta, despesasTotal, receitaBruta) {
    const { valor, percentual } = calcLucroLiquido(margemBruta, despesasTotal, receitaBruta);
    return resultadoSucesso('calcularLucro', valor, { valor, percentual, margemBruta, despesasTotal });
  }

  // ─── API: EBITDA ─────────────────────────────────────────────────────────

  /**
   * Calcula EBITDA simplificado para Home Care.
   */
  calcularEBITDA(receitaBruta, custoTotal, despesasAdmin = 0) {
    const r = calcEBITDA(receitaBruta, custoTotal, despesasAdmin);
    return resultadoSucesso('calcularEBITDA', r.valor, r);
  }

  // ─── API: SIMULAÇÃO ──────────────────────────────────────────────────────

  /**
   * Simula cenários financeiros.
   * Resultado apenas em memória.
   * @param {'reajuste'|'novo_paciente'|'encerramento'|'alteracao_escala'|'alteracao_custo'} cenario
   * @param {Record<string, *>} params
   */
  simular(cenario, params = {}) {
    return simular(cenario, params);
  }

  // ─── API: CANCELAMENTO / RESCISÃO (BUGFIX-002, P0-5) ────────────────────
  //
  // `calcularAcertosCancelamento`, `projetarReceita` e `recalcularPagamento`
  // eram chamados por workflowExecutor.js mas NUNCA existiram nesta classe
  // (grep confirmou) — todas as três chamadas eram sempre no-ops silenciosos
  // (`fe.metodo?.(...)` retornando `undefined`, ou lançando "is not a
  // function" engolido por try/catch). Implementados abaixo com dados REAIS,
  // reaproveitando os mesmos primitivos de cálculo já usados no resto do
  // motor — nenhuma regra de negócio nova foi inventada (ex.: nenhuma multa
  // percentual é calculada, pois não existe hoje nenhuma configuração desse
  // tipo no sistema); o valor retornado é sempre rastreável a dados reais.

  /**
   * Calcula os acertos financeiros pendentes associados ao cancelamento ou
   * encerramento de um contrato: soma o saldo em aberto (recebimentos do
   * paciente ainda não totalmente recebidos) — a informação mínima que o
   * workflow de cancelamento precisa para não fechar o contrato "no escuro"
   * financeiramente.
   * @param {Object} params
   * @param {string} [params.contratoId]
   * @param {string} [params.pacienteId] — evita 1 consulta extra se já conhecido
   * @param {string} [params.motivo] — 'cancelamento'|'obito'|'alta'|... (rótulo, não afeta o cálculo)
   */
  async calcularAcertosCancelamento({ contratoId, pacienteId, motivo = null } = {}) {
    const inicio = performance.now();
    try {
      if (!contratoId && !pacienteId) {
        return resultadoErro('calcularAcertosCancelamento', CODIGOS_FE.FE001, 'contratoId ou pacienteId é obrigatório para calcular acertos');
      }
      const { default: pb } = await import('@/lib/pocketbaseClient');
      let pid = pacienteId || null;
      if (!pid) {
        const contrato = await pb.collection('contratos').getOne(contratoId, { fields: 'id,paciente_id', $autoCancel: false });
        pid = contrato?.paciente_id || null;
      }
      if (!pid) {
        return resultadoErro('calcularAcertosCancelamento', CODIGOS_FE.FE005, 'Não foi possível determinar o paciente do contrato para calcular acertos');
      }
      const page = await pb.collection('recebimentos_clientes').getList(1, 500, {
        filter: `paciente_id="${pid}" && status!="recebido"`,
        fields: 'id,saldo_receber,valor_faturado,valor_recebido,status,mes',
        $autoCancel: false,
      });
      const saldoPendente = page.items.reduce((sum, r) => sum + toNum(r.saldo_receber), 0);
      const tempo = Math.round(performance.now() - inicio);
      return resultadoSucesso('calcularAcertosCancelamento', saldoPendente, {
        contratoId: contratoId || null,
        pacienteId: pid,
        motivo,
        saldoPendente,
        recebimentosPendentes: page.items.length,
        detalheRecebimentos: page.items,
        tempo,
      });
    } catch (err) {
      logErro('calcularAcertosCancelamento', err);
      return resultadoErro('calcularAcertosCancelamento', CODIGOS_FE.FEW001, err.message);
    }
  }

  /**
   * Projeta a receita esperada de um paciente para os próximos N meses,
   * a partir do `valor_diario` cadastrado — usado na etapa de projeção de
   * receita da Implantação de Paciente. Reaproveita `projetar()` (já
   * existente) para o cálculo da série.
   * @param {Object} params
   * @param {Object} params.paciente
   * @param {number} [params.meses]
   * @param {string} [params.startDate]
   */
  projetarReceita({ paciente, meses = 1, startDate = null } = {}) {
    const inicio = performance.now();
    try {
      if (!paciente) {
        return resultadoErro('projetarReceita', CODIGOS_FE.FE001, 'Paciente é obrigatório para projeção de receita');
      }
      const valorDiario = toNum(paciente.valor_diario ?? paciente.valorDiario);
      if (!valorDiario) {
        return resultadoErro('projetarReceita', CODIGOS_FE.FE005, 'Paciente sem valor_diario configurado — projeção indisponível');
      }
      const diasMes     = 30;
      const receitaBase = valorDiario * diasMes;
      const projecao     = this.projetar(receitaBase, meses, 0);
      const tempo        = Math.round(performance.now() - inicio);
      return resultadoSucesso('projetarReceita', projecao.valor, {
        paciente:    paciente.nome || paciente.id,
        receitaBase,
        meses,
        startDate,
        serie:       projecao.detalhes?.projecao || [],
        tempo,
      });
    } catch (err) {
      logErro('projetarReceita', err);
      return resultadoErro('projetarReceita', CODIGOS_FE.FEW001, err.message);
    }
  }

  /**
   * Recalcula total_pago/saldo_pagar/status de um registro de
   * `pagamentos_cuidadoras` a partir do somatório real de
   * `historico_pagamentos` vinculado — mesma lógica já usada (duplicada) em
   * `usePagamentos.js#recalculateParentPagamento`, centralizada aqui para
   * que o workflow REGISTRO_PAGAMENTO também consiga mantê-la consistente.
   * @param {string} pagamentoId
   */
  async recalcularPagamento(pagamentoId) {
    const inicio = performance.now();
    try {
      if (!pagamentoId) {
        return resultadoErro('recalcularPagamento', CODIGOS_FE.FE001, 'pagamentoId é obrigatório');
      }
      const { default: pb } = await import('@/lib/pocketbaseClient');
      const pagamento = await pb.collection('pagamentos_cuidadoras').getOne(pagamentoId, { $autoCancel: false });
      const historico  = await pb.collection('historico_pagamentos').getFullList({
        filter: `pagamento_id="${pagamentoId}"`,
        $autoCancel: false,
      });
      const totalPago = historico.reduce((sum, h) => sum + toNum(h.valor_pagamento), 0);
      // PAG-SALDO-001 (GL-003 Fase 2A — Opção A, 2026-08-22): o total devido
      // é invariante entre recomputos (saldo_pagar + total_pago não muda, só
      // a distribuição entre os dois campos) e é reconstruído do próprio
      // registro, JAMAIS de total_atendimentos (contagem de turnos, nunca
      // dinheiro — causa raiz confirmada na auditoria PAG-SALDO-001).
      const totalDevido = toNum(pagamento.saldo_pagar || 0) + toNum(pagamento.total_pago || 0);
      const saldo     = calcularNovoSaldoPagamento(totalDevido, totalPago);
      const status    = calcStatusPagamento(saldo, totalPago);
      await pb.collection('pagamentos_cuidadoras').update(pagamentoId, {
        total_pago:  totalPago,
        saldo_pagar: saldo,
        status,
      }, { $autoCancel: false });
      const tempo = Math.round(performance.now() - inicio);
      return resultadoSucesso('recalcularPagamento', totalPago, {
        pagamentoId, totalPago, saldoPagar: saldo, status,
        historicoContado: historico.length, tempo,
      });
    } catch (err) {
      logErro('recalcularPagamento', err);
      return resultadoErro('recalcularPagamento', CODIGOS_FE.FEW001, err.message);
    }
  }

  // ─── API: PROJEÇÃO ───────────────────────────────────────────────────────

  /**
   * Projeta receita dos próximos N meses com base no mês de referência.
   * @param {number} receitaBase — receita do mês base
   * @param {number} meses — horizonte em meses
   * @param {number} taxaCrescimento — percentual mensal esperado (ex: 2 para 2%)
   */
  projetar(receitaBase, meses = 6, taxaCrescimento = 0) {
    const inicio = performance.now();
    try {
      const fator = 1 + toNum(taxaCrescimento) / 100;
      const projecao = [];
      let valor = toNum(receitaBase);

      for (let i = 1; i <= meses; i++) {
        valor = valor * fator;
        const d = new Date();
        d.setMonth(d.getMonth() + i);
        projecao.push({
          mes:   format(d, 'MM/yyyy'),
          label: format(d, "MMM/yy", { locale: ptBR }),
          receitaProjectada: Math.round(valor * 100) / 100,
        });
      }

      const tempo = Math.round(performance.now() - inicio);
      return resultadoSucesso('projetar', valor, { projecao, meses, taxaCrescimento, receitaBase, tempo });
    } catch (err) {
      logErro('projetar', err);
      return resultadoErro('projetar', CODIGOS_FE.FEW001, err.message);
    }
  }

  // ─── API: EXPLAINABILITY ─────────────────────────────────────────────────

  /**
   * Explica o raciocínio de uma operação financeira com cadeia de passos.
   * @param {'receita_prevista'|'custo_cuidadora'|'margem'|'fluxo_caixa'} operacao
   * @param {Record<string, *>} contexto
   */
  explicar(operacao, contexto = {}) {
    return explicar(operacao, contexto);
  }

  // ─── API: DOMAIN EVENTS ──────────────────────────────────────────────────

  async publicarReceitaAtualizada(payload)     { return publicarReceitaPrevistaAtualizada(payload); }
  async publicarFluxoAtualizado(payload)       { return publicarFluxoCaixaAtualizado(payload); }
  async publicarMargemAtualizada(payload)      { return publicarMargemAtualizada(payload); }
  // TASK-AUD-006: publicarConsolidacaoMensalAtualizada removida (evento sem
  // publicadores após eliminação do fluxo legado de consolidação mensal).

  // ─── API: RESOLVER (acesso a dados) ──────────────────────────────────────

  resolverAtendimentosMes(mes, extraFields)       { return resolverAtendimentosMes(mes, extraFields); }
  resolverAtendimentosMesExpandido(mes)            { return resolverAtendimentosMesExpandido(mes); }
  resolverRecebimentosMes(mes)                     { return resolverRecebimentosMes(mes); }
  resolverPagamentosMes(mes)                       { return resolverPagamentosMes(mes); }
  resolverAdiantamentosPeriodo(start, end)          { return resolverAdiantamentosPeriodo(start, end); }
  resolverDespesasPeriodo(start, end)               { return resolverDespesasPeriodo(start, end); }
  resolverSaldosAberto()                            { return resolverSaldosAberto(); }
  resolverAliquotaImposto()                         { return resolverAliquotaImposto(); }
  filtroMes(mes)                                    { return filtroMes(mes); }
  invalidarCache(prefix)                            { return invalidarCacheFE(prefix); }

  // ─── API: STATUS ─────────────────────────────────────────────────────────

  /**
   * Status diagnóstico do motor.
   */
  status() {
    return {
      motor:         'FinancialEngine',
      versao:        '1.1.0',
      sprint:        'A0.1',
      inicializado:  this._inicializado,
      consumidoresRegistrados: consumidoresRegistrados(),
      resolver:      statusResolver(),
      calculosAtivos: [
        'calcularReceita', 'calcularReceitaPaciente', 'calcularPagamento',
        'calcularSaldoPagamento', 'calcularCompetencia', 'calcularFluxoCaixa',
        'calcularFluxoAcumulado', 'calcularMargem', 'calcularMargemPaciente',
        'calcularMargemCuidadora', 'calcularLucro', 'calcularEBITDA',
        'simular', 'projetar', 'explicar',
        // BUGFIX-002 (P0-5):
        'calcularAcertosCancelamento', 'projetarReceita', 'recalcularPagamento',
      ],
    };
  }
}

// ─── Singleton ────────────────────────────────────────────────────────────────

export const fe = new FinancialEngine();
export default fe;

// ─── Re-exports convenientes ─────────────────────────────────────────────────

export {
  // errorCodes
  CODIGOS_FE,
  resultadoSucesso,
  resultadoErro,
  criarObservacao,
  toNum,
} from './errorCodes.js';

export {
  // calculator (funções puras — uso direto em hooks existentes)
  calcReceitaBruta,
  calcCustoTotalAtendimentos,
  calcValorReceber,
  calcCustoCuidadora,
  // TASK-PAG-001: consolidado de escalaShared.js — fonte única de custo por vínculo
  custoDoVinculo,
  resolverCustoPlantao,
  acharVinculo,
  // TASK-PAG-002: versões estruturadas (resultado {sucesso,valor,erro}) — para
  // consumidores que precisam tratar duplicidade/ausência de valor explicitamente
  resolverVinculoAtivo,
  resolverCustoPlantaoDetalhado,
  calcSaldoPagar,
  calcStatusPagamento,
  calcularNovoSaldoPagamento,
  calcAReceberAdiantamento,
  calcSalarioPorShifts,
  calcMargemBruta,
  calcLucroLiquido,
  calcEBITDA,
  calcImpostosEstimados,
  calcFluxoCaixaMes,
  calcFluxoCaixaAcumulado,
  calcKPIsPeriodo,
  calcSaldosAberto,
  calcMargemPorPaciente,
  calcMargemPorCuidadora,
  calcIndicadoresReceita,
  calcMargemMensalPercent,
} from './calculator.js';

export {
  // projection
  simular,
  simularReajusteContrato,
  simularNovoPaciente,
  simularEncerramento,
  simularAlteracaoEscala,
  simularAlteracaoCusto,
} from './projection.js';

export {
  // explainer
  explicar,
  explicarReceitaPrevista,
  explicarCustoCuidadora,
  explicarMargem,
  explicarFluxoCaixa,
} from './explainer.js';

export {
  // resolver
  filtroMes,
  resolverAtendimentosMes,
  resolverAtendimentosMesExpandido,
  resolverRecebimentosMes,
  resolverPagamentosMes,
  resolverSaldosAberto,
  resolverAliquotaImposto,
  invalidarCacheFE,
} from './resolver.js';
