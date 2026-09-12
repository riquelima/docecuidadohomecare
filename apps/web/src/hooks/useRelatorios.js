
import { useState, useCallback } from 'react';
import { format, endOfMonth } from 'date-fns';
// A0.3: DAL — acesso via services
import * as pacientesSvc from '@/services/pacientesService';
import * as cuidadorasSvc from '@/services/cuidadorasService';
import * as atendSvc from '@/services/atendimentosService';
import * as alertasSvc from '@/services/alertasService';
import { adiantamentos as adiantSvc, pagamentos as pagSvc } from '@/services/financeiroService';
// F1.1 — FinancialEngine: todos os cálculos financeiros delegados ao motor central
// TASK-PAG-003: resolverVinculoAtivo/resolverCustoPlantaoDetalhado/resolverCustoPlantao
// substituem calcCustoCuidadora no ramo de fallback (sem snapshot) — regra oficial única.
import {
  calcReceitaBruta,
  calcCustoTotalAtendimentos,
  calcMargemBruta,
  calcLucroLiquido,
  calcSaldoPagar,
  calcMargemPorPaciente,
  calcMargemPorCuidadora,
  calcImpostosEstimados,
  resolverVinculoAtivo,
  resolverCustoPlantaoDetalhado,
  resolverCustoPlantao,
} from '@/services/financialService';

// TASK-PAG-003: resolve o custo de um turno usando a regra oficial de vínculo
// (resolverVinculoAtivo → resolverCustoPlantaoDetalhado → resolverCustoPlantao).
// Usado exclusivamente no ramo de fallback (atendimento sem snapshot de
// remuneração). Nunca recalcula direto do cadastro-base: o cadastro-base só é
// alcançado internamente por resolverCustoPlantaoDetalhado, como fallback do
// próprio vínculo. FE006/FE007 são reportados via console.warn (não
// escondidos), sem interromper o relatório (fail-open).
const resolverCustoTurnoOficial = (vinculos, cuidadora, pacienteId, turno, dataReferencia) => {
  if (!cuidadora) return 0;
  const vincResult = resolverVinculoAtivo(vinculos, cuidadora.id, pacienteId, dataReferencia);
  if (!vincResult.sucesso) {
    console.warn(`[useRelatorios] ${vincResult.erro.codigo}: ${vincResult.erro.mensagem}`);
  }
  const vinculo = vincResult.sucesso ? vincResult.valor : null;

  const detalhado = resolverCustoPlantaoDetalhado({ vinculo, cuidadora, turno });
  if (!detalhado.sucesso) {
    console.warn(`[useRelatorios] ${detalhado.erro.codigo}: ${detalhado.erro.mensagem}`);
  }

  return resolverCustoPlantao({ vinculo, cuidadora, turno });
};

export const useRelatorios = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const getMonthDateRange = (monthStr) => {
    const [year, month] = monthStr.split('-');
    const startDate = new Date(year, parseInt(month) - 1, 1);
    const endDate = endOfMonth(startDate);
    return {
      start: format(startDate, 'yyyy-MM-dd'),
      end: format(endDate, 'yyyy-MM-dd')
    };
  };

  const fetchResumoMensal = useCallback(async (mes) => {
    setLoading(true);
    setError(null);
    try {
      const { start, end } = getMonthDateRange(mes);
      const filterStr = `data >= "${start} 00:00:00" && data <= "${end} 23:59:59"`;

      // PERF-006: 1 req HTTP; limite 5000 cobre 1 mês (1.000 pac × 30 dias). A0.3: via services
      // TASK-PAG-003: vínculos ativos carregados junto (1 query extra), usados
      // apenas no ramo de fallback (atendimento sem snapshot de remuneração).
      const [atendimentos, alertas, vinculos] = await Promise.all([
        atendSvc.listar(5000, {
          filter: filterStr,
          expand: 'paciente_id,cuidadora_diurno_id,cuidadora_noturno_id',
        }),
        alertasSvc.listarPorPeriodo(start, end),
        cuidadorasSvc.listarVinculos({ filter: 'ativo = true' }).catch(() => []),
      ]);

      // F1.1: FIN-001, FIN-002 → calcReceitaBruta / calcCustoTotalAtendimentos
      const receita = calcReceitaBruta(atendimentos);
      const custo   = calcCustoTotalAtendimentos(atendimentos);

      // F1.1: FIN-003, FIN-004 → calcMargemBruta
      const margemObj  = calcMargemBruta(receita, custo);
      const margem     = margemObj.valor;
      const margemPercent = margemObj.percentual;

      // F1.1: FIN-028 → calcImpostosEstimados (alíquota configurável, fallback 15% documentado)
      const impostosObj = calcImpostosEstimados(receita, null);

      // F1.1: FIN-005, FIN-006 → calcLucroLiquido
      const lucroObj = calcLucroLiquido(margem, impostosObj.valor, receita);
      const lucro    = lucroObj.valor;

      // Agregação por paciente e cuidadora (somente acumulação de campos — sem regra de negócio)
      const pacMap = new Map();
      const cuiMap = new Map();

      atendimentos.forEach(a => {
        const fat = a.faturamento || 0;
        const cus = a.custo_total || 0;

        // Paciente aggregating
        if (a.expand?.paciente_id) {
          const p = a.expand.paciente_id;
          if (!pacMap.has(p.id)) pacMap.set(p.id, { nome: p.nome, faturamento: 0, custo: 0, atendimentos: 0 });
          const currP = pacMap.get(p.id);
          currP.faturamento += fat;
          currP.custo += cus;
          currP.atendimentos += 1;
        }

        // Cuidadora aggregating — TASK-PAG-003: regra oficial de vínculo no fallback
        const processCui = (cId, cData, valorSnapshot, faturamentoShare, turno) => {
          if (!cId || !cData) return;
          if (!cuiMap.has(cId)) cuiMap.set(cId, { nome: cData.nome, faturamentoGerado: 0, custo: 0, turnos: 0, _plantoes: new Set() });
          const currC = cuiMap.get(cId);
          currC.faturamentoGerado += faturamentoShare;
          // HML-Financeiro-1: plantão = Cuidadora+Data+Turno, nunca por
          // registro/paciente. Sem dedup aqui, um turno com 2 pacientes no
          // mesmo dia contaria 2 plantões e pagaria 2x o custo do turno.
          const chavePlantao = `${a.data}|${turno}`;
          if (!currC._plantoes.has(chavePlantao)) {
            currC._plantoes.add(chavePlantao);
            currC.turnos += 1;
            // F1.1/TASK-PAG-003: FIN-009 → snapshot tem prioridade; fallback usa a
            // cadeia oficial de vínculo (data do atendimento, nunca hoje).
            currC.custo += (valorSnapshot != null && valorSnapshot > 0)
              ? valorSnapshot
              : resolverCustoTurnoOficial(vinculos, cData, a.paciente_id, turno, a.data);
          }
        };

        const hasDiurno = !!a.cuidadora_diurno_id;
        const hasNoturno = !!a.cuidadora_noturno_id;
        const fatShare = fat / ((hasDiurno && hasNoturno) ? 2 : 1);

        processCui(a.cuidadora_diurno_id, a.expand?.cuidadora_diurno_id, a.valor_pago_diurno, fatShare, 'diurno');
        processCui(a.cuidadora_noturno_id, a.expand?.cuidadora_noturno_id, a.valor_pago_noturno, fatShare, 'noturno');
      });

      // F1.1: FIN-029 → calcMargemPorPaciente
      const topPatients = Array.from(pacMap.values())
        .map(p => ({ ...p, ...calcMargemPorPaciente(p.faturamento, p.custo) }))
        .sort((a, b) => b.faturamento - a.faturamento)
        .slice(0, 5);

      // F1.1: FIN-030, FIN-031 → calcMargemPorCuidadora
      const topCaregivers = Array.from(cuiMap.values())
        .map(({ _plantoes, ...c }) => ({ ...c, ...calcMargemPorCuidadora(c.faturamentoGerado, c.custo) }))
        .sort((a, b) => b.custo - a.custo)
        .slice(0, 5);

      return {
        type: 'resumo_mensal',
        metrics: { receita, custo, margem, margemPercent, lucro },
        topPatients,
        topCaregivers,
        alertas: alertas.slice(0, 10) // Top 10 alerts
      };
    } catch (err) {
      console.error('Error fetching resumo mensal:', err);
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchRelatorioPaciente = useCallback(async (paciente_id, mes) => {
    setLoading(true);
    setError(null);
    try {
      // A0.3: via service
      const paciente = await pacientesSvc.buscarPorId(paciente_id);

      const { start, end } = getMonthDateRange(mes);
      const filterStr = `paciente_id = "${paciente_id}" && data >= "${start} 00:00:00" && data <= "${end} 23:59:59"`;

      // PERF-006b: bounded por paciente + mês. A0.3: via service
      const atendimentos = await atendSvc.listar(200, {
        filter: filterStr,
        sort: 'data',
        expand: 'cuidadora_diurno_id,cuidadora_noturno_id',
      });

      // F1.1: FIN-001, FIN-002, FIN-029 → FinancialEngine.calculator
      const faturamento = calcReceitaBruta(atendimentos);
      const custo       = calcCustoTotalAtendimentos(atendimentos);
      const margemObj   = calcMargemPorPaciente(faturamento, custo);

      return {
        type: 'por_paciente',
        paciente,
        atendimentos,
        metrics: {
          totalAtendimentos: atendimentos.length,
          faturamento,
          custo,
          margem:       margemObj.margem,
          margemPercent: margemObj.margemPercent,
        }
      };
    } catch (err) {
      console.error('Error fetching relatorio paciente:', err);
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchRelatorioCuidadora = useCallback(async (cuidadora_id, mes) => {
    setLoading(true);
    setError(null);
    try {
      // A0.3: via service
      const cuidadora = await cuidadorasSvc.buscarPorId(cuidadora_id);

      const { start, end } = getMonthDateRange(mes);
      const dataFilter = `data >= "${start} 00:00:00" && data <= "${end} 23:59:59"`;

      // PERF-006c: bounded por cuidadora + mês; 1 req HTTP cada. A0.3: via services
      // TASK-PAG-003: vínculos ativos carregados junto, usados apenas no
      // ramo de fallback (atendimento sem snapshot de remuneração).
      const [atendimentos, adiantamentos, vinculos] = await Promise.all([
        atendSvc.listar(200, {
          filter: `(${dataFilter}) && (cuidadora_diurno_id = "${cuidadora_id}" || cuidadora_noturno_id = "${cuidadora_id}")`,
          sort: 'data',
          expand: 'paciente_id',
        }),
        adiantSvc.listar(50, { filter: `cuidadora_id = "${cuidadora_id}" && ${dataFilter}` }),
        cuidadorasSvc.listarVinculos({ filter: 'ativo = true' }).catch(() => []),
      ]);

      // Pagamentos consolidation — A0.3: via service
      let pagamentosObj = null;
      try {
        pagamentosObj = await pagSvc.buscarPorCuidadoraEMes(cuidadora_id, mes);
      } catch (e) {
        // ignore if none exists
      }

      let custoTotal = 0;
      let faturamentoGerado = 0;
      let turnos = 0;
      // HML-Financeiro-1: plantão = Cuidadora+Data+Turno, nunca por registro/
      // paciente (regra de negócio oficial). Um mesmo turno atendendo mais de
      // um paciente no dia não pode contar/pagar como 2 plantões — mesmo
      // padrão de dedup já usado em ProfissionalView.jsx.
      const turnosContados = new Set();

      atendimentos.forEach(a => {
        const isDiurno  = a.cuidadora_diurno_id === cuidadora_id;
        const isNoturno = a.cuidadora_noturno_id === cuidadora_id;

        // TASK-PAG-003: correção — o comentário original já afirmava
        // "usa snapshot quando disponível", mas o código chamava
        // calcCustoCuidadora(cuidadora) incondicionalmente, ignorando tanto o
        // snapshot quanto o vínculo. Alinhado agora ao mesmo padrão de
        // fetchResumoMensal: snapshot tem prioridade; fallback usa a cadeia
        // oficial de vínculo (data do atendimento, nunca hoje).
        if (isDiurno) {
          const chave = `${a.data}|diurno`;
          if (!turnosContados.has(chave)) {
            turnosContados.add(chave);
            turnos++;
            custoTotal += (a.valor_pago_diurno != null && a.valor_pago_diurno > 0)
              ? a.valor_pago_diurno
              : resolverCustoTurnoOficial(vinculos, cuidadora, a.paciente_id, 'diurno', a.data);
          }
        }
        if (isNoturno) {
          const chave = `${a.data}|noturno`;
          if (!turnosContados.has(chave)) {
            turnosContados.add(chave);
            turnos++;
            custoTotal += (a.valor_pago_noturno != null && a.valor_pago_noturno > 0)
              ? a.valor_pago_noturno
              : resolverCustoTurnoOficial(vinculos, cuidadora, a.paciente_id, 'noturno', a.data);
          }
        }

        // Faturamento é por paciente (cada paciente é cobrado individualmente),
        // por isso soma por registro mesmo quando o plantão é deduplicado acima.
        const divisor = (a.cuidadora_diurno_id && a.cuidadora_noturno_id) ? 2 : 1;
        const fatShare = (a.faturamento || 0) / divisor;
        if (isDiurno)  faturamentoGerado += fatShare;
        if (isNoturno) faturamentoGerado += fatShare;
      });

      const totalAdiantado = adiantamentos.reduce((sum, ad) => sum + (ad.valor_adiantamento || 0), 0);
      const totalPago      = pagamentosObj?.total_pago || 0;
      // F1.1: FIN-010 → calcSaldoPagar (max(0, total - adiantado - pago))
      const saldoPagar     = calcSaldoPagar(custoTotal, totalAdiantado, totalPago);

      return {
        type: 'por_cuidadora',
        cuidadora,
        atendimentos,
        adiantamentos,
        metrics: {
          totalAtendimentos: turnos,
          custo: custoTotal,
          faturamentoGerado,
          totalAdiantado,
          totalPago,
          saldoPagar
        }
      };
    } catch (err) {
      console.error('Error fetching relatorio cuidadora:', err);
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    loading,
    error,
    fetchResumoMensal,
    fetchRelatorioPaciente,
    fetchRelatorioCuidadora
  };
};
